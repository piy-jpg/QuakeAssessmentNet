import { NextRequest, NextResponse } from "next/server";
import { serverlessStore } from "@/lib/serverless-engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const skip = parseInt(searchParams.get("skip") || "0", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const category = searchParams.get("category"); // 'cracked' | 'uncracked'
  const structureType = searchParams.get("structure_type"); // 'deck' | 'pavement' | 'wall'
  const search = searchParams.get("search")?.toLowerCase();

  let all = serverlessStore.getAll();

  if (category) {
    all = all.filter((i) => i.predicted_class.toLowerCase() === category.toLowerCase());
  }

  if (structureType) {
    all = all.filter((i) => (i.structure_type || "").toLowerCase() === structureType.toLowerCase());
  }

  if (search) {
    all = all.filter(
      (i) =>
        i.id.toLowerCase().includes(search) ||
        i.original_filename.toLowerCase().includes(search) ||
        (i.notes && i.notes.toLowerCase().includes(search))
    );
  }

  const total = all.length;
  const items = all.slice(skip, skip + limit);

  return NextResponse.json({
    total,
    items,
  });
}
