export default function ListingSkeleton({ count = 8 }) {
  return (
    <div className="listings-grid" aria-busy="true" aria-label="Loading stays">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="space-y-2.5">
          <div className="aspect-[4/3] w-full rounded-2xl skeleton" />
          <div className="flex items-center justify-between gap-4">
            <div className="h-4 w-2/3 rounded skeleton" />
            <div className="h-4 w-10 rounded skeleton" />
          </div>
          <div className="h-3.5 w-1/2 rounded skeleton" />
          <div className="h-4 w-1/3 rounded skeleton" />
        </div>
      ))}
    </div>
  );
}
