import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';

interface GitHubExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  markdownContent: string;
}

export const GitHubExportModal: React.FC<GitHubExportModalProps> = ({
  isOpen,
  onClose,
  markdownContent,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-[#FAF8F4] border border-[#DFDBD2] rounded-xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DFDBD2]">
          <div>
            <h2 id="export-modal-title" className="font-serif text-xl font-semibold text-[#18181B]">
              GitHub-Ready Research Paper (RESEARCH.md)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Complete English monograph · Credited to Ilija Veljkovic · Funded with Vortex Systems resources
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#18181B] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <pre className="bg-[#F2EFE9] border border-[#DFDBD2] rounded-lg p-4 text-xs font-mono text-[#18181B] whitespace-pre-wrap leading-relaxed">
            {markdownContent}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#DFDBD2] bg-[#F2EFE9] rounded-b-xl">
          <span className="text-xs text-[#57534E]">
            Also saved directly in your project root as <code className="font-mono">/RESEARCH.md</code>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#DFDBD2] bg-[#FAF8F4] text-[#18181B] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#14532D]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Markdown' : 'Copy for GitHub'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download RESEARCH.md
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
