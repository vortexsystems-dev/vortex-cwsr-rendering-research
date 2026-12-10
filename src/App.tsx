/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Copy, Download, ArrowDownRight } from 'lucide-react';
import researchMarkdown from '../RESEARCH.md?raw';
import { ParadigmExplorer } from './components/ParadigmExplorer';
import { BenchmarkMatrix } from './components/BenchmarkMatrix';
import { RenderingSandbox } from './components/RenderingSandbox';
import { CwsrDeepDive } from './components/CwsrDeepDive';
import { GitHubExportModal } from './components/GitHubExportModal';

export default function App() {
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedFooter, setCopiedFooter] = useState(false);

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(researchMarkdown);
      setCopiedFooter(true);
      setTimeout(() => setCopiedFooter(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleDownloadAll = () => {
    const blob = new Blob([researchMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'RESEARCH.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#18181B]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 border-b border-[#DFDBD2]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-lg font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            Rendering Monograph
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
            <a href="#survey" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Survey
            </a>
            <a href="#matrix" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Matrix
            </a>
            <a href="#sandbox" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Live Sandbox
            </a>
            <a href="#novel-method" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Novel Method
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export GitHub MD
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Hero & Abstract */}
        <section className="py-16 md:py-20 border-b border-[#DFDBD2]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-4">
              <span>Technical Research Survey</span>
              <span aria-hidden="true">·</span>
              <span>Funded by Vortex Systems</span>
              <span aria-hidden="true">·</span>
              <span>Principal Author: Ilija Veljkovic</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-8">
                <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-[#18181B] leading-[1.08] mb-6">
                  Next-Generation Game Rendering &amp; Vortex-CWSR Synthesis
                </h1>
                <p className="text-base md:text-lg text-[#3F3F46] leading-relaxed max-w-2xl mb-8">
                  An exhaustive architectural study funded with the engineering and compute resources of{' '}
                  <strong className="font-semibold text-[#18181B]">Vortex Systems</strong>, surveying every emerging paradigm replacing classic triangle rasterization—culminating in an original frequency-domain rendering method:{' '}
                  <strong className="font-semibold text-[#18181B]">
                    Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)
                  </strong>.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="#sandbox"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#18181B] text-[#FAF8F4] hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0"
                  >
                    Open Live Sandbox
                    <ArrowDownRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadAll}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#DFDBD2] bg-[#F2EFE9] text-[#18181B] hover:bg-[#E7E3DA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download RESEARCH.md
                  </button>
                </div>
              </div>

              {/* Clean Curatorial Summary Column */}
              <aside className="lg:col-span-4 bg-[#F2EFE9] border border-[#DFDBD2] rounded-xl p-6">
                <h2 className="font-serif text-lg font-semibold text-[#18181B] mb-4">
                  Monograph Scope
                </h2>
                <dl className="divide-y divide-[#DFDBD2] text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Surveyed Paradigms</dt>
                    <dd className="font-mono tabular-nums font-medium text-[#18181B] text-right whitespace-nowrap">
                      8 Modern + 1 Novel
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Proposed Method</dt>
                    <dd className="font-mono font-medium text-[#1D4ED8] text-right whitespace-nowrap">
                      Vortex-CWSR
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Research Sponsor</dt>
                    <dd className="font-medium text-[#18181B] text-right whitespace-nowrap">
                      Vortex Systems
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#57534E] shrink-0">Principal Credit</dt>
                    <dd className="font-medium text-[#18181B] text-right whitespace-nowrap">
                      Ilija Veljkovic
                    </dd>
                  </div>
                </dl>
              </aside>
            </div>
          </div>
        </section>

        {/* Section 01: Taxonomy & Explorer */}
        <ParadigmExplorer />

        {/* Section 02: Comparative Benchmark Matrix */}
        <BenchmarkMatrix />

        {/* Section 03: Live Interactive Rendering Sandbox */}
        <RenderingSandbox />

        {/* Section 04: Newly Invented Rendering Method (CWSR) */}
        <CwsrDeepDive />

        {/* Section 05: GitHub Export & Full Credit Attribution */}
        <section id="attribution" className="py-16 bg-[#F2EFE9]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <p className="text-xs font-mono tracking-wide text-[#57534E] mb-3">
              05. Authorship, Funding &amp; GitHub Publication
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-semibold text-[#18181B] mb-4">
              Research Credit, Funding &amp; Attribution
            </h2>
            <p className="text-base text-[#3F3F46] leading-relaxed mb-8">
              All conceptual authorship, synthesis of modern rendering architectures, and original invention credit for{' '}
              <strong className="font-semibold text-[#18181B]">
                Vortex Causal Wavelet-SDF Rendering (Vortex-CWSR)
              </strong>{' '}
              belong exclusively to{' '}
              <strong className="font-semibold text-[#1D4ED8]">Ilija Veljkovic</strong>. This research was funded and supported using the engineering and compute resources of{' '}
              <strong className="font-semibold text-[#18181B]">Vortex Systems</strong>.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#DFDBD2] bg-[#FAF8F4] text-[#18181B] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
              >
                {copiedFooter ? <Check className="w-4 h-4 text-[#14532D]" /> : <Copy className="w-4 h-4" />}
                {copiedFooter ? 'Copied Full RESEARCH.md' : 'Copy Markdown to Clipboard'}
              </button>
              <button
                type="button"
                onClick={handleDownloadAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download RESEARCH.md
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DFDBD2] bg-[#FAF8F4] py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#57534E]">
          <span>
            Vortex-CWSR Research Monograph · Credited to{' '}
            <strong className="font-medium text-[#18181B]">Ilija Veljkovic</strong> · Funded by{' '}
            <strong className="font-medium text-[#18181B]">Vortex Systems</strong>
          </span>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="hover:text-[#18181B] underline underline-offset-4 cursor-pointer"
          >
            Inspect Full RESEARCH.md Source
          </button>
        </div>
      </footer>

      <GitHubExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        markdownContent={researchMarkdown}
      />
    </div>
  );
}
