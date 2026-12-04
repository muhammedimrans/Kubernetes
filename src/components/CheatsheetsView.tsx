import { useState } from 'react';
import { Check, Copy, ExternalLink, FileText, Search } from 'lucide-react';
import { CHEATSHEET_COMMANDS, CKA_EXAM_DOMAINS, YAML_TEMPLATES } from '../data/labsAndCheatsheets';

const CATEGORIES = [
  'All',
  'Core & Pods',
  'Deployments & Scaling',
  'Services & Networking',
  'Istio & Gateway',
  'Storage & Config',
  'RBAC & Security',
  'Troubleshooting & CKA',
] as const;

export function CheatsheetsView() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const q = query.trim().toLowerCase();
  const filteredCommands = CHEATSHEET_COMMANDS.filter((item) => {
    const matchesCat = category === 'All' || item.category === category;
    const matchesQuery =
      !q ||
      item.command.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const filteredTemplates = YAML_TEMPLATES.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.yaml.toLowerCase().includes(q)
  );

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6">
      <div className="max-w-[1320px] mx-auto space-y-6">
        {/* Header & Search */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
              Official Documentation Patterns · kubectl, Production YAML &amp; CKA Guide
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4]">
              Kubernetes Commands, YAML &amp; CKA Cheatsheets
            </h1>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#665F55] dark:text-[#A39A8E]" />
            <input
              type="search"
              aria-label="Filter cheatsheet commands and YAML templates"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter kubectl, Istio, etcd, RBAC..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD2C4] dark:border-[#3A3630] bg-[#FCF9F4] dark:bg-[#1C1B18] text-sm text-[#1D1B18] dark:text-[#F2ECE4] placeholder:text-[#7D7468] focus:outline-none focus:border-[#1D1B18] dark:focus:border-[#C5E6A6]"
            />
          </div>
        </div>

        {/* Category Segmented Filter */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#C5E6A6] text-[#1D1B18] border border-[#1D1B18]'
                  : 'bg-[#FCF9F4] dark:bg-[#1C1B18] text-[#5C554C] dark:text-[#B5ACA0] border border-[#DDD2C4] dark:border-[#2E2B26] hover:bg-[#EFE5D8] dark:hover:bg-[#262420]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Essential kubectl Command Matrix */}
        <section className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5DACB] dark:border-[#2B2823] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
              Essential CLI Reference ({filteredCommands.length})
            </h2>
            <span className="text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
              kubectl · etcdctl · istioctl
            </span>
          </div>

          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#665F55] dark:text-[#A39A8E]">
              No commands match “{query}”. Try searching for “deploy”, “istio”, or “etcd”.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE5D8] dark:divide-[#262420]">
              {filteredCommands.map((cmd) => (
                <div
                  key={cmd.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#FAF6F0] dark:hover:bg-[#22201C] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-mono text-[#665F55] dark:text-[#A39A8E]">
                      {cmd.category}
                    </div>
                    <code className="block text-xs sm:text-[13px] font-mono font-semibold text-[#1D1B18] dark:text-[#C5E6A6] break-all">
                      $ {cmd.command}
                    </code>
                    <p className="text-xs text-[#5C554C] dark:text-[#B5ACA0]">{cmd.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(cmd.id, cmd.command)}
                    aria-label={`Copy command ${cmd.command}`}
                    className="shrink-0 self-start md:self-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#3A3630] bg-[#FCF9F4] dark:bg-[#171613] text-xs font-medium text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#EFE5D8] dark:hover:bg-[#282621] cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === cmd.id ? (
                      <Check className="w-3.5 h-3.5 text-[#4F772D] dark:text-[#C5E6A6]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === cmd.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Production YAML Templates */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
            Production YAML Manifest Blueprints
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] overflow-hidden flex flex-col"
              >
                <div className="p-4 border-b border-[#E5DACB] dark:border-[#2B2823] flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono text-[#665F55] dark:text-[#A39A8E]">
                      {tpl.category}
                    </div>
                    <h3 className="text-sm font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                      {tpl.title}
                    </h3>
                    <p className="text-xs text-[#5C554C] dark:text-[#B5ACA0]">{tpl.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(tpl.id, tpl.yaml)}
                    className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#3A3630] text-xs font-medium text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#EFE5D8] dark:hover:bg-[#282621] cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === tpl.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === tpl.id ? 'Copied' : 'Copy YAML'}</span>
                  </button>
                </div>
                <pre className="p-4 bg-[#161513] text-[#EFE9DF] text-[11.5px] font-mono overflow-x-auto leading-relaxed flex-1">
                  {tpl.yaml}
                </pre>
              </article>
            ))}
          </div>
        </section>

        {/* CKA Exam Domain Weights + Attached KPLABS CKA PDF Companion */}
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-5">
          <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
              Certified Kubernetes Administrator (CKA) Exam Domains
            </h2>
            <div className="space-y-3">
              {CKA_EXAM_DOMAINS.map((d) => (
                <div key={d.domain} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D1B18] dark:text-[#F2ECE4]">{d.domain}</span>
                    <span className="font-mono font-bold tabular-nums text-[#4F772D] dark:text-[#C5E6A6]">
                      {d.weight}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EFE5D8] dark:bg-[#2B2823] overflow-hidden">
                    <div
                      className="h-full bg-[#4F772D] dark:bg-[#A5D47A]"
                      style={{ width: `${d.weight * 3}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#5C554C] dark:text-[#A39A8E]">{d.topics}</p>
                </div>
              ))}
            </div>
          </div>

          {/* KPLABS CKA PDF Slide Deck Reference */}
          <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] bg-[#FCF9F4] dark:bg-[#1C1B18] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#665F55] dark:text-[#A39A8E]">
                <FileText className="w-4 h-4 text-[#4F772D] dark:text-[#C5E6A6]" />
                <span>Attached Reference Deck · 753 Slides</span>
              </div>
              <h2 className="text-base font-bold text-[#1D1B18] dark:text-[#F2ECE4]">
                KPLABS CKA Study Guide PDF
              </h2>
              <p className="text-xs leading-relaxed text-[#5C554C] dark:text-[#B5ACA0]">
                Your uploaded CKA slide deck (6th May 2026 release) is bundled directly with this workspace for side-by-side review alongside the interactive lessons and labs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowPdfPreview((v) => !v)}
                className="ink-btn px-3.5 py-2 rounded-xl border border-[#1D1B18] bg-[#C5E6A6] text-xs font-bold text-[#1D1B18] cursor-pointer whitespace-nowrap"
              >
                {showPdfPreview ? 'Hide Inline Reader' : 'Preview PDF Inline'}
              </button>
              <a
                href="/assets/aistudio/KPLABS_CKA_PPT_6th_May_2026_d173c223.pdf"
                download="KPLABS_CKA_Study_Deck.pdf"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DDD2C4] dark:border-[#3A3630] text-xs font-semibold text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#EFE5D8] dark:hover:bg-[#262420] whitespace-nowrap"
              >
                <span>Download PDF</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>

        {showPdfPreview && (
          <div className="rounded-2xl border border-[#DDD2C4] dark:border-[#2E2B26] overflow-hidden bg-[#FCF9F4] dark:bg-[#1C1B18]">
            <iframe
              title="KPLABS CKA Study Guide PDF"
              src="/assets/aistudio/KPLABS_CKA_PPT_6th_May_2026_d173c223.pdf"
              className="w-full h-[640px]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
