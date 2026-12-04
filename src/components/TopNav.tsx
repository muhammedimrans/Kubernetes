import { Menu, Search } from 'lucide-react';
import type { AppTab } from '../types/k8s';

interface TopNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'practice', label: 'Practice' },
  { id: 'lab', label: 'Cluster Lab' },
  { id: 'cheatsheets', label: 'Cheatsheets' },
  { id: 'roadmap', label: 'Roadmap' },
];

export function TopNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  onToggleMobileMenu,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#DDD2C4] dark:border-[#2E2B26] bg-[#F4EBE0]/95 dark:bg-[#141311]/95 backdrop-blur-sm">
      <div className="h-full max-w-[1600px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle course navigation"
            className="lg:hidden p-2 -ml-2 rounded-lg text-[#1D1B18] dark:text-[#F2ECE4] hover:bg-[#EAE0D3] dark:hover:bg-[#24221E] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <a
            href="#learn"
            onClick={(e) => {
              e.preventDefault();
              onTabChange('learn');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#1D1B18] dark:text-[#F2ECE4] whitespace-nowrap shrink-0"
          >
            KubeScale
          </a>
        </div>

        {/* Zone 2: 5 Concise Single-Line Text Nav Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1D1B18] dark:text-[#F2ECE4]'
                    : 'text-[#665F55] dark:text-[#A39A8E] hover:text-[#1D1B18] dark:hover:text-[#F2ECE4]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#1D1B18] dark:bg-[#C5E6A6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (Global Search) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search lessons and commands"
            className="ink-btn flex items-center gap-2.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#1D1B18] dark:border-[#4A453D] bg-[#FCF9F4] dark:bg-[#1E1D1A] text-[#1D1B18] dark:text-[#F2ECE4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#665F55] dark:text-[#A39A8E]" />
            <span className="hidden sm:inline">Search course</span>
            <kbd className="hidden sm:inline text-[11px] font-mono text-[#665F55] dark:text-[#A39A8E] pl-1">
              Ctrl K
            </kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
