// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { GoogleGenAI } from "npm:@google/genai@^2.4.0";
import { createClient } from "npm:@supabase/supabase-js@2";

serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', userData.user.id)
      .single();

    if (!profile || !profile.is_active || !['admin', 'manager', 'staff'].includes(profile.role)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: corsHeaders });
    }

    const body = await req.json();
    const texts = body.texts || [];
    const targetLang = body.targetLang;

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const results: Record<string, { original: string; translated: string; detectedLang: 'bn' | 'en' }> = {};

    for (const item of texts) {
      const text = (item.text || '').trim();
      if (!text) {
        results[item.id] = { original: '', translated: '', detectedLang: 'en' };
        continue;
      }

      const hasBengali = /[\u0980-\u09FF]/.test(text);
      const detectedLang = hasBengali ? 'bn' : 'en';
      const tLang = targetLang || (detectedLang === 'bn' ? 'en' : 'bn');

      if (detectedLang === tLang) {
        results[item.id] = { original: text, translated: text, detectedLang };
        continue;
      }

      const prompt = `Translate the following e-commerce text from ${detectedLang === 'bn' ? 'Bengali' : 'English'} to ${tLang === 'bn' ? 'Bengali' : 'English'}. Keep brand names and model numbers in standard English/phonetic spelling. Return ONLY the translated string.
Text: "${text}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      let translated = (response.text || '').trim();
      if ((translated.startsWith('"') && translated.endsWith('"')) || (translated.startsWith("'") && translated.endsWith("'"))) {
        translated = translated.slice(1, -1).trim();
      }

      results[item.id] = { original: text, translated: translated || text, detectedLang };
    }

    return new Response(JSON.stringify({ translations: results }), { status: 200, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }), { status: 500, headers: corsHeaders });
  }
});
