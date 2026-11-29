import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const models = [
    {
      id: "quakeassessmentnet-10",
      name: "QuakeAssessmentNet (Proposed)",
      version: "1.0.0",
      architecture: "ResNet-18 + EMA Teacher + Pseudo-Label Masking",
      dataset: "SDNET2018",
      labeled_fraction: "10%",
      metrics: {
        accuracy: 0.947,
        f1_score: 0.782,
        precision: 0.865,
        recall: 0.7135,
        roc_auc: 0.9485,
      },
      is_active: true,
      checkpoint_available: true,
    },
    {
      id: "mean-teacher-10",
      name: "Mean Teacher",
      version: "1.0.0",
      architecture: "ResNet-18 + Teacher EMA Consistency",
      dataset: "SDNET2018",
      labeled_fraction: "10%",
      metrics: {
        accuracy: 0.9385,
        f1_score: 0.7481,
        precision: 0.8415,
        recall: 0.6734,
        roc_auc: 0.9312,
      },
      is_active: false,
      checkpoint_available: true,
    },
    {
      id: "pseudo-label-10",
      name: "Pseudo-Labeling (Confidence Thresholded)",
      version: "1.0.0",
      architecture: "ResNet-18 + Self-Training",
      dataset: "SDNET2018",
      labeled_fraction: "10%",
      metrics: {
        accuracy: 0.9312,
        f1_score: 0.7254,
        precision: 0.8241,
        recall: 0.648,
        roc_auc: 0.9168,
      },
      is_active: false,
      checkpoint_available: true,
    },
    {
      id: "supervised-10",
      name: "Supervised Baseline",
      version: "1.0.0",
      architecture: "ResNet-18",
      dataset: "SDNET2018",
      labeled_fraction: "10%",
      metrics: {
        accuracy: 0.9249,
        f1_score: 0.7032,
        precision: 0.8083,
        recall: 0.6223,
        roc_auc: 0.9034,
      },
      is_active: false,
      checkpoint_available: true,
    },
  ];
  return NextResponse.json(models);
}
