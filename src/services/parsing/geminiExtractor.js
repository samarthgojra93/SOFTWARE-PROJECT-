'use strict';

/**
 * Gemini extraction (server-side only). The model returns structured JSON;
 * we schema-validate it and reject anything that does not conform.
 * When no key is configured this module reports "disabled" and callers fall
 * back to the text parser.
 */

const { extractedChartSchema } = require('./chartSchema');
const { DAYS, MEAL_SLOTS } = require('../../utils/constants');

const PROMPT = `You extract weekly hostel mess meal charts. Return ONLY a JSON object with this exact shape:
{
  "days": [
    {
      "day": "monday",
      "meals": {
        "breakfast": [{"rawText": "2 roti", "quantity": 2, "unit": "piece"}],
        "lunch": [{"rawText": "1 katori rice", "quantity": 1, "unit": "katori"}],
        "snacks": [],
        "dinner": []
      }
    }
  ],
  "notes": "optional short notes"
}
Rules:
- day must be one of: ${DAYS.join(', ')}
- meals must contain exactly: ${MEAL_SLOTS.join(', ')}
- rawText is the food item text exactly as written; quantity is a number; unit is the serving word or "serving"
- If a meal is missing, use an empty array
- No markdown, no commentary, no code fences.`;

function isConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

/**
 * Extract a chart from image/PDF bytes via Gemini.
 * Returns the schema-validated chart object, or throws.
 */
async function extractFromBytes({ base64Data, mimeType, model = 'gemini-2.5-flash' }) {
  if (!isConfigured()) {
    const err = new Error('Gemini not configured');
    err.code = 'GEMINI_DISABLED';
    throw err;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: PROMPT },
            {
              inlineData: {
                mimeType: mimeType || 'application/pdf',
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Gemini request failed: ${res.status} ${body.slice(0, 200)}`);
    err.code = 'GEMINI_ERROR';
    err.status = res.status;
    throw err;
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  const cleaned = text.replace(/```json|```/g, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const err = new Error('Gemini returned invalid JSON');
    err.code = 'GEMINI_BAD_JSON';
    throw err;
  }

  const validated = extractedChartSchema.safeParse(parsed);
  if (!validated.success) {
    const err = new Error('Gemini output failed schema validation');
    err.code = 'GEMINI_SCHEMA_FAIL';
    err.details = validated.error.issues;
    throw err;
  }
  return validated.data;
}

module.exports = { extractFromBytes, isConfigured, PROMPT };
