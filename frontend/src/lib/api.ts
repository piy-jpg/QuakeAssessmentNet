/**
 * Typed API Client for QuakeAssessmentNet FastAPI Backend
 */

export interface ProbabilityBreakdown {
  cracked: number;
  uncracked: number;
}

export interface CrackMetrology {
  has_crack: boolean;
  severity_level: "none" | "negligible" | "moderate" | "severe";
  severity_description: string;
  max_width_px: number;
  mean_width_px: number;
  length_px: number;
  orientation_angle_deg: number;
  orientation_category: string;
  crack_area_px: number;
  crack_density_percent: number;
}

export interface EpistemicUncertainty {
  variance: number;
  std_dev: number;
  is_ambiguous: boolean;
  safety_advisory: string;
}

export interface GeospatialLocation {
  has_gps: boolean;
  latitude?: number | null;
  longitude?: number | null;
  altitude?: number | null;
}

export interface RepairBOQItem {
  item_no: string;
  description: string;
  quantity: string;
  unit_rate_usd: string;
  unit_rate_inr: string;
  total_usd: number;
  total_inr: number;
}

export interface RepairEstimation {
  remediation_required: boolean;
  method_code: string;
  method_title: string;
  method_specification: string;
  urgency: string;
  urgency_days: number;
  resin_volume_liters: number;
  ports_count: number;
  capping_mortar_kg: number;
  cfrp_area_sqm: number;
  total_cost_usd: number;
  total_cost_inr: number;
  bill_of_quantities: RepairBOQItem[];
}

export interface InspectionResponse {
  id: string;
  original_filename: string;
  image_url: string;
  gradcam_url?: string;
  predicted_class: "cracked" | "uncracked";
  confidence: number;
  probabilities: ProbabilityBreakdown;
  model_name: string;
  model_version: string;
  inference_time_ms: number;
  structure_type: string;
  notes?: string;
  created_at: string;
  disclaimer: string;
  metrology?: CrackMetrology;
  uncertainty?: EpistemicUncertainty;
  location?: GeospatialLocation;
  repair_estimation?: RepairEstimation;
  is_tiled?: boolean;
  tiled_details?: {
    original_width: number;
    original_height: number;
    total_tiles_scanned: number;
    cracked_tiles_count: number;
    hotspot_tiles_count: number;
    damage_coverage_percent: number;
    max_localized_confidence: number;
    mean_confidence: number;
    composite_image_url: string;
  };
}

export interface InspectionListResponse {
  total: number;
  items: InspectionResponse[];
}

export interface DashboardStatsResponse {
  total_inspections: number;
  total_cracked: number;
  total_uncracked: number;
  crack_rate_percent: number;
  avg_inference_time_ms: number;
  structure_breakdown: Record<string, number>;
  recent_inspections: InspectionResponse[];
  active_model_name: string;
  active_model_version: string;
}

export interface ModelMetrics {
  accuracy: number;
  f1_score: number;
  precision: number;
  recall: number;
  roc_auc: number;
}

export interface ModelInfoResponse {
  id: string;
  name: string;
  version: string;
  architecture: string;
  dataset: string;
  labeled_fraction: string;
  metrics: ModelMetrics;
  is_active: boolean;
  checkpoint_available: boolean;
}

export interface ExperimentsSummaryResponse {
  results_table: Array<{
    model_name: string;
    labeled_fraction: string;
    accuracy: number;
    f1_score: number;
    precision: number;
    recall: number;
    roc_auc: number;
    pr_auc: number;
    latency_ms: number;
  }>;
  fraction_comparison: Array<{
    fraction: string;
    Supervised: number;
    PseudoLabel: number;
    MeanTeacher: number;
    QuakeAssessmentNet: number;
  }>;
  ablation_study: Array<{
    component: string;
    f1_score: number;
    accuracy: number;
    delta: string;
  }>;
}

export interface HealthResponse {
  status: string;
  project: string;
  version: string;
  device: string;
  torch_version: string;
  active_model: string;
}

export const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    // In local development, default to local FastAPI server
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }
    // In production without explicit backend URL, use relative paths to allow rewrites
    return "";
  }
  return "http://127.0.0.1:8000";
};

export const getMediaUrl = (path?: string): string => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = getBaseUrl();
  return base ? `${base}${path.startsWith("/") ? "" : "/"}${path}` : path.startsWith("/") ? path : `/${path}`;
};

export const api = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${getBaseUrl()}/api/health`, { cache: "no-store" });
    if (!res.ok) throw new Error("Health check failed");
    return res.json();
  },

  async getDashboardStats(): Promise<DashboardStatsResponse> {
    const res = await fetch(`${getBaseUrl()}/api/dashboard/stats`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch dashboard stats");
    return res.json();
  },

  async listInspections(params?: {
    skip?: number;
    limit?: number;
    category?: string;
    structure_type?: string;
    search?: string;
  }): Promise<InspectionListResponse> {
    const query = new URLSearchParams();
    if (params?.skip !== undefined) query.set("skip", params.skip.toString());
    if (params?.limit !== undefined) query.set("limit", params.limit.toString());
    if (params?.category) query.set("category", params.category);
    if (params?.structure_type) query.set("structure_type", params.structure_type);
    if (params?.search) query.set("search", params.search);

    const res = await fetch(`${getBaseUrl()}/api/inspections?${query.toString()}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch inspections");
    return res.json();
  },

  async getInspection(id: string): Promise<InspectionResponse> {
    const res = await fetch(`${getBaseUrl()}/api/inspections/${id}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Inspection ${id} not found`);
    return res.json();
  },

  async analyzeInspection(formData: FormData): Promise<InspectionResponse> {
    const res = await fetch(`${getBaseUrl()}/api/inspections/analyze`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Analysis failed" }));
      throw new Error(err.detail || "Analysis failed");
    }
    return res.json();
  },

  async analyzeInspectionTiled(formData: FormData): Promise<InspectionResponse> {
    const res = await fetch(`${getBaseUrl()}/api/inspections/analyze-tiled`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Tiled analysis failed" }));
      throw new Error(err.detail || "Tiled analysis failed");
    }
    return res.json();
  },

  async deleteInspection(id: string): Promise<void> {
    const res = await fetch(`${getBaseUrl()}/api/inspections/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete inspection");
  },

  async getModels(): Promise<ModelInfoResponse[]> {
    const res = await fetch(`${getBaseUrl()}/api/models`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch models");
    return res.json();
  },

  async activateModel(modelId: string): Promise<{ message: string; model_id: string; model_name: string }> {
    const res = await fetch(`${getBaseUrl()}/api/models/${modelId}/activate`, {
      method: "POST",
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Failed to activate model" }));
      throw new Error(err.detail || "Failed to activate model");
    }
    return res.json();
  },

  async getExperiments(): Promise<ExperimentsSummaryResponse> {
    const res = await fetch(`${getBaseUrl()}/api/experiments`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch experiments");
    return res.json();
  },

  getReportPdfUrl(inspectionId: string): string {
    return `${getBaseUrl()}/api/reports/${inspectionId}/pdf`;
  },
};
