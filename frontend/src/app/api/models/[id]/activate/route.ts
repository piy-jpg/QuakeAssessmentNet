import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return NextResponse.json({
    message: `Successfully activated model: ${params.id}`,
    model_id: params.id,
    model_name: params.id,
  });
}
