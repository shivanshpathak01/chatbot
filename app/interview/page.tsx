"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";

import { ChatWindow } from "@/components/chat-window";
import type { CompanyStyle, InterviewConfig, InterviewDifficulty, InterviewRole } from "@/lib/types";

const roles: InterviewRole[] = ["frontend", "backend", "dsa"];
const difficulties: InterviewDifficulty[] = ["easy", "medium", "hard"];
const companies: CompanyStyle[] = ["google", "amazon", "startup"];

function InterviewPageContent() {
  const searchParams = useSearchParams();

  const setupConfig = useMemo<InterviewConfig | null>(() => {
    const role = searchParams.get("role") as InterviewRole | null;
    const difficulty = searchParams.get("difficulty") as InterviewDifficulty | null;
    const company = searchParams.get("company") as CompanyStyle | null;
    const practiceMode = searchParams.get("practice") === "1";

    if (!role || !difficulty) return null;
    if (!roles.includes(role) || !difficulties.includes(difficulty)) return null;

    return {
      role,
      difficulty,
      companyStyle: company && companies.includes(company) ? company : undefined,
      practiceMode,
    };
  }, [searchParams]);

  return (
    <div className="py-4 sm:py-6">
      <ChatWindow setupConfig={setupConfig} />
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense fallback={<div className="py-8 text-sm text-(--muted)">Loading interview...</div>}>
      <InterviewPageContent />
    </Suspense>
  );
}