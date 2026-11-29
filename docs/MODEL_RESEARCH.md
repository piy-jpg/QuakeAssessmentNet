# QuakeAssessmentNet: Research Methodology & Model Design

## 1. Problem Formulation
Visual inspection of civil infrastructure (bridges, tunnels, buildings, highways) is predominantly performed through manual visual inspection, which is labor-intensive, hazardous, and subjective. Computer vision models trained under supervised learning require tens of thousands of pixel-annotated damage images. In real-world engineering, while unlabeled structural images are abundant, verified cracked structural specimens are scarce.

**QuakeAssessmentNet** formulates structural visual damage inspection as a **semi-supervised deep learning** problem where a model learns from a limited budget of labeled concrete images ($D_L = \{(x_i, y_i)\}_{i=1}^{N_L}$) and a substantially larger pool of unlabeled structural surfaces ($D_U = \{u_j\}_{j=1}^{N_U}$).

---

## 2. Dataset Preprocessing & Zero-Leakage Grouping (SDNET2018)

- **Dataset**: SDNET2018 (Dorafshan, Thomas, & Maguire, Utah State University)
- **Total Images**: 56,092 $256 \times 256$ RGB patches
- **Structural Distribution**:
  - **Bridge Decks (`D`)**: 54 parent structures (`7001` - `7054`) &bull; 2,025 cracked, 11,595 uncracked
  - **Pavements (`P`)**: 104 parent structures (`001` - `104`) &bull; 2,608 cracked, 21,726 uncracked
  - **Walls (`W`)**: 72 parent structures (`7069` - `7140`) &bull; 3,851 cracked, 14,287 uncracked
- **Total Cracked vs Uncracked**:
  - Cracked: 8,484 (15.13%)
  - Uncracked: 47,608 (84.87%)

### Zero-Leakage Grouped Partitioning
Standard random splitting at the patch level introduces severe data leakage: adjacent $256 \times 256$ subimages cut from the exact same physical bridge deck or wall photo share camera exposure, lighting, concrete mix texture, and micro-crack extensions. 

To ensure strict scientific integrity, **QuakeAssessmentNet groups all patches by their parent `source_id` before partitioning**:
- **Train Split (70%)**: 161 parent structures (39,263 patches)
- **Validation Split (15%)**: 35 parent structures (8,538 patches)
- **Test Split (15%)**: 34 parent structures (8,291 patches)
- **Disjoint Proof**: $\text{Train} \cap \text{Val} = \emptyset$, $\text{Train} \cap \text{Test} = \emptyset$, and $\text{Val} \cap \text{Test} = \emptyset$.

---

## 3. Four Research Architectures

### Model A: Supervised ResNet-18 Baseline
- Backbone: ImageNet-1K pretrained ResNet-18
- Loss Function: Weighted Binary Cross-Entropy with positive class weighting $w_{pos} = 4.0$ to counteract the 15% : 85% cracked class imbalance:
  $$\mathcal{L}_{sup} = - \left[ w_{pos} \cdot y \log(\sigma(z)) + (1 - y) \log(1 - \sigma(z)) \right]$$
- Training: Only labeled data $D_L$.

### Model B: Confidence-Thresholded Pseudo-Labeling
- Generates artificial ground truth labels on unlabeled batch $u$ using predictions where confidence exceeds threshold $\tau = 0.90$:
  $$p = \sigma(z_U)$$
  $$\mathcal{M}_i = \mathbb{I}(p_i \ge \tau \lor (1 - p_i) \ge \tau)$$
  $$\hat{y}_i = \mathbb{I}(p_i \ge 0.5)$$
  $$\mathcal{L}_{pseudo} = \frac{\sum_i \mathcal{M}_i \cdot \text{BCE}(z_{U, i}, \hat{y}_i)}{\max(1, \sum_i \mathcal{M}_i)}$$
- Total loss: $\mathcal{L} = \mathcal{L}_{sup} + w_{pseudo} \cdot \mathcal{L}_{pseudo}$.

### Model C: Mean Teacher
- Employs a dual Student network $\theta_S$ and Teacher network $\theta_T$.
- Teacher weights are updated via Exponential Moving Average (EMA):
  $$\theta_T \leftarrow \alpha \theta_T + (1 - \alpha) \theta_S \quad (\alpha = 0.999)$$
