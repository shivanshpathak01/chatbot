"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Trophy, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col justify-center py-6 sm:py-12">
      <section className="relative overflow-hidden rounded-3xl border border-(--border) bg-(--surface) px-5 py-10 shadow-xl shadow-[color-mix(in_oklab,var(--brand)_20%,transparent)] sm:px-10 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-(--border) bg-(--surface-2) px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-(--muted)">
            <Sparkles className="h-3.5 w-3.5" />
            Real Interview Simulation
          </p>
          <h1 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">Crack Your Next Tech Interview</h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base text-(--muted) sm:text-lg">
            Practice with an AI interviewer that evaluates you like real companies.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/setup">
              <Button size="lg" className="w-52">Start Interview</Button>
            </Link>
            <Link href="/setup?practice=1">
              <Button size="lg" variant="outline" className="w-52">Practice Mode</Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.45 }}
          className="mt-8 grid gap-4 sm:grid-cols-3"
        >
          {[
            { icon: Trophy, title: "Strict Scoring", subtitle: "Score, mistakes, ideal answers, and tips" },
            { icon: Zap, title: "Adaptive Difficulty", subtitle: "Follow-ups shift with your performance" },
            { icon: Sparkles, title: "Coding + Theory", subtitle: "Monaco editor for code-driven rounds" },
          ].map((item) => (
            <Card key={item.title} className="bg-[color-mix(in_oklab,var(--surface)_85%,white)]">
              <CardContent className="pt-6">
                <item.icon className="mb-3 h-5 w-5 text-(--brand)" />
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-(--muted)">{item.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      </section>
    </div>
  );
}
