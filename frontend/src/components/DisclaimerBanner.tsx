import React from "react";
import { AlertTriangle } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3 my-4 shadow-xs">
      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
      <div>
        <span className="font-bold text-amber-950">RESEARCH & PRELIMINARY INSPECTION NOTICE:</span>{" "}
        QuakeAssessmentNet is an AI-powered visual screening tool developed for structural damage research and preliminary crack localization. It does not certify structural safety, load-bearing capacity, or seismic integrity. Visual assessments must always be validated by a licensed Professional Structural Engineer (PE / SE) through certified on-site structural testing.
      </div>
    </div>
  );
}
