import { NextResponse } from "next/server";
import { serverlessStore } from "@/lib/serverless-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = serverlessStore.getStats();
  return NextResponse.json(stats);
}
