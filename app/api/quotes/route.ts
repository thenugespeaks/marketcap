import { getQuoteRows } from "@/lib/stocks";
import { NextRequest } from "next/server";

// GET /api/quotes?symbols=AAPL,MSFT — lightweight price rows for lists.
export async function GET(req: NextRequest) {
  const symbols = (req.nextUrl.searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 25);

  if (symbols.length === 0) return Response.json([]);
  return Response.json(await getQuoteRows(symbols));
}
