import { getHistory, type ChartRange } from "@/lib/yahoo";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker: rawTicker } = await params;
  const ticker = decodeURIComponent(rawTicker).toUpperCase();
  const range = (new URL(req.url).searchParams.get("range") ?? "1M") as ChartRange;

  return Response.json(await getHistory(ticker, range));
}
