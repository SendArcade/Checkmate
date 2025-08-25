import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const clubs = [
  { name: "Chess School", members: "174,168 members" },
  { name: "Chess School", members: "174,168 members" },
  { name: "Chess School", members: "174,168 members" },
  { name: "Chess School", members: "174,168 members" },
  { name: "Chess School", members: "174,168 members" },
]

export function ClubsList() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">CLUBS</CardTitle>
          <button className="text-xs text-primary hover:underline">See more ›</button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {clubs.map((club, index) => (
          <div key={index} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
            <div className="w-8 h-8 bg-gradient-to-br from-pink-400 to-purple-500 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">CS</span>
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-foreground">{club.name}</div>
              <div className="text-xs text-muted-foreground">{club.members}</div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
