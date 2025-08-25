import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const friends = [
  { name: "HectorBat", status: "online", country: "UK" },
  { name: "HectorBat", status: "online", country: "UK" },
  { name: "HectorBat", status: "online", country: "UK" },
  { name: "LongerHectorBat", status: "online", country: "UK" },
  { name: "HectorBat", status: "online", country: "UK" },
];

export function FriendsList() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            FRIENDS
          </CardTitle>
          <button className="text-xs text-primary hover:underline">
            See more ›
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {friends.map((friend, index) => (
          <div
            key={index}
            className="flex items-center gap-2 p-2 rounded hover:bg-muted/50"
          >
            <Avatar className="h-6 w-6">
              <AvatarImage src="/focused-chess-player.png" />
              <AvatarFallback className="bg-destructive text-destructive-foreground text-xs">
                H
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-foreground flex-1">
              {friend.name}
            </span>
            <img src="/uk-flag.png" alt={friend.country} className="h-3" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
