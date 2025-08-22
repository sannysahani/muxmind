import fetch from 'node-fetch';

export type PriceRow = { id: string; prompt?: string; completion?: string; request?: string; image?: string };
let PRICE_CACHE: Record<string, PriceRow> = {};

export async function refreshPrices() {
  const r = await fetch('https://openrouter.ai/api/v1/models', {
    headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` }
  });
  if (!r.ok) throw new Error(`OpenRouter models failed: ${r.status}`);
  const data = await r.json(); // { data: Model[] }
  PRICE_CACHE = Object.fromEntries(
    (data.data as any[]).map(m => [m.id, { id: m.id, ...m.pricing }])
  );
}
export function getPrices(){ return PRICE_CACHE; }
