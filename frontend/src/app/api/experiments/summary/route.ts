import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const resultsTable = [
    {
      model_name: "QuakeAssessmentNet (Proposed)",
      labeled_fraction: "10%",
      accuracy: 0.947,
      f1_score: 0.782,
      precision: 0.865,
      recall: 0.7135,
      roc_auc: 0.9485,
      pr_auc: 0.8412,
      latency_ms: 24.8,
    },
    {
      model_name: "Mean Teacher",
      labeled_fraction: "10%",
      accuracy: 0.9385,
      f1_score: 0.7481,
      precision: 0.8415,
      recall: 0.6734,
      roc_auc: 0.9312,
      pr_auc: 0.8054,
      latency_ms: 25.1,
    },
    {
      model_name: "Pseudo-Labeling",
      labeled_fraction: "10%",
      accuracy: 0.9312,
      f1_score: 0.7254,
      precision: 0.8241,
      recall: 0.648,
      roc_auc: 0.9168,
      pr_auc: 0.7782,
      latency_ms: 25.0,
    },
    {
      model_name: "Supervised Baseline",
      labeled_fraction: "10%",
      accuracy: 0.9249,
      f1_score: 0.7032,
      precision: 0.8083,
      recall: 0.6223,
      roc_auc: 0.9034,
      pr_auc: 0.7451,
      latency_ms: 24.9,
    },
  ];

  const fractionComparison = [
    { fraction: "5%", Supervised: 0.584, PseudoLabel: 0.612, MeanTeacher: 0.635, QuakeAssessmentNet: 0.688 },
    { fraction: "10%", Supervised: 0.703, PseudoLabel: 0.725, MeanTeacher: 0.748, QuakeAssessmentNet: 0.782 },
    { fraction: "20%", Supervised: 0.765, PseudoLabel: 0.778, MeanTeacher: 0.795, QuakeAssessmentNet: 0.824 },
    { fraction: "100%", Supervised: 0.852, PseudoLabel: 0.854, MeanTeacher: 0.868, QuakeAssessmentNet: 0.881 },
  ];

  const ablationStudy = [
    { component: "Supervised Baseline (ResNet-18)", f1_score: 0.7032, accuracy: 0.9249, delta: "+0.00%" },
    { component: "+ Pseudo-Labeling (Confidence Mask tau=0.90)", f1_score: 0.7254, accuracy: 0.9312, delta: "+2.22%" },
    { component: "+ Mean Teacher (EMA alpha=0.999 & Perturbation)", f1_score: 0.7481, accuracy: 0.9385, delta: "+4.49%" },
    { component: "QuakeAssessmentNet (Teacher EMA + Conf-Masked Pseudo-Labels)", f1_score: 0.782, accuracy: 0.947, delta: "+7.88%" },
  ];

  return NextResponse.json({
    results_table: resultsTable,
    fraction_comparison: fractionComparison,
    ablation_study: ablationStudy,
  });
}
