"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import type { InterviewMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScoreBadge } from "@/components/score-badge";

interface MessageBubbleProps {
  message: InterviewMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isAI = message.role === "ai";
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!isAI) return;
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className={cn("flex w-full", isAI ? "justify-start" : "justify-end")}>
      <Card
        className={cn(
          "max-w-[92%] sm:max-w-[80%]",
          isAI ? "border-(--border) bg-(--surface)" : "border-transparent bg-(--brand) text-white",
        )}
      >
        <CardContent className="space-y-3 p-4">
          <div className="whitespace-pre-wrap text-sm leading-6">{message.content}</div>

          {isAI && message.evaluation ? (
            <div className="space-y-3 rounded-xl border border-(--border) bg-(--surface-2) p-3 text-sm">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Evaluation</h4>
                <ScoreBadge score={message.evaluation.score} />
              </div>
              <div>
                <p className="font-medium">Mistakes</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-(--muted)">
                  {message.evaluation.mistakes.map((mistake) => (
                    <li key={mistake}>{mistake}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium">Ideal Answer</p>
                <p className="mt-1 text-(--muted)">{message.evaluation.idealAnswer}</p>
              </div>
              <div>
                <p className="font-medium">Tips</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-(--muted)">
                  {message.evaluation.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {isAI ? (
            <div className="flex justify-end">
              <Button onClick={copy} variant="ghost" size="sm" className="h-7 rounded-lg px-2 text-xs">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}