"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Layers,
  PlusCircle,
  Camera,
  History,
  BarChart3,
  Home,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { api, HealthResponse } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navItems = [
    { label: "Overview", href: "/", icon: Home },
    { label: "New Inspection", href: "/inspections/new", icon: PlusCircle },
    { label: "Dashboard", href: "/dashboard", icon: Layers },
    { label: "History", href: "/inspections", icon: History },
    { label: "Analytics", href: "/analytics", icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:shadow-blue-500/30 group-hover:scale-105 transition-all">
            <Activity className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white animate-pulse" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight leading-none">
                QuakeAssessment<span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Net</span>
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
                v1.0
              </span>
            </div>
            <span className="text-[10px] text-slate-500 tracking-wider uppercase font-semibold mt-0.5">
              ACI 546R &bull; Structural AI Metrology
            </span>
          </div>
        </Link>

        {/* Center Nav: Modern Segmented Pill Dock (Desktop) */}
        <nav className="hidden lg:flex items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/70 shadow-2xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/inspections"
                ? pathname === "/inspections" || (pathname.startsWith("/inspections/") && pathname !== "/inspections/new")
                : item.href === "/inspections/new"
                ? pathname === "/inspections/new"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-white text-blue-700 shadow-xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Medium-screen center nav (compact icons + text) */}
        <nav className="hidden md:flex lg:hidden items-center p-1 rounded-xl bg-slate-100/80 border border-slate-200/70 shadow-2xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/inspections"
                ? pathname === "/inspections" || (pathname.startsWith("/inspections/") && pathname !== "/inspections/new")
                : item.href === "/inspections/new"
                ? pathname === "/inspections/new"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-white text-blue-700 shadow-xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions Deck */}
        <div className="flex items-center gap-2.5">
          {/* Live AI Health Status Badge */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/80 text-[11px] font-semibold text-emerald-800 shadow-2xs cursor-default"
            title="Active Structural Health Diagnostic Pipeline"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="truncate max-w-[120px] xl:max-w-none">
              {health ? "AI Engine Ready" : "Connecting..."}
            </span>
            <span className="hidden xl:inline text-emerald-600/70 font-normal">
              &bull; &lt; 30ms
            </span>
          </div>

          {/* Quick CTA Button */}
          <Link
            href="/inspections/new"
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
              pathname === "/inspections/new"
                ? "bg-blue-700 text-white ring-2 ring-blue-400/40"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98]"
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Inspect Photo</span>
            <span className="sm:hidden">Inspect</span>
          </Link>

          {/* Mobile Menu Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-xl px-4 pt-3 pb-5 space-y-2.5 animate-in slide-in-from-top-2 duration-200">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 pt-1">
            Navigation Menu
          </div>

          {/* Primary Quick Action in Mobile */}
          <Link
            href="/inspections/new"
            className={`flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
              pathname === "/inspections/new"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-blue-50/80 hover:bg-blue-100 text-blue-700 border border-blue-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <PlusCircle className="w-4 h-4" />
              <span>Start New Inspection</span>
            </div>
            <span className="text-[10px] font-mono uppercase bg-white/50 px-2 py-0.5 rounded-full border border-blue-200/50">
              AI Metrology
            </span>
          </Link>

          {/* Grid of Other Navigation Links */}
          <div className="grid grid-cols-2 gap-1.5">
            {navItems
              .filter((item) => item.href !== "/inspections/new")
              .map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : item.href === "/inspections"
                    ? pathname === "/inspections" || (pathname.startsWith("/inspections/") && pathname !== "/inspections/new")
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-100 bg-slate-50 border border-slate-200/70"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center text-xs px-2">
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{health?.device || "Vercel Serverless Intelligence"}</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
