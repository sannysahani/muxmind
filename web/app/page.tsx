import { headers } from "next/headers";
export const dynamic = "force-dynamic";

type PriceRow = {
  id: string;
  prompt?: string;      // USD per input token as a string
  completion?: string;  // USD per output token as a string
  request?: string;     // sometimes used for non-token pricing
  [k: string]: unknown;
};

function toNum(x: unknown): number {
  if (typeof x === "number") return x;
  if (typeof x === "string") {
    const n = Number(x);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

function isRouterLike(id: string) {
  // exclude router/aliases from “cheapest model” ranking
  return id.startsWith("openrouter/") || id.endsWith(":auto");
}

function usdPerMTokens(n: number) {
  // present cost per 1M tokens for readability
  return (n * 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export default async function Home() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("host") ?? "localhost:3001";
  const base = `${proto}://${host}`;

  const [healthRes, pricesRes] = await Promise.all([
    fetch(`${base}/api/healthz`, { cache: "no-store" }),
    fetch(`${base}/api/prices`, { cache: "no-store" }),
  ]);

  if (!healthRes.ok) throw new Error(`/api/healthz failed: ${healthRes.status} ${await healthRes.text()}`);
  if (!pricesRes.ok) throw new Error(`/api/prices failed: ${pricesRes.status} ${await pricesRes.text()}`);

  const health = await healthRes.json(); // { status: "ok" }
  const prices: Record<string, PriceRow> = await pricesRes.json();

  // rank by positive, finite prompt price; drop free (0) and router-like entries
  const ranked = Object.entries(prices)
    .map(([id, p]) => ({ id, prompt: toNum(p.prompt), completion: toNum(p.completion) }))
    .filter(({ id, prompt }) => !isRouterLike(id) && Number.isFinite(prompt) && prompt > 0)
    .sort((a, b) => a.prompt - b.prompt)
    .slice(0, 5);

  return (
    <main style={{ padding: 24, fontFamily: "ui-sans-serif, system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>MuxMind</h1>
      <p style={{ marginBottom: 16 }}>API: {health.status}</p>

      <section>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Cheapest prompt prices (top 5, paid)</h2>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, overflow: "hidden", maxWidth: 1000 }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f9fafb", textAlign: "left" }}>
              <tr>
                <th style={{ padding: "10px 12px", borderBottom: "1px solid #e5e7eb" }}>Model</th>
                <th style={{ padding: "10px 12px", borderBottom: "1px solid #e5e7eb" }}>Prompt $ / 1M tok</th>
                <th style={{ padding: "10px 12px", borderBottom: "1px solid #e5e7eb" }}>Completion $ / 1M tok</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map(({ id, prompt, completion }) => (
                <tr key={id}>
                  <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontFamily: "monospace" }}>
                    {id}
                  </td>
                  <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6" }}>
                    {usdPerMTokens(prompt!)}
                  </td>
                  <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6" }}>
                    {Number.isFinite(completion) && completion! > 0 ? usdPerMTokens(completion!) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 8, color: "#6b7280" }}>
          Pricing fields come from the OpenRouter <code>models</code> endpoint (USD per token/request). “0” indicates free; router aliases like <code>openrouter/auto</code> are excluded from ranking.
        </p>
      </section>
    </main>
  );
}
