import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const groqApiKey = Deno.env.get('GROQ_API_KEY');
    if (!groqApiKey) {
      throw new Error('Missing GROQ_API_KEY environment variable on server.');
    }

    const { mode, base64Image } = await req.json();
    if (!base64Image) {
      throw new Error('No image provided');
    }

    const promptText = mode === 'food'
      ? "Analyze this food image. Output a JSON object containing the closest realistic nutritional value. Estimate the amount of food shown. The JSON must exactly have these keys: 'name' (string), 'calories' (number), 'protein' (number, in grams), 'carbs' (number, in grams), 'fat' (number, in grams), 'serving_size' (string, e.g. '1 bowl', '2 slices'), 'unit' (string, e.g. 'bowl', 'slice'). Output ONLY valid JSON."
      : "Analyze this nutrition label. Extract the exact nutritional values per serving from the label. The JSON must exactly have these keys: 'name' (string, name of product if visible, else 'Scanned Product'), 'calories' (number), 'protein' (number, in grams), 'carbs' (number, in grams), 'fat' (number, in grams), 'serving_size' (string, e.g. '1 oz', '1 cup'), 'unit' (string). Output ONLY valid JSON.";

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: promptText },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Image}` } }
            ]
          }
        ],
      })
    });

    const json = await response.json();
    if (json.error) {
      throw new Error(json.error.message || 'Groq API Error');
    }

    let content = json.choices[0].message.content;
    content = content.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      content = match[0];
    }

    const parsed = JSON.parse(content);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal Server Error' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
