import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

const comments = [
  {
    user: "GreenCat_0",
    country: "US",
    time: "Posted 4 days ago",
    content: "Wonder if it's a good idea to play the Stafford gambit every single game...",
  },
  {
    user: "HectorBat",
    country: "UK",
    time: "Posted 7 days ago",
    content: "Hey there! Would you be interested in playing a blitz game with me?",
  },
]

export function CommentsSection() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-foreground">COMMENTS</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comment Input */}
        <div className="flex gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src="/focused-chess-player.png" />
            <AvatarFallback className="bg-primary text-primary-foreground">GC</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              placeholder="Remember to be polite and respectful when writing to others!"
              className="min-h-[60px] bg-muted border-border text-foreground placeholder:text-muted-foreground"
            />
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">Post</Button>
          </div>
        </div>

        {/* Comments List */}
        <div className="space-y-4">
          {comments.map((comment, index) => (
            <div key={index} className="flex gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src="/focused-chess-player.png" />
                <AvatarFallback className="bg-primary text-primary-foreground">{comment.user[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-foreground">{comment.user}</span>
                  <img src="/diverse-flags.png" alt={comment.country} className="h-3" />
                  <span className="text-xs text-muted-foreground">{comment.time}</span>
                </div>
                <p className="text-sm text-foreground">{comment.content}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
