import "server-only";

const BASE = "https://finnhub.io/api/v1";

// Read the key on each call, not at module load: on Cloudflare Workers the
// environment may not be populated yet when this module is first evaluated.
function apiKey() {
  return process.env.FINNHUB_API_KEY || "";
}

// Small per-isolate cache so repeat requests don't burn the free tier's
// 60 calls/minute. Cloudflare reuses isolates, so this absorbs most repeats.
const cache = new Map<string, { expires: number; value: unknown }>();

async function finnhubFetch<T>(path: string, ttlSeconds: number): Promise<T | null> {
  const key = apiKey();
  if (!key) {
    console.error("[finnhub] FINNHUB_API_KEY is not set");
    return null;
  }

  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  const sep = path.includes("?") ? "&" : "?";
  try {
    const res = await fetch(`${BASE}${path}${sep}token=${key}`);
    if (!res.ok) {
      console.error(`[finnhub] ${path.split("?")[0]} -> HTTP ${res.status}`);
      return null;
    }
    const value = (await res.json()) as T;
    cache.set(path, { expires: Date.now() + ttlSeconds * 1000, value });
    return value;
  } catch (err) {
    console.error(`[finnhub] ${path.split("?")[0]} failed:`, err);
    return null;
  }
}

// ---------- Quotes ----------

interface RawQuote {
  c: number; // current price
  d: number | null; // change
  dp: number | null; // change percent
  h: number; // day high
  l: number; // day low
  o: number; // open
  pc: number; // previous close
  t: number;
}

export interface Quote {
  price: number;
  change: number | null;
  changePercent: number | null;
  open: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  previousClose: number | null;
}

export async function getQuote(symbol: string): Promise<Quote | null> {
  const q = await finnhubFetch<RawQuote>(`/quote?symbol=${encodeURIComponent(symbol)}`, 30);
  // Finnhub answers unknown symbols with all zeros rather than an error.
  if (!q || (!q.c && !q.pc)) return null;
  return {
    price: q.c,
    change: q.d,
    changePercent: q.dp,
    open: q.o || null,
    dayHigh: q.h || null,
    dayLow: q.l || null,
    previousClose: q.pc || null,
  };
}

// ---------- Company profile ----------

export interface Profile {
  name: string;
  exchange: string;
  currency: string;
  marketCap: number | null; // in dollars
  industry: string | null;
  website: string | null;
  logo: string | null;
}

interface RawProfile {
  name?: string;
  exchange?: string;
  currency?: string;
  marketCapitalization?: number; // in millions
  finnhubIndustry?: string;
  weburl?: string;
  logo?: string;
}

export async function getProfile(symbol: string): Promise<Profile | null> {
  const p = await finnhubFetch<RawProfile>(
    `/stock/profile2?symbol=${encodeURIComponent(symbol)}`,
    24 * 3600
  );
  if (!p || !p.name) return null;
  return {
    name: p.name,
    exchange: p.exchange ?? "",
    currency: p.currency ?? "USD",
    marketCap: p.marketCapitalization ? p.marketCapitalization * 1e6 : null,
    industry: p.finnhubIndustry || null,
    website: p.weburl || null,
    logo: p.logo || null,
  };
}

// ---------- Key metrics ----------

export interface Metrics {
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  peRatio: number | null;
  eps: number | null;
  dividendYield: number | null; // fraction, e.g. 0.005 = 0.5%
  avgVolume: number | null; // shares
}

export async function getMetrics(symbol: string): Promise<Metrics | null> {
  const data = await finnhubFetch<{ metric?: Record<string, number | null> }>(
    `/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`,
    6 * 3600
  );
  const m = data?.metric;
  if (!m) return null;
  const num = (v: number | null | undefined) => (typeof v === "number" ? v : null);
  const divPct = num(m.dividendYieldIndicatedAnnual) ?? num(m.currentDividendYieldTTM);
  const avgVolM = num(m["3MonthAverageTradingVolume"]) ?? num(m["10DayAverageTradingVolume"]);
  return {
    fiftyTwoWeekHigh: num(m["52WeekHigh"]),
    fiftyTwoWeekLow: num(m["52WeekLow"]),
    peRatio: num(m.peTTM) ?? num(m.peBasicExclExtraTTM),
    eps: num(m.epsTTM),
    dividendYield: divPct != null ? divPct / 100 : null,
    avgVolume: avgVolM != null ? avgVolM * 1e6 : null,
  };
}

// ---------- Search ----------

export interface SearchResult {
  symbol: string;
  shortname: string;
  exchange: string;
  quoteType: string;
}

export async function searchSymbols(query: string): Promise<SearchResult[]> {
  const data = await finnhubFetch<{
    result?: { symbol: string; displaySymbol: string; description: string; type: string }[];
  }>(`/search?q=${encodeURIComponent(query)}&exchange=US`, 3600);
  return (data?.result ?? [])
    .filter((r) => r.type === "Common Stock" || r.type === "ETP" || r.type === "ADR")
    .slice(0, 8)
    .map((r) => ({
      symbol: r.displaySymbol,
      shortname: r.description,
      exchange: "US",
      quoteType: r.type === "ETP" ? "ETF" : "EQUITY",
    }));
}

// ---------- News ----------

export interface NewsItem {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  image: string;
  datetime: number;
  related: string;
}

export async function getMarketNews(): Promise<NewsItem[]> {
  const data = await finnhubFetch<NewsItem[]>("/news?category=general", 300);
  return data?.slice(0, 20) ?? [];
}

export async function getStockNews(ticker: string): Promise<NewsItem[]> {
  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
  const data = await finnhubFetch<NewsItem[]>(
    `/company-news?symbol=${encodeURIComponent(ticker)}&from=${weekAgo}&to=${today}`,
    300
  );
  return data?.slice(0, 10) ?? [];
}
