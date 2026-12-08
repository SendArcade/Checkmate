"use client";

import Link from "next/link";
import { Identicon } from "./identicon";
import { shortAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PlayerLink({
  address,
  size = 24,
  showAvatar = true,
  className,
}: {
  address: string;
  size?: number;
  showAvatar?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/u/${address}`}
      className={cn(
        "inline-flex items-center gap-1.5 text-sm hover:text-primary hover:underline min-w-0",
        className
      )}
      title={address}
    >
      {showAvatar && <Identicon address={address} size={size} />}
      <span className="truncate">{shortAddress(address)}</span>
    </Link>
  );
}
