"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  UploadCloud, 
  Image as ImageIcon, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu, 
  FileText, 
  Building2, 
  ArrowRight, 
  X, 
  Loader2 
} from "lucide-react";
import { api } from "@/lib/api";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function NewInspectionPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [structureType, setStructureType] = useState<string>("deck");
  const [notes, setNotes] = useState<string>("");
  const [isTiledMode, setIsTiledMode] = useState<boolean>(false);
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");
  const [gettingLocation, setGettingLocation] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setGettingLocation(false);
      },
      (err) => {
        alert("Failed to acquire GPS location: " + err.message);
        setGettingLocation(false);
      }
    );
  };

  const handleFile = (file: File) => {
    setError(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setError("Invalid file format. Please upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("File exceeds maximum allowed size (20 MB).");
      return;
    }

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const sampleSpecimens = [
    {
      name: "11_earthquake_cracked_wall_structural.jpg",
      url: "/demo_images/11_earthquake_cracked_wall_structural.jpg",
      title: "Wall Severe Shear Fracture",
      level: "Level 3 Critical",
      badgeColor: "text-rose-700 bg-rose-50 border-rose-200",
      type: "wall",
      notes: "Severe earthquake diagonal shear fracture. Full depth penetration requiring high pressure injection and CFRP wrapping.",
      lat: "37.774900",
      lng: "-122.419400",
    },
    {
      name: "01_bridge_deck_cracked.jpg",
      url: "/demo_images/01_bridge_deck_cracked.jpg",
      title: "Bridge Deck Longitudinal Crack",
      level: "Level 2 Moderate",
      badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
      type: "deck",
      notes: "Longitudinal deck fracture along primary traffic lane; sub-surface rebar corrosion potential.",
      lat: "34.052200",
      lng: "-118.243700",
    },
    {
      name: "05_pavement_slab_crack.jpg",
      url: "/demo_images/05_pavement_slab_crack.jpg",
      title: "Pavement Slab Transverse Crack",
      level: "Level 2 Serviceability",
      badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
      type: "pavement",
      notes: "Transverse thermal expansion crack on highway concrete pavement.",
      lat: "40.712800",
      lng: "-74.006000",
    },
    {
      name: "02_bridge_deck_sound.jpg",
      url: "/demo_images/02_bridge_deck_sound.jpg",
      title: "Sound Concrete Surface",
      level: "Sound Specimen",
      badgeColor: "text-emerald-700 bg-emerald-50 border-emerald-200",
      type: "deck",
      notes: "Sound uncracked bridge deck slab surface.",
      lat: "34.053500",
      lng: "-118.245000",
    },
  ];

  const handleSelectSample = async (sample: typeof sampleSpecimens[0]) => {
    setError(null);
    setPreviewUrl(sample.url);
    setStructureType(sample.type);
    setNotes(sample.notes);
    if (sample.lat) setLatitude(sample.lat);
    if (sample.lng) setLongitude(sample.lng);
    try {
      const res = await fetch(sample.url);
      const blob = await res.blob();
      const file = new File([blob], sample.name, { type: "image/jpeg" });
      setSelectedFile(file);
    } catch {
      const dummyFile = new File(["dummy"], sample.name, { type: "image/jpeg" });
      setSelectedFile(dummyFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select an image file to inspect.");
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("structure_type", structureType);
      if (notes) formData.append("notes", notes);
      if (latitude) formData.append("latitude", latitude);
      if (longitude) formData.append("longitude", longitude);

      const result = isTiledMode
        ? await api.analyzeInspectionTiled(formData)
        : await api.analyzeInspection(formData);

      router.push(`/inspections/${result.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to analyze image. Ensure backend is running.");
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          New Structural Inspection
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload concrete surface imagery for deep crack localization and Grad-CAM explainability
        </p>
      </div>

      <DisclaimerBanner />

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dropzone / Image Preview Area */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          {!previewUrl ? (
            <div className="space-y-6">
              <div
                onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 ${
                isDragging
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-300 hover:border-blue-400 bg-slate-50/70"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFile(e.target.files[0]);
                  }
                }}
              />
              <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Click to browse or drag and drop image here
                </p>
                <p className="text-xs text-slate-500">
                  Supports JPEG, PNG, WebP up to 20MB &bull; 256x256 or higher recommended
                </p>
              </div>
            </div>

            {/* Quick Sample Specimen Tray */}
            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Or Test a Pre-Calibrated Structural Specimen:
                </span>
                <span className="text-[11px] text-slate-500">1-click automated load</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {sampleSpecimens.map((sample) => (
                  <button
                    key={sample.name}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className="group flex flex-col items-start p-3 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/80 hover:bg-white transition-all text-left shadow-xs hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sample.badgeColor}`}>
                        {sample.level}
                      </span>
                      <span className="text-xs text-slate-400 group-hover:text-blue-600 transition-colors">&rarr;</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                      {sample.title}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {sample.type.toUpperCase()} &bull; {sample.name.split("_").slice(1).join(" ").replace(".jpg", "")}
                    </div>
                  </button>
                ))}
              </div>
            </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative aspect-video max-h-80 mx-auto rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Selected Preview"
                  className="max-h-80 w-full object-contain"
                />
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white transition-colors shadow-sm"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>File: <strong className="text-slate-800">{selectedFile?.name}</strong></span>
                <span>Size: <strong className="text-slate-800">{((selectedFile?.size || 0) / 1024).toFixed(1)} KB</strong></span>
              </div>
            </div>
          )}
        </div>

        {/* Inspection Parameters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            Inspection Parameters
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Structural Element Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Structural Element Category
              </label>
              <select
                value={structureType}
                onChange={(e) => setStructureType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
              >
                <option value="deck">Bridge Deck (D)</option>
                <option value="pavement">Pavement / Slab (P)</option>
                <option value="wall">Reinforced Wall (W)</option>
                <option value="unspecified">General Structural Concrete</option>
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Calibrated against SDNET2018 surface defect distribution
              </p>
            </div>

            {/* AI Vision Model */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Vision Model Pipeline
              </label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-emerald-700 flex items-center justify-between">
                <span className="font-medium">QuakeAssessmentNet (ResNet-18)</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold uppercase">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Calibrated against SDNET2018 bridge decks, walls, and pavements.
              </p>
            </div>
          </div>

          {/* Inspection Mode & Drone Tiling Switcher */}
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Inspection Scanning Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsTiledMode(false)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  !isTiledMode
                    ? "bg-blue-50/70 border-blue-500 text-slate-900 shadow-sm ring-1 ring-blue-500"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                <div className="font-semibold text-xs mb-1 text-slate-900">Standard Patch Scan (256×256)</div>
                <div className="text-[11px] text-slate-500">
                  Direct classification, Grad-CAM heatmap, and micro-crack geometry quantification.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsTiledMode(true)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  isTiledMode
                    ? "bg-blue-50/70 border-blue-500 text-slate-900 shadow-sm ring-1 ring-blue-500"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                <div className="font-semibold text-xs mb-1 text-blue-700">
                  4K Drone Orthomosaic Tiler
                </div>
                <div className="text-[11px] text-slate-500">
                  Sliding-window decomposition for high-res field photos with seamless stitched density map.
                </div>
              </button>
            </div>
          </div>

          {/* Geospatial GPS Coordinates */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Geospatial Location (WGS84 GPS)
              </label>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={gettingLocation}
                className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold transition-colors disabled:opacity-50"
              >
                {gettingLocation ? "Acquiring GPS..." : "📍 Use My Current Location"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="Latitude (e.g. 37.7749)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
              <div>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="Longitude (e.g. -122.4194)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Note: If left empty, GPS coordinates will be auto-extracted from photo EXIF metadata if present.
            </p>
          </div>

          {/* Inspector Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Inspector Field Notes (Optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. West pier bearing abutment inspection; surface scaling and apparent tensile micro-cracks..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white placeholder-slate-400"
            />
          </div>
        </div>

        {/* Submit Action */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={analyzing || !selectedFile}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={analyzing || !selectedFile}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Structural Image...
              </>
            ) : (
              <>
                Analyze Structural Image
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
