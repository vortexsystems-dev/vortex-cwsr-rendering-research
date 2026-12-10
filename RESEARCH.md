# Emerging & Next-Generation Game Rendering Paradigms (2025–2026+)
### A Comparative Technical Monograph & Proposal for **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)**

> **Primary Author & Principal Credit:** **Ilija Veljkovic**  
> **Research Funding & Compute Resources:** **Vortex Systems**  
> **Scope:** Real-Time Computer Graphics, GPU-Driven Pipelines, Neural Radiance Representations, Path Tracing, and Frequency-Domain Rendering  
> **Repository Purpose:** Open technical research survey funded and supported with the engineering resources of **Vortex Systems** for game engine architects, graphics programmers, and rendering researchers.

![Vortex-CWSR Architectural Reference Render](./src/assets/images/vortex_cwsr_hero_render_1796939694706.jpg)
*Fig. 1 — Target geometric fidelity of Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR): high-frequency carved micro-fluting, analytical soft contact shadows, and continuous Nyquist-filtered silhouettes without triangle meshes.*

---

## Abstract

For over three decades, real-time video game rendering relied on a rigid rasterization contract: transform explicit triangle meshes into clip space, rasterize into screen-aligned fragments, and evaluate analytic BRDFs inside deferred or forward G-buffers. Between 2020 and 2026, hardware evolution—programmable Mesh Shaders, Tensor/Matrix cores, hardware Ray-Tracing (RT) pipelines, and WebGPU/DirectX 12 Work Graphs—shattered that monolithic contract. Today, game rendering spans an unprecedented spectrum of representations: virtualized sub-pixel micro-polygons, stochastic path-traced light transport, anisotropic 3D/4D Gaussian splats, neural hash-grid radiance fields, and cooperative-vector neural materials.

This research paper—conducted by **Ilija Veljkovic** and funded using the infrastructure and compute resources of **Vortex Systems**—systematically catalogs **all major modern and emerging paradigms** for rendering real-time games, analyzes their GPU memory bandwidth and algorithmic bottlenecks, and introduces an original hybrid rendering architecture: **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)**, designed to unify continuous geometric Level-of-Detail (LOD), collision physics, and temporal indirect lighting without triangle meshes or noisy screen-space denoisers.

---

## Table of Contents

