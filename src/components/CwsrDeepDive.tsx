import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CWSR_WGSL_KERNEL } from '../research/researchData';

export const CwsrDeepDive: React.FC = () => {
  const [copiedKernel, setCopiedKernel] = useState(false);

  const handleCopyKernel = async () => {
    try {
      await navigator.clipboard.writeText(CWSR_WGSL_KERNEL);
      setCopiedKernel(true);
      setTimeout(() => setCopiedKernel(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <section id="novel-method" className="py-16 border-b border-[#DFDBD2]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-3xl mb-10">
          <p className="text-xs font-mono tracking-wide text-[#1D4ED8] mb-2">
            04. Invented Paradigm · Credited to Ilija Veljkovic · Funded by Vortex Systems
          </p>
          <h2 className="font-serif text-3xl md:text-4xl font-semibold text-[#18181B] mb-4">
            Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)
          </h2>
          <p className="text-base text-[#3F3F46] leading-relaxed">
            Existing engines fragment world data into separate triangle meshes, LOD meshlets, collision hulls, and screen-space denoiser buffers. Developed with the engineering and compute resources of{' '}
            <strong className="font-semibold text-[#18181B]">Vortex Systems</strong>,{' '}
            <strong className="font-semibold text-[#18181B]">Vortex-CWSR</strong>{' '}
            unifies geometry, continuous Nyquist LOD, collision physics, and temporal indirect illumination inside a single frequency-domain wavelet hierarchy.
          </p>
        </div>

        {/* Custom Architectural Schematic (Inline SVG) */}
        <div className="bg-[#F2EFE9] border border-[#DFDBD2] rounded-xl p-6 mb-10">
          <div className="text-xs font-mono uppercase tracking-wider text-[#57534E] mb-4">
            Fig. 1 — CWSR Three-Stage Frequency-Domain Pipeline
          </div>
          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 920 210"
              className="w-full min-w-[680px] h-auto"
              role="img"
              aria-label="Diagram of the three-stage Causal Wavelet-SDF Rendering pipeline"
            >
              {/* Stage 1 */}
              <rect x="12" y="24" width="256" height="156" rx="10" fill="#FAF8F4" stroke="#DFDBD2" strokeWidth="1.5" />
              <text x="28" y="52" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" fill="#1D4ED8">
                STAGE 01 · REPRESENTATION
              </text>
              <text x="28" y="78" fontFamily="Fraunces, serif" fontSize="15.5" fontWeight="600" fill="#18181B">
                Sparse Causal Wavelet Field
              </text>
              <text x="28" y="106" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                8×8×8 Haar + B-Spline bricks
              </text>
              <text x="28" y="126" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                Base octave c0 = Lipschitz bound
              </text>
              <text x="28" y="146" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                Pruned d_k,m = 12:1–25:1 ratio
              </text>

              {/* Arrow 1 -> 2 */}
              <line x1="274" y1="102" x2="320" y2="102" stroke="#1D4ED8" strokeWidth="1.5" />
              <polygon points="320,97 330,102 320,107" fill="#1D4ED8" />

              {/* Stage 2 */}
              <rect x="334" y="24" width="256" height="156" rx="10" fill="#FAF8F4" stroke="#1D4ED8" strokeWidth="1.5" />
              <text x="350" y="52" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" fill="#1D4ED8">
                STAGE 02 · VISIBILITY
              </text>
              <text x="350" y="78" fontFamily="Fraunces, serif" fontSize="15.5" fontWeight="600" fill="#18181B">
                Nyquist Cone Marching
              </text>
              <text x="350" y="106" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                k_active(t) = log2(B / (t · θ_px))
              </text>
              <text x="350" y="126" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                Smooth cosine octave gating
              </text>
              <text x="350" y="146" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                Zero LOD popping &amp; zero aliasing
              </text>

              {/* Arrow 2 -> 3 */}
              <line x1="596" y1="102" x2="642" y2="102" stroke="#1D4ED8" strokeWidth="1.5" />
              <polygon points="642,97 652,102 642,107" fill="#1D4ED8" />

              {/* Stage 3 */}
              <rect x="656" y="24" width="252" height="156" rx="10" fill="#FAF8F4" stroke="#DFDBD2" strokeWidth="1.5" />
              <text x="672" y="52" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" fill="#1D4ED8">
                STAGE 03 · LIGHT TRANSPORT
              </text>
              <text x="672" y="78" fontFamily="Fraunces, serif" fontSize="15.5" fontWeight="600" fill="#18181B">
                Causal Radiance Bricks
              </text>
              <text x="672" y="106" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                World-space wavelet GI residuals
              </text>
              <text x="672" y="126" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                Lipschitz divergence reset
              </text>
              <text x="672" y="146" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#57534E">
                No disocclusion SVGF ghosting
              </text>
            </svg>
          </div>
        </div>

        {/* Three Pillars + Kernel Code */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="border-b border-[#DFDBD2] pb-5">
              <h3 className="font-serif text-xl font-semibold text-[#18181B] mb-2">
                1. Sparse Causal Wavelet Field (SCWF)
              </h3>
              <p className="text-sm text-[#3F3F46] leading-relaxed">
                Instead of storing raw distance voxels, each 8³ brick undergoes a 3D Haar + cubic B-spline lifting wavelet transform. The coarse base octave stores macro silhouettes and exact Lipschitz bounds, while pruned detail sub-bands encode micro-bevels, albedo, and roughness in a single compact bitstream.
              </p>
            </div>

            <div className="border-b border-[#DFDBD2] pb-5">
              <h3 className="font-serif text-xl font-semibold text-[#18181B] mb-2">
                2. Nyquist Frequency-Gated Sphere Tracing
              </h3>
              <p className="text-sm text-[#3F3F46] leading-relaxed">
                At distance <code className="font-mono text-xs bg-[#EAE6DC] px-1.5 py-0.5 rounded">t</code>, any geometric octave finer than the pixel footprint <code className="font-mono text-xs bg-[#EAE6DC] px-1.5 py-0.5 rounded">t · θ_px</code> is smoothly cosine-attenuated to zero before evaluation. Distant geometry drops expensive high-frequency loops automatically, eliminating LOD popping and sub-pixel shimmering.
              </p>
            </div>

            <div>
              <h3 className="font-serif text-xl font-semibold text-[#18181B] mb-2">
                3. Causal Temporal Wavelet Reprojection (CTWR)
              </h3>
              <p className="text-sm text-[#3F3F46] leading-relaxed">
                Indirect bounce lighting is cached inside world-space wavelet radiance residuals rather than fragile 2D screen buffers. When dynamic destruction or moving actors alter local signed distance <code className="font-mono text-xs bg-[#EAE6DC] px-1.5 py-0.5 rounded">|Δf(p)|</code>, temporal history resets solely within the perturbed bricks—eradicating disocclusion ghosting.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#18181B] text-[#FAF8F4] rounded-xl overflow-hidden border border-[#27272A]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A]">
              <span className="font-mono text-xs text-[#A1A1AA]">cwsr_cone_march.wgsl</span>
              <button
                type="button"
                onClick={handleCopyKernel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#27272A] hover:bg-[#3F3F46] text-[#FAF8F4] transition-colors cursor-pointer"
              >
                {copiedKernel ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKernel ? 'Copied' : 'Copy Kernel'}
              </button>
            </div>
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-[#E4E4E7]">
              <code>{CWSR_WGSL_KERNEL}</code>
            </pre>
          </div>
        </div>

        {/* Visual Research Plates (Included in GitHub README.md & RESEARCH.md) */}
        <div className="mt-12 pt-10 border-t border-[#DFDBD2]">
          <div className="mb-6">
            <p className="text-xs font-mono tracking-wide text-[#57534E] mb-1">
              GitHub Repository Visual Plates
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#18181B]">
              Publication Figures Included in README.md &amp; RESEARCH.md
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                src: '/src/assets/images/vortex_cwsr_hero_render_1796939694706.jpg',
                alt: 'Architectural reference render demonstrating Vortex-CWSR micro-fluting and analytical soft shadows',
                caption: 'Fig. 1 — Vortex-CWSR Architectural Reference Render (Micro-fluting & analytical shadows)',
              },
              {
                src: '/src/assets/images/rendering_paradigms_comparison_1796939693359.jpg',
                alt: 'Four-panel comparison of triangle meshlets, Gaussian splats, path tracing, and implicit wavelet SDF',
                caption: 'Fig. 2 — Paradigm Comparison: Triangle Meshlets · 3D Splats · Path Tracing · Vortex-CWSR',
              },
              {
                src: '/src/assets/images/vortex_cwsr_wavelet_diagram_1796939693530.jpg',
                alt: 'Isometric diagram of 3D voxel brick decomposing into multi-resolution wavelet cubes and SDF contours',
                caption: 'Fig. 3 — Sparse Causal Wavelet Field (SCWF) Multi-Resolution Brick Decomposition',
              },
              {
                src: '/src/assets/images/nyquist_cone_marching_fig_1796939694200.jpg',
                alt: 'Cross-section diagram of Nyquist frequency-gated cone marching along the camera frustum',
                caption: 'Fig. 4 — Nyquist Frequency-Gated Cone Marching & Distance Octave Attenuation',
              },
            ].map((fig) => (
              <figure key={fig.src} className="bg-[#F2EFE9] border border-[#DFDBD2] rounded-xl p-4">
                <div className="aspect-video w-full rounded-lg overflow-hidden bg-[#EAE6DC] border border-[#DFDBD2]">
                  <img
                    src={fig.src}
                    alt={fig.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="mt-3 text-xs font-serif italic text-[#57534E]">
                  {fig.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
