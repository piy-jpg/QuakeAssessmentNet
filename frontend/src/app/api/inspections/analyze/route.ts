import { NextRequest, NextResponse } from "next/server";
import { analyzeUploadedFile } from "@/lib/serverless-engine";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const structureType = (formData.get("structure_type") as string) || "deck";
    const notes = (formData.get("notes") as string) || "";
    const latStr = formData.get("latitude") as string | null;
    const lngStr = formData.get("longitude") as string | null;

    const filename = file ? file.name : "structural_specimen.jpg";
    const latitude = latStr ? parseFloat(latStr) : null;
    const longitude = lngStr ? parseFloat(lngStr) : null;

    const inspection = analyzeUploadedFile({
      filename,
      structureType,
      notes,
      latitude,
      longitude,
      isTiled: false,
    });

    return NextResponse.json(inspection);
  } catch (err: any) {
    return NextResponse.json(
      { detail: err.message || "Failed to analyze structural inspection" },
      { status: 500 }
    );
  }
}
