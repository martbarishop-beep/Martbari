import { supabase } from './supabase';

export async function translateTextField(
  text: string,
  context?: string,
  targetLang?: 'bn' | 'en',
): Promise<{ original: string; translated: string; detectedLang: 'bn' | 'en' } | null> {
  const trimmed = (text || '').trim();
  if (!trimmed || !supabase) {
    return { original: '', translated: '', detectedLang: 'en' };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        texts: [{ id: 'field', text: trimmed, context }],
        targetLang,
      }),
    });

    if (!res.ok) {
      console.warn('[translateTextField] API returned error status:', res.status);
      return null;
    }

    const json = await res.json();
    if (json.translations && json.translations['field']) {
      return json.translations['field'];
    }
    return null;
  } catch (err) {
    console.warn('[translateTextField] Network or execution error:', err);
    return null;
  }
}

export async function translateBatchFields(
  items: Array<{ id: string; text: string; context?: string }>,
  targetLang?: 'bn' | 'en',
): Promise<Record<string, { original: string; translated: string; detectedLang: 'bn' | 'en' }> | null> {
  const validItems = items.filter((i) => (i.text || '').trim().length > 0);
  if (validItems.length === 0 || !supabase) return {};

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        texts: validItems,
        targetLang,
      }),
    });

    if (!res.ok) {
      console.warn('[translateBatchFields] API returned error status:', res.status);
      return null;
    }

    const json = await res.json();
    return json.translations || null;
  } catch (err) {
    console.warn('[translateBatchFields] Network or execution error:', err);
    return null;
  }
}
