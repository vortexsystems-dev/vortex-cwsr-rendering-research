export type RenderingMode = 'raster' | 'splats' | 'pathtrace' | 'cwsr';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CWSROctaveMetrics {
  activeOctaves: number;
  nyquistFeatureSize: number;
  prunedRatio: number;
  pixelAngularSpread: number;
}

export interface ParadigmBenchmark {
  id: string;
  name: string;
  category: 'Geometry & Raster' | 'Ray & Neural' | 'Novel Proposal';
  primitive: string;
  visibility: string;
  frameBudgetMs: number;
  vramEfficiencyScore: number; // 1..10
  deformabilityScore: number; // 1..10
  lightingScore: number; // 1..10
  subPixelScore: number; // 1..10
  summary: string;
  bottleneck: string;
  realWorldExamples: string[];
}

/**
 * Computes the pixel angular spread in radians for a vertical FOV (degrees) and screen height.
 */
export function computePixelAngularSpread(fovDeg: number, screenHeight: number): number {
  const safeHeight = Math.max(1, screenHeight);
  const fovRad = (Math.max(10, Math.min(160, fovDeg)) * Math.PI) / 180;
  return (2 * Math.tan(fovRad * 0.5)) / safeHeight;
}

/**
 * Computes the Nyquist-gated active wavelet octave depth at distance `dist`
 * according to the Causal Wavelet-SDF Rendering (CWSR) formulation credited to Ilija Veljkovic.
 */
export function computeNyquistWaveletOctave(
  dist: number,
  pixelAngularSpread: number,
  brickWorldSize: number,
  maxOctaves: number
): CWSROctaveMetrics {
  const safeDist = Math.max(0.05, dist);
  const safeSpread = Math.max(1e-6, pixelAngularSpread);
  const nyquistFeatureSize = safeDist * safeSpread;
  const rawOctave = Math.log2(Math.max(1e-4, brickWorldSize) / nyquistFeatureSize);
  const activeOctaves = Math.max(0, Math.min(maxOctaves, rawOctave));
  const prunedRatio = maxOctaves > 0 ? Math.max(0, Math.min(1, 1 - activeOctaves / maxOctaves)) : 0;

  return {
    activeOctaves,
    nyquistFeatureSize,
    prunedRatio,
    pixelAngularSpread: safeSpread,
  };
}

/**
 * Smooth cosine window used by CWSR to eliminate LOD popping between wavelet octaves.
 */
export function cosineFrequencyGate(activeOctaves: number, octaveIndex: number): number {
  const t = Math.max(0, Math.min(1, activeOctaves - (octaveIndex - 1)));
  return 0.5 - 0.5 * Math.cos(t * Math.PI);
}

/**
 * Computes causal temporal blend factor based on local geometric SDF divergence.
 */
export function computeCausalTemporalBlend(
  sdfDelta: number,
  normalDelta: number,
  minAlpha = 0.05,
  threshold = 0.15
): number {
  const change = Math.abs(sdfDelta) + Math.abs(normalDelta);
  const x = Math.max(0, Math.min(1, change / Math.max(1e-4, threshold)));
  const smooth = x * x * (3 - 2 * x);
  return minAlpha + (1 - minAlpha) * smooth;
}

/**
 * Signed distance field for our live rendering sandbox scene:
 * A carved geometric monument (rounded box + torus ring + sphere core + ground plane).
 */
export function evalSceneSDF(
  p: Vec3,
  activeOctaves: number,
  time: number
): { dist: number; materialId: number } {
  // Ground plane at y = -1.15
  const groundDist = p.y + 1.15;

  // Central floating monolith (smoothly rotating)
  const cosT = Math.cos(time * 0.45);
  const sinT = Math.sin(time * 0.45);
  const rx = p.x * cosT - p.z * sinT;
  const rz = p.x * sinT + p.z * cosT;
  const ry = p.y - 0.08 * Math.sin(time * 1.2);

  // Sphere core
  const sphereDist = Math.hypot(rx, ry, rz) - 0.72;

  // Box frame (rounded box)
  const bx = Math.abs(rx) - 0.62;
  const by = Math.abs(ry) - 0.62;
  const bz = Math.abs(rz) - 0.62;
  const boxDist =
    Math.hypot(Math.max(bx, 0), Math.max(by, 0), Math.max(bz, 0)) +
    Math.min(Math.max(bx, Math.max(by, bz)), 0) -
    0.08;

  // Smooth intersection/union sculpt
  const sculptDist = Math.max(boxDist, -sphereDist * 0.85);

  // Orbiting inner core
  const coreDist = Math.hypot(rx, ry, rz) - 0.44;

  // High-frequency Haar/B-spline wavelet micro-fluting gated by activeOctaves
  const gate3 = cosineFrequencyGate(activeOctaves, 3);
  const gate5 = cosineFrequencyGate(activeOctaves, 5);
  const fluting =
    gate3 * 0.028 * Math.sin(rx * 14.0) * Math.sin(ry * 14.0) +
    gate5 * 0.012 * Math.cos(rz * 28.0 + rx * 28.0);

  const monumentDist = Math.min(sculptDist + fluting, coreDist);

  if (monumentDist < groundDist) {
    const isCore = coreDist < sculptDist + fluting;
    return { dist: monumentDist, materialId: isCore ? 2 : 1 };
  }
  return { dist: groundDist, materialId: 0 };
}

export function estimateSceneNormal(p: Vec3, activeOctaves: number, time: number): Vec3 {
  const eps = 0.0025;
  const dx =
    evalSceneSDF({ x: p.x + eps, y: p.y, z: p.z }, activeOctaves, time).dist -
    evalSceneSDF({ x: p.x - eps, y: p.y, z: p.z }, activeOctaves, time).dist;
  const dy =
    evalSceneSDF({ x: p.x, y: p.y + eps, z: p.z }, activeOctaves, time).dist -
    evalSceneSDF({ x: p.x, y: p.y - eps, z: p.z }, activeOctaves, time).dist;
  const dz =
    evalSceneSDF({ x: p.x, y: p.y, z: p.z + eps }, activeOctaves, time).dist -
    evalSceneSDF({ x: p.x, y: p.y, z: p.z - eps }, activeOctaves, time).dist;
  const len = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / len, y: dy / len, z: dz / len };
}

/**
 * Deterministic 2D hash for progressive path-traced Monte Carlo noise visualization.
 */
export function hash2D(x: number, y: number, seed: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

/**
 * Filter and sort benchmarks deterministically for the comparative matrix.
 */
export function filterAndSortBenchmarks(
  items: ParadigmBenchmark[],
  category: 'All' | ParadigmBenchmark['category'],
  sortBy: 'vramEfficiencyScore' | 'lightingScore' | 'subPixelScore' | 'frameBudgetMs'
): ParadigmBenchmark[] {
  const filtered = category === 'All' ? [...items] : items.filter((i) => i.category === category);
  return filtered.sort((a, b) => {
    if (sortBy === 'frameBudgetMs') {
      return a.frameBudgetMs - b.frameBudgetMs;
    }
    return b[sortBy] - a[sortBy];
  });
}
