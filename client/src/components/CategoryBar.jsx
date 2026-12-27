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
  Map as MapIcon,
  LayoutGrid,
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
  showMap,
  onToggleMap,
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-neutral-200 pb-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
      <div
        role="group"
        aria-label="Filter by stay category"
        className="no-scrollbar flex items-center gap-6 overflow-x-auto pb-1"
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
              className={`group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2 text-xs font-medium transition ${
                isActive
                  ? 'border-neutral-900 text-neutral-900'
                  : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-800'
              }`}
            >
              <IconComponent className="h-5 w-5" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenFilters}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMap}
          aria-pressed={showMap}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800"
        >
          {showMap ? (
            <>
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>List</span>
            </>
          ) : (
            <>
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>Map</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
