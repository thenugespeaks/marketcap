import { getQuoteRows } from "@/lib/stocks";
import { MOVER_TICKERS } from "@/lib/constants";
import { NextRequest } from "next/server";

// Finnhub's free quote has no trading volume, so the "active" tab ranks by
// the size of today's move instead.
export async function GET(req: NextRequest) {
  const tab = req.nextUrl.searchParams.get("tab") ?? "active";
  const rows = (await getQuoteRows(MOVER_TICKERS)).filter(
    (r): r is typeof r & { price: number; changePercent: number } => r.price != null && r.changePercent != null
  );

  const sorted =
    tab === "gainers"
      ? [...rows].sort((a, b) => b.changePercent - a.changePercent)
      : tab === "losers"
        ? [...rows].sort((a, b) => a.changePercent - b.changePercent)
        : [...rows].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));

  return Response.json(
    sorted.slice(0, 10).map((r) => ({
      ticker: r.ticker,
      name: r.name,
      price: r.price,
      change: r.change ?? 0,
      changePercent: r.changePercent,
    }))
  );
}
