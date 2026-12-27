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
    <div className="flex items-center gap-3 border-b border-neutral-200/80 pb-3 pt-1">
      <div className="relative min-w-0 flex-1">
        {canPrev && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-white via-white/95 to-transparent pr-6">
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="Scroll categories left"
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 shadow-sm transition hover:scale-105 hover:border-neutral-900"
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
          className="no-scrollbar flex items-center gap-6 overflow-x-auto px-1 pb-1 sm:gap-7"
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
                className={`group relative flex shrink-0 flex-col items-center gap-1.5 pb-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'text-neutral-900 font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:scale-x-0 after:rounded-full after:bg-neutral-300 after:transition-transform after:duration-200 hover:after:scale-x-100'
                }`}
              >
                <IconComponent
                  className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5"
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
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 shadow-sm transition hover:scale-105 hover:border-neutral-900"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenFilters}
        className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 shadow-xs transition hover:border-neutral-900 hover:shadow-sm sm:text-sm"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Filters</span>
        {activeFilterCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-[11px] font-bold text-white">
            {activeFilterCount}
          </span>
        )}
      </button>
    </div>
  );
}
