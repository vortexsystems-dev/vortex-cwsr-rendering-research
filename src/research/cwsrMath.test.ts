import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePixelAngularSpread,
  computeNyquistWaveletOctave,
  cosineFrequencyGate,
  computeCausalTemporalBlend,
  evalSceneSDF,
  filterAndSortBenchmarks,
  type ParadigmBenchmark,
} from './cwsrMath';

test('pixel angular spread decreases as screen height increases', () => {
  const spread720 = computePixelAngularSpread(60, 720);
  const spread2160 = computePixelAngularSpread(60, 2160);
  assert.ok(spread2160 < spread720);
  assert.ok(Math.abs(spread720 / spread2160 - 3) < 1e-6);
});

test('Nyquist wavelet octave drops monotonically with distance', () => {
  const spread = computePixelAngularSpread(60, 1080);
  const near = computeNyquistWaveletOctave(1.0, spread, 1.0, 8);
  const mid = computeNyquistWaveletOctave(10.0, spread, 1.0, 8);
  const far = computeNyquistWaveletOctave(100.0, spread, 1.0, 8);

  assert.ok(near.activeOctaves >= mid.activeOctaves);
  assert.ok(mid.activeOctaves >= far.activeOctaves);
  assert.ok(far.prunedRatio > near.prunedRatio);
});

test('cosine frequency gate smoothly interpolates between 0 and 1', () => {
  assert.equal(cosineFrequencyGate(2.0, 3), 0);
  assert.equal(cosineFrequencyGate(3.0, 3), 1);
  const half = cosineFrequencyGate(2.5, 3);
  assert.ok(Math.abs(half - 0.5) < 1e-6);
});

test('causal temporal blend spikes on local geometric disocclusion', () => {
  const staticBlend = computeCausalTemporalBlend(0, 0);
  const dynamicBlend = computeCausalTemporalBlend(0.2, 0.1);
  assert.equal(staticBlend, 0.05);
  assert.equal(dynamicBlend, 1.0);
});

test('scene SDF evaluates ground and floating monument cleanly', () => {
  const onGround = evalSceneSDF({ x: 3.0, y: -1.15, z: 3.0 }, 4, 0);
  assert.equal(onGround.materialId, 0);
  assert.ok(Math.abs(onGround.dist) < 1e-6);

  const insideCore = evalSceneSDF({ x: 0, y: 0, z: 0 }, 4, 0);
  assert.ok(insideCore.dist < 0);
});

test('benchmark filter and sort orders items accurately', () => {
  const sample: ParadigmBenchmark[] = [
    {
      id: 'a',
      name: 'A',
      category: 'Geometry & Raster',
      primitive: 'Tris',
      visibility: 'Raster',
      frameBudgetMs: 4.5,
      vramEfficiencyScore: 7,
      deformabilityScore: 6,
      lightingScore: 5,
      subPixelScore: 9,
      summary: 'A',
      bottleneck: 'B',
      realWorldExamples: [],
    },
    {
      id: 'b',
      name: 'B',
      category: 'Novel Proposal',
      primitive: 'Wavelets',
      visibility: 'Cone',
      frameBudgetMs: 2.8,
      vramEfficiencyScore: 10,
      deformabilityScore: 8,
      lightingScore: 9,
      subPixelScore: 10,
      summary: 'B',
      bottleneck: 'C',
      realWorldExamples: [],
    },
  ];

  const novelOnly = filterAndSortBenchmarks(sample, 'Novel Proposal', 'vramEfficiencyScore');
  assert.equal(novelOnly.length, 1);
  assert.equal(novelOnly[0].id, 'b');

  const fastestFirst = filterAndSortBenchmarks(sample, 'All', 'frameBudgetMs');
  assert.equal(fastestFirst[0].id, 'b');
});
