import { getQuoteRows } from "@/lib/stocks";
import { INDEX_TICKERS } from "@/lib/constants";

export async function GET() {
  const rows = await getQuoteRows(INDEX_TICKERS.map((i) => i.symbol));

  return Response.json(
    INDEX_TICKERS.map((index, i) => ({
      symbol: index.symbol,
      name: index.name,
      price: rows[i].price,
      change: rows[i].change,
      changePercent: rows[i].changePercent,
    }))
  );
}
