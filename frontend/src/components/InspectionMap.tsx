"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, Navigation, ExternalLink, ShieldAlert, CheckCircle, Crosshair } from "lucide-react";
import { InspectionResponse, getMediaUrl } from "@/lib/api";

interface InspectionMapProps {
  inspections: InspectionResponse[];
}

export default function InspectionMap({ inspections }: InspectionMapProps) {
  const taggedInspections = inspections.filter(
    (insp) => insp.location?.latitude && insp.location?.longitude
  );

  const [selectedInspection, setSelectedInspection] = useState<InspectionResponse | null>(
    taggedInspections.length > 0 ? taggedInspections[0] : null
  );

  if (taggedInspections.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 shadow-sm">
        <Navigation className="w-12 h-12 text-slate-400 mx-auto mb-3 stroke-[1.5]" />
        <h4 className="text-lg font-semibold text-slate-900 mb-1">Geospatial GIS Map Ready</h4>
        <p className="text-sm max-w-md mx-auto text-slate-500 mb-4">
          No GPS-tagged inspections recorded yet. When uploading drone photos or adding GPS coordinates on the New Inspection page, specimens will plot dynamically here.
        </p>
      </div>
    );
  }

  // Calculate bounding box for normalization
  const lats = taggedInspections.map((i) => i.location!.latitude!);
  const lons = taggedInspections.map((i) => i.location!.longitude!);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  const latSpan = Math.max(maxLat - minLat, 0.01);
  const lonSpan = Math.max(maxLon - minLon, 0.01);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">GIS Structural Inspection Map</h3>
            <p className="text-xs text-slate-500">
              {taggedInspections.length} geospatial damage specimen{taggedInspections.length > 1 ? "s" : ""} plotted
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm" />
            <span className="text-slate-600">Level 3 Severe</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm" />
            <span className="text-slate-600">Level 2 Moderate</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
            <span className="text-slate-600">Sound / Minor</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
        {/* Interactive Map Visualizer */}
        <div className="lg:col-span-2 relative min-h-[380px] bg-slate-50 p-6 flex items-center justify-center overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200">
          {/* Subtle GIS Radar Grid Background */}
          <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-70 pointer-events-none" />

          {/* Compass Rose */}
          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur border border-slate-200 rounded-xl px-3 py-1.5 text-slate-600 text-xs font-mono flex items-center gap-2 shadow-sm">
            <Crosshair className="w-3.5 h-3.5 text-blue-600 animate-spin-slow" />
            <span>WGS84 GPS Grid</span>
          </div>

          <div className="relative w-full h-[320px] max-w-xl border border-slate-200 rounded-xl bg-white/90 backdrop-blur-sm p-4 shadow-sm">
            {taggedInspections.map((insp) => {
              const lat = insp.location!.latitude!;
              const lon = insp.location!.longitude!;

              // Normalize coordinates to [10%, 90%] of container
              const yNorm = 85 - ((lat - minLat) / latSpan) * 70;
              const xNorm = 15 + ((lon - minLon) / lonSpan) * 70;

              const isSelected = selectedInspection?.id === insp.id;
              const sev = insp.metrology?.severity_level || "none";
              const isCracked = insp.predicted_class === "cracked";

              const pinColor =
                sev === "severe"
                  ? "bg-rose-500 text-white shadow-rose-500/50 ring-rose-400"
                  : sev === "moderate"
                  ? "bg-amber-500 text-slate-900 shadow-amber-500/50 ring-amber-400"
                  : isCracked
                  ? "bg-blue-600 text-white shadow-blue-500/50 ring-blue-400"
                  : "bg-emerald-500 text-slate-900 shadow-emerald-500/50 ring-emerald-400";

              return (
                <button
                  key={insp.id}
                  onClick={() => setSelectedInspection(insp)}
                  style={{ top: `${yNorm}%`, left: `${xNorm}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200 group z-10 ${
                    isSelected ? "scale-125 z-20" : "hover:scale-115"
                  }`}
                  title={`${insp.original_filename} (${insp.predicted_class})`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-all ${pinColor} ${
                      isSelected ? "ring-4 ring-offset-2 ring-offset-white" : ""
                    }`}
                  >
                    <MapPin className="w-4 h-4 fill-current" />
                  </div>
                  <span className="absolute left-1/2 -translate-x-1/2 top-8 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                    {insp.original_filename.slice(0, 16)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Inspection Detail Panel */}
        <div className="p-6 bg-white flex flex-col justify-between">
          {selectedInspection ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    selectedInspection.predicted_class === "cracked"
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {selectedInspection.predicted_class}
                </span>
                <span className="text-xs text-slate-500">
                  {selectedInspection.confidence * 100 > 0
                    ? `${(selectedInspection.confidence * 100).toFixed(1)}% Conf`
                    : ""}
                </span>
              </div>

              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-100 border border-slate-200 mb-4">
                <img
                  src={getMediaUrl(selectedInspection.gradcam_url || selectedInspection.image_url)}
                  alt="Inspection Thumbnail"
                  className="w-full h-full object-cover"
                />
              </div>

              <h4 className="text-sm font-bold text-slate-900 mb-1 truncate" title={selectedInspection.original_filename}>
                {selectedInspection.original_filename}
              </h4>
              <p className="text-xs text-slate-500 mb-4">
                Structure: <span className="text-slate-800 capitalize font-medium">{selectedInspection.structure_type}</span>
                {selectedInspection.is_tiled && " • 4K Drone Tiled"}
              </p>

              {/* Coordinates & Metrology */}
              <div className="space-y-2 mb-6 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-500">GPS Coordinates:</span>
                  <span className="text-blue-700 font-mono font-medium">
                    {selectedInspection.location?.latitude?.toFixed(4)}°, {selectedInspection.location?.longitude?.toFixed(4)}°
                  </span>
                </div>

                {selectedInspection.metrology?.has_crack && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">ACI Severity:</span>
                      <span
                        className={`font-semibold uppercase ${
                          selectedInspection.metrology.severity_level === "severe"
                            ? "text-rose-600"
                            : selectedInspection.metrology.severity_level === "moderate"
                            ? "text-amber-600"
                            : "text-blue-600"
                        }`}
                      >
                        {selectedInspection.metrology.severity_level}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Max Width:</span>
                      <span className="text-slate-800 font-mono">{selectedInspection.metrology.max_width_px.toFixed(1)} px</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Orientation:</span>
                      <span className="text-slate-800">{selectedInspection.metrology.orientation_category}</span>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href={`/inspections/${selectedInspection.id}`}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition-colors shadow-sm"
              >
                <span>View Full Analysis & Grad-CAM</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center my-auto">Select a pin marker on the map.</p>
          )}
        </div>
      </div>
    </div>
  );
}
