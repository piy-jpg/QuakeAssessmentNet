import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "QuakeAssessmentNet — Structural Damage Visual Inspection",
  description: "Semi-Supervised Visual Inspection of Concrete Cracks and Structural Damage using Deep Learning",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light">
      <body className="min-h-screen bg-slate-50 text-slate-900 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
        <Navbar />
        <main className="flex-1 pb-16">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4">
            <p className="font-semibold text-slate-700 mb-1">
              QuakeAssessmentNet &bull; AI Research in Semi-Supervised Structural Visual Inspection
            </p>
            <p className="text-slate-500">
              SDNET2018 Concrete Benchmark &bull; PyTorch ResNet-18 &bull; FastAPI &bull; Next.js 14
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
