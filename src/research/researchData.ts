import type { ParadigmBenchmark } from './cwsrMath';

export interface ParadigmDetail extends ParadigmBenchmark {
  indexLabel: string;
  yearWave: string;
  pipelineSteps: string[];
  keyEquation: string;
  equationCaption: string;
  strengths: string[];
  weaknesses: string[];
}

export const PARADIGMS: ParadigmDetail[] = [
  {
    id: 'meshlets-visbuffer',
    indexLabel: '01',
    name: 'Virtualized Meshlets & Visibility Buffers',
    category: 'Geometry & Raster',
    yearWave: '2021–2026',
    primitive: '64-vertex / 128-triangle Meshlet DAGs',
    visibility: 'Compute SW Rasterizer (≤2px) + HW Mesh Shaders',
    frameBudgetMs: 3.1,
    vramEfficiencyScore: 8,
    deformabilityScore: 6,
    lightingScore: 6,
    subPixelScore: 10,
    summary:
      'Breaks monolithic meshes into directed acyclic graphs (DAGs) of tiny meshlets. Sub-pixel triangles bypass hardware 2×2 quad overshading via 64-bit atomic compute rasterization into a slim Visibility Buffer.',
    pipelineSteps: [
      'Meshlet DAG Cluster Selection',
      'Two-Phase Hi-Z Occlusion Cull',
      'SW Compute Raster / HW Mesh Shader',
      '64-bit Atomic Visibility Buffer',
      'Deferred Material Compute',
    ],
    keyEquation: 'vis64 = (uint64(depthBits) << 32) | (clusterID << 7) | triID',
    equationCaption: 'Single atomic InterlockedMax packs depth and triangle identity into 8 bytes.',
    strengths: [
      'Eliminates CPU draw calls and static LOD popping on rigid worlds',
      'Avoids 75% helper-lane ALU waste on sub-pixel triangles',
      'Compact 8-byte visibility target reduces VRAM bandwidth vs fat G-buffers',
    ],
    weaknesses: [
      'Alpha-masked foliage and translucency break atomic depth assumptions',
      'Skinned character deformation forces expensive cluster bound recomputation',
      'Offline DAG preprocessing slows asset iteration loops',
    ],
    bottleneck: 'Alpha-tested overdraw and dynamic skeletal cluster refitting',
    realWorldExamples: ['Unreal Engine 5 Nanite', 'Frostbite Visibility Buffer', 'Vulkan VK_EXT_mesh_shader'],
  },
  {
    id: 'gpu-work-graphs',
    indexLabel: '02',
    name: 'GPU-Driven Work Graphs & Autonomous Scheduling',
    category: 'Geometry & Raster',
    yearWave: '2024–2026',
    primitive: 'Procedural & Indexed Mesh Nodes',
    visibility: 'Self-Scheduling Producer/Consumer GPU Nodes',
    frameBudgetMs: 2.7,
    vramEfficiencyScore: 8,
    deformabilityScore: 8,
    lightingScore: 6,
    subPixelScore: 8,
    summary:
      'Replaces static CPU command lists and fixed ExecuteIndirect buffers with autonomous GPU shader nodes that dynamically spawn downstream culling, shading, and procedural geometry passes directly in VRAM.',
    pipelineSteps: [
      'Broadcast Root Node Dispatch',
      'Frustum & Hi-Z Culling Node',
      'Dynamic Material Binning Node',
      'Coalesced Shading Dispatch',
    ],
    keyEquation: 'DispatchNode(materialBinID, activeLaneCount / 64)',
    equationCaption: 'Producer shaders emit variable-sized consumer records without CPU round-trips.',
    strengths: [
      'Zero wasted intermediate scratch memory for worst-case ExecuteIndirect counts',
      'Fine-grained material classification without full-screen branch divergence',
      'Ideal foundation for procedural foliage, terrain tessellation, and particle systems',
    ],
    weaknesses: [
      'Requires modern DX12 Work Graphs / Vulkan Device-Generated Commands hardware',
      'Non-deterministic memory lifespans complicate GPU frame debugging',
    ],
    bottleneck: 'Driver scheduling maturity and cross-vendor hardware support',
    realWorldExamples: ['DirectX 12 Work Graphs', 'AMD RDNA3+ Mesh Nodes', 'Vulkan Device-Generated Commands'],
  },
  {
    id: 'path-tracing-restir',
    indexLabel: '03',
    name: 'Real-Time Path Tracing + ReSTIR GI & NRC',
    category: 'Ray & Neural',
    yearWave: '2022–2026',
    primitive: 'BVH-Indexed Triangles & Procedural AABBs',
    visibility: 'Hardware RT Core Ray Traversal',
    frameBudgetMs: 7.4,
    vramEfficiencyScore: 6,
    deformabilityScore: 6,
    lightingScore: 10,
    subPixelScore: 7,
    summary:
      'Combines hardware ray-traced light transport with Spatiotemporal Reservoir Resampling (ReSTIR) and online-trained Neural Radiance Caching (NRC) to converge multi-bounce global illumination at 1–2 rays per pixel.',
    pipelineSteps: [
      'Primary Ray / G-Buffer Hit',
      'ReSTIR DI & GI Reservoir Reuse',
      '1–2 Bounce Specular/Diffuse Trace',
      'Neural Radiance Cache Termination',
      'Transformer Ray Reconstruction',
    ],
    keyEquation: 'w_i = (p_hat(X_i) / p(X_i)) * M_i',
    equationCaption: 'ReSTIR importance-weights candidate light paths across spatial and temporal neighbors.',
    strengths: [
      'Physically unified shadows, area lights, reflections, refractions, and caustics',
      'Eliminates baked lightmaps, reflection probes, and screen-space contact hacks',
      'Neural Ray Reconstruction preserves crisp specular detail under low sample budgets',
    ],
    weaknesses: [
      'High ALU/RT-core cost restricts native frame rates on mid-tier GPUs',
      'Dynamic foliage and skinned crowds trigger expensive per-frame BLAS rebuilds',
      'Rapid emissive changes can induce temporal lag in reservoir weights',
    ],
    bottleneck: 'BVH traversal divergence on incoherent secondary bounces',
    realWorldExamples: ['Cyberpunk 2077 Overdrive', 'Alan Wake 2 Path Tracing', 'NVIDIA RTX Neural Radiance Cache'],
  },
  {
    id: 'gaussian-splatting',
    indexLabel: '04',
    name: '3D & 4D Gaussian Splatting (Relightable GS)',
    category: 'Ray & Neural',
    yearWave: '2023–2026',
    primitive: 'Anisotropic 3D Covariance Ellipsoids + SH',
    visibility: '16×16 Tile GPU Radix Sort + Alpha Composite',
    frameBudgetMs: 3.4,
    vramEfficiencyScore: 4,
    deformabilityScore: 6,
    lightingScore: 7,
    subPixelScore: 8,
    summary:
      'Models complex organic scenes as millions of translucent 3D Gaussian ellipsoids projected onto screen tiles via viewing Jacobians. Newer 4DGS and Surfel variants attach normals and BRDF attributes for dynamic relighting.',
    pipelineSteps: [
      'Frustum Cull & View Jacobian Projection',
      '2D Covariance Eigenvalue Tile Binning',
      'GPU Radix Depth Sort per 16×16 Tile',
      'Front-to-Back Alpha Compositing',
    ],
    keyEquation: 'Sigma_2D = J * W * Sigma_3D * W^T * J^T',
    equationCaption: 'Projects 3D anisotropic Gaussian covariance into screen-space elliptical splats.',
    strengths: [
      'Unmatched visual realism for scanned foliage, fabric, hair, and photogrammetry',
      'Raster-speed 100+ FPS evaluation without ray-marching loops',
      'Continuous differentiable optimization directly from multi-view captures',
    ],
    weaknesses: [
      'Heavy VRAM footprint (often 300–900 MB per detailed environment)',
      'Tile-level depth sorting produces popping artifacts when rolling the camera',
      'No native collision hulls or crisp hard-surface CAD editing without proxy meshes',
    ],
    bottleneck: 'Alpha overdraw in dense foliage and radix sort bandwidth',
    realWorldExamples: ['3D Gaussian Splatting (Kerbl et al.)', '2D Gaussian Surfels', 'Relightable 4DGS'],
  },
  {
    id: 'nerf-hashgrid',
    indexLabel: '05',
    name: 'Neural Radiance Fields & Hash-Grid Shells',
    category: 'Ray & Neural',
    yearWave: '2022–2026',
    primitive: 'Multiresolution Hash Tables + Tiny MLP',
    visibility: 'Occupancy-Skipped Volume Ray Marching',
    frameBudgetMs: 6.2,
    vramEfficiencyScore: 9,
    deformabilityScore: 3,
    lightingScore: 8,
    subPixelScore: 7,
    summary:
      'Encodes volumetric density and view-dependent radiance inside compact multiresolution spatial hash tables paired with fused shared-memory MLPs, or bakes them into lightweight rasterizable proxy shells (BakedSDF).',
    pipelineSteps: [
      'Occupancy Bitmask Empty-Space Skip',
      'Multiresolution Trilinear Hash Lookup',
      'Fused 2-Layer Tensor MLP Evaluation',
      'Volumetric Transmittance Accumulation',
    ],
    keyEquation: 'F_theta(HashEnc(x), SH(d)) -> (RGB, sigma)',
    equationCaption: 'Maps 3D spatial hash features and directional harmonics to radiance and density.',
    strengths: [
      'Ultra-compact scene memory compared to raw voxel grids or massive splat clouds',
      'Captures complex view-dependent sheen, fur, and volumetric haze organically',
    ],
    weaknesses: [
      'Rigid/static bias: arbitrary game physics and animation require cage proxies',
      'Empty-space ray marching struggles to hit 120 FPS on 4K displays without baking',
    ],
    bottleneck: 'MLP register pressure and incoherent hash-table cache misses',
    realWorldExamples: ['NVIDIA Instant-NGP', 'Google BakedSDF', 'Zip-NeRF / MERF'],
  },
  {
    id: 'neural-textures-shaders',
    indexLabel: '06',
    name: 'Neural Texture Compression & Neural Shaders',
    category: 'Ray & Neural',
    yearWave: '2023–2026',
    primitive: 'Latent Feature Pyramids + Cooperative Vectors',
    visibility: 'Standard Raster or Ray Hit Shader',
    frameBudgetMs: 2.9,
    vramEfficiencyScore: 10,
    deformabilityScore: 9,
    lightingScore: 8,
    subPixelScore: 8,
    summary:
      'Compresses entire multi-channel PBR material stacks (albedo, normal, roughness, height, AO) into shared latent tensors decoded on-the-fly by tiny cooperative-vector neural networks inside fragment or hit shaders.',
    pipelineSteps: [
      'Sample Quantized Latent Feature Grid',
      'Cooperative-Vector Matrix Multiply (FP8/INT8)',
      'Joint Channel Decoding (Normal + Albedo + Rough)',
      'Analytic or Neural BRDF Evaluation',
    ],
    keyEquation: 'M(u, v) = MLP_coop(LatentPyramid(u, v), lod)',
    equationCaption: 'Jointly decodes correlated material channels across all mip levels on demand.',
    strengths: [
      '4× to 10× VRAM reduction over BC7 while preserving sharper micro-detail',
      'Turns 200-instruction layered material node graphs into constant-time matrix ops',
      'Drop-in compatible with existing triangle meshes, skeletal rigging, and ray tracing',
    ],
    weaknesses: [
      'Requires Cooperative Vector / Tensor-core shader extensions for peak speed',
      'Adds offline per-material training overhead to artist asset export pipelines',
    ],
    bottleneck: 'Tensor/matrix unit occupancy when mixed with standard ALU shaders',
    realWorldExamples: ['NVIDIA Neural Texture Compression (NTC)', 'HLSL Cooperative Vectors', 'Neural Material Caching'],
  },
  {
    id: 'sparse-sdf-svdag',
    indexLabel: '07',
    name: 'Sparse Signed Distance Fields & Voxel DAGs',
    category: 'Geometry & Raster',
    yearWave: '2020–2026',
    primitive: 'Implicit Distance Bricks & Deduplicated Octrees',
    visibility: 'Sphere Tracing / DDA Raycasting',
    frameBudgetMs: 3.9,
    vramEfficiencyScore: 9,
    deformabilityScore: 8,
    lightingScore: 8,
    subPixelScore: 6,
    summary:
      'Represents worlds via implicit signed distance fields or deduplicated Sparse Voxel Directed Acyclic Graphs (SVDAGs), uniting destructible geometry, zero-cost collision, and analytic soft shadows in one data structure.',
    pipelineSteps: [
      'Primary Ray / Cone Brick Traversal',
      'Lipschitz Sphere Trace Step',
      'Finite-Difference Gradient Normal',
      'Analytic Cone Soft Shadow & AO',
    ],
    keyEquation: 'p_{i+1} = p_i + rd * (f(p_i) / L_max)',
    equationCaption: 'Safely advances rays by the conservative Lipschitz-bounded signed distance.',
    strengths: [
      'Single source of truth for rendering, physics collision, and real-time CSG destruction',
      'Trivial soft shadows and ambient occlusion via distance-field cone checks',
    ],
    weaknesses: [
      'Sub-pixel geometric aliasing when thin features fall below brick sampling rate',
      'Non-rigid skeletal deformation breaks Euclidean distance Lipschitz invariants',
    ],
    bottleneck: 'High step counts at grazing silhouettes and thin planar geometry',
    realWorldExamples: ['Teardown (Voxel Raycast)', 'Claybook (SDF)', 'UE5 Lumen Global Distance Field'],
  },
  {
    id: 'foveated-neural-recon',
    indexLabel: '08',
    name: 'Foveated Neural Reconstruction & Late Reprojection',
    category: 'Ray & Neural',
    yearWave: '2024–2026',
    primitive: 'Non-Uniform Gaze-Warped Render Targets',
    visibility: 'Variable-Rate Shading + Optical-Flow Synthesis',
    frameBudgetMs: 2.1,
    vramEfficiencyScore: 7,
    deformabilityScore: 9,
    lightingScore: 7,
    subPixelScore: 9,
    summary:
      'Decouples internal shading resolution from final display output by concentrating shading density around the viewer gaze (or salience map) and reconstructing crisp frames via spatiotemporal neural upscaling and late frame reprojection.',
    pipelineSteps: [
      'Gaze / Salience Shading Rate Mask',
      'Low-Sample / Non-Uniform Primary Pass',
      'Motion-Vector & Optical-Flow Warping',
      'Spatiotemporal Neural Super-Resolution',
    ],
    keyEquation: 'R_shade(x, y) = R_base * exp(-||p - p_gaze||^2 / 2*sigma^2)',
    equationCaption: 'Allocates shading samples exponentially toward the foveal focal region.',
    strengths: [
      'Cuts raw pixel/ray-tracing workload by 50%–75% on 4K/8K and XR displays',
      'Orthogonal multiplier that stacks atop raster, path tracing, or implicit fields',
    ],
    weaknesses: [
      'Fine disoccluded foliage or thin HUD lines can shimmer under temporal synthesis',
      'Pure frame interpolation introduces motion-to-photon lag without reflex/late-warp',
    ],
    bottleneck: 'Disocclusion artifacts during rapid camera pans',
    realWorldExamples: ['DLSS 4 Multi-Frame Gen', 'PSVR2 Eye-Tracked Foveation', 'ExtraSS / Neural Super-Sampling'],
  },
  {
    id: 'cwsr-novel',
    indexLabel: '09',
    name: 'Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)',
    category: 'Novel Proposal',
    yearWave: '2026 Proposal · Ilija Veljkovic / Vortex Systems',
    primitive: 'Sparse Haar/B-Spline Wavelet Distance Bricks',
    visibility: 'Nyquist Frequency-Gated Cone Marching',
    frameBudgetMs: 2.4,
    vramEfficiencyScore: 10,
    deformabilityScore: 8,
    lightingScore: 9,
    subPixelScore: 10,
    summary:
      'Newly invented hybrid architecture credited to Ilija Veljkovic and funded using Vortex Systems resources. Encodes geometry, micro-detail, and multi-bounce radiance inside a Sparse Causal Wavelet Field, using analytic Nyquist frequency gating for zero-popping continuous LOD and causal world-space temporal GI.',
    pipelineSteps: [
      'Compute Nyquist Octave Bound k_active(t)',
      'Frequency-Gated Wavelet Cone March',
      'Analytic B-Spline Wavelet Gradient Normal',
      'Causal World-Space Wavelet Radiance Update',
    ],
    keyEquation: 'k_active(t) = clamp(floor(log2(B_size / (t * theta_px))), 0, K_max)',
    equationCaption: 'Analytically prunes geometric frequencies above the pixel Nyquist limit in flight.',
    strengths: [
      'Zero LOD popping, zero meshlet DAGs, and mathematically alias-free silhouettes',
      '12:1–25:1 wavelet compression with unified physics collision in the exact same field',
      'Disocclusion-free global illumination via Causal Lipschitz Temporal Reprojection',
    ],
    weaknesses: [
      'Skeletal non-rigid characters require local Lipschitz relaxation or hybrid skinning proxies',
      'Thin sub-voxel planar cloth/leaves need unsigned dual-contouring wavelet flags',
    ],
    bottleneck: 'Evaluating high-octave wavelet taps along sharp mirror reflection rays',
    realWorldExamples: ['Vortex Systems Research (Ilija Veljkovic, 2026)'],
  },
];

export const CWSR_WGSL_KERNEL = `// Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR) — Core Cone-March Kernel
// Original Architecture Credited to Ilija Veljkovic · Funded by Vortex Systems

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
  var d = sampleBaseOctave(p);
  let maxK = u32(ceil(activeOctaves));

  for (var k: u32 = 1u; k <= maxK; k = k + 1u) {
    let gate = clamp(activeOctaves - f32(k - 1u), 0.0, 1.0);
    let smoothGate = 0.5 - 0.5 * cos(gate * 3.14159265);
    d += smoothGate * sampleSparseHaarDetail(p, k);
  }
  return vec2<f32>(d, 1.0);
}`;
