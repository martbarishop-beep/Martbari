import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import type { CfEnv } from '../_lib/seo-data';

interface TranslateRequestPayload {
  texts: Array<{ id: string; text: string; context?: string }>;
  targetLang?: 'bn' | 'en';
}

function hasValidSupabaseEnv(env: CfEnv): { url: string; key: string } {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  return {
    url: url && !url.includes('placeholder') ? url : '',
    key: serviceKey && !serviceKey.includes('placeholder') ? serviceKey : anonKey && !anonKey.includes('placeholder') ? anonKey : '',
  };
}

export async function handleTranslateRequest(request: Request, env: CfEnv): Promise<Response> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Missing or invalid token' }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const { url, key } = hasValidSupabaseEnv(env);
    if (!url || !key) {
      return new Response(JSON.stringify({ error: 'Server database configuration missing' }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid user session' }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    // Verify user role is admin, manager, or staff
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', userData.user.id)
      .single();

    if (!profile || !profile.is_active || !['admin', 'manager', 'staff'].includes(profile.role)) {
      return new Response(JSON.stringify({ error: 'Forbidden: Insufficient privileges' }), {
        status: 403,
        headers: corsHeaders,
      });
    }

    const body = (await request.json()) as TranslateRequestPayload;
    if (!body || !Array.isArray(body.texts) || body.texts.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid payload: texts array required' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const apiKey = (env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey.includes('placeholder')) {
      return new Response(JSON.stringify({ error: 'Gemini API key not configured on server' }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const results: Record<string, { original: string; translated: string; detectedLang: 'bn' | 'en' }> = {};

    for (const item of body.texts) {
      const text = (item.text || '').trim();
      if (!text) {
        results[item.id] = { original: '', translated: '', detectedLang: 'en' };
        continue;
      }

      // Simple script detection: if contains Bengali unicode range [\u0980-\u09FF]
      const hasBengali = /[\u0980-\u09FF]/.test(text);
      const detectedLang: 'bn' | 'en' = hasBengali ? 'bn' : 'en';
      const targetLang = body.targetLang || (detectedLang === 'bn' ? 'en' : 'bn');

      if (detectedLang === targetLang) {
        results[item.id] = { original: text, translated: text, detectedLang };
        continue;
      }

      const prompt = `You are an expert e-commerce translator for MartBari in Bangladesh.
Translate the following product/catalog text from ${detectedLang === 'bn' ? 'Bengali' : 'English'} to ${targetLang === 'bn' ? 'Bengali' : 'English'}.
Context: ${item.context || 'E-commerce product attribute'}
Rules:
1. If translating Bengali to English: Keep brand names, model numbers, acronyms, and technical units in standard English/phonetic spelling (e.g. "সাউন্ডওয়েভ পডস প্রো" -> "SoundWave Pods Pro", "টি৯০" -> "T90", "৫০০০ এমএএইচ" -> "5000mAh", "৳" -> "৳"). Make it sound natural for an online store.
2. If translating English to Bengali: Use natural, conversational e-commerce Bengali.
3. Return ONLY the translated string with no extra quotes, explanations, or conversational filler.

Text to translate:
"${text}"`;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            temperature: 0.2,
          },
        });

        let translated = (response.text || '').trim();
        // Remove surrounding quotes if model added them
        if ((translated.startsWith('"') && translated.endsWith('"')) || (translated.startsWith("'") && translated.endsWith("'"))) {
          translated = translated.slice(1, -1).trim();
        }

        results[item.id] = {
          original: text,
          translated: translated || text,
          detectedLang,
        };
      } catch (err) {
        console.error(`[Translate API error for id ${item.id}]`, err);
        // Fallback to original text
        results[item.id] = {
          original: text,
          translated: text,
          detectedLang,
        };
      }
    }

    return new Response(JSON.stringify({ translations: results }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err: unknown) {
    console.error('[Translate API handler error]', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }),
      { status: 500, headers: corsHeaders },
    );
  }
}