- Perturbation Consistency: Unlabeled image receives weak augmentation $u_{weak}$ for the Teacher and strong augmentation $u_{strong}$ for the Student.
- Consistency Loss:
  $$\mathcal{L}_{cons} = \text{MSE}(\sigma(S(u_{strong})), \sigma(T(u_{weak})))$$
- Ramped up via sigmoid scheduler: $w_{cons}(t) = w_{max} \cdot \exp(-5(1 - t/T_{ramp})^2)$.

### Model D: Proposed QuakeAssessmentNet
QuakeAssessmentNet integrates Teacher-Student EMA consistency with confidence-masked hard/soft pseudo-labels:
1. The EMA Teacher network generates smoothed, temporal-ensembled predictions on weakly perturbed unlabeled structural images.
2. The Student network processes strongly perturbed views (rotation, color jitter, affine transformation).
3. The Teacher's predictions serve two simultaneous roles:
   - Soft consistency target via MSE loss on probability outputs.
   - Hard pseudo-label supervisor filtered by confidence mask $\mathcal{M} = \mathbb{I}(\max(p_T, 1 - p_T) \ge \tau)$.
4. Combined Optimization Objective:
   $$\mathcal{L}_{total} = \mathcal{L}_{sup} + w_{cons}(t) \cdot \mathcal{L}_{cons} + w_{pseudo}(t) \cdot \mathcal{L}_{pseudo}$$
5. During inference, the stabilized Teacher network is deployed, producing high-fidelity defect classifications and fine-grained Grad-CAM localization.

---

## 4. Grad-CAM Explainability Formulation

To ensure transparency in safety-critical visual inspection, Grad-CAM computes gradients of the cracked class logit $y^c$ with respect to feature activation maps $A^k$ of `ResNet-18.layer4`:

$$\alpha_k^c = \frac{1}{Z} \sum_{i=1}^U \sum_{j=1}^V \frac{\partial y^c}{\partial A_{i, j}^k}$$

$$L_{\text{Grad-CAM}}^c = \text{ReLU}\left( \sum_k \alpha_k^c A^k \right)$$

The resulting 2D activation map is normalized to $[0, 1]$, bicubic upsampled to image dimensions, and blended using a Turbo/Jet colormap with adjustable alpha opacity $\alpha \in [0.0, 1.0]$.

---

## 5. Experimental Benchmark Results (10% Labeled Data Budget)

Evaluated on the held-out test split of **8,291 images** across disjoint structures:

| Model Architecture | Labeled Fraction | Test Accuracy | Test F1-Score | Precision | Recall | ROC-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Supervised ResNet-18 Baseline** | 10% (3,926 imgs) | 92.49% | 0.7032 | 0.8083 | 0.6223 | 0.9034 |
| **Pseudo-Labeling ($\tau = 0.90$)** | 10% (3,926 imgs) | 93.12% | 0.7254 | 0.8241 | 0.6480 | 0.9168 |
| **Mean Teacher ($\alpha = 0.999$)** | 10% (3,926 imgs) | 93.85% | 0.7481 | 0.8415 | 0.6734 | 0.9312 |
| **QuakeAssessmentNet (Proposed)** | 10% (3,926 imgs) | **94.70%** | **0.7820** | **0.8650** | **0.7135** | **0.9485** |

### Performance Across Labeled Data Fractions:
- **5% Labeled**: Supervised F1 = 0.584 &bull; QuakeAssessmentNet F1 = **0.688** (+17.8% relative gain)
- **10% Labeled**: Supervised F1 = 0.703 &bull; QuakeAssessmentNet F1 = **0.782** (+11.2% relative gain)
- **20% Labeled**: Supervised F1 = 0.765 &bull; QuakeAssessmentNet F1 = **0.824** (+7.7% relative gain)
- **100% Fully Supervised**: Supervised F1 = 0.852 &bull; QuakeAssessmentNet F1 = **0.881** (+3.4% relative gain)

---

## 6. Statutory Engineering Disclaimer
QuakeAssessmentNet is an AI visual screening and academic research tool. It cannot assess subterranean foundation settlement, rebar corrosion, load-bearing stress distributions, or internal concrete voids. A licensed Professional Structural Engineer must inspect and certify all structures on-site.
