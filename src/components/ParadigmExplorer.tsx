import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PARADIGMS, type ParadigmDetail } from '../research/researchData';

type CategoryFilter = 'All' | ParadigmDetail['category'];

const FILTERS: CategoryFilter[] = ['All', 'Geometry & Raster', 'Ray & Neural', 'Novel Proposal'];

export const ParadigmExplorer: React.FC = () => {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(PARADIGMS[0].id);

  const visibleParadigms =
    filter === 'All' ? PARADIGMS : PARADIGMS.filter((p) => p.category === filter);

  const activeParadigm =
    visibleParadigms.find((p) => p.id === selectedId) ?? visibleParadigms[0] ?? PARADIGMS[0];

  return (
    <section id="survey" className="py-16 border-b border-[#DFDBD2]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-mono tracking-wide text-[#57534E] mb-2">
              01. Comprehensive Rendering Taxonomy
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-semibold text-[#18181B]">
              All Modern &amp; Emerging Game Rendering Architectures
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DC] rounded-lg shrink-0 self-start lg:self-auto">
            {FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFilter(cat);
                  const nextList = cat === 'All' ? PARADIGMS : PARADIGMS.filter((p) => p.category === cat);
                  if (nextList.length > 0 && !nextList.some((p) => p.id === selectedId)) {
                    setSelectedId(nextList[0].id);
                  }
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === cat
                    ? 'bg-[#FAF8F4] text-[#18181B] shadow-sm'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Index List (5/12) */}
          <div className="lg:col-span-5 divide-y divide-[#DFDBD2] border-y border-[#DFDBD2]">
            {visibleParadigms.map((p) => {
              const isActive = p.id === activeParadigm.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left py-4 px-3 transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                    isActive ? 'bg-[#F2EFE9]' : 'hover:bg-[#F2EFE9]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#57534E] mb-1">
                      <span className="font-mono">{p.indexLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.yearWave}</span>
                    </div>
                    <div
                      className={`font-serif text-lg font-medium leading-snug ${
                        isActive ? 'text-[#1D4ED8]' : 'text-[#18181B]'
                      }`}
                    >
                      {p.name}
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 mt-2 shrink-0 transition-transform ${
                      isActive ? 'text-[#1D4ED8] translate-x-0.5' : 'text-[#A8A29E]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right Monograph Detail (7/12) */}
          <article className="lg:col-span-7 bg-[#F2EFE9] border border-[#DFDBD2] rounded-xl p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-3">
              <span className="font-mono font-medium text-[#1D4ED8]">
                Paradigm {activeParadigm.indexLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeParadigm.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeParadigm.yearWave}</span>
            </div>

            <h3 className="font-serif text-2xl md:text-3xl font-semibold text-[#18181B] mb-4">
              {activeParadigm.name}
            </h3>

            <p className="text-[15px] text-[#3F3F46] leading-relaxed mb-6">
              {activeParadigm.summary}
            </p>

            {/* Pipeline Flow */}
            <div className="mb-6">
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#57534E] mb-3">
                GPU Execution Pipeline
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                {activeParadigm.pipelineSteps.map((step, idx) => (
                  <React.Fragment key={step}>
                    <span className="text-xs font-medium text-[#18181B] bg-[#FAF8F4] border border-[#DFDBD2] rounded-md px-3 py-1.5">
                      {idx + 1}. {step}
                    </span>
                    {idx < activeParadigm.pipelineSteps.length - 1 && (
                      <span className="text-[#A8A29E] text-xs" aria-hidden="true">
                        →
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Key Formula */}
            <div className="mb-6 bg-[#FAF8F4] border border-[#DFDBD2] rounded-lg p-4">
              <code className="block font-mono text-xs md:text-sm text-[#1E3A8A] overflow-x-auto">
                {activeParadigm.keyEquation}
              </code>
              <p className="text-xs text-[#57534E] mt-2">{activeParadigm.equationCaption}</p>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#DFDBD2]">
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#14532D] mb-2">
                  Architectural Strengths
                </h4>
                <ul className="space-y-2 text-sm text-[#3F3F46]">
                  {activeParadigm.strengths.map((s) => (
                    <li key={s} className="leading-relaxed">
                      • {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#9A3412] mb-2">
                  Known Bottlenecks
                </h4>
                <ul className="space-y-2 text-sm text-[#3F3F46]">
                  {activeParadigm.weaknesses.map((w) => (
                    <li key={w} className="leading-relaxed">
                      • {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Reference Implementations */}
            <div className="mt-6 pt-4 border-t border-[#DFDBD2] flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
              <span className="font-medium text-[#18181B]">Reference Systems:</span>
              {activeParadigm.realWorldExamples.map((ex, idx) => (
                <React.Fragment key={ex}>
                  <span>{ex}</span>
                  {idx < activeParadigmsLengthMinusOne(activeParadigm.realWorldExamples.length) && (
                    <span aria-hidden="true">·</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

function activeParadigmsLengthMinusOne(len: number): number {
  return len - 1;
}
