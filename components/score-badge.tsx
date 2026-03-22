import { Badge } from "@/components/ui/badge";

interface ScoreBadgeProps {
  score: number;
}

export function ScoreBadge({ score }: ScoreBadgeProps) {
  const variant = score >= 8 ? "default" : score >= 5 ? "secondary" : "outline";

  return (
    <Badge variant={variant} className="px-2.5 py-1 text-xs font-semibold">
      Score: {Math.round(score)}/10
    </Badge>
  );
}