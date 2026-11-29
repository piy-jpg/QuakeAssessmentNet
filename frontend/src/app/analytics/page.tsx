"use client";

import React, { useEffect, useState } from "react";
import { 
  BarChart3, 
  TrendingUp, 
  ShieldCheck, 
  Clock, 
  Activity, 
  RefreshCw 
} from "lucide-react";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  LineChart, 
  Line, 
  CartesianGrid,
  Legend
} from "recharts";
import { api, DashboardStatsResponse, ExperimentsSummaryResponse } from "@/lib/api";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [experiments, setExperiments] = useState<ExperimentsSummaryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    Promise.all([
      api.getDashboardStats().catch(() => null),
      api.getExperiments().catch(() => null),
    ]).then(([s, e]) => {
      setStats(s);
      setExperiments(e);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-sm text-slate-500">Loading inspection analytics and benchmarks...</p>
      </div>
    );
  }

  const structureBreakdown = stats?.structure_breakdown
    ? Object.entries(stats.structure_breakdown).map(([key, val]) => ({
        element: key.toUpperCase(),
        inspections: val,
      }))
    : [];

  const fractionData = experiments?.fraction_comparison || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Structural Analytics & Performance
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Aggregate inspection telemetry, defect distribution, and model scaling metrics
        </p>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500 block mb-1">
            Total Images Analyzed
          </span>
          <div className="text-3xl font-extrabold text-slate-900">{stats?.total_inspections || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Across Bridge Decks, Pavements & Walls</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500 block mb-1">
            Crack Vulnerability Rate
          </span>
          <div className="text-3xl font-extrabold text-rose-600">{stats?.crack_rate_percent || 0}%</div>
          <div className="text-xs text-slate-500 mt-1">Empirical positive damage rate</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500 block mb-1">
            Average Latency
          </span>
          <div className="text-3xl font-extrabold text-emerald-700">{stats?.avg_inference_time_ms || 0} ms</div>
          <div className="text-xs text-slate-500 mt-1">PyTorch forward pass + Grad-CAM</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500 block mb-1">
            Active Vision Model
          </span>
          <div className="text-xl font-bold text-blue-600 truncate mt-1">
            {stats?.active_model_name || "QuakeAssessmentNet"}
          </div>
          <div className="text-xs text-slate-500 mt-1">ResNet-18 Backbone</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Semi-Supervised Scaling Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Semi-Supervised F1 Scaling (5%, 10%, 20%, 100%)
            </h3>
            <p className="text-xs text-slate-500">
              Comparative F1 performance across labeled data percentage fractions on SDNET2018
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={fractionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="fraction" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0.4, 1.0]} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "8px", color: "#0f172a" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px", color: "#475569" }} />
                <Line type="monotone" dataKey="Supervised" stroke="#94a3b8" strokeWidth={2} name="Supervised Baseline" />
                <Line type="monotone" dataKey="PseudoLabel" stroke="#3b82f6" strokeWidth={2} name="Pseudo-Labeling" />
                <Line type="monotone" dataKey="MeanTeacher" stroke="#8b5cf6" strokeWidth={2} name="Mean Teacher" />
                <Line type="monotone" dataKey="QuakeAssessmentNet" stroke="#10b981" strokeWidth={3} name="QuakeAssessmentNet (Proposed)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Structural Element Volume */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Inspection Volume by Structural Element
            </h3>
            <p className="text-xs text-slate-500">
              Distribution of examined concrete surfaces across structural categories
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={structureBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="element" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "8px", color: "#0f172a" }}
                />
                <Bar dataKey="inspections" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
