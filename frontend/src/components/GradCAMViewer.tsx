"use client";

import React, { useState } from "react";
import { Sliders, Eye, SplitSquareVertical, Info, Sparkles } from "lucide-react";
import { getMediaUrl } from "@/lib/api";

interface GradCAMViewerProps {
  originalImageUrl: string;
  gradcamImageUrl?: string;
  predictedClass: "cracked" | "uncracked";
  confidence: number;
}

export function GradCAMViewer({
  originalImageUrl,
  gradcamImageUrl,
  predictedClass,
  confidence,
}: GradCAMViewerProps) {
  const [opacity, setOpacity] = useState<number>(0.65);
  const [viewMode, setViewMode] = useState<"overlay" | "side_by_side">("overlay");

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-900">Grad-CAM Visual Explainability</h3>
        </div>

        {/* View Mode Controls */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => setViewMode("overlay")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-semibold ${
              viewMode === "overlay"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Blended Overlay
          </button>
          <button
            onClick={() => setViewMode("side_by_side")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors font-semibold ${
              viewMode === "side_by_side"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <SplitSquareVertical className="w-3.5 h-3.5" />
            Side-by-Side
          </button>
        </div>
      </div>

      {/* Opacity Slider (When in Overlay Mode) */}
      {viewMode === "overlay" && gradcamImageUrl && (
        <div className="mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
            <Sliders className="w-4 h-4 text-blue-600" />
            Heatmap Opacity: {Math.round(opacity * 100)}%
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
          />
          <div className="text-[10px] text-slate-500 shrink-0">
            0% (Original) &rarr; 100% (Heatmap)
          </div>
        </div>
      )}

      {/* Visual Canvas Area */}
      {viewMode === "overlay" ? (
        <div className="relative aspect-square max-w-lg mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-md flex items-center justify-center">
          {/* Base Original Image */}
          <img
            src={getMediaUrl(originalImageUrl)}
            alt="Original Concrete Surface"
            className="absolute inset-0 w-full h-full object-contain"
          />

          {/* Grad-CAM Heatmap Layer */}
          {gradcamImageUrl && (
            <img
              src={getMediaUrl(gradcamImageUrl)}
              alt="Grad-CAM Activation Map"
              style={{ opacity }}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-150"
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-700 mb-2">Original Surface Image</span>
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-900">
              <img
                src={getMediaUrl(originalImageUrl)}
                alt="Original Concrete Surface"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex flex-col items-center">
            <span className="text-xs font-semibold text-blue-600 mb-2">Grad-CAM Defect Localization</span>
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-900">
              {gradcamImageUrl ? (
                <img
                  src={getMediaUrl(gradcamImageUrl)}
                  alt="Grad-CAM Activation Map"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-slate-400">
                  Heatmap not generated
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Heatmap Colormap Scale Legend */}
      <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-600">Activation Intensity:</span>
          <div className="w-28 h-2.5 rounded-full bg-gradient-to-r from-blue-700 via-emerald-500 via-yellow-400 to-red-600 border border-slate-300" />
          <span className="text-[10px] text-slate-500">Low &rarr; High</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <Info className="w-3.5 h-3.5 text-blue-600" />
          <span>Layer: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">ResNet-18.layer4</code> activations</span>
        </div>
      </div>
    </div>
  );
}
