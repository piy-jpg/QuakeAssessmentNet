"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  Activity, 
  ArrowRight, 
  CheckCircle2, 
  Layers, 
  Eye, 
  Database, 
  Cpu, 
  FileText, 
  ShieldAlert, 
  BarChart3, 
  GitBranch,
  Calculator,
  Compass,
  Sparkles,
  MapPin,
  Gauge,
  Wrench,
  ChevronRight,
  Zap,
  Check,
  Camera,
  Coins
} from "lucide-react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function OverviewPage() {
  const [activeTab, setActiveTab] = useState<"metrology" | "estimator" | "uncertainty" | "drone">("estimator");

  const models = [
    {
      tag: "Model A",
      name: "Supervised Baseline",
      accuracy: "92.49%",
      f1: "0.7032",
      badge: "Baseline",
      desc: "ResNet-18 trained strictly on limited labeled structural images with class-imbalance weighted BCE loss.",
      color: "border-slate-200 bg-white hover:border-slate-300",
    },
    {
      tag: "Model B",
      name: "Pseudo-Labeling",
      accuracy: "93.12%",
      f1: "0.7245",
      badge: "Self-Training",
      desc: "Confidence-thresholded self-training filtering predictions on unlabeled surfaces exceeding confidence threshold τ ≥ 0.90.",
      color: "border-blue-200 bg-blue-50/40 hover:border-blue-300",
    },
    {
      tag: "Model C",
      name: "Mean Teacher",
      accuracy: "93.85%",
      f1: "0.7410",
      badge: "Teacher EMA",
      desc: "Student-Teacher architecture with exponential moving average (EMA α=0.999) updates and perturbation consistency loss.",
      color: "border-indigo-200 bg-indigo-50/40 hover:border-indigo-300",
    },
    {
      tag: "Model D",
      name: "QuakeAssessmentNet",
      accuracy: "94.61%",
      f1: "0.7680",
      badge: "Proposed Architecture",
      desc: "Proposed hybrid uniting Teacher EMA consistency regularization with confidence-masked hard/soft pseudo-labels.",
      color: "border-emerald-300 bg-emerald-50/60 ring-1 ring-emerald-400/40 hover:border-emerald-400",
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* Full-width Panoramic Hero Section (Edge-to-Edge) */}
      <section className="relative w-full border-b border-slate-200 overflow-hidden py-14 sm:py-18 lg:py-20 text-center">
        {/* Civil Engineering Structural Backdrop Image */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="/images/civil_hero_backdrop.jpg"
            alt="Civil Infrastructure Engineering Blueprint & Structural Health Monitoring"
            className="w-full h-full object-cover object-center filter saturate-105"
          />
          {/* Engineering Blueprint Glass Wash: ensures visible bridge, rebar, lidar grid lines, while giving 100% crisp typography */}
          <div 
            className="absolute inset-0 backdrop-blur-[1px]"
            style={{
              background: "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.85) 45%, rgba(255,255,255,0.96) 100%)"
            }}
          />
          {/* Subtle blueprint grid overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#2563eb_0.75px,transparent_0.75px)] [background-size:24px_24px] opacity-15" />
          <div className="absolute top-4 right-4 sm:right-8 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 text-[10px] font-mono text-slate-600 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
            <span>SDNET2018 Infrastructure Lidar CAD Grid</span>
          </div>
        </div>

        {/* Content Layer (Centered inside max-w-5xl) */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Status Pill Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 text-xs text-slate-700 shadow-xs mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-slate-900">QuakeAssessmentNet v1.0.0</span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-blue-600 font-semibold">ACI 546R-14 &bull; ASTM C881 Standard</span>
          </div>

          {/* Main Heading */}
          <div className="space-y-4 max-w-4xl mx-auto mb-8">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.12]">
              Precision AI Structural Inspection &amp;{" "}
              <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                Civil Metrology
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-700 max-w-2xl mx-auto leading-relaxed font-medium">
              A state-of-the-art diagnostic platform coupling semi-supervised deep vision on SDNET2018 with sub-millimeter crack metrology, Monte Carlo epistemic uncertainty, 4K drone orthomosaics, and automated repair cost estimation.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 mb-10">
            <Link
              href="/inspections/new"
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/25 transition-all transform hover:-translate-y-0.5"
            >
              <Camera className="w-4 h-4" />
              <span>Start New Inspection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 border border-slate-200 font-semibold text-sm shadow-xs transition-all hover:-translate-y-0.5"
            >
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Explore Dashboard</span>
            </Link>
            <Link
              href="/analytics"
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 border border-slate-200 font-semibold text-sm shadow-xs transition-all hover:-translate-y-0.5"
            >
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>Benchmark Analytics</span>
            </Link>
          </div>

          {/* Sleek Integrated 4-Metric Engineering Deck */}
          <div className="rounded-2xl border border-slate-200/90 bg-white/90 backdrop-blur-md p-6 shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 text-center">
            <div className="space-y-1 px-3">
              <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono tracking-tight">56,092</div>
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">SDNET2018 Dataset</div>
              <span className="inline-block text-[10px] text-blue-600 font-semibold bg-blue-50/80 border border-blue-200/60 px-2 py-0.5 rounded-full">
                Zero-leakage split
              </span>
            </div>

            <div className="space-y-1 px-3 pt-4 sm:pt-0">
              <div className="text-3xl sm:text-4xl font-black text-indigo-600 font-mono tracking-tight">4 Models</div>
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Vision Architectures</div>
              <span className="inline-block text-[10px] text-indigo-600 font-semibold bg-indigo-50/80 border border-indigo-200/60 px-2 py-0.5 rounded-full">
                Semi-supervised suite
              </span>
            </div>

            <div className="space-y-1 px-3 pt-4 sm:pt-0">
              <div className="text-3xl sm:text-4xl font-black text-emerald-600 font-mono tracking-tight">&lt; 30 ms</div>
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Inference Latency</div>
              <span className="inline-block text-[10px] text-emerald-600 font-semibold bg-emerald-50/80 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                Apple Silicon MPS
              </span>
            </div>

            <div className="space-y-1 px-3 pt-4 sm:pt-0">
              <div className="text-3xl sm:text-4xl font-black text-amber-600 font-mono tracking-tight">ACI 546R</div>
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">Automated BOQ Engine</div>
              <span className="inline-block text-[10px] text-amber-600 font-semibold bg-amber-50/80 border border-amber-200/60 px-2 py-0.5 rounded-full">
                Resin &amp; CFRP costing
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Page Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Engineering Disclaimer Notice */}
        <DisclaimerBanner />

      {/* Interactive Feature Deep-Dive Showcase */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 lg:p-10 space-y-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Interactive Inspection Capabilities
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              End-to-End Civil Engineering Intelligence
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Click across the core modules to preview how raw structural imagery transforms into quantitative engineering metrics and Bill of Quantities.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("estimator")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "estimator"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>01. Repair Cost &amp; Resin BOQ</span>
          </button>

          <button
            onClick={() => setActiveTab("metrology")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "metrology"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Gauge className="w-4 h-4" />
            <span>02. Crack Metrology (ACI 224R)</span>
          </button>

          <button
            onClick={() => setActiveTab("uncertainty")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "uncertainty"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>03. Epistemic Uncertainty</span>
          </button>

          <button
            onClick={() => setActiveTab("drone")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "drone"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>04. 4K Drone Tiling &amp; GIS</span>
          </button>
        </div>

        {/* Tab Content Cards */}
        {activeTab === "estimator" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/70 border border-slate-200 rounded-2xl p-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase">
                  ACI 546R-14 Standard
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 uppercase">
                  ASTM C881 Type IV Resin
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Automated Repair Cost &amp; Resin Material Estimator
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automatically computes structural epoxy resin injection volumes ($V = L \times W \times D$ in Liters) incorporating a 30% loss/pore factor, calculates injection ports count spaced @ 200 mm intervals, fast-curing surface capping paste (kg), and CFRP composite sheet reinforcement area ($m^2$).
              </p>

              {/* Sample BOQ Preview Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 mt-3 bg-white shadow-xs">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold border-b border-slate-200">
                      <th className="py-2.5 px-3">Item</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">USD ($)</th>
                      <th className="py-2.5 px-3 text-right">INR (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 text-[11px]">
                    <tr className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-semibold text-slate-500">1.0</td>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-800">ASTM C881 Type IV Epoxy Resin</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">2.58 L</td>
                      <td className="py-2.5 px-3 text-right font-medium">$123.84</td>
                      <td className="py-2.5 px-3 text-right font-medium">₹10,278</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-semibold text-slate-500">2.0</td>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-800">High-Pressure Injection Ports</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">9 ports</td>
                      <td className="py-2.5 px-3 text-right font-medium">$40.50</td>
                      <td className="py-2.5 px-3 text-right font-medium">₹3,361</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-semibold text-slate-500">4.0</td>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-800">CFRP Fabric Wrap (ACI 440.2R)</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">0.46 m²</td>
                      <td className="py-2.5 px-3 text-right font-medium">$33.12</td>
                      <td className="py-2.5 px-3 text-right font-medium">₹2,748</td>
                    </tr>
                    <tr className="bg-amber-50/70 font-bold border-t-2 border-amber-200">
                      <td colSpan={3} className="py-2.5 px-3 font-sans uppercase text-[10px] text-amber-900">Total Rehabilitation Budget</td>
                      <td className="py-2.5 px-3 text-right text-amber-800 font-mono text-xs">$638.14</td>
                      <td className="py-2.5 px-3 text-right text-amber-800 font-mono text-xs">₹52,965</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Remediation Protocol</span>
                <div className="text-base font-bold text-slate-900 mt-1">ACI-546R-M03</div>
                <div className="text-xs text-amber-700 font-semibold mt-0.5">Structural Epoxy Grouting + CFRP Wrap</div>
                <div className="mt-3 space-y-2 text-xs text-slate-700">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Urgency Window:</span>
                    <span className="font-bold text-rose-600 font-mono">0–7 Days Critical</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Surface Capping:</span>
                    <span className="font-mono font-medium text-slate-800">0.98 kg mortar</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">NDT Verification:</span>
                    <span className="font-mono font-medium text-emerald-700">UPV Ultrasonic</span>
                  </div>
                </div>
              </div>

              <Link
                href="/inspections/new"
                className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg text-center shadow-xs transition-colors block"
              >
                Run Cost Estimator &rarr;
              </Link>
            </div>
          </div>
        )}

        {activeTab === "metrology" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/70 border border-slate-200 rounded-2xl p-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 uppercase">
                  Zhang-Suen Thinning
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 uppercase">
                  Euclidean Distance Transform
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Quantitative Crack Metrology &amp; Geometry Engine
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Applies medial axis morphological skeletonization to reduce complex crack topologies to single-pixel centerlines. Evaluates exact maximum and mean crack widths in pixels and millimeters, and fits Principal Component Analysis (PCA) to categorize structural crack orientation.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Max Crack Width</span>
                  <span className="text-xl font-black font-mono text-slate-900 mt-1 block">45.1 px</span>
                  <span className="text-[10px] text-slate-500">≈ 22.5 mm width</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Length</span>
                  <span className="text-xl font-black font-mono text-indigo-700 mt-1 block">2,620 px</span>
                  <span className="text-[10px] text-slate-500">≈ 1.31 m length</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">PCA Orientation</span>
                  <span className="text-xl font-black font-mono text-emerald-700 mt-1 block">88.5°</span>
                  <span className="text-[10px] text-slate-500">Transverse / Shear</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">ACI 224R-01 Severity</span>
                <div className="text-lg font-black text-rose-600 mt-1">Level 3 (Severe)</div>
                <p className="text-xs text-slate-600 mt-1">
                  Exceeds maximum allowable serviceability width of 0.30 mm. Immediate structural integrity review recommended.
                </p>
              </div>
              <Link
                href="/inspections"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg text-center shadow-xs transition-colors block"
              >
                Inspect Sample Metrology &rarr;
              </Link>
            </div>
          </div>
        )}

        {activeTab === "uncertainty" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/70 border border-slate-200 rounded-2xl p-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase">
                  Monte Carlo Dropout
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-300 uppercase">
                  T = 10 Stochastic Passes
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Epistemic Uncertainty &amp; Ambiguity Detection
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Prevents catastrophic overconfidence in civil safety evaluations. Maintains dropout active at inference time across $T=10$ stochastic forward passes to approximate the posterior distribution and quantify model epistemic uncertainty $\sigma^2$.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">MC Variance (σ²)</span>
                  <span className="text-lg font-black font-mono text-slate-900 mt-1 block">0.005255</span>
                  <span className="text-[10px] text-emerald-600 font-semibold">Within tolerance</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Std Dev (σ)</span>
                  <span className="text-lg font-black font-mono text-indigo-700 mt-1 block">0.0725</span>
                  <span className="text-[10px] text-slate-500">High stability</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Advisory Flag</span>
                  <span className="text-lg font-black font-mono text-emerald-700 mt-1 block">Validated</span>
                  <span className="text-[10px] text-slate-500">No human override</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">OOD Rejection</span>
                <div className="text-sm font-bold text-slate-900 mt-1">Ambiguity Guardrails</div>
                <p className="text-xs text-slate-600 mt-1">
                  Samples with $\sigma^2 &gt; 0.015$ or borderline confidence ($0.43 \le p \le 0.57$) trigger mandatory manual inspection advisories.
                </p>
              </div>
              <Link
                href="/analytics"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg text-center shadow-xs transition-colors block"
              >
                View Calibration Curve &rarr;
              </Link>
            </div>
          </div>
        )}

        {activeTab === "drone" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-slate-50/70 border border-slate-200 rounded-2xl p-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 uppercase">
                  4K / Gigapixel Drone Orthomosaic
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 uppercase">
                  GIS Leaflet Mapping
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Large-Scale Infrastructure Drone Orthomosaic Scanning
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Breaks high-resolution aerial photographs into overlapping 256 &times; 256 tiles with 50% stride (128 px). Reconstructs a seamless 2D damage density heatmap, detects hotspot clusters, and pins inspections to GPS field coordinates.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Tiling Stride</span>
                  <span className="text-lg font-black font-mono text-slate-900 mt-1 block">128 px (50%)</span>
                  <span className="text-[10px] text-slate-500">Zero border edge loss</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Damage Coverage</span>
                  <span className="text-lg font-black font-mono text-rose-600 mt-1 block">91.67%</span>
                  <span className="text-[10px] text-slate-500">11 of 12 cracked tiles</span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Hotspot Clusters</span>
                  <span className="text-lg font-black font-mono text-amber-600 mt-1 block">7 Clusters</span>
                  <span className="text-[10px] text-slate-500">High fracture density</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Field Coordinates</span>
                <div className="text-sm font-bold text-slate-900 mt-1">Automatic EXIF GPS</div>
                <p className="text-xs text-slate-600 mt-1">
                  Pinpoints bridge decks, dams, and highway pavements directly on satellite GIS mapping with color-coded severity tags.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg text-center shadow-xs transition-colors block"
              >
                Open GIS Map &rarr;
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 6 Core Architectural Pillars */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600">
            <Cpu className="w-3.5 h-3.5" /> Research Innovations
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Six Pillars of Structural Health AI
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            A scientifically rigorous framework combining rigorous dataset partitioning, semi-supervised consistency regularization, and automated rehabilitation costing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Pillar 1 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">01. Zero-Leakage Dataset Splitting</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Trained on SDNET2018 (56,092 images). Splits are grouped strictly by 230 parent structures across 54 decks, 104 pavements, and 72 walls, eliminating spatial autocorrelation leakage common in naive random splits.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <GitBranch className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">02. Semi-Supervised Learning</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Systematically evaluated under 5%, 10%, 20%, and 100% labeled budget regimes. Unlocks vast unannotated field images using Teacher EMA weight updates and confidence-thresholded pseudo-labeling.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Eye className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">03. Grad-CAM Spatial Explainability</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Gradient-weighted class activation mapping isolates spatial crack activations on ResNet-18 layer4, providing interactive opacity overlay inspection with pixel-level alignment for civil inspectors.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Gauge className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">04. Sub-Millimeter Crack Metrology</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Zhang-Suen morphological thinning and Euclidean distance transform quantify crack width distribution (max, mean), estimated length, and PCA orientation vector aligned with ACI 224R severity limits.
            </p>
          </div>

          {/* Pillar 5 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">05. Epistemic Uncertainty Filtering</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Monte Carlo dropout stochastic passes compute predictive variance $\sigma^2$ to catch out-of-distribution textures, camera blur, and lighting anomalies before they can cause safety hazards.
            </p>
          </div>

          {/* Pillar 6 */}
          <div className="bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md rounded-2xl p-6 transition-all hover:scale-[1.01] space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Calculator className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">06. Automated ACI 546R Costing &amp; BOQ</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Directly translates detected fissure geometry into epoxy injection volumes, port counts, surface capping putty, and CFRP sheet areas with full contractor Bill of Quantities in both USD and INR.
            </p>
          </div>
        </div>
      </section>

      {/* Model Zoo & Comparative Matrix */}
      <section className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
              <Activity className="w-3.5 h-3.5" /> Benchmarked Architectures
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Four Vision Research Paradigms
            </h2>
          </div>
          <Link
            href="/analytics"
            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            <span>View Full Statistical Metrics</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {models.map((m) => (
            <div
              key={m.tag}
              className={`rounded-2xl p-5 border flex flex-col justify-between ${m.color} transition-all hover:scale-[1.02] shadow-xs`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{m.tag}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {m.badge}
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mb-1.5">{m.name}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{m.desc}</p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200 space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500">Test Accuracy:</span>
                  <span className="font-bold text-slate-900">{m.accuracy}</span>
                </div>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500">F1-Score:</span>
                  <span className="font-bold text-emerald-700">{m.f1}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* End-to-End Workflow Process Timeline */}
      <section className="bg-white border border-slate-200 rounded-3xl p-8 lg:p-10 space-y-8 shadow-sm">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Zap className="w-3.5 h-3.5" /> Operational Pipeline
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-2">From Inspection Capture to Certified PDF</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            A frictionless digital workflow integrating drone tele-inspection, ML inference, and civil compliance reporting.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2.5">
            <span className="text-2xl font-black text-blue-600 font-mono">01</span>
            <h4 className="text-sm font-bold text-slate-900">Image Upload &amp; GPS Tagging</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Drag-and-drop structural concrete specimen or 4K drone orthomosaic. Extracts GPS location automatically from EXIF metadata.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-2xl font-black text-indigo-600 font-mono">02</span>
            <h4 className="text-sm font-bold text-slate-900">Neural Inference &amp; MC Uncertainty</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              ResNet-18 predicts damage classification within 30 ms. Monte Carlo dropout runs 10 passes to evaluate prediction variance.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-2xl font-black text-purple-600 font-mono">03</span>
            <h4 className="text-sm font-bold text-slate-900">Grad-CAM Heatmap &amp; Metrology</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Computes layer4 gradient activation map and medial axis skeleton to measure crack width, orientation angle, and ACI 224R severity.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-2xl font-black text-emerald-600 font-mono">04</span>
            <h4 className="text-sm font-bold text-slate-900">ACI 546R Costing &amp; Certified PDF</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generates resin volume requirements, injection port counts, and downloadable dual-page engineering PDF report with itemized BOQ.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Launch Specimen Gallery */}
      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Try Demo Inspection Specimen</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Launch immediate analysis on real earthquake and structural damage specimens from the field.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Link
            href="/inspections/new"
            className="group bg-white border border-slate-200 hover:border-red-400 hover:shadow-md rounded-2xl p-5 transition-all hover:scale-[1.01] block shadow-xs"
          >
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-bold text-rose-600 uppercase tracking-wider text-[10px]">Level 3 Critical</span>
              <span className="text-slate-400 group-hover:text-blue-600 transition-colors">&rarr;</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
              Concrete Wall Severe Shear Fracture
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              Specimen 11: 45.1 px width fissure with high epistemic confidence requiring ACI-546R epoxy grouting + CFRP wrap.
            </p>
          </Link>

          <Link
            href="/inspections/new"
            className="group bg-white border border-slate-200 hover:border-amber-400 hover:shadow-md rounded-2xl p-5 transition-all hover:scale-[1.01] block shadow-xs"
          >
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-bold text-amber-700 uppercase tracking-wider text-[10px]">Level 2 Serviceability</span>
              <span className="text-slate-400 group-hover:text-blue-600 transition-colors">&rarr;</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
              Bridge Deck Longitudinal Crack
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              Specimen 10: Horizontal surface cracking with pressure injection resin requirement and 30-day remediation schedule.
            </p>
          </Link>

          <Link
            href="/inspections/new"
            className="group bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md rounded-2xl p-5 transition-all hover:scale-[1.01] block shadow-xs"
          >
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Sound Specimen</span>
              <span className="text-slate-400 group-hover:text-blue-600 transition-colors">&rarr;</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
              Sound Concrete Surface
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              Uncracked structural concrete element with $0.00 repair cost and 99.8% uncracked model probability.
            </p>
          </Link>
        </div>
      </section>
      </div>
    </div>
  );
}
