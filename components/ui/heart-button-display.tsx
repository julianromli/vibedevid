import { Heart } from "lucide-react";

/** Display-only like count for project cards. */
export function HeartButtonDisplay({ likes = 0 }: { likes: number }) {
  return (
    <div className="flex items-center gap-1">
      <Heart className="text-muted-foreground h-4 w-4" />
      <span className="text-muted-foreground text-sm font-medium">{likes}</span>
    </div>
  );
}
