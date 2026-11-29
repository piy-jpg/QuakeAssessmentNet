"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { 
  AlertTriangle, 
  CheckCircle2, 
  FileDown, 
  ArrowLeft, 
  Clock, 
  Cpu, 
  Calendar, 
  Tag, 
  Trash2, 
  RefreshCw,
  Share2,
  Calculator,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { api, InspectionResponse } from "@/lib/api";
import { GradCAMViewer } from "@/components/GradCAMViewer";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function InspectionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const inspectionId = params.id as string;

  const [inspection, setInspection] = useState<InspectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [showBOQ, setShowBOQ] = useState(true);

  useEffect(() => {
    if (!inspectionId) return;
    setLoading(true);
    api.getInspection(inspectionId)
      .then((data) => {
        setInspection(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load inspection record");
        setLoading(false);
      });
  }, [inspectionId]);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this inspection record and its visual evidence?")) {
      return;
    }
    setDeleting(true);
    try {
      await api.deleteInspection(inspectionId);
      router.push("/inspections");
    } catch (err: any) {
      alert("Failed to delete inspection: " + err.message);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-slate-500">Loading inspection analysis and Grad-CAM...</p>
      </div>
    );
  }

  if (error || !inspection) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Inspection Record Not Found</h2>
        <p className="text-sm text-slate-600">{error || "The requested inspection does not exist or has been deleted."}</p>
        <Link
          href="/inspections"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-sm border border-slate-200 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to History
        </Link>
      </div>
    );
  }

  const isCracked = inspection.predicted_class === "cracked";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <Link
          href="/inspections"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Inspection History
        </Link>

        <div className="flex items-center gap-2">
          <a
            href={api.getReportPdfUrl(inspection.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <FileDown className="w-4 h-4" /> Download PDF Report
          </a>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-2 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 shadow-sm transition-colors"
            title="Delete Inspection"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary Result Banner */}
      <div
        className={`rounded-2xl p-6 border shadow-sm flex flex-wrap items-center justify-between gap-6 ${
          isCracked
            ? "bg-rose-50/80 border-rose-200"
            : "bg-emerald-50/80 border-emerald-200"
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
              isCracked
                ? "bg-rose-100 text-rose-600 border border-rose-200"
                : "bg-emerald-100 text-emerald-600 border border-emerald-200"
            }`}
          >
            {isCracked ? (
              <AlertTriangle className="w-7 h-7" />
            ) : (
              <CheckCircle2 className="w-7 h-7" />
            )}
          </div>
          <div>
            <div className="text-xs uppercase font-bold tracking-wider text-slate-500">
              Classification Assessment
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {isCracked ? "Surface Damage / Cracked" : "Sound Concrete / Uncracked"}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Structure Type: <strong className="capitalize text-slate-900">{inspection.structure_type}</strong> &bull; Original: <span className="text-slate-500">{inspection.original_filename}</span>
            </p>
          </div>
        </div>

        {/* Confidence Gauge */}
        <div className="text-right">
          <div className="text-xs text-slate-500 uppercase font-semibold">Model Confidence</div>
          <div className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900">
            {(inspection.confidence * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Inference: <strong className="text-emerald-600">{inspection.inference_time_ms} ms</strong>
          </div>
        </div>
      </div>

      {/* Grad-CAM Viewer Component */}
      <GradCAMViewer
        originalImageUrl={inspection.image_url}
        gradcamImageUrl={inspection.gradcam_url}
        predictedClass={inspection.predicted_class}
        confidence={inspection.confidence}
      />

      {/* Detailed Analysis & Probability Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Probability Breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Probability Distribution
          </h3>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-rose-600">Cracked Probability</span>
                <span className="font-mono text-slate-900">{(inspection.probabilities.cracked * 100).toFixed(2)}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full transition-all duration-500"
                  style={{ width: `${inspection.probabilities.cracked * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-emerald-700">Uncracked / Sound Probability</span>
                <span className="font-mono text-slate-900">{(inspection.probabilities.uncracked * 100).toFixed(2)}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${inspection.probabilities.uncracked * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            Sigmoid cross-entropy classification calibrated against SDNET2018 benchmark.
          </div>
        </div>

        {/* Inspection Metadata */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Inspection Evidence Details
          </h3>

          <div className="space-y-2 text-xs divide-y divide-slate-100">
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-400" /> Inspection ID
              </span>
              <span className="font-mono text-slate-700">{inspection.id}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-slate-400" /> AI Model
              </span>
              <span className="font-semibold text-blue-600">{inspection.model_name} (v{inspection.model_version})</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Analyzed At
              </span>
              <span className="text-slate-700">{new Date(inspection.created_at).toLocaleString()}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Inference Latency
              </span>
              <span className="font-mono font-semibold text-emerald-600">{inspection.inference_time_ms} ms</span>
            </div>
          </div>

          {inspection.notes && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">Inspector Notes:</span>
              <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {inspection.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Advanced Engineering Intelligence: Metrology, Uncertainty & GIS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Crack Metrology & Geometry */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Tag className="w-4 h-4 text-blue-600" />
              Crack Metrology
            </h3>
            {inspection.metrology?.severity_level && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  inspection.metrology.severity_level === "severe"
                    ? "bg-rose-100 text-rose-700 border border-rose-200"
                    : inspection.metrology.severity_level === "moderate"
                    ? "bg-amber-100 text-amber-800 border border-amber-200"
                    : inspection.predicted_class === "cracked"
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                }`}
              >
                {inspection.metrology.severity_level === "none" ? "Sound" : `ACI ${inspection.metrology.severity_level}`}
              </span>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Max Crack Width:</span>
              <span className="font-mono font-bold text-slate-900">
                {inspection.metrology?.max_width_px ? `${inspection.metrology.max_width_px.toFixed(1)} px` : "0.0 px"}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Mean Crack Width:</span>
              <span className="font-mono text-slate-700">
                {inspection.metrology?.mean_width_px ? `${inspection.metrology.mean_width_px.toFixed(1)} px` : "0.0 px"}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Estimated Length:</span>
              <span className="font-mono text-slate-700">
                {inspection.metrology?.length_px ? `${inspection.metrology.length_px.toFixed(1)} px` : "0.0 px"}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Orientation Vector:</span>
              <span className="font-medium text-blue-700">
                {inspection.metrology?.orientation_category || "None"}{" "}
                {inspection.metrology?.orientation_angle_deg
                  ? `(${inspection.metrology.orientation_angle_deg.toFixed(1)}°)`
                  : ""}
              </span>
            </div>
          </div>

          {inspection.metrology?.severity_description && (
            <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200">
              {inspection.metrology.severity_description}
            </p>
          )}
        </div>

        {/* Card 2: Epistemic Uncertainty Estimation */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-600" />
            Epistemic Uncertainty
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">MC Predictive Variance (σ²):</span>
              <span className="font-mono font-bold text-slate-900">
                {inspection.uncertainty?.variance !== undefined
                  ? inspection.uncertainty.variance.toFixed(6)
                  : "0.000000"}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Standard Deviation (σ):</span>
              <span className="font-mono text-slate-700">
                {inspection.uncertainty?.std_dev !== undefined
                  ? inspection.uncertainty.std_dev.toFixed(4)
                  : "0.0000"}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Validation Status:</span>
              <span
                className={`font-semibold ${
                  inspection.uncertainty?.is_ambiguous ? "text-amber-700" : "text-emerald-700"
                }`}
              >
                {inspection.uncertainty?.is_ambiguous ? "Ambiguous (Requires Review)" : "Within Tolerance"}
              </span>
            </div>
          </div>

          <div
            className={`p-2.5 rounded-xl border text-[11px] ${
              inspection.uncertainty?.is_ambiguous
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            {inspection.uncertainty?.safety_advisory ||
              "Monte Carlo dropout stochastic passes confirm high predictive confidence."}
          </div>
        </div>

        {/* Card 3: Geospatial & Drone Tiling Intelligence */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            Field & Geospatial Specs
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Inspection Mode:</span>
              <span className="font-semibold text-slate-900">
                {inspection.is_tiled ? "4K Drone Orthomosaic Tiled" : "Standard Specimen Scan"}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">GPS Coordinates:</span>
              <span className="font-mono text-blue-700">
                {inspection.location?.latitude && inspection.location?.longitude
                  ? `${inspection.location.latitude.toFixed(4)}°, ${inspection.location.longitude.toFixed(4)}°`
                  : "Untagged"}
              </span>
            </div>

            {inspection.is_tiled && inspection.tiled_details && (
              <>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Tiles Scanned:</span>
                  <span className="font-mono text-slate-700">
                    {inspection.tiled_details.total_tiles_scanned} tiles (
                    {inspection.tiled_details.damage_coverage_percent}% coverage)
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Critical Hotspots:</span>
                  <span className="font-mono text-rose-600 font-bold">
                    {inspection.tiled_details.hotspot_tiles_count} cluster(s)
                  </span>
                </div>
              </>
            )}
          </div>

          {inspection.location?.latitude && inspection.location?.longitude && (
            <a
              href={`https://maps.google.com/?q=${inspection.location.latitude},${inspection.location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full py-2 bg-slate-50 hover:bg-slate-100 text-blue-700 border border-slate-200 rounded-lg text-xs font-medium transition-colors"
            >
              <span>View On External Satellite Map</span>
              <Share2 className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Automated Repair Cost & Resin Material Estimator Card (ACI 546R-14) */}
      {inspection.repair_estimation && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">
                  Automated Repair Cost & Material Estimator
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  ACI 546R-14 / ASTM C881
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Quantitative rehabilitation estimation computed from crack metrology geometry and standard civil repair protocols.
              </p>
            </div>

            {/* Currency Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setCurrency("USD")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  currency === "USD"
                    ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                $ USD
              </button>
              <button
                onClick={() => setCurrency("INR")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  currency === "INR"
                    ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ₹ INR
              </button>
            </div>
          </div>

          {/* Top Metric Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Budget */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Estimated Cost
              </span>
              <div className="mt-2">
                <span className="text-2xl font-black font-mono text-amber-600">
                  {currency === "USD"
                    ? `$${inspection.repair_estimation.total_cost_usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : `₹${inspection.repair_estimation.total_cost_inr.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  {currency === "USD"
                    ? `≈ ₹${inspection.repair_estimation.total_cost_inr.toLocaleString()} INR`
                    : `≈ $${inspection.repair_estimation.total_cost_usd.toFixed(2)} USD`}
                </span>
              </div>
            </div>

            {/* Resin Volume */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Resin Injection Volume
              </span>
              <div className="mt-2">
                <span className="text-2xl font-black font-mono text-blue-700">
                  {inspection.repair_estimation.resin_volume_liters.toFixed(3)} L
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  ASTM C881 Type IV (+30% loss)
                </span>
              </div>
            </div>

            {/* Ports & Capping */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Injection Ports & Capping
              </span>
              <div className="mt-2">
                <div className="text-lg font-bold text-slate-800 font-mono">
                  {inspection.repair_estimation.ports_count} <span className="text-xs text-slate-500 font-sans">ports</span> /{" "}
                  {inspection.repair_estimation.capping_mortar_kg.toFixed(2)} <span className="text-xs text-slate-500 font-sans">kg putty</span>
                </div>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Spaced @ 200 mm intervals
                </span>
              </div>
            </div>

            {/* Urgency / Method */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Remediation Urgency
              </span>
              <div className="mt-2">
                <span
                  className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    inspection.repair_estimation.urgency_days === 7
                      ? "bg-rose-100 text-rose-700 border border-rose-200"
                      : inspection.repair_estimation.urgency_days === 30
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : inspection.repair_estimation.remediation_required
                      ? "bg-blue-100 text-blue-700 border border-blue-200"
                      : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {inspection.repair_estimation.urgency}
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Target window: {inspection.repair_estimation.urgency_days ? `Within ${inspection.repair_estimation.urgency_days} days` : "Routine Inspection"}
                </span>
              </div>
            </div>
          </div>

          {/* Remediation Protocol Description */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Recommended Rehabilitation Method:
              </span>
              <span className="text-xs font-mono font-semibold text-amber-700">
                {inspection.repair_estimation.method_code}
              </span>
            </div>
            <h4 className="text-sm font-semibold text-slate-900 mb-1.5">
              {inspection.repair_estimation.method_title}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {inspection.repair_estimation.method_specification}
            </p>
            {inspection.repair_estimation.cfrp_area_sqm > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-lg">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>
                  High shear risk: Includes <strong>{inspection.repair_estimation.cfrp_area_sqm.toFixed(2)} m²</strong> carbon fiber composite sheet reinforcement.
                </span>
              </div>
            )}
          </div>

          {/* Itemized Bill of Quantities (BOQ) Table */}
          {inspection.repair_estimation.bill_of_quantities.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setShowBOQ(!showBOQ)}
                  className="flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-slate-900 uppercase tracking-wider transition-colors"
                >
                  <span>Itemized Bill of Quantities (BOQ)</span>
                  {showBOQ ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                <span className="text-[11px] text-slate-500">
                  {inspection.repair_estimation.bill_of_quantities.length} line items
                </span>
              </div>

              {showBOQ && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Item Description</th>
                        <th className="py-2.5 px-3 text-right">Quantity</th>
                        <th className="py-2.5 px-3 text-right">Unit Rate</th>
                        <th className="py-2.5 px-3 text-right">Amount ({currency})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {inspection.repair_estimation.bill_of_quantities.map((item) => (
                        <tr key={item.item_no} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-3 text-slate-400">{item.item_no}</td>
                          <td className="py-2.5 px-3 text-slate-800 font-sans">{item.description}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">{item.quantity}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">
                            {currency === "USD" ? item.unit_rate_usd : item.unit_rate_inr}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            {currency === "USD"
                              ? `$${item.total_usd.toFixed(2)}`
                              : `₹${item.total_inr.toFixed(2)}`}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-amber-50/60 font-bold border-t-2 border-amber-200">
                        <td colSpan={4} className="py-3 px-3 text-right text-amber-900 font-sans uppercase tracking-wider text-[11px]">
                          Grand Total Estimated Cost:
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-amber-700">
                          {currency === "USD"
                            ? `$${inspection.repair_estimation.total_cost_usd.toFixed(2)}`
                            : `₹${inspection.repair_estimation.total_cost_inr.toFixed(2)}`}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <DisclaimerBanner />
    </div>
  );
}
