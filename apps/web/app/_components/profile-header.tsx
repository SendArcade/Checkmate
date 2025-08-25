import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

export function ProfileHeader() {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src="/chess-player-avatar.png" />
            <AvatarFallback className="bg-primary text-primary-foreground">GC</AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-foreground">GreenCat_0</h1>
              <img src="/american-flag-waving.png" alt="USA" className="h-5" />
              <Badge variant="secondary" className="bg-muted">
                <div className="w-2 h-2 bg-primary rounded-full mr-1" />
                Online
              </Badge>
            </div>

            <p className="text-muted-foreground mb-3">Joined Sep 11, 2019</p>

            <div className="flex gap-6 text-sm">
              <div>
                <span className="font-semibold text-foreground">12</span>
                <span className="text-muted-foreground ml-1">followers</span>
              </div>
              <div>
                <span className="font-semibold text-foreground">2234</span>
                <span className="text-muted-foreground ml-1">games</span>
              </div>
              <div>
                <span className="font-semibold text-foreground">234</span>
                <span className="text-muted-foreground ml-1">awards</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
