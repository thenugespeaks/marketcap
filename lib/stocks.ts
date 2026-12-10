import "server-only";
import { getQuote, getProfile, getMetrics } from "./finnhub";
import { KNOWN_NAMES } from "./constants";

export interface StockDetail {
  ticker: string;
  name: string;
  exchange: string;
  currency: string;
  price: number;
  previousClose: number | null;
  open: number | null;
  change: number | null;
  changePercent: number | null;
  dayLow: number | null;
  dayHigh: number | null;
  volume: number | null;
  avgVolume: number | null;
  marketCap: number | null;
  fiftyTwoWeekLow: number | null;
  fiftyTwoWeekHigh: number | null;
  peRatio: number | null;
  dividendYield: number | null;
  eps: number | null;
  description: string | null;
  sector: string | null;
  industry: string | null;
  website: string | null;
  employees: number | null;
  afterHoursPrice: number | null;
  afterHoursChange: number | null;
}

/** Full detail for one stock page: 3 Finnhub calls (profile and metrics are cached for hours). */
export async function getStockDetail(ticker: string): Promise<StockDetail | null> {
  const [quote, profile, metrics] = await Promise.all([
    getQuote(ticker),
    getProfile(ticker),
    getMetrics(ticker),
  ]);
  if (!quote) return null;

  return {
    ticker,
    name: profile?.name ?? KNOWN_NAMES[ticker] ?? ticker,
    exchange: profile?.exchange ?? "",
    currency: profile?.currency ?? "USD",
    price: quote.price,
    previousClose: quote.previousClose,
    open: quote.open,
    change: quote.change,
    changePercent: quote.changePercent,
    dayLow: quote.dayLow,
    dayHigh: quote.dayHigh,
    volume: null, // not in Finnhub's free quote
    avgVolume: metrics?.avgVolume ?? null,
    marketCap: profile?.marketCap ?? null,
    fiftyTwoWeekLow: metrics?.fiftyTwoWeekLow ?? null,
    fiftyTwoWeekHigh: metrics?.fiftyTwoWeekHigh ?? null,
    peRatio: metrics?.peRatio ?? null,
    dividendYield: metrics?.dividendYield ?? null,
    eps: metrics?.eps ?? null,
    description: null, // not in Finnhub's free profile
    sector: profile?.industry ?? null,
    industry: profile?.industry ?? null,
    website: profile?.website ?? null,
    employees: null,
    afterHoursPrice: null,
    afterHoursChange: null,
  };
}

export interface QuoteRow {
  ticker: string;
  name: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
}

/**
 * Lightweight quotes for lists (home page, watchlist, portfolio).
 * One call per ticker, plus a cached profile lookup only for names we don't already know.
 */
export async function getQuoteRows(tickers: string[]): Promise<QuoteRow[]> {
  return Promise.all(
    tickers.map(async (ticker) => {
      const [quote, name] = await Promise.all([
        getQuote(ticker),
        KNOWN_NAMES[ticker] ? Promise.resolve(KNOWN_NAMES[ticker]) : getProfile(ticker).then((p) => p?.name ?? ticker),
      ]);
      return {
        ticker,
        name,
        price: quote?.price ?? null,
        change: quote?.change ?? null,
        changePercent: quote?.changePercent ?? null,
      };
    })
  );
}
