"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

import type { CompanyStyle, InterviewDifficulty, InterviewRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const roleOptions: Array<{ value: InterviewRole; label: string; description: string }> = [
  {
    value: "frontend",
    label: "Frontend Developer",
    description: "React, performance, rendering, accessibility, and architecture.",
  },
  {
    value: "backend",
    label: "Backend Developer",
    description: "APIs, scalability, data modeling, reliability, and security.",
  },
  {
    value: "dsa",
    label: "DSA / Problem Solving",
    description: "Algorithms, complexity, edge cases, and communication.",
  },
];

const difficulties: InterviewDifficulty[] = ["easy", "medium", "hard"];
const companyStyles: CompanyStyle[] = ["google", "amazon", "startup"];

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<InterviewRole>("frontend");
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("medium");
  const [companyStyle, setCompanyStyle] = useState<CompanyStyle>("startup");

  const isPractice = useMemo(() => searchParams.get("practice") === "1", [searchParams]);

  const startInterview = () => {
    const params = new URLSearchParams({
      role,
      difficulty,
      company: companyStyle,
      practice: isPractice ? "1" : "0",
    });

    router.push(`/interview?${params.toString()}`);
  };

  return (
    <div className="mx-auto w-full max-w-5xl py-6 sm:py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold sm:text-4xl">Interview Setup</h1>
        <p className="mt-2 text-sm text-(--muted) sm:text-base">
          Select your target role, set the difficulty, and choose a company-style interview panel.
        </p>
      </motion.div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {roleOptions.map((option, index) => (
          <motion.div
            key={option.value}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.07 }}
          >
            <Card
              onClick={() => setRole(option.value)}
              className={cn(
                "cursor-pointer transition-all",
                role === option.value
                  ? "border-(--brand) shadow-lg shadow-[color-mix(in_oklab,var(--brand)_15%,transparent)]"
                  : "hover:border-(--surface-3)",
              )}
            >
              <CardHeader>
                <CardTitle>{option.label}</CardTitle>
                <CardDescription>{option.description}</CardDescription>
              </CardHeader>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="mt-6">
        <CardContent className="space-y-5 pt-6">
          <div>
            <p className="mb-2 text-sm font-semibold">Difficulty</p>
            <div className="flex flex-wrap gap-2">
              {difficulties.map((item) => (
                <Button
                  key={item}
                  variant={difficulty === item ? "default" : "outline"}
                  onClick={() => setDifficulty(item)}
                  className="capitalize"
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Company Style (Optional)</p>
            <div className="flex flex-wrap gap-2">
              {companyStyles.map((item) => (
                <Button
                  key={item}
                  variant={companyStyle === item ? "secondary" : "outline"}
                  onClick={() => setCompanyStyle(item)}
                  className="capitalize"
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-(--border) bg-(--surface-2) p-4 text-sm text-(--muted)">
            {isPractice
              ? "Practice mode is enabled. The interviewer remains strict but gives extra coaching cues."
              : "Interview mode is enabled. Expect strict scoring and realistic pressure."}
          </div>

          <Button onClick={startInterview} size="lg" className="w-full sm:w-auto">
            {isPractice ? "Start Practice Session" : "Start Interview"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="py-8 text-sm text-(--muted)">Loading setup...</div>}>
      <SetupContent />
    </Suspense>
  );
}