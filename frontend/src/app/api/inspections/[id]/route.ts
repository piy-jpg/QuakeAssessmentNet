import { NextRequest, NextResponse } from "next/server";
import { serverlessStore } from "@/lib/serverless-engine";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const inspection = serverlessStore.getById(params.id);
  if (!inspection) {
    return NextResponse.json(
      { detail: `Inspection '${params.id}' not found` },
      { status: 404 }
    );
  }
  return NextResponse.json(inspection);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const deleted = serverlessStore.delete(params.id);
  if (!deleted) {
    return NextResponse.json(
      { detail: `Inspection '${params.id}' not found` },
      { status: 404 }
    );
  }
  return NextResponse.json({ message: "Inspection deleted successfully", id: params.id });
}
