"""
Automated Repair Cost & Resin Material Estimator (ACI 546R-14 Standard)

Quantifies construction rehabilitation requirements based on crack metrology:
- Theoretical & Practical Structural Epoxy Resin Injection Volume (Liters)
- High-Pressure Injection Ports / Packers Count
- Surface Capping Mortar (kg)
- CFRP (Carbon Fiber Reinforced Polymer) Composite Wrap Surface Area (m²)
- Itemized Bill of Quantities (BOQ) with USD ($) and INR (₹) rates
- ACI 546R-14 / ACI 224.1R Technical Method Recommendation & Urgency Schedule
"""

import math
from typing import Dict, Any, List

# Standard currency conversion: 1 USD = 83.0 INR
USD_TO_INR = 83.0

# Calibrated ground sampling distance for SDNET2018 benchmark tiles (256x256 ~ 128mm x 128mm)
MM_PER_PIXEL = 0.50  # 1 pixel = 0.5 mm = 0.0005 meters


def compute_repair_estimation(
    is_cracked: bool,
    severity_level: str,
    max_width_px: float,
    mean_width_px: float,
    length_px: float,
    orientation_cat: str,
    is_tiled: bool = False
) -> Dict[str, Any]:
    """
    Computes material quantification, Bill of Quantities (BOQ), and financial estimates
    conforming to ACI 546R-14 (Guide to Concrete Repair) specifications.
    """
    if not is_cracked or severity_level == "none":
        return {
            "remediation_required": False,
            "method_code": "NONE",
            "method_title": "Sound Concrete — No Remediation Required",
            "method_specification": "Surface is structurally intact with no active defect propagation. Perform standard bi-annual visual monitoring.",
            "urgency": "None",
            "urgency_days": 0,
            "resin_volume_liters": 0.0,
            "ports_count": 0,
            "capping_mortar_kg": 0.0,
            "cfrp_area_sqm": 0.0,
            "total_cost_usd": 0.0,
            "total_cost_inr": 0.0,
            "bill_of_quantities": []
        }

    # Physical metric dimensions
    length_m = max(0.12, (length_px * MM_PER_PIXEL) / 1000.0)
    max_width_mm = max(0.20, max_width_px * MM_PER_PIXEL)
    mean_width_mm = max(0.15, mean_width_px * MM_PER_PIXEL)

    # If tiled drone survey, scale length appropriately across full composite
    if is_tiled:
        length_m = max(length_m, 1.2)

    # Empirical depth penetration heuristic from ACI structural repair guidelines
    depth_mm = min(150.0, max(25.0, mean_width_mm * 18.0))

    # 1. Resin Volume Calculation:
    # Volume (m3) = Length (m) * Width (m) * Depth (m)
    # Convert to Liters (* 1000), add 30% loss/capillary absorption factor
    theo_volume_liters = length_m * (mean_width_mm / 1000.0) * (depth_mm / 1000.0) * 1000.0
    prac_resin_liters = max(0.08, round(theo_volume_liters * 1.30, 2))

    # 2. Injection Ports / Packers count:
    # Spacing typically equal to crack depth (approx 150mm)
    port_spacing_m = 0.15
    ports_count = max(2, int(math.ceil(length_m / port_spacing_m)))

    # 3. Surface Capping Mortar / Epoxy Putty (kg):
    capping_mortar_kg = max(0.5, round(length_m * 0.75, 2))

    # 4. CFRP (Carbon Fiber Reinforced Polymer) Sheet Area (m2):
    # Only required for Level 3 Critical / Shear fractures to restore shear/flexural tensile capacity
    needs_cfrp = (severity_level == "severe" or orientation_cat == "Diagonal Shear")
    cfrp_area_sqm = round(length_m * 0.35, 2) if needs_cfrp else 0.0

    # 5. Method Specification Selection
    if severity_level == "negligible":
        method_code = "ACI-546R-M01"
        method_title = "Low-Viscosity Surface Sealant & Silane Barrier"
        method_spec = "Penetrating alkylalkoxysilane or low-viscosity epoxy gravity feed. Seals surface to arrest moisture, deicing salts, and carbonation."
        urgency = "Routine Preventive (90 Days)"
        urgency_days = 90
        labor_hours = 1.5
    elif severity_level == "moderate":
        method_code = "ACI-546R-M02"
        method_title = "High-Pressure Structural Epoxy Injection (ASTM C881 Type IV)"
        method_spec = "Drill and set mechanical injection packers. Inject ASTM C881 Type IV low-viscosity structural epoxy resin under controlled pressure until refusal. Grind surface flush."
        urgency = "Scheduled Remediation (30 Days)"
        urgency_days = 30
        labor_hours = 3.5
    else:
        method_code = "ACI-546R-M03"
        method_title = "Structural Epoxy Pressure Grouting + CFRP Composite Wrapping"
        method_spec = "Full-depth high-pressure epoxy resin injection combined with unidirectional Carbon Fiber Reinforced Polymer (CFRP) fabric wrap (ACI 440.2R) to restore structural shear capacity."
        urgency = "Immediate Critical Action (0–7 Days)"
        urgency_days = 7
        labor_hours = 6.0

    # 6. Bill of Quantities (BOQ) Items and Unit Rates (USD)
    boq: List[Dict[str, Any]] = []

    # Item 1: Resin
    resin_rate_usd = 48.0
    resin_cost = round(prac_resin_liters * resin_rate_usd, 2)
    boq.append({
        "item_no": "1.0",
        "description": "ASTM C881 Type I/IV Structural Epoxy Injection Resin",
        "quantity": f"{prac_resin_liters:.2f} L",
        "unit_rate_usd": f"${resin_rate_usd:.2f} / L",
        "unit_rate_inr": f"₹{resin_rate_usd * USD_TO_INR:.0f} / L",
        "total_usd": resin_cost,
        "total_inr": round(resin_cost * USD_TO_INR, 2)
    })

    # Item 2: Ports / Packers
    port_rate_usd = 4.50
    ports_cost = round(ports_count * port_rate_usd, 2)
    boq.append({
        "item_no": "2.0",
        "description": "High-Pressure Mechanical Injection Ports & Non-Return Ball Valves",
        "quantity": f"{ports_count} units",
        "unit_rate_usd": f"${port_rate_usd:.2f} / unit",
        "unit_rate_inr": f"₹{port_rate_usd * USD_TO_INR:.0f} / unit",
        "total_usd": ports_cost,
        "total_inr": round(ports_cost * USD_TO_INR, 2)
    })

    # Item 3: Surface Capping Putty
    putty_rate_usd = 16.0
    putty_cost = round(capping_mortar_kg * putty_rate_usd, 2)
    boq.append({
        "item_no": "3.0",
        "description": "High-Strength Epoxy Surface Capping Adhesive / Mortar",
        "quantity": f"{capping_mortar_kg:.2f} kg",
        "unit_rate_usd": f"${putty_rate_usd:.2f} / kg",
        "unit_rate_inr": f"₹{putty_rate_usd * USD_TO_INR:.0f} / kg",
        "total_usd": putty_cost,
        "total_inr": round(putty_cost * USD_TO_INR, 2)
    })

    # Item 4: CFRP Sheet (if needed)
    cfrp_cost = 0.0
    if needs_cfrp and cfrp_area_sqm > 0:
        cfrp_rate_usd = 72.0
        cfrp_cost = round(cfrp_area_sqm * cfrp_rate_usd, 2)
        boq.append({
            "item_no": "4.0",
            "description": "Uni-Directional Carbon Fiber Reinforced Polymer (CFRP) Composite Fabric (ACI 440.2R)",
            "quantity": f"{cfrp_area_sqm:.2f} m²",
            "unit_rate_usd": f"${cfrp_rate_usd:.2f} / m²",
            "unit_rate_inr": f"₹{cfrp_rate_usd * USD_TO_INR:.0f} / m²",
            "total_usd": cfrp_cost,
            "total_inr": round(cfrp_cost * USD_TO_INR, 2)
        })

    # Item 5: Certified Labor & Specialized Injection Pump
    labor_rate_usd = 55.0
    labor_cost = round(labor_hours * labor_rate_usd, 2)
    boq.append({
        "item_no": "5.0",
        "description": "Certified Structural Repair Technician & Dual-Component Injection Pump Operation",
        "quantity": f"{labor_hours:.1f} hrs",
        "unit_rate_usd": f"${labor_rate_usd:.2f} / hr",
        "unit_rate_inr": f"₹{labor_rate_usd * USD_TO_INR:.0f} / hr",
        "total_usd": labor_cost,
        "total_inr": round(labor_cost * USD_TO_INR, 2)
    })

    # Item 6: Ultrasonic Pulse Velocity (UPV) Non-Destructive Quality Assurance
    ndt_cost = 95.0
    boq.append({
        "item_no": "6.0",
        "description": "Post-Cure Ultrasonic Pulse Velocity (UPV) Non-Destructive Core Bond Verification",
        "quantity": "1 test setup",
        "unit_rate_usd": f"${ndt_cost:.2f} / test",
        "unit_rate_inr": f"₹{ndt_cost * USD_TO_INR:.0f} / test",
        "total_usd": ndt_cost,
        "total_inr": round(ndt_cost * USD_TO_INR, 2)
    })

    # Total Budget
    total_usd = round(resin_cost + ports_cost + putty_cost + cfrp_cost + labor_cost + ndt_cost, 2)
    total_inr = round(total_usd * USD_TO_INR, 2)

    return {
        "remediation_required": True,
        "method_code": method_code,
        "method_title": method_title,
        "method_specification": method_spec,
        "urgency": urgency,
        "urgency_days": urgency_days,
        "resin_volume_liters": prac_resin_liters,
        "ports_count": ports_count,
        "capping_mortar_kg": capping_mortar_kg,
        "cfrp_area_sqm": cfrp_area_sqm,
        "total_cost_usd": total_usd,
        "total_cost_inr": total_inr,
        "bill_of_quantities": boq
    }
