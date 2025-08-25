import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const GameListSkeleton = () => {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <Skeleton className="h-6 w-20" />
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-muted/30">
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-14" />
            </div>
            <div className="min-w-0">
              <Skeleton className="h-4 w-12" />
            </div>
          </div>
          {/* Skeleton Rows */}
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 border-b border-border"
            >
              {/* Game ID and Status */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-12" />
                </div>
              </div>

              {/* Players */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-2 h-2 rounded-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-2 h-2 rounded-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>

              {/* Wager */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Skeleton className="w-4 h-4" />
                <Skeleton className="h-4 w-16" />
              </div>

              {/* Result */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Skeleton className="h-4 w-12" />
              </div>

              {/* Action Button */}
              <div className="min-w-0">
                <Skeleton className="h-8 w-16" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};