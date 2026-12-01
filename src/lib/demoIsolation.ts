import type { SupabaseClient } from '@supabase/supabase-js';
import { PRODUCT_CARD_COLUMNS } from './categoryCache';

let publicProductsHasIsDemo: boolean | null = null;

export function isMissingColumnError(err: unknown, columnName: string): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; details?: string; hint?: string; status?: number };
  const text = `${e.message || ''} ${e.details || ''} ${e.hint || ''}`.toLowerCase();
  const col = columnName.toLowerCase();
  return (
    text.includes(col) ||
    e.code === '42703' ||
    e.code === 'PGRST204' ||
    e.code === 'PGRST200' ||
    e.code === 'PGRST100' ||
    text.includes('column') ||
    text.includes('schema cache') ||
    text.includes('could not find') ||
    text.includes('does not exist')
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
  try {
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

    // If query failed while trying with is_demo, gracefully fallback to PRODUCT_CARD_COLUMNS
    if (tryWithIsDemo) {
      try {
        const fallback = await runWithColumns(PRODUCT_CARD_COLUMNS, false);
        if (!fallback.error) {
          publicProductsHasIsDemo = false;
          return fallback;
        }
      } catch {
        // Fallback threw
      }
    }

    return res;
  } catch (err) {
    if (tryWithIsDemo) {
      try {
        const fallback = await runWithColumns(PRODUCT_CARD_COLUMNS, false);
        if (!fallback.error) {
          publicProductsHasIsDemo = false;
          return fallback;
        }
      } catch {
        // Fallback threw
      }
    }
    return { data: null, error: err };
  }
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
