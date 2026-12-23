import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn("bg-muted animate-pulse rounded-md", className)}
      {...props}
    />
  );
}

function ProjectGridSkeleton({ count = 6 }: { count?: number }) {
  const keys = Array.from(
    { length: count },
    (_, index) => `project-card-${index + 1}`
  );
  // Cards only: the caller's grid lays them out.
  return keys.map((key) => (
    <div className="space-y-4" key={key}>
      <div className="bg-muted relative overflow-hidden rounded-lg">
        <div className="aspect-video">
          <Skeleton className="h-full w-full" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  ));
}

export { ProjectGridSkeleton, Skeleton };
