import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Umbrella,
  Trees,
  Building2,
  Mountain,
  Waves,
  Gem,
  Wheat,
  Palmtree,
  Home,
  Palette,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const CATEGORY_ITEMS = [
  { key: 'All', label: 'All stays', icon: Sparkles },
  { key: 'Beachfront', label: 'Beachfront', icon: Umbrella },
  { key: 'Cabins', label: 'Cabins', icon: Trees },
  { key: 'City', label: 'City', icon: Building2 },
  { key: 'Mountain', label: 'Mountain', icon: Mountain },
  { key: 'Lakefront', label: 'Lakefront', icon: Waves },
  { key: 'Luxury', label: 'Luxury', icon: Gem },
  { key: 'Countryside', label: 'Countryside', icon: Wheat },
  { key: 'Tropical', label: 'Tropical', icon: Palmtree },
  { key: 'Tiny homes', label: 'Tiny homes', icon: Home },
  { key: 'Design', label: 'Design', icon: Palette },
];

export default function CategoryBar({
  selectedCategory,
  onSelectCategory,
  activeFilterCount,
  onOpenFilters,
}) {
  const scrollerRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScroll();
    window.addEventListener('resize', syncScroll);
    return () => window.removeEventListener('resize', syncScroll);
  }, [syncScroll]);

  const scrollCategories = (dir) => {
    scrollerRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-neutral-200/75 bg-white/80 p-2 shadow-[0_4px_20px_rgba(20,20,22,0.04)] backdrop-blur-md">
      <div className="relative min-w-0 flex-1">
        {canPrev && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-white via-white/95 to-transparent pr-6">
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="Scroll categories left"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-800 shadow-sm transition hover:scale-105 hover:border-neutral-900"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div
          ref={scrollerRef}
          onScroll={syncScroll}
          role="group"
          aria-label="Filter by stay category"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-1 py-0.5"
        >
          {CATEGORY_ITEMS.map((item) => {
            const isActive = (selectedCategory || 'All') === item.key;
            const IconComponent = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectCategory(item.key)}
                aria-pressed={isActive}
                className={`group inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-neutral-900 text-white shadow-[0_6px_16px_rgba(18,18,21,0.22)]'
                    : 'bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <IconComponent
                  className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-[#FFE6B8]' : 'text-neutral-500 group-hover:text-neutral-900'
                  }`}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>

        {canNext && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-white via-white/95 to-transparent pl-6">
            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="Scroll categories right"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-800 shadow-sm transition hover:scale-105 hover:border-neutral-900"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenFilters}
        className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2 text-xs font-bold text-neutral-900 transition hover:border-neutral-900 hover:bg-white hover:shadow-sm sm:text-sm"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Filters</span>
        {activeFilterCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
            {activeFilterCount}
          </span>
        )}
      </button>
    </div>
  );
}
