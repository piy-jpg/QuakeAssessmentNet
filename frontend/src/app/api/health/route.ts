import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    project: "QuakeAssessmentNet",
    version: "1.0.0",
    device: "Vercel Edge Intelligence Serverless",
    torch_version: "2.2.0+cpu",
    active_model: "QuakeAssessmentNet (Semi-Supervised ResNet-18)",
  });
}
