# Vortex-CWSR & Next-Generation Game Rendering Research

[![Author](https://img.shields.io/badge/Author-Ilija%20Veljkovic-1D4ED8?style=flat-square)](./RESEARCH.md)
[![Funded By](https://img.shields.io/badge/Funded%20By-Vortex%20Systems-18181B?style=flat-square)](./RESEARCH.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-14532D?style=flat-square)](./LICENSE)

![Vortex-CWSR Architectural Reference Render](./src/assets/images/vortex_cwsr_hero_render_1796939694706.jpg)

> **A technical research monograph and interactive rendering sandbox comparing emerging real-time graphics architectures—and introducing Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR), funded with the resources of Vortex Systems.**

---

## Visual Overview

### Comparing Classic & Emerging Paradigms
![Side-by-side comparison of triangle meshlets, Gaussian splats, path tracing, and continuous wavelet SDF surfaces](./src/assets/images/rendering_paradigms_comparison_1796939693359.jpg)
*From left to right: Wireframe Triangle Meshlets · 3D Gaussian Ellipsoids · Stochastic Path Tracing · Continuous Implicit Wavelet-SDF (Vortex-CWSR).*

### Vortex-CWSR Core Mechanisms
| Sparse Causal Wavelet Field (SCWF) | Nyquist Frequency-Gated Cone Marching |
| :---: | :---: |
| ![Sparse Causal Wavelet Brick Decomposition](./src/assets/images/vortex_cwsr_wavelet_diagram_1796939693530.jpg) | ![Nyquist Cone Marching Frequency Pruning](./src/assets/images/nyquist_cone_marching_fig_1796939694200.jpg) |
| *3D Haar + B-Spline wavelet brick hierarchy & SDF contours* | *Analytic Nyquist octave pruning along the camera frustum* |

---

## What Is Included

1. **[`RESEARCH.md`](./RESEARCH.md)** — Full English technical monograph analyzing 8 major emerging rendering paradigms (Meshlets & Visibility Buffers, GPU Work Graphs, Path Tracing + ReSTIR GI & NRC, 3D/4D Gaussian Splatting, Instant-NGP Hash Grids, Neural Texture Compression, Sparse SDF/SVDAGs, and Foveated Neural Reconstruction).
2. **Original Architecture Proposal: Vortex-CWSR** — **Vortex Causal Wavelet-SDF Rendering**, a novel hybrid frequency-domain rendering paradigm uniting Haar/B-Spline wavelet SDF compression, analytic Nyquist frequency-gated cone marching, and causal world-space temporal radiance caching.
3. **Interactive Web Sandbox (`src/`)** — A real-time browser lab allowing side-by-side interactive comparison of **Vortex-CWSR**, **Triangle Rasterization**, **3D Gaussian Splats**, and **Stochastic Path Tracing**.

---

## Read the Full Paper

-> **[Read the complete monograph in `RESEARCH.md`](./RESEARCH.md)**

---

## Run the Interactive Sandbox Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server (http://localhost:3000)
npm run dev

# 3. Run pure mathematical unit tests for Vortex-CWSR
npx --yes tsx --test src/research/cwsrMath.test.ts
```

---

## Repository Structure

```text
.
├── README.md                    # GitHub front-page overview with embedded visual figures
├── RESEARCH.md                  # Complete GitHub-ready research monograph
├── CITATION.cff                 # Academic & BibTeX citation metadata for GitHub
├── LICENSE                      # MIT License (Ilija Veljkovic / Vortex Systems)
├── src/
│   ├── assets/images/           # High-resolution architectural renders & paper figures
│   ├── research/
│   │   ├── cwsrMath.ts          # Nyquist octave gating, Haar/B-Spline SDF & temporal math
│   │   ├── cwsrMath.test.ts     # Deterministic unit tests (node:test)
│   │   └── researchData.ts      # Structured taxonomy & WGSL compute kernel sketch
│   └── components/              # Interactive Monograph, Benchmark Matrix & Live Sandbox
└── index.html
```

---

## Attribution, Funding & Credit

All conceptual authorship, architectural synthesis, and invention credit for **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)** belong exclusively to **Ilija Veljkovic**.  
This research was funded and supported using the engineering and compute resources of **Vortex Systems**.
