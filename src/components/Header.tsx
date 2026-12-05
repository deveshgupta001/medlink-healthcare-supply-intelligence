import {Plus} from 'lucide-react';
import type {WorkspaceTabId} from '../types/supplyChain';

interface HeaderProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  onOpenAddModal: () => void;
}

const NAV_ITEMS: Array<{id: WorkspaceTabId; label: string}> = [
  {id: 'overview', label: 'Inventory'},
  {id: 'expiry', label: 'Expiry Risk'},
  {id: 'redistribution', label: 'Redistribution'},
  {id: 'procurement', label: 'Procurement'},
  {id: 'intelligence', label: 'AI Intelligence'},
];

/**
 * Three-zone clinical top navigation bar adhering to single-line layout rules.
 */
export function Header({activeTab, onSelectTab, onOpenAddModal}: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#main-content"
          className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          MedLink
        </a>

        <nav
          aria-label="Primary workspace navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'border-sky-700 text-sky-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add / Update Stock</span>
          </button>
        </div>
      </div>
    </header>
  );
}
