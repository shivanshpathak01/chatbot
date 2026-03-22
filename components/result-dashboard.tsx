import Link from "next/link";
import { ArrowRight, CircleCheck, CircleDashed, Lightbulb } from "lucide-react";

import type { InterviewResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ResultDashboardProps {
  result: InterviewResult;
}

export function ResultDashboard({ result }: ResultDashboardProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Final Score: {result.finalScore.toFixed(1)}/10</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-(--surface-2) p-4">
            <p className="text-xs uppercase tracking-wide text-(--muted)">Role</p>
            <p className="mt-1 font-semibold capitalize">{result.config.role}</p>
          </div>
          <div className="rounded-xl bg-(--surface-2) p-4">
            <p className="text-xs uppercase tracking-wide text-(--muted)">Difficulty</p>
            <p className="mt-1 font-semibold capitalize">{result.config.difficulty}</p>
          </div>
          <div className="rounded-xl bg-(--surface-2) p-4">
            <p className="text-xs uppercase tracking-wide text-(--muted)">Duration</p>
            <p className="mt-1 font-semibold">{Math.floor(result.durationSeconds / 60)}m {result.durationSeconds % 60}s</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CircleCheck className="h-5 w-5 text-(--brand)" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm text-(--muted)">
              {result.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CircleDashed className="h-5 w-5 text-(--accent)" />
              Weak Areas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm text-(--muted)">
              {result.weakAreas.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="h-5 w-5 text-(--brand)" />
              Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm text-(--muted)">
              {result.suggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/setup">
          <Button>Start New Interview</Button>
        </Link>
        <Link href="/interview">
          <Button variant="outline">
            Continue Session
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}