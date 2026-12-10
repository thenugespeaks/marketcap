import "server-only";

// Price history for charts. Finnhub's free plan has no candle data, so charts
// still come from Yahoo — but from the public chart endpoint, which (unlike
// yahoo-finance2's quote calls) doesn't need a session cookie, so it is far
// less likely to be throttled from Cloudflare.

export type ChartRange = "1D" | "5D" | "1M" | "6M" | "1Y" | "5Y";

const RANGE_PARAMS: Record<ChartRange, { range: string; interval: string }> = {
  "1D": { range: "1d", interval: "5m" },
  "5D": { range: "5d", interval: "30m" },
  "1M": { range: "1mo", interval: "1d" },
  "6M": { range: "6mo", interval: "1d" },
  "1Y": { range: "1y", interval: "1wk" },
  "5Y": { range: "5y", interval: "1mo" },
};

export interface Candle {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number;
  volume: number | null;
}

interface ChartResponse {
  chart?: {
    result?: {
      timestamp?: number[];
      indicators?: {
        quote?: { open?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[]; close?: (number | null)[]; volume?: (number | null)[] }[];
      };
    }[];
    error?: { description?: string } | null;
  };
}

export async function getHistory(ticker: string, range: ChartRange): Promise<Candle[]> {
  const { range: r, interval } = RANGE_PARAMS[range] ?? RANGE_PARAMS["1M"];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=${r}&interval=${interval}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) {
      console.error(`[yahoo] chart ${ticker} -> HTTP ${res.status}`);
      return [];
    }
    const json = (await res.json()) as ChartResponse;
    const result = json.chart?.result?.[0];
    const ts = result?.timestamp ?? [];
    const q = result?.indicators?.quote?.[0];
    if (!q) return [];

    const candles: Candle[] = [];
    ts.forEach((t, i) => {
      const close = q.close?.[i];
      if (close == null) return; // Yahoo leaves gaps for empty intervals
      candles.push({
        date: new Date(t * 1000).toISOString(),
        open: q.open?.[i] ?? null,
        high: q.high?.[i] ?? null,
        low: q.low?.[i] ?? null,
        close,
        volume: q.volume?.[i] ?? null,
      });
    });
    return candles;
  } catch (err) {
    console.error(`[yahoo] chart ${ticker} failed:`, err);
    return [];
  }
}
