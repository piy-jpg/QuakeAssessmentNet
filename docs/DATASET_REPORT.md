# SDNET2018 Dataset Research & Split Report
**Project: QuakeAssessmentNet**  
**Dataset**: Structural Defects Network 2018 (SDNET2018)  
**Authors**: Dorafshan, Thomas, & Maguire (Utah State University)

---

## 1. Dataset Overview & Class Distribution

- **Total Images**: 56,092 images
- **Resolution**: 256 x 256 pixels
- **Color Format**: 3-channel RGB (JPEG)
- **Cracked Images**: 8,484 (15.13%)
- **Uncracked Images**: 47,608 (84.87%)
- **Imbalance Ratio**: 1 : 5.61 (addressed via weighted BCE loss in training)

### Structural Element Breakdown

| Surface Category | Total Images | Cracked Images | Uncracked Images | Crack Rate (%) | Parent Structures |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bridge Decks (`D`)** | 13,620 | 2,025 | 11,595 | 14.87% | 54 structures (`7001` - `7054`) |
| **Pavements (`P`)** | 24,334 | 2,608 | 21,726 | 10.72% | 104 structures (`001` - `104`) |
| **Walls (`W`)** | 18,138 | 3,851 | 14,287 | 21.23% | 72 structures (`7069` - `7140`) |
| **Total** | **56,092** | **8,484** | **47,608** | **15.13%** | **230 structures** |

---

## 2. Zero-Leakage Grouped Partitioning Methodology

To prevent spatial data leakage across patches extracted from the same parent structure, splits were grouped by `source_id`:
- **Train Set**: 39,263 patches (70.0%) across ~70% of structures.
- **Validation Set**: 8,538 patches (15.2%) across ~15% of structures.
- **Test Set**: 8,291 patches (14.8%) across ~15% of structures.

### Semi-Supervised Labeled Subsets (Training Pool)

| Labeled Fraction | Labeled Patches | Unlabeled Patches | Labeled Crack Count | Labeled Uncrack Count |
| :--- | :--- | :--- | :--- | :--- |
| **5%** | 1,963 | 37,300 | 300 | 1,663 |
| **10%** | 3,926 | 35,337 | 601 | 3,325 |
| **20%** | 7,853 | 31,410 | 1,202 | 6,651 |
| **100%** | 39,263 | 0 | 6,009 | 33,254 |

---
## 3. Data Integrity & Verification
- All 56,092 JPEG images were verified with valid SOI/SOF headers.
- Disjoint set verification confirms $\text{Train} \cap \text{Val} = \emptyset$, $\text{Train} \cap \text{Test} = \emptyset$, and $\text{Val} \cap \text{Test} = \emptyset$.
