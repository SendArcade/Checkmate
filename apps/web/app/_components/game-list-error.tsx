import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, RefreshCw } from "lucide-react";

export const GameListError = ({ onRetry }: { onRetry: () => void }) => {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-8 text-center">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
        <h3 className="text-lg font-semibold mb-2">Failed to load games</h3>
        <p className="text-muted-foreground mb-4">
          Something went wrong while fetching the game list. Please try again.
        </p>
        <Button onClick={onRetry} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Try Again
        </Button>
      </CardContent>
    </Card>
  );
};