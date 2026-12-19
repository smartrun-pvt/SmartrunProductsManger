import React from 'react';
import { Zap, HardHat, Wrench, Tag } from 'lucide-react';
import { ProductCategory } from '../types';

export type ActiveSectionTab = 'all' | ProductCategory | 'technicians' | 'offers';

export interface SectionTabCounts {
  allProducts: number | null;
  electrical: number | null;
  construction: number | null;
  technicians: number | null;
  offers: number | null;
}

interface SectionTabsBarProps {
  activeTab: ActiveSectionTab;
  counts: SectionTabCounts;
  onSelectCategory: (category: 'all' | ProductCategory) => void;
  onNavigateToTechnicians: () => void;
  onNavigateToOffers: () => void;
}

export function SectionTabsBar({
  activeTab,
  counts,
  onSelectCategory,
  onNavigateToTechnicians,
  onNavigateToOffers,
}: SectionTabsBarProps) {
  return (
    <div
      id="section-tabs-navbar"
      className="flex items-center gap-1 py-1.5 overflow-x-auto font-mono text-[11px]"
      role="tablist"
      aria-label="Catalog and Operations Navigation"
    >
      <button
        id="tab-category-all"
        type="button"
        role="tab"
        aria-selected={activeTab === 'all'}
        onClick={() => onSelectCategory('all')}
        className={`px-3.5 py-1.5 uppercase tracking-wider transition whitespace-nowrap cursor-pointer border ${
          activeTab === 'all'
            ? 'bg-white text-[#2e4a3d] font-bold shadow-2xs border-white'
            : 'border-transparent text-white/80 hover:text-white hover:bg-white/10'
        }`}
      >
        All Categories{counts.allProducts !== null ? ` (${counts.allProducts})` : ''}
      </button>

      <button
        id="tab-category-electrical"
        type="button"
        role="tab"
        aria-selected={activeTab === 'electrical'}
        onClick={() => onSelectCategory('electrical')}
        className={`px-3.5 py-1.5 uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
          activeTab === 'electrical'
            ? 'bg-white text-[#2e4a3d] font-bold shadow-2xs border-white'
            : 'border-transparent text-white/80 hover:text-white hover:bg-white/10'
        }`}
      >
        <Zap className={`w-3.5 h-3.5 ${activeTab === 'electrical' ? 'text-[#2e4a3d]' : 'text-white/80'}`} />
        <span>Electrical{counts.electrical !== null ? ` (${counts.electrical})` : ''}</span>
      </button>

      <button
        id="tab-category-construction"
        type="button"
        role="tab"
        aria-selected={activeTab === 'construction'}
        onClick={() => onSelectCategory('construction')}
        className={`px-3.5 py-1.5 uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
          activeTab === 'construction'
            ? 'bg-white text-[#2e4a3d] font-bold shadow-2xs border-white'
            : 'border-transparent text-white/80 hover:text-white hover:bg-white/10'
        }`}
      >
        <HardHat className={`w-3.5 h-3.5 ${activeTab === 'construction' ? 'text-[#2e4a3d]' : 'text-white/80'}`} />
        <span>Construction{counts.construction !== null ? ` (${counts.construction})` : ''}</span>
      </button>

      <button
        id="tab-nav-technicians"
        type="button"
        role="tab"
        aria-selected={activeTab === 'technicians'}
        onClick={onNavigateToTechnicians}
        className={`px-3.5 py-1.5 uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
          activeTab === 'technicians'
            ? 'bg-white text-[#2e4a3d] font-bold shadow-2xs border-white'
            : 'border-transparent text-white/80 hover:text-white hover:bg-white/10 hover:border-white/15'
        }`}
        title="View & manage certified field technicians & service specialists roster"
      >
        <Wrench className={`w-3.5 h-3.5 ${activeTab === 'technicians' ? 'text-[#2e4a3d]' : 'text-white/80'}`} />
        <span>Technicians</span>
        {counts.technicians !== null && (
          <span className={`text-[10px] font-semibold ${activeTab === 'technicians' ? 'text-[#2e4a3d]' : 'text-white/75'}`}>
            ({counts.technicians})
          </span>
        )}
      </button>

      <button
        id="tab-nav-offers"
        type="button"
        role="tab"
        aria-selected={activeTab === 'offers'}
        onClick={onNavigateToOffers}
        className={`px-3.5 py-1.5 uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
          activeTab === 'offers'
            ? 'bg-white text-[#2e4a3d] font-bold shadow-2xs border-white'
            : 'border-transparent text-white/80 hover:text-white hover:bg-white/10 hover:border-white/15'
        }`}
        title="View & manage active product promotions, discount codes, and coupons"
      >
        <Tag className={`w-3.5 h-3.5 ${activeTab === 'offers' ? 'text-[#2e4a3d]' : 'text-white/80'}`} />
        <span>Offers</span>
        {counts.offers !== null && (
          <span className={`text-[10px] font-semibold ${activeTab === 'offers' ? 'text-[#2e4a3d]' : 'text-white/75'}`}>
            ({counts.offers})
          </span>
        )}
      </button>
    </div>
  );
}
