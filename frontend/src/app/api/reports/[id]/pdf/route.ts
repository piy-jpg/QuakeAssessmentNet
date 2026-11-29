import { NextRequest, NextResponse } from "next/server";
import { serverlessStore } from "@/lib/serverless-engine";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const inspection = serverlessStore.getById(params.id);
  if (!inspection) {
    return new NextResponse("Inspection not found", { status: 404 });
  }

  const boqRows = inspection.repair_estimation?.bill_of_quantities
    ? inspection.repair_estimation.bill_of_quantities
        .map(
          (b) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${b.item_no}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${b.description}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: center;">${b.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${b.unit_rate_usd}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">$${b.total_usd.toFixed(2)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #0284c7;">₹${b.total_inr.toLocaleString()}</td>
      </tr>`
        )
        .join("")
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Structural Inspection Certificate - ${inspection.id}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 40px; background: #fff; line-height: 1.5; }
    .header { border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
    .badge-cracked { background: #fee2e2; color: #991b1b; }
    .badge-sound { background: #dcfce7; color: #166534; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; background: #f8fafc; }
    .card-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 8px; }
    .value { font-size: 18px; font-weight: 800; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { background: #f1f5f9; padding: 8px; text-align: left; font-size: 11px; text-transform: uppercase; color: #475569; border-bottom: 2px solid #cbd5e1; }
    .disclaimer { margin-top: 32px; padding: 14px; border: 1px solid #fde68a; border-radius: 8px; background: #fffbeb; font-size: 11px; color: #92400e; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; text-align: right;">
    <button onclick="window.print()" style="padding: 10px 20px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">
      🖨️ Print / Save as PDF
    </button>
  </div>

  <div class="header">
    <div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #0f172a;">QuakeAssessmentNet</h1>
      <p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Official Civil Inspection Report & Bill of Quantities (ACI 546R-14 / ASTM C881)</p>
      <p style="margin: 4px 0 0 0; font-size: 11px; font-family: monospace; color: #64748b;">Record ID: ${inspection.id} &bull; Date: ${new Date(inspection.created_at).toLocaleString()}</p>
    </div>
    <div style="text-align: right;">
      <span class="badge ${inspection.predicted_class === "cracked" ? "badge-cracked" : "badge-sound"}">
        ${inspection.predicted_class === "cracked" ? "Structural Defect Identified" : "Sound Concrete Surface"}
      </span>
      <div style="font-size: 12px; font-weight: bold; margin-top: 4px; color: #2563eb;">Confidence: ${(inspection.confidence * 100).toFixed(1)}%</div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">Structural Element & Defect Metrology</div>
      <div class="value">${(inspection.structure_type || "Structural Concrete").toUpperCase()}</div>
      <p style="margin: 6px 0 0 0; font-size: 12px; color: #475569;">
        ${inspection.metrology?.severity_description || "Standard surface condition."}<br/>
        Max Width: <strong>${inspection.metrology?.max_width_px || 0} px (${((inspection.metrology?.max_width_px || 0) * 0.5).toFixed(2)} mm)</strong> &bull; Length: <strong>${inspection.metrology?.length_px || 0} px (${((inspection.metrology?.length_px || 0) * 0.5).toFixed(1)} mm)</strong><br/>
        Principal Orientation: <strong>${inspection.metrology?.orientation_category || "None"} (${inspection.metrology?.orientation_angle_deg || 0}°)</strong>
      </p>
    </div>

    <div class="card">
      <div class="card-title">Remediation Protocol (ACI 546R-14)</div>
      <div class="value" style="font-size: 15px; color: #2563eb;">${inspection.repair_estimation?.method_title || "Routine Monitoring"}</div>
      <p style="margin: 6px 0 0 0; font-size: 12px; color: #475569;">
        Action Schedule: <strong>${inspection.repair_estimation?.urgency || "Normal Monitoring"}</strong><br/>
        Estimated ASTM C881 Resin: <strong>${inspection.repair_estimation?.resin_volume_liters || 0} L</strong> &bull; Ports: <strong>${inspection.repair_estimation?.ports_count || 0} units</strong><br/>
        Total Rehabilitation Budget: <strong>$${inspection.repair_estimation?.total_cost_usd?.toFixed(2) || "0.00"} USD</strong> (<strong>₹${inspection.repair_estimation?.total_cost_inr?.toLocaleString() || "0"} INR</strong>)
      </p>
    </div>
  </div>

  ${
    inspection.repair_estimation?.bill_of_quantities
      ? `
  <h3 style="font-size: 15px; font-weight: 800; margin: 24px 0 8px 0;">Itemized Bill of Quantities (BOQ) & Material Schedule</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 8%;">Item</th>
        <th style="width: 44%;">Specification / Scope of Work</th>
        <th style="width: 14%; text-align: center;">Quantity</th>
        <th style="width: 12%; text-align: right;">Unit Rate</th>
        <th style="width: 11%; text-align: right;">Total ($ USD)</th>
        <th style="width: 11%; text-align: right;">Total (₹ INR)</th>
      </tr>
    </thead>
    <tbody>
      ${boqRows}
    </tbody>
    <tfoot>
      <tr style="background: #f8fafc; font-weight: 900; font-size: 14px;">
        <td colspan="4" style="padding: 10px; text-align: right; border-top: 2px solid #cbd5e1;">Grand Total Estimated Rehabilitation Budget:</td>
        <td style="padding: 10px; text-align: right; border-top: 2px solid #cbd5e1; color: #0f172a;">$${inspection.repair_estimation.total_cost_usd.toFixed(2)}</td>
        <td style="padding: 10px; text-align: right; border-top: 2px solid #cbd5e1; color: #0284c7;">₹${inspection.repair_estimation.total_cost_inr.toLocaleString()}</td>
      </tr>
    </tfoot>
  </table>
  `
      : ""
  }

  <div class="disclaimer">
    <strong>STATUTORY ENGINEERING DISCLAIMER:</strong> QuakeAssessmentNet is an AI-powered visual diagnostic screening instrument developed for structural health research and preliminary crack localization. It does not certify structural safety, load-bearing capacity, or seismic integrity. Visual assessments must always be validated by a licensed Professional Structural Engineer through on-site physical inspection and destructive/non-destructive core testing.
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