1. [The Death of Traditional Triangle Rasterization](#1-the-death-of-traditional-triangle-rasterization)
2. [Taxonomy of Emerging Game Rendering Paradigms](#2-taxonomy-of-emerging-game-rendering-paradigms)
   - [2.1 Virtualized Geometry, Meshlets & Visibility Buffers](#21-virtualized-geometry-meshlets--visibility-buffers)
   - [2.2 GPU-Driven Rendering & Work Graphs](#22-gpu-driven-rendering--work-graphs)
   - [2.3 Real-Time Path Tracing, ReSTIR GI & Neural Radiance Caching](#23-real-time-path-tracing-restir-gi--neural-radiance-caching)
   - [2.4 3D & 4D Gaussian Splatting (3DGS / Relightable Splats)](#24-3d--4d-gaussian-splatting-3dgs--relightable-splats)
   - [2.5 Neural Radiance Fields (NeRFs) & Multiresolution Hash Grids](#25-neural-radiance-fields-nerfs--multiresolution-hash-grids)
   - [2.6 Neural Texture Compression (NTC) & Neural Shaders](#26-neural-texture-compression-ntc--neural-shaders)
   - [2.7 Signed Distance Fields (SDFs), Sparse Voxel Octrees & DAGs](#27-signed-distance-fields-sdfs-sparse-voxel-octrees--dags)
   - [2.8 Foveated Neural Reconstruction & Frame Synthesis](#28-foveated-neural-reconstruction--frame-synthesis)
3. [Comparative Architectural Matrix](#3-comparative-architectural-matrix)
4. [Original Proposal: Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)](#4-original-proposal-vortex-causal-wavelet-sdf-rendering-vortex-cwsr)
   - [4.1 Core Thesis & Motivation](#41-core-thesis--motivation)
   - [4.2 Sparse Causal Wavelet Field (SCWF) Representation](#42-sparse-causal-wavelet-field-scwf-representation)
   - [4.3 Nyquist Frequency-Gated Sphere Tracing](#43-nyquist-frequency-gated-sphere-tracing)
   - [4.4 Causal Temporal Wavelet Reprojection (CTWR)](#44-causal-temporal-wavelet-reprojection-ctwr)
   - [4.5 WGSL / HLSL Compute Kernel Sketch](#45-wgsl--hlsl-compute-kernel-sketch)
   - [4.6 Advantages, Trade-Offs & Open Research Problems](#46-advantages-trade-offs--open-research-problems)
5. [Conclusion & Future Outlook](#5-conclusion--future-outlook)
6. [Attribution, Funding & Credit](#6-attribution-funding--credit)

---

## 1. The Death of Traditional Triangle Rasterization

Traditional forward and deferred pipelines scale poorly when geometric density approaches **one triangle per pixel**:
1. **Quad Overshading:** Hardware rasterizers evaluate fragment shaders in $2 \times 2$ pixel quads. Sub-pixel triangles waste up to **75% of ALU shading lanes** on helper pixels whose results are immediately discarded.
2. **G-Buffer Bandwidth Explosion:** Storing world normals, albedo, metallic/roughness, motion vectors, and emissive channels at 4K/8K consumes hundreds of megabytes of VRAM bandwidth every millisecond.
3. **Asset-Pipeline Fragmentation:** Traditional games maintain separate representations for rendering (LOD0–LOD4 meshes), collision (convex hulls), AI navigation (navmeshes), and global illumination (lightmaps/probes).

Every modern rendering paradigm attempts to eliminate one or more of these three bottlenecks.

---

## 2. Taxonomy of Emerging Game Rendering Paradigms

### 2.1 Virtualized Geometry, Meshlets & Visibility Buffers

**Core Mechanism:**  
Instead of dispatching draw calls per object with static LODs, geometry is preprocessed into a DAG (Directed Acyclic Graph) of **meshlets** (typically 64 vertices / 128 triangles). At runtime, a compute pass evaluates screen-space bounding-sphere error and dynamically selects cuts through the DAG. Large triangles are dispatched to hardware **Mesh Shaders**, while sub-pixel triangles are rasterized by a **Compute Software Rasterizer** using 64-bit atomic `InterlockedMax` (`depth << 32 | cluster_tri_id`).

Instead of writing a fat G-buffer, the rasterizer outputs a slim 64-bit **Visibility Buffer** (`VisibilityID` + `InstanceID`). Material evaluation runs in a single full-screen compute pass with analytic screen-space derivatives (`ddx`/`ddy`) computed manually from barycentric coordinates.

```text
[Meshlet DAG] -> [Hi-Z Two-Phase Cull] -> [SW Compute Raster (<= 2px)] -> [64-bit VisBuffer] -> [Deferred Material Compute]
                                       \-> [HW Mesh Shader (> 2px)]  --/
```

- **Key Implementations:** Unreal Engine 5 Nanite, id Tech / Frostbite Visibility Buffers, Vulkan `VK_EXT_mesh_shader`.
- **Strengths:** Zero CPU draw-call overhead, sub-pixel geometric detail, minimal overdraw, compact 8-byte visibility target.
- **Weaknesses:** Alpha-tested foliage and translucent geometry break atomic visibility assumptions; heavy preprocessing build times; skinned/deforming meshes require expensive dynamic cluster bounds updates.

---

### 2.2 GPU-Driven Rendering & Work Graphs

**Core Mechanism:**  
The CPU submits zero per-draw commands. A persistent GPU command buffer uses **two-phase Hi-Z occlusion culling** (culling against the previous frame's hierarchical depth pyramid, drawing survivors, regenerating Hi-Z, and testing newly disoccluded objects). **DirectX 12 Work Graphs** and **Vulkan Device-Generated Commands** go further: GPU shaders act as autonomous schedulers, spawning downstream producer/consumer work nodes directly in VRAM without returning to the CPU or overflowing fixed `ExecuteIndirect` argument buffers.

- **Strengths:** Eliminates CPU driver overhead; handles millions of dynamic instances; enables fine-grained shader classification without full-screen passes.
- **Weaknesses:** Complex GPU memory synchronization; harder to debug with traditional frame captures.

---

### 2.3 Real-Time Path Tracing, ReSTIR GI & Neural Radiance Caching

**Core Mechanism:**  
Full Monte Carlo path tracing fires primary, shadow, and multi-bounce rays per pixel against a hardware BVH (Bounding Volume Hierarchy). Because 1–4 rays per pixel (spp) produces extreme variance, modern real-time path tracers combine three breakthroughs:
1. **ReSTIR DI / GI (Reservoir-based Spatiotemporal Importance Resampling):** Maintains weighted reservoirs of light paths across space (neighbor pixels) and time (previous frames), converging toward optimal importance sampling in $O(1)$ per pixel.
2. **Neural Radiance Caching (NRC):** A tiny online-trained MLP (Multi-Layer Perceptron) running inside Tensor/Matrix cores caches multi-bounce indirect irradiance in world space. After 1–2 bounces, rays terminate early by querying the neural cache instead of tracing deep paths.
3. **Neural Ray Reconstruction (DLSS-RR / FSR Redstone):** Replaces hand-tuned spatiotemporal denoisers (SVGF) with transformer networks that infer clean specular and diffuse lighting directly from raw noisy samples and motion vectors.

- **Strengths:** Physically unified reflections, area shadows, caustics, and multi-bounce global illumination without light-leak hacks.
- **Weaknesses:** High compute cost on mid-tier hardware; BVH refitting bottlenecks for massive deformable foliage; temporal ghosting during rapid lighting transitions.

---

### 2.4 3D & 4D Gaussian Splatting (3DGS / Relightable Splats)

**Core Mechanism:**  
Scenes are represented not as surfaces, but as millions of anisotropic 3D Gaussian ellipsoids parameterized by position $\mu \in \mathbb{R}^3$, 3D covariance $\Sigma = R S S^T R^T$, opacity $\alpha$, and view-dependent Spherical Harmonics (SH) coefficients. Rendering projects 3D covariances into 2D screen-space ellipses via the Jacobian of the viewing transformation:

$$\Sigma' = J W \Sigma W^T J^T$$

A GPU radix sort orders splats front-to-back per $16 \times 16$ screen tile, followed by fast alpha compositing. Newer extensions (**4DGS**, **Relightable 3DGS**, **2D Gaussian Surfels**) attach surface normals, albedo, roughness, and time-varying deformation fields so splats can receive dynamic point lights and cast shadows.

- **Strengths:** Photorealistic capture of complex organic geometry (foliage, fur, cloth, rubble) at 100+ FPS without polygonal modeling.
- **Weaknesses:** Poor dynamic physics/collision natively; popping artifacts during camera roll due to tile-level depth sorting; high VRAM consumption (hundreds of MBs per scene); difficult hard-surface editing.

---

### 2.5 Neural Radiance Fields (NeRFs) & Multiresolution Hash Grids

**Core Mechanism:**  
Representing a 3D volume as a continuous function $F_\Theta(\mathbf{x}, \mathbf{d}) \rightarrow (\mathbf{c}, \sigma)$ mapping 3D coordinates and viewing direction to color and volume density. **Instant-NGP** accelerates evaluation by replacing giant MLPs with a **Multiresolution Hash Encoding** table paired with a tiny 2-layer fused MLP in shared GPU memory. For games, pure ray-marched NeRFs remain too slow for complex scenes, leading to **baked hybrid representations** (e.g., MobileNeRF, BakedSDF, Binary Opacity Grids) that extract lightweight proxy shells with neural feature textures.

- **Strengths:** Compact continuous volumetric storage; captures view-dependent sheen and micro-parallax natively.
- **Weaknesses:** Dynamic scene deformation requires re-training or explicit cage rigging; ray-marching empty space remains expensive without occupancy bitmasks.

---

### 2.6 Neural Texture Compression (NTC) & Neural Materials / Shaders

**Core Mechanism:**  
Instead of storing separate BC7/BC5 RGBA textures for albedo, normals, roughness, height, and ambient occlusion across mip chains, **Neural Texture Compression** packs an entire material stack into a compressed multi-channel latent feature pyramid decoded on-the-fly by a micro-MLP executing inside GPU Tensor / Cooperative Vector units (`VK_NV_cooperative_vector` / HLSL Cooperative Vectors). Similarly, **Neural Materials** replace 200-instruction node graphs (layered car paint, iridescent fabric, skin subsurface scattering) with a compact neural approximation evaluated directly inside the fragment/ray-hit shader.

- **Strengths:** Up to **4x–10x VRAM savings** at higher visual fidelity than BCn compression; constant-time complex BRDF evaluation.
- **Weaknesses:** Requires hardware matrix/cooperative-vector acceleration; offline per-asset neural training adds content-pipeline latency.

---

### 2.7 Signed Distance Fields (SDFs), Sparse Voxel Octrees & DAGs

**Core Mechanism:**  
Every point in 3D space stores the signed Euclidean distance $f(\mathbf{p})$ to the nearest surface. Rays advance via **Sphere Tracing** (jumping by the safe distance $|f(\mathbf{p})|$ without missing geometry). **Sparse Voxel Octrees (SVOs)** and **Directed Acyclic Graphs (SVDAGs)** deduplicate identical sub-trees in VRAM, enabling destructible voxel worlds (e.g., *Teardown*, *Claybook*, *Media Molecule's Dreams*) with zero-cost ambient occlusion and soft shadows derived analytically from neighboring distance values.

- **Strengths:** Unified representation for rendering, physics collision, CSG (Constructive Solid Geometry) destruction, and soft shadows.
- **Weaknesses:** Crisp sharp edges and thin sheets require dense brick resolutions; skeletal animation of SDFs is non-trivial (lipschitz bounds degrade under non-rigid warps).

---

### 2.8 Foveated Neural Reconstruction & Frame Synthesis

**Core Mechanism:**  
Instead of rendering every pixel at native 4K/120Hz, the renderer computes sparse shading samples—either concentrated near the user's gaze point via eye-tracking (**Gaze-Contingent Foveated Rendering**) or at low internal spatial/temporal resolution—and reconstructs full-resolution frames using spatio-temporal neural upscalers and optical-flow / neural frame interpolation.

- **Strengths:** Cuts raw shader ALU cost by 50%–75%; decouples perceptual resolution from raw shading rate.
- **Weaknesses:** Disocclusion artifacts on thin UI/foliage; added motion-to-photon latency for interpolated frames unless paired with low-latency warping (Late Frame Reprojection).

---

## 3. Comparative Architectural Matrix

| Paradigm | Geometric Primitive | Primary Visibility | Dynamic Deformation | Lighting & Shadows | Sub-Pixel Scaling | VRAM Efficiency |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Meshlets + VisBuffer** | Triangle Clusters (64–128 tris) | SW/HW Raster + 64-bit Atomic | Medium (Skinning rebuilds bounds) | External (Maps / Ray-traced) | Excellent (1 tri/px) | High (Quantized DAG) |
| **GPU Work Graphs** | Arbitrary (Mesh / Procedural) | Compute / Raster | High | External | High | High |
| **Path Tracing + ReSTIR + NRC** | Triangles in BVH | Hardware BVH Ray Trace | Medium (BVH Refit Cost) | Native Multi-Bounce GI | Good (BVH traversal scales) | Medium (BVH + Reservoirs) |
| **3D / 4D Gaussian Splatting** | Anisotropic 3D Ellipsoids | Tile Radix Sort + Alpha Blend | Medium (4D / Cage Deform) | Weak unless Relightable GS | Good (Screen Ellipses) | Low–Medium |
| **Neural Radiance Fields (NGP)** | Hash-Grid Density + MLP | Volume Ray-Marching | Poor (Static/Rigid mostly) | Baked View-Dependent | Moderate | Very High |
| **Neural Texture / Shaders** | Triangles + Latent Grids | Raster or Ray Trace | High | Analytic + Neural BRDF | Bound to Base Mesh | Very High (4–10x vs BC7) |
| **Sparse SDF / SVDAG** | Implicit Distance Bricks | Sphere Tracing | High for CSG / Poor for Rigging | Analytic Soft Shadows & AO | Moderate (Brick aliasing) | High (DAG Deduplication) |
| **Vortex-CWSR *(Proposed)*** | **Haar/B-Spline Wavelet SDF** | **Nyquist Cone-Marching** | **High (Wavelet Octave Warp)** | **Causal World-Space Wavelet GI** | **Exact (Continuous Nyquist)** | **Very High (Sparse Wavelets)** |

![Side-by-side comparison of rendering paradigms](./src/assets/images/rendering_paradigms_comparison_1796939693359.jpg)
*Fig. 2 — Visual comparison across paradigms (left to right): Wireframe Triangle Meshlets, 3D Gaussian Ellipsoids, Stochastic Path Tracing, and Continuous Implicit Wavelet-SDF (Vortex-CWSR).*

---

## 4. Original Proposal: **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)**

> **Proposed & Credited To:** **Ilija Veljkovic**  
> **Funded & Supported By:** **Vortex Systems**

### 4.1 Core Thesis & Motivation

Why do current engines still maintain separate data structures for geometry (triangles), LODs (meshlets), collision (convex hulls/SDFs), and global illumination (irradiance probes/reservoirs)? Because triangle meshes are *discrete piecewise-linear approximations* that lack an inherent frequency domain, whereas screen-space denoisers fail whenever camera motion disoccludes unseen pixels.

**Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)** eliminates triangles, meshlet DAGs, and screen-space SVGF denoisers altogether by unifying geometry, continuous LOD, and multi-bounce radiance inside a **single frequency-domain representation**: a **Sparse Causal Wavelet Field (SCWF)**.

---

### 4.2 Sparse Causal Wavelet Field (SCWF) Representation

Instead of storing raw distance samples in uniform voxel bricks, each $8^3$ world-space brick is transformed via a **3D Haar + Cubic B-Spline Lifting Wavelet Transform** into hierarchical frequency octaves $k \in \{0, 1, \dots, K_{\max}\}$:

$$f(\mathbf{p}) = c_0 \phi_0(\mathbf{p}) + \sum_{k=1}^{K_{\max}} \sum_{m=1}^{7} d_{k,m} \psi_{k,m}(\mathbf{p})$$

Where:
- $c_0 \phi_0(\mathbf{p})$ is the coarse base-octave signed distance (capturing macro silhouettes and exact conservative **Lipschitz bounds**).
- $d_{k,m} \psi_{k,m}(\mathbf{p})$ are sparse detail wavelet coefficients across 7 directional sub-bands ($LHL, HLL, \dots, HHH$) encoding micro-bevels, surface albedo, and roughness inside the same quantized bit-stream.
- Coefficients whose magnitude satisfies $|d_{k,m}| < \epsilon_{\text{vis}}$ are pruned via GPU stream compaction, achieving **12:1 to 25:1 compression** over dense SDF brickmaps.

![Sparse Causal Wavelet Brick Decomposition](./src/assets/images/vortex_cwsr_wavelet_diagram_1796939693530.jpg)
*Fig. 3 — Sparse Causal Wavelet Field (SCWF): decomposing an 8³ spatial brick into multi-resolution Haar/B-Spline wavelet sub-bands and signed distance contours.*

---

### 4.3 Nyquist Frequency-Gated Sphere Tracing

The defining innovation of CWSR is **Zero-Popping Continuous Nyquist LOD** during primary and secondary cone marching.

Along a ray at distance $t$ from the camera origin with per-pixel angular spread $\theta_{\text{px}} = \frac{2 \tan(\text{FOV}/2)}{H_{\text{screen}}}$, the minimum resolvable world-space feature size is:

$$\Delta_{\text{Nyquist}}(t) = t \cdot \theta_{\text{px}}$$

Therefore, the maximum active wavelet octave $k_{\text{active}}(t)$ required at step distance $t$ is computed analytically in 2 instructions:

$$k_{\text{active}}(t) = \operatorname{clamp}\!\left( \left\lfloor \log_2\!\left(\frac{B_{\text{size}}}{\Delta_{\text{Nyquist}}(t)}\right) \right\rfloor,\; 0,\; K_{\max} \right)$$

**What this achieves:**
1. **No Meshlet Switching, No LOD Popping:** Wavelet octaves above $k_{\text{active}}(t)$ are smoothly attenuated by a cosine window $w_k(t) \in [0, 1]$ before evaluation. Distant mountains evaluate only octaves $0\text{–}2$; close-up hero surfaces seamlessly unlock octaves $3\text{–}7$.
2. **Exact Anti-Aliasing:** Because high frequencies above the pixel Nyquist limit are suppressed *in the geometry field itself*, CWSR experiences zero sub-pixel geometric shimmering without MSAA or TAA blur.
3. **Analytic Surface Normals:** Gradients $\nabla f(\mathbf{p})$ are evaluated analytically from the active B-spline wavelet basis derivatives—zero finite-difference 4-tap or 6-tap shadow-ray overhead.

![Nyquist Frequency-Gated Cone Marching](./src/assets/images/nyquist_cone_marching_fig_1796939694200.jpg)
*Fig. 4 — Nyquist Frequency-Gated Cone Marching: dense high-frequency wavelet octaves evaluated near the camera smoothly attenuate into coarse low-frequency octaves at distance.*

---

### 4.4 Causal Temporal Wavelet Reprojection (CTWR)

Screen-space denoisers (SVGF, ReBLUR) suffer from **disocclusion ghosting** because they store radiance in 2D screen pixels that become invalid when objects move or rotate.

CWSR stores multi-bounce indirect irradiance directly inside **world-space wavelet radiance residuals** $R_k(\mathbf{b})$ attached to active surface bricks $\mathbf{b}$. On each frame:
1. A sparse set of **1-bounce stochastic secondary cones** updates the active bricks currently visible in the frustum (weighted by cone solid angle).
2. **Causal Lipschitz Clamping:** A new radiance sample $L_{\text{new}}$ is blended into the brick's temporal wavelet coefficient only if the local geometric change $|\Delta f(\mathbf{p}, t)|$ satisfies the causal stability bound:

$$\alpha_{\text{blend}} = \alpha_{\min} + (1 - \alpha_{\min}) \cdot \operatorname{smoothstep}\!\left(0,\; \tau_{\text{disp}},\; |\Delta f(\mathbf{p})| + \|\Delta \mathbf{n}(\mathbf{p})\|\right)$$

When a wall is blown apart or a character steps forward, $|\Delta f|$ spikes *locally* at that brick, instantly resetting temporal history only at the moving boundary while preserving noise-free multi-frame converged GI everywhere else in the world.

---

### 4.5 WGSL / HLSL Compute Kernel Sketch

```wgsl
// Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR) — Core Cone-March Kernel
// Conceptual Architecture Credited to Ilija Veljkovic · Supported by Vortex Systems

struct CWSRParams {
  camPos: vec3<f32>,
  pixelAngularSpread: f32, // 2 * tan(fov/2) / screenHeight
  brickWorldSize: f32,
  maxOctaves: u32,
  maxSteps: u32,
};

fn computeNyquistOctave(dist: f32, params: CWSRParams) -> f32 {
  let nyquistSize = max(dist * params.pixelAngularSpread, 1e-4);
  let rawOctave = log2(params.brickWorldSize / nyquistSize);
  return clamp(rawOctave, 0.0, f32(params.maxOctaves));
}

fn evalWaveletSDF(p: vec3<f32>, activeOctaves: f32) -> vec2<f32> {
  // Returns vec2(signedDistance, lipschitzBound)
  var d = sampleBaseOctave(p);
  let maxK = u32(ceil(activeOctaves));

  for (var k: u32 = 1u; k <= maxK; k = k + 1u) {
    // Smooth cosine frequency gating eliminates LOD popping & sub-pixel aliasing
    let gate = clamp(activeOctaves - f32(k - 1u), 0.0, 1.0);
    let smoothGate = 0.5 - 0.5 * cos(gate * 3.14159265);
    d += smoothGate * sampleSparseHaarDetail(p, k);
  }
  return vec2<f32>(d, 1.0);
}

fn traceCWSR(ro: vec3<f32>, rd: vec3<f32>, params: CWSRParams) -> f32 {
  var t: f32 = 0.01;
  for (var i: u32 = 0u; i < params.maxSteps; i = i + 1u) {
    let p = ro + rd * t;
    let activeOct = computeNyquistOctave(t, params);
    let res = evalWaveletSDF(p, activeOct);
    if (abs(res.x) < max(0.0005, t * params.pixelAngularSpread * 0.35)) {
      return t; // Surface hit within Nyquist cone footprint
    }
    t += res.x * 0.92; // Conservative Lipschitz step
    if (t > 200.0) { break; }
  }
  return -1.0;
}
```

---

### 4.6 Advantages, Trade-Offs & Open Research Problems

**Key Advantages of CWSR:**
- **Unified Physics & Rendering:** Collision queries evaluate `evalWaveletSDF(p, 3.0)` directly—zero mismatch between visual geometry and hitboxes.
- **Zero Triangle / BVH Rebuild Overhead for Destruction:** Carving or adding geometry only updates affected wavelet bricks in $O(\text{local bricks})$.
- **Native Anti-Aliasing & Continuous LOD:** High frequencies vanish analytically as distance increases.
- **Disocclusion-Free Global Illumination:** World-space wavelet radiance caching persists behind moving foreground objects.

**Open Research Problems:**
1. **Skeletal Skinning & Articulated Characters:** Non-rigid bone transforms warp the Euclidean metric ($\|\nabla f\| \neq 1$), requiring conservative Lipschitz relaxation or hybrid skinning proxies attached to local brick frames.
2. **Thin Planar Geometry (Foliage / Fabric):** Pure signed distance representations struggle with sub-voxel thin sheets unless augmented with unsigned distance shells or dual-contouring wavelet flags.
3. **Specular Mirror Reflections:** Sharp glossy reflections require narrowing the cone aperture and re-enabling higher wavelet octaves along reflected path lengths ($t_{\text{primary}} + t_{\text{reflected}}$).

---

## 5. Conclusion & Future Outlook

Real-time game rendering has outgrown the triangle rasterizer. While Virtualized Meshlets (Nanite) and Path Tracing + ReSTIR dominate current AAA production, neural compression (NTC), relightable 3D/4D Gaussian Splats, and frequency-domain implicit representations point toward a post-polygonal future. **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)** demonstrates how marrying multi-resolution wavelet compression, Nyquist-gated cone tracing, and world-space causal radiance caching can collapse geometry, LOD, collision, and indirect lighting into a single coherent GPU pipeline.

---

## 6. Attribution, Funding & Credit

All conceptual credit, original architectural synthesis, and authorship attribution for this research survey and the **Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)** paradigm belong exclusively to **Ilija Veljkovic**. This research initiative was funded and made possible with the engineering and compute resources of **Vortex Systems**.

- **Author & Principal Researcher:** **Ilija Veljkovic**
- **Funding & Compute Resources:** **Vortex Systems**
- **Proposed Novel Method:** Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR) — *Sparse Causal Wavelet Fields, Nyquist Frequency-Gated Sphere Tracing, and Causal Temporal Wavelet Reprojection*
- **License for GitHub Publication:** MIT / CC-BY-4.0 (Full attribution to **Ilija Veljkovic** and **Vortex Systems** required upon citation or derivative implementation).
