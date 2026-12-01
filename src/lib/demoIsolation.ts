import type { SupabaseClient } from '@supabase/supabase-js';
import { PRODUCT_CARD_COLUMNS } from './categoryCache';

let publicProductsHasIsDemo: boolean | null = null;

export function isMissingColumnError(err: unknown, columnName: string): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; details?: string; hint?: string };
  const text = `${e.message || ''} ${e.details || ''} ${e.hint || ''}`.toLowerCase();
  return (
    text.includes(columnName.toLowerCase()) &&
    (e.code === '42703' ||
      e.code === 'PGRST204' ||
      text.includes('column') ||
      text.includes('schema cache'))
  );
}

export function getPublicProductCardSelect(includeIsDemo = publicProductsHasIsDemo !== false): string {
  return includeIsDemo ? `${PRODUCT_CARD_COLUMNS}, is_demo` : PRODUCT_CARD_COLUMNS;
}

export function markPublicProductsIsDemoSupport(supported: boolean): void {
  publicProductsHasIsDemo = supported;
}

export function canFilterPublicProductsByIsDemo(): boolean {
  return publicProductsHasIsDemo === true;
}

export async function runPublicProductsQuery<T>(
  runWithColumns: (columns: string, withIsDemoFilter: boolean) => Promise<{
    data: T[] | null;
    count?: number | null;
    error: unknown;
  }>,
  filterRealOnly = false,
): Promise<{ data: T[] | null; count?: number | null; error: unknown }> {
  const tryWithIsDemo = publicProductsHasIsDemo !== false;
  const res = await runWithColumns(
    getPublicProductCardSelect(tryWithIsDemo),
    tryWithIsDemo && filterRealOnly,
  );

  if (!res.error) {
    if (tryWithIsDemo) {
      publicProductsHasIsDemo = true;
    }
    return res;
  }

  if (tryWithIsDemo && isMissingColumnError(res.error, 'is_demo')) {
    publicProductsHasIsDemo = false;
    return runWithColumns(PRODUCT_CARD_COLUMNS, false);
  }

  return res;
}

export async function insertOrUpdateWithOptionalIsDemo<T = unknown>(
  executor: (includeIsDemo: boolean) => PromiseLike<{ data: T | null; error: unknown }>,
): Promise<{ data: T | null; error: unknown; missingIsDemoColumn: boolean }> {
  const first = await executor(true);
  if (!first.error) {
    return { ...first, missingIsDemoColumn: false };
  }
  if (isMissingColumnError(first.error, 'is_demo')) {
    const fallback = await executor(false);
    return { ...fallback, missingIsDemoColumn: true };
  }
  return { ...first, missingIsDemoColumn: false };
}

export async function detectMissingDemoColumns(client: SupabaseClient): Promise<{
  missingShowDemoData: boolean;
  missingDemoPurged: boolean;
  missingIsDemo: boolean;
}> {
  const [settingsRes, purgedRes, prodRes] = await Promise.all([
    client.from('settings').select('show_demo_data').eq('id', 1).limit(1),
    client.from('settings').select('demo_data_purged').eq('id', 1).limit(1),
    client.from('products').select('is_demo').limit(1),
  ]);
  return {
    missingShowDemoData: Boolean(
      settingsRes.error && isMissingColumnError(settingsRes.error, 'show_demo_data'),
    ),
    missingDemoPurged: Boolean(
      purgedRes.error && isMissingColumnError(purgedRes.error, 'demo_data_purged'),
    ),
    missingIsDemo: Boolean(prodRes.error && isMissingColumnError(prodRes.error, 'is_demo')),
  };
}
