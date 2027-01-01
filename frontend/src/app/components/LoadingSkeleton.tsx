export function NowSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.16fr_1fr_1fr]" aria-hidden="true">
      <div className="skeleton h-44 md:h-64 xl:h-[300px]" />
      <div className="skeleton hidden md:block md:h-64 xl:h-[300px]" />
      <div className="skeleton hidden xl:block xl:h-[300px]" />
    </div>
  );
}

export function CardGridSkeleton() {
  return (
    <div className="card-grid" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton aspect-[1/2]" />)}
    </div>
  );
}

export function RowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4">
          <div className="skeleton h-20 w-14 flex-none" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-4 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
