"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, History } from "lucide-react";

import { ResultDashboard } from "@/components/result-dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getHistory, getLastResult } from "@/lib/storage";
import type { InterviewResult } from "@/lib/types";

export default function ResultsPage() {
  const [latest] = useState<InterviewResult | null>(() => getLastResult());
  const [history, setHistory] = useState<InterviewResult[]>(() => getHistory());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [transcriptCache, setTranscriptCache] = useState<Record<string, InterviewResult>>({});

  useEffect(() => {
    const loadServerHistory = async () => {
      try {
        const response = await fetch("/api/history", { method: "GET" });
        if (!response.ok) return;

        const payload = (await response.json()) as { history?: InterviewResult[]; source?: string };
        if (!payload.history || payload.source !== "mongodb") return;
        setHistory(payload.history);
      } catch {
        // Keep local history on network/database failure.
      }
    };

    void loadServerHistory();
  }, []);

  const toggleTranscript = async (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(id);
    if (transcriptCache[id]?.transcript?.length) return;

    try {
      const response = await fetch(`/api/history?id=${encodeURIComponent(id)}`);
      if (!response.ok) return;
      const payload = (await response.json()) as { interview?: InterviewResult | null; source?: string };
      if (!payload.interview || payload.source !== "mongodb") return;

      setTranscriptCache((previous) => ({
        ...previous,
        [id]: payload.interview as InterviewResult,
      }));
    } catch {
      // Keep local transcript fallback if server fetch fails.
    }
  };

  const resolveTranscript = (item: InterviewResult) => {
    return transcriptCache[item.id]?.transcript ?? item.transcript ?? [];
  };

  if (!latest) {
    return (
      <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-(--border) bg-(--surface) p-6 text-center">
        <h1 className="text-2xl font-semibold">No interview report found</h1>
        <p className="mt-2 text-sm text-(--muted)">Complete one interview session to generate your dashboard.</p>
        <Link href="/setup">
          <Button className="mt-4">Start Interview</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Interview Results</h1>
        <Button variant="outline" onClick={() => window.print()}>
          <Download className="h-4 w-4" />
          Download PDF Report
        </Button>
      </div>

      <ResultDashboard result={latest} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <History className="h-5 w-5" />
            Past Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="rounded-xl border border-(--border) bg-(--surface-2) p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold capitalize">
                      {item.config.role} | {item.config.difficulty}
                    </p>
                    <p className="text-(--muted)">{new Date(item.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{item.finalScore.toFixed(1)}/10</p>
                    <Button variant="outline" size="sm" onClick={() => void toggleTranscript(item.id)}>
                      {expandedId === item.id ? "Hide Transcript" : "View Transcript"}
                    </Button>
                  </div>
                </div>

                {expandedId === item.id ? (
                  <div className="mt-3 space-y-2 rounded-lg border border-(--border) bg-(--surface) p-3">
                    {resolveTranscript(item).length ? (
                      resolveTranscript(item).map((message) => (
                        <div key={message.id} className="rounded-md bg-(--surface-2) p-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-(--muted)">{message.role === "ai" ? "Interviewer" : "Candidate"}</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm">{message.content}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-(--muted)">Transcript unavailable for this session.</p>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}