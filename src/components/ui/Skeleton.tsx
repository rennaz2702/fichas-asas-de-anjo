import type React from "react";

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

function Skeleton({ className = "", style }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={`skeleton-shimmer rounded-md ${className}`} style={style} />
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-6xl space-y-6 pb-10" aria-label="Carregando painel">
      <div className="rpg-card flex items-center justify-between p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rpg-card space-y-4 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-36" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SheetSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-6xl space-y-5 pb-12" aria-label="Carregando ficha">
      <div className="rpg-card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rpg-card space-y-3 p-5 lg:col-span-5">
          <Skeleton className="h-5 w-40" />
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
        <div className="rpg-card space-y-2.5 p-5 lg:col-span-7">
          <Skeleton className="h-5 w-48" />
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function GmSessionsSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto grid max-w-6xl gap-5 pb-12 md:grid-cols-12"
      aria-label="Carregando sessões"
    >
      <div className="rpg-card space-y-3 p-5 md:col-span-4">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <div className="rpg-card space-y-4 p-5 md:col-span-8">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      </div>
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto max-w-[1440px] space-y-4 pb-10"
      aria-label="Carregando mapa vetorial"
    >
      <div className="rpg-card flex items-center justify-between p-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-48" />
          <Skeleton className="h-6 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <div className="rpg-card p-4">
        <Skeleton className="h-[520px] w-full rounded-lg" />
      </div>
    </div>
  );
}
