"use client";

import { useEffect, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sanMoveList, type OnchainMove } from "@/lib/chess";
import { cn } from "@/lib/utils";

export function MoveList({
  moves,
  result,
}: {
  moves: OnchainMove[] | undefined;
  result?: string;
}) {
  const rows = useMemo(() => sanMoveList(moves ?? []), [moves]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [rows.length]);

  return (
    <Card className="bg-chess-navy-light border-border flex flex-col max-h-[420px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-base">Moves</CardTitle>
      </CardHeader>
      <CardContent className="overflow-y-auto flex-1">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No moves yet — white to play.
          </p>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={row.moveNumber}
                  className={cn(i === rows.length - 1 && "bg-chess-hover/60")}
                >
                  <td className="py-1 pl-2 pr-3 text-muted-foreground w-10 text-right">
                    {row.moveNumber}.
                  </td>
                  <td className="py-1 pr-3 font-medium text-white w-24">{row.white ?? ""}</td>
                  <td className="py-1 font-medium text-white">{row.black ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {result && (
          <div className="mt-3 rounded-md bg-primary/15 border border-primary/30 px-3 py-2 text-center text-sm font-semibold text-primary">
            {result}
          </div>
        )}
        <div ref={bottomRef} />
      </CardContent>
    </Card>
  );
}
