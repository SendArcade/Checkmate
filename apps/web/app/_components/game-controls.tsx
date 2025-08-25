import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export function GameControls() {
  return (
    <div className="space-y-4">
      {/* Play/Tournament Toggle */}
      <Card>
        <CardContent className="p-4">
          <div className="flex rounded-lg bg-muted p-1">
            <Button variant="default" className="flex-1 bg-chess-green hover:bg-chess-green-dark">
              PLAY
            </Button>
            <Button variant="ghost" className="flex-1">
              TOURNAMENTS
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Time Controls */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">5 mins</span>
            <span className="text-sm text-muted-foreground">Standard</span>
          </div>

          <Button className="w-full bg-chess-green hover:bg-chess-green-dark text-white">Play</Button>

          <Button variant="outline" className="w-full bg-transparent">
            Less options
          </Button>
        </CardContent>
      </Card>

      {/* Game Options */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <Button variant="outline" className="w-full justify-start bg-transparent">
            vs Friend
          </Button>
          <Button variant="outline" className="w-full justify-start bg-transparent">
            vs Random
          </Button>

          <div className="flex space-x-2">
            <Button className="flex-1 bg-chess-orange hover:bg-chess-orange/90">Rated</Button>
            <Button className="flex-1 bg-chess-pink hover:bg-chess-pink/90">Unrated</Button>
          </div>

          <div className="flex items-center justify-between text-sm">
            <Button variant="ghost" size="sm">
              -100
            </Button>
            <span className="text-muted-foreground">Range</span>
            <Button variant="ghost" size="sm">
              +100
            </Button>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-muted-foreground">I play as</span>
            <div className="flex space-x-2">
              <div className="w-6 h-6 bg-white rounded-full border-2 border-muted"></div>
              <div className="w-6 h-6 bg-black rounded-full border-2 border-chess-green"></div>
            </div>
            <span className="text-sm text-muted-foreground">Either</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
