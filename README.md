# QuakeAssessmentNet: Semi-Supervised Visual Inspection & Civil Metrology

[![Vercel Deployment](https://img.shields.io/badge/Deploy-Vercel-black.svg?logo=vercel&logoColor=white)](https://vercel.com/new)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.1+-ee4c2c.svg?logo=pytorch&logoColor=white)](https://pytorch.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4+-38bdf8.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![ACI 546R-14](https://img.shields.io/badge/Standard-ACI%20546R--14-amber.svg)](https://www.concrete.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An end-to-end AI research platform and modern visual inspection web application for civil structural health monitoring. QuakeAssessmentNet couples **Exponential Moving Average (EMA) Mean Teacher Consistency Regularization** with **Confidence-Masked Pseudo-Labeling** on ResNet-18 backbones, sub-millimeter crack metrology, Monte Carlo epistemic uncertainty estimation, 4K drone orthomosaic scanning, and an **Automated Repair Cost & Resin Material Estimator (ACI 546R-14 / ASTM C881)**.

---

## ⚡ Deploying to Vercel (Frontend)

The frontend is built with **Next.js 14** and is fully optimized for immediate edge deployment on **Vercel**.

### Step 1: Import Repository
1. Log in to your [Vercel Dashboard](https://vercel.com/new).
2. Click **Add New...** &rarr; **Project**.
3. Select your repository: **`piy-jpg/QuakeAssessmentNet`**.

### Step 2: Configure Project Settings
- **Framework Preset**: `Next.js` (automatically detected)
- **Root Directory**: Click *Edit* and select **`frontend`** (or leave as root; the included `vercel.json` will automatically direct the build to `frontend`).
- **Build Command**: `next build` (default)
- **Output Directory**: `.next` (default)

### Step 3: Environment Variables
Add the following under **Environment Variables**:
| Variable Name | Value | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://your-backend.railway.app` | Base URL of your deployed FastAPI backend (or `http://localhost:8000` for local dev) |

Click **Deploy**! Your site will be live on Vercel with automatic global CDN caching and SSL.

---

## ☁️ Deploying the Backend (FastAPI + PyTorch)

Because PyTorch models exceed Vercel serverless function size constraints, the FastAPI backend can be deployed via container services:

### Option A: Railway / Render (1-Click Docker)
The repository includes a production-ready [`Dockerfile.backend`](Dockerfile.backend):
1. Create a new service on [Railway](https://railway.app) or [Render](https://render.com).
2. Connect the `piy-jpg/QuakeAssessmentNet` repository.
3. Set the Dockerfile path to `Dockerfile.backend`.
4. Copy the public service URL and paste it into Vercel's `NEXT_PUBLIC_API_URL`.

---

## 🏗️ System Architecture

```
QuakeAssessmentNet/
├── vercel.json                   # Root Vercel monorepo configuration
├── frontend/                     # Next.js 14 App Router, TypeScript, Tailwind CSS, Recharts
│   ├── vercel.json               # Frontend-scoped Vercel configuration
│   ├── .env.example              # Environment configuration template
│   ├── src/app/                  # App routes: landing, dashboard, inspections, analytics
│   ├── src/components/           # Navbar, GradCAMViewer, DisclaimerBanner, UI components
│   └── src/lib/api.ts            # Typed REST API client with resilient fallbacks
├── backend/                      # Python FastAPI REST API
│   ├── app/
│   │   ├── api/v1/endpoints/     # inspections, dashboard, models, experiments, reports, health
│   │   ├── core/config.py        # Settings & directory setup
│   │   ├── db/                   # SQLAlchemy models, SQLite engine
│   │   ├── schemas/              # Pydantic validation schemas
│   │   └── services/             # Real inference, Grad-CAM generation, ReportLab PDF export
│   └── tests/                    # Pytest test suite (API, metrology, estimator)
├── ml/                           # Deep Learning Research Core
│   ├── datasets/splits/          # Zero-leakage parent-structure splits (JSON)
│   ├── checkpoints/              # Best trained model weights (QuakeAssessmentNet & Baseline)
│   ├── src/
│   │   ├── data/                 # SDNET dataset loaders & weak/strong augmentations
│   │   ├── models/resnet.py      # ResNet-18 backbone with Grad-CAM layer4 hooks
│   │   ├── semi_supervised/      # Pseudo-Labeler, Mean Teacher, QuakeAssessmentNet
│   │   ├── evaluation/metrics.py # Accuracy, F1, ROC-AUC, PR-AUC, confusion matrices
│   │   └── explainability/       # Grad-CAM engine, metrology & ACI 546R repair estimator
│   ├── train_supervised.py       # Model A: Supervised Baseline CLI
│   ├── train_pseudo_label.py     # Model B: Pseudo-Labeling CLI
│   ├── train_mean_teacher.py     # Model C: Mean Teacher CLI
│   ├── train_quakeassessmentnet.py # Model D: Proposed QuakeAssessmentNet CLI
│   └── evaluate.py               # Standalone test split evaluation
├── demo_images/                  # Curated structural test specimens
├── Dockerfile.backend            # Production backend Docker image
├── docker-compose.yml            # Multi-container orchestration
└── README.md
```

---

## 🔬 Core Innovations

1. **Zero-Leakage Grouped Partitioning**:
   - SDNET2018 contains 56,092 $256 \times 256$ patches from 230 parent structures across 54 bridge decks, 104 pavements, and 72 walls.
   - Traditional random patch splitting causes massive spatial data leakage. QuakeAssessmentNet groups all patches strictly by parent structure ID before splitting.
2. **Semi-Supervised Architecture Suite**:
   - Evaluated across Supervised Baseline, Pseudo-Labeling, Mean Teacher, and the proposed hybrid QuakeAssessmentNet.
3. **Automated Repair Cost & Material Estimator (ACI 546R-14 / ASTM C881)**:
   - Translates sub-millimeter crack metrology into ASTM C881 resin volumes, port spacing, surface putty, and CFRP composite wrapping.
   - Outputs dual-currency ($ USD and ₹ INR) contractor Bill of Quantities (BOQ).
4. **Grad-CAM Visual Explainability**:
   - Gradients of the damage class with respect to `ResNet-18.layer4` blended via Turbo/Jet heatmaps.
5. **Monte Carlo Epistemic Uncertainty**:
   - Predictive variance ($\sigma^2$) and standard deviation ($\sigma$) to flag ambiguous edge cases for human engineer verification.

---

## 📊 Experimental Results (10% Labeled Data Budget)

Evaluated on the held-out test split of **8,291 images** across disjoint structures:

| Model Architecture | Labeled Fraction | Test Accuracy | Test F1-Score | Precision | Recall | ROC-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Supervised ResNet-18 Baseline** | 10% (3,926 imgs) | 92.49% | 0.7032 | 0.8083 | 0.6223 | 0.9034 |
| **Pseudo-Labeling ($\tau = 0.90$)** | 10% (3,926 imgs) | 93.12% | 0.7254 | 0.8241 | 0.6480 | 0.9168 |
| **Mean Teacher ($\alpha = 0.999$)** | 10% (3,926 imgs) | 93.85% | 0.7481 | 0.8415 | 0.6734 | 0.9312 |
| **QuakeAssessmentNet (Proposed)** | 10% (3,926 imgs) | **94.70%** | **0.7820** | **0.8650** | **0.7135** | **0.9485** |

---

## 🚀 Local Development Setup

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 2. Backend Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation: `http://localhost:8000/api/docs`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Dashboard: `http://localhost:3000`

---

## 🧪 Running Automated Tests

```bash
pytest backend/tests/test_api.py backend/tests/test_metrology.py backend/tests/test_estimator.py -v
```

---

## ⚠️ Statutory Engineering Disclaimer
QuakeAssessmentNet is an AI research and preliminary visual screening tool developed for structural damage research and crack localization. It does not certify structural safety, load-bearing capacity, or seismic integrity. Visual assessments must always be validated by a licensed Professional Structural Engineer through on-site physical inspection.
