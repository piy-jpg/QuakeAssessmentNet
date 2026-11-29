"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Search, 
  Filter, 
  Trash2, 
  FileDown, 
  Eye, 
  AlertTriangle, 
  CheckCircle2, 
  PlusCircle, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight,
  FolderOpen
} from "lucide-react";
import { api, InspectionResponse, getMediaUrl } from "@/lib/api";

export default function InspectionsHistoryPage() {
  const [inspections, setInspections] = useState<InspectionResponse[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [structureType, setStructureType] = useState<string>("");
  const [skip, setSkip] = useState<number>(0);
  const limit = 15;

  const fetchInspections = () => {
    setLoading(true);
    api.listInspections({
      skip,
      limit,
      category: category || undefined,
      structure_type: structureType || undefined,
      search: search || undefined,
    })
      .then((data) => {
        setInspections(data.items);
        setTotal(data.total);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load inspections:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchInspections();
  }, [skip, category, structureType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSkip(0);
    fetchInspections();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this inspection record?")) {
      return;
    }
    try {
      await api.deleteInspection(id);
      fetchInspections();
    } catch (err: any) {
      alert("Failed to delete inspection: " + err.message);
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;
  const currentPage = Math.floor(skip / limit) + 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Inspection History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Historical log of structural assessments, Grad-CAM visualizations, and reports
          </p>
        </div>
        <Link
          href="/inspections/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
        >
          <PlusCircle className="w-4 h-4" /> New Inspection
        </Link>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename or Inspection ID..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white placeholder-slate-400 transition-colors"
          />
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Status Filter */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSkip(0);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
          >
            <option value="">All Outcomes</option>
            <option value="cracked">Cracked</option>
            <option value="uncracked">Uncracked / Sound</option>
          </select>

          {/* Structure Element Filter */}
          <select
            value={structureType}
            onChange={(e) => {
              setStructureType(e.target.value);
              setSkip(0);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
          >
            <option value="">All Elements</option>
            <option value="deck">Bridge Deck</option>
            <option value="pavement">Pavement</option>
            <option value="wall">Wall</option>
          </select>

          <button
            onClick={() => {
              setSearch("");
              setCategory("");
              setStructureType("");
              setSkip(0);
            }}
            className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors font-medium"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Inspections Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500">Loading inspection history...</p>
          </div>
        ) : inspections.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="text-xs text-slate-600 uppercase bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Surface Evidence</th>
                  <th className="px-5 py-3.5">Inspection ID</th>
                  <th className="px-5 py-3.5">Element</th>
                  <th className="px-5 py-3.5">Classification</th>
                  <th className="px-5 py-3.5">Confidence</th>
                  <th className="px-5 py-3.5">Model</th>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspections.map((item) => {
                  const isCracked = item.predicted_class === "cracked";
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                          <img
                            src={getMediaUrl(item.image_url)}
                            alt={item.original_filename}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        <Link href={`/inspections/${item.id}`} className="hover:text-blue-600 text-slate-800 font-semibold transition-colors">
                          {item.id.slice(0, 8)}...
                        </Link>
                        <div className="text-[10px] text-slate-500 truncate max-w-[140px]">{item.original_filename}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs capitalize text-slate-800 font-medium">
                        {item.structure_type}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isCracked
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {isCracked ? (
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          )}
                          {isCracked ? "Cracked" : "Uncracked"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-800 font-semibold">
                        {(item.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {item.model_name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1">
                        <Link
                          href={`/inspections/${item.id}`}
                          className="p-1.5 inline-block rounded-lg hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <a
                          href={api.getReportPdfUrl(item.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 inline-block rounded-lg hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 transition-colors"
                          title="Download PDF Report"
                        >
                          <FileDown className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 inline-block rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center text-slate-500 text-xs space-y-3">
            <FolderOpen className="w-10 h-10 mx-auto opacity-40 text-slate-400" />
            <p>No matching inspections found in the database.</p>
          </div>
        )}

        {/* Pagination Bar */}
        {total > limit && (
          <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <div>
              Showing {skip + 1} - {Math.min(skip + limit, total)} of {total} inspections
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={skip === 0}
                onClick={() => setSkip(Math.max(0, skip - limit))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 shadow-sm transition-colors font-medium"
              >
                <ChevronLeft className="w-3.5 h-3.5 inline mr-1" /> Previous
              </button>
              <span className="px-2 font-mono text-slate-800 font-semibold">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={skip + limit >= total}
                onClick={() => setSkip(skip + limit)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 shadow-sm transition-colors font-medium"
              >
                Next <ChevronRight className="w-3.5 h-3.5 inline ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
