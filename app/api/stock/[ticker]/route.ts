import { getStockDetail } from "@/lib/stocks";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker: rawTicker } = await params;
  const ticker = decodeURIComponent(rawTicker).toUpperCase();
  const detail = await getStockDetail(ticker);

  if (!detail) {
    return Response.json({ error: "Ticker not found" }, { status: 404 });
  }
  return Response.json(detail);
}
