import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function WorkbenchSkeleton() {
  return (
    <main className="grid grid-cols-1 gap-4 lg:grid-cols-[430px_minmax(0,1fr)] lg:items-start">
      <section className="flex flex-col gap-4">
        {[0, 1, 2, 3, 4].map((index) => (
          <Card key={index} className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="h-7 w-7 rounded-md" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </Card>
        ))}
      </section>
      <section className="flex min-h-[560px] flex-col gap-4">
        <Card className="flex items-center gap-3 p-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </Card>
        <Card className="flex-1 bg-[#0B0F16] p-4">
          <Skeleton className="mb-3 h-4 w-24 bg-white/10" />
          <Skeleton className="mb-2 h-3 w-full bg-white/10" />
          <Skeleton className="mb-2 h-3 w-5/6 bg-white/10" />
          <Skeleton className="mb-2 h-3 w-3/4 bg-white/10" />
          <Skeleton className="h-3 w-1/2 bg-white/10" />
        </Card>
        <Skeleton className="h-[210px] w-full rounded-xl" />
      </section>
    </main>
  );
}
