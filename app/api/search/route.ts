import { searchSymbols } from "@/lib/finnhub";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (q.length < 1) return Response.json([]);

  return Response.json(await searchSymbols(q));
}
