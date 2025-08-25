import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Settings, Maximize2 } from "lucide-react"

export function ChessBoard() {
  // Chess pieces in starting position
  const initialBoard = [
    ["♜", "♞", "♝", "♛", "♚", "♝", "♞", "♜"],
    ["♟", "♟", "♟", "♟", "♟", "♟", "♟", "♟"],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["♙", "♙", "♙", "♙", "♙", "♙", "♙", "♙"],
    ["♖", "♘", "♗", "♕", "♔", "♗", "♘", "♖"],
  ]

  return (
    <div className="space-y-4">
      {/* Opponent info */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
          <span className="text-muted-foreground">👤</span>
        </div>
        <span className="text-foreground font-medium">Opponent</span>
      </div>

      {/* Chess board */}
      <Card className="p-4 bg-card">
        <div className="relative">
          <div className="absolute top-2 right-2 flex space-x-2">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-8 gap-0 w-full max-w-md mx-auto aspect-square">
            {initialBoard.map((row, rowIndex) =>
              row.map((piece, colIndex) => {
                const isLight = (rowIndex + colIndex) % 2 === 0
                return (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`aspect-square flex items-center justify-center text-2xl cursor-pointer hover:opacity-80 ${
                      isLight ? "chess-board-light" : "chess-board-dark"
                    }`}
                  >
                    {piece}
                  </div>
                )
              }),
            )}
          </div>

          {/* Row numbers */}
          <div className="absolute left-1 top-0 h-full flex flex-col justify-around text-xs text-muted-foreground">
            {[8, 7, 6, 5, 4, 3, 2, 1].map((num) => (
              <span key={num}>{num}</span>
            ))}
          </div>

          {/* Column letters */}
          <div className="absolute bottom-1 left-0 w-full flex justify-around text-xs text-muted-foreground">
            {["a", "b", "c", "d", "e", "f", "g", "h"].map((letter) => (
              <span key={letter}>{letter}</span>
            ))}
          </div>
        </div>
      </Card>

      {/* Player info */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-chess-green rounded-full flex items-center justify-center">
          <span className="text-white font-bold text-sm">G</span>
        </div>
        <span className="text-foreground font-medium">GreenCat_0</span>
        <span className="text-xs bg-muted px-2 py-1 rounded">🇺🇸</span>
      </div>
    </div>
  )
}
