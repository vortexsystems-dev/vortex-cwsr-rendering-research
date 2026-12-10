import React, { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { PARADIGMS } from '../research/researchData';
import { filterAndSortBenchmarks, type ParadigmBenchmark } from '../research/cwsrMath';

type SortKey = 'frameBudgetMs' | 'vramEfficiencyScore' | 'lightingScore' | 'subPixelScore';

export const BenchmarkMatrix: React.FC = () => {
  const [category, setCategory] = useState<'All' | ParadigmBenchmark['category']>('All');
  const [sortBy, setSortBy] = useState<SortKey>('frameBudgetMs');

  const rows = filterAndSortBenchmarks(PARADIGMS, category, sortBy);

  return (
    <section id="matrix" className="py-16 border-b border-[#DFDBD2]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-xl">
            <p className="text-xs font-mono tracking-wide text-[#57534E] mb-2">
              02. Quantitative Comparison Matrix
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-semibold text-[#18181B]">
              Architectural Trade-Offs Across 1440p/60Hz Budgets
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DC] rounded-lg shrink-0 self-start lg:self-auto">
            {(['All', 'Geometry & Raster', 'Ray & Neural', 'Novel Proposal'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-[#FAF8F4] text-[#18181B] shadow-sm'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto bg-[#FAF8F4] border border-[#DFDBD2] rounded-xl">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#DFDBD2] bg-[#F2EFE9] text-xs font-mono text-[#57534E]">
                <th className="py-3.5 px-4 font-medium">Rendering Paradigm</th>
                <th className="py-3.5 px-4 font-medium">Primary Primitive</th>
                <th className="py-3.5 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => setSortBy('frameBudgetMs')}
                    className={`inline-flex items-center gap-1.5 cursor-pointer ${
                      sortBy === 'frameBudgetMs' ? 'text-[#1D4ED8] font-semibold' : 'hover:text-[#18181B]'
                    }`}
                  >
                    Est. Pass (ms)
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => setSortBy('vramEfficiencyScore')}
                    className={`inline-flex items-center gap-1.5 cursor-pointer ${
                      sortBy === 'vramEfficiencyScore' ? 'text-[#1D4ED8] font-semibold' : 'hover:text-[#18181B]'
                    }`}
                  >
                    VRAM Eff.
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => setSortBy('lightingScore')}
                    className={`inline-flex items-center gap-1.5 cursor-pointer ${
                      sortBy === 'lightingScore' ? 'text-[#1D4ED8] font-semibold' : 'hover:text-[#18181B]'
                    }`}
                  >
                    GI &amp; Lighting
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => setSortBy('subPixelScore')}
                    className={`inline-flex items-center gap-1.5 cursor-pointer ${
                      sortBy === 'subPixelScore' ? 'text-[#1D4ED8] font-semibold' : 'hover:text-[#18181B]'
                    }`}
                  >
                    Sub-Pixel Scale
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDBD2] text-sm">
              {rows.map((row) => {
                const isNovel = row.category === 'Novel Proposal';
                return (
                  <tr
                    key={row.id}
                    className={isNovel ? 'bg-[#1D4ED8]/[0.04]' : 'hover:bg-[#F2EFE9]/60 transition-colors'}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18181B]">
                        {row.name}
                      </div>
                      <div className="text-xs text-[#57534E] mt-0.5">{row.category}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#3F3F46]">{row.primitive}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#18181B]">
                      {row.frameBudgetMs.toFixed(1)} ms
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#18181B]">
                      {row.vramEfficiencyScore}/10
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#18181B]">
                      {row.lightingScore}/10
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#1D4ED8] font-medium">
                      {row.subPixelScore}/10
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#57534E] mt-3">
          Note: Frame budget estimates reflect representative 1440p internal GPU compute/raster pass costs on mid-high discrete GPUs (2025–2026 architecture class) for comparative scaling analysis.
        </p>
      </div>
    </section>
  );
};
