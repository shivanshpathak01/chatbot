"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, LoaderCircle, Mic, RotateCcw, Send } from "lucide-react";

import { CodeEditor } from "@/components/code-editor";
import { MessageBubble } from "@/components/message-bubble";
import { Timer } from "@/components/timer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { clearActiveSession, getActiveSession, saveActiveSession, saveLastResult } from "@/lib/storage";
import type { InterviewApiResponse, InterviewConfig, InterviewMessage, InterviewResult, InterviewSessionState } from "@/lib/types";
import { average } from "@/lib/utils";

const MAX_LOCAL_QUESTIONS = 6;

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

type SpeechRecognitionConstructor = new () => SpeechRecognition;

interface ChatWindowProps {
  setupConfig: InterviewConfig | null;
}

type PendingAction =
  | { mode: "start"; body: object }
  | { mode: "continue"; body: object; userMessage: InterviewMessage };

export function ChatWindow({ setupConfig }: ChatWindowProps) {
  const router = useRouter();
  const [session, setSession] = useState<InterviewSessionState | null>(null);
  const [answer, setAnswer] = useState("");
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [supportsVoice, setSupportsVoice] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    setSupportsVoice(typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window));

    const existing = getActiveSession();

    if (existing && setupConfig) {
      const isSameConfig =
        existing.config.role === setupConfig.role
        && existing.config.difficulty === setupConfig.difficulty
        && existing.config.companyStyle === setupConfig.companyStyle
        && existing.config.practiceMode === setupConfig.practiceMode;

      if (!isSameConfig) {
        clearActiveSession();
      }
    }

    const activeSession = getActiveSession();
    if (activeSession) {
      setSession(activeSession);
      return;
    }

    if (!setupConfig) return;
    void beginInterview(setupConfig);
  }, [setupConfig]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [session?.messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [session?.messages, isLoading]);

  const startVoiceCapture = () => {
    const SpeechRecognitionImpl =
      (window as typeof window & { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor })
        .SpeechRecognition ??
      (window as typeof window & { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor })
        .webkitSpeechRecognition;

    if (!SpeechRecognitionImpl || isListening) return;

    const recognition = new SpeechRecognitionImpl();
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setAnswer(transcript.trim());
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    setIsListening(true);
  };

  const stopVoiceCapture = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const beginInterview = async (config: InterviewConfig) => {
    setIsLoading(true);
    setError(null);

    const body = {
      mode: "start",
      config,
      history: [],
      questionCount: 0,
    };

    setPendingAction({ mode: "start", body });

    try {
      const response = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Failed to start interview.");
      }
      const data = (await response.json()) as InterviewApiResponse;

      const nextSession: InterviewSessionState = {
        id: createId(),
        config,
        messages: [
          {
            id: createId(),
            role: "ai",
            content: data.interviewerMessage,
            createdAt: Date.now(),
            evaluation: data.evaluation,
          },
        ],
        currentQuestion: data.nextQuestion,
        currentQuestionRequiresCode: data.requiresCode,
        currentLanguage: data.language || "typescript",
        startTime: Date.now(),
        strengths: data.strengths ?? [],
        weakAreas: data.weakAreas ?? [],
        suggestions: data.suggestions ?? [],
        scores: data.evaluation ? [data.evaluation.score] : [],
      };

      setSession(nextSession);
      saveActiveSession(nextSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not initialize interview.");
    } finally {
      setIsLoading(false);
    }
  };

  const sendAnswer = async () => {
    if (!session || isLoading) return;

    const trimmed = answer.trim();
    const trimmedCode = code.trim();
    if (!trimmed && !trimmedCode) return;

    setError(null);
    setIsLoading(true);

    const userMessage: InterviewMessage = {
      id: createId(),
      role: "user",
      content: trimmedCode ? `${trimmed}\n\nCode Submission:\n${trimmedCode}`.trim() : trimmed,
      createdAt: Date.now(),
    };

    const historyWithUser = [...session.messages, userMessage].map((item) => ({
      role: item.role,
      content: item.content,
    }));

    const body = {
      mode: "continue",
      config: session.config,
      history: historyWithUser,
      questionCount: session.scores.length,
      previousQuestion: session.currentQuestion,
      answer: trimmed,
      code: trimmedCode,
    };

    setPendingAction({ mode: "continue", body, userMessage });

    const updatedSession = { ...session, messages: [...session.messages, userMessage] };
    setSession(updatedSession);
    saveActiveSession(updatedSession);
    setAnswer("");
    setCode("");

    try {
      const response = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Could not evaluate your answer.");
      }
      const data = (await response.json()) as InterviewApiResponse;

      const aiMessage: InterviewMessage = {
        id: createId(),
        role: "ai",
        content: data.interviewerMessage,
        createdAt: Date.now(),
        evaluation: data.evaluation,
      };

      const nextScores = data.evaluation ? [...updatedSession.scores, data.evaluation.score] : updatedSession.scores;
      const nextSession: InterviewSessionState = {
        ...updatedSession,
        messages: [...updatedSession.messages, aiMessage],
        currentQuestion: data.nextQuestion,
        currentQuestionRequiresCode: data.requiresCode,
        currentLanguage: data.language || "typescript",
        strengths: data.strengths?.length ? data.strengths : updatedSession.strengths,
        weakAreas: data.weakAreas?.length ? data.weakAreas : updatedSession.weakAreas,
        suggestions: data.suggestions?.length ? data.suggestions : updatedSession.suggestions,
        scores: nextScores,
      };

      setSession(nextSession);

      if (data.interviewComplete || nextScores.length >= MAX_LOCAL_QUESTIONS) {
        finalizeInterview(nextSession);
        return;
      }

      saveActiveSession(nextSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while evaluating your answer.");
    } finally {
      setIsLoading(false);
    }
  };

  const retryLastAction = async () => {
    if (!pendingAction) return;

    if (pendingAction.mode === "start" && setupConfig) {
      await beginInterview(setupConfig);
      return;
    }

    if (pendingAction.mode === "continue") {
      setError(null);
      setIsLoading(true);

      try {
        const response = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(pendingAction.body),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "Retry failed.");
        }
        const data = (await response.json()) as InterviewApiResponse;
        if (!session) return;

        const aiMessage: InterviewMessage = {
          id: createId(),
          role: "ai",
          content: data.interviewerMessage,
          createdAt: Date.now(),
          evaluation: data.evaluation,
        };

        const nextScores = data.evaluation ? [...session.scores, data.evaluation.score] : session.scores;
        const nextSession: InterviewSessionState = {
          ...session,
          messages: [...session.messages, aiMessage],
          currentQuestion: data.nextQuestion,
          currentQuestionRequiresCode: data.requiresCode,
          currentLanguage: data.language || "typescript",
          strengths: data.strengths?.length ? data.strengths : session.strengths,
          weakAreas: data.weakAreas?.length ? data.weakAreas : session.weakAreas,
          suggestions: data.suggestions?.length ? data.suggestions : session.suggestions,
          scores: nextScores,
        };

        setSession(nextSession);

        if (data.interviewComplete || nextScores.length >= MAX_LOCAL_QUESTIONS) {
          finalizeInterview(nextSession);
          return;
        }

        saveActiveSession(nextSession);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Retry failed.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const finalizeInterview = (finalSession: InterviewSessionState) => {
    const result: InterviewResult = {
      id: finalSession.id,
      config: finalSession.config,
      durationSeconds: Math.floor((Date.now() - finalSession.startTime) / 1000),
      finalScore: average(finalSession.scores),
      scores: finalSession.scores,
      strengths: finalSession.strengths,
      weakAreas: finalSession.weakAreas,
      suggestions: finalSession.suggestions,
      createdAt: Date.now(),
      transcript: finalSession.messages,
    };

    saveLastResult(result);

    void fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result),
    });

    clearActiveSession();
    router.push("/results");
  };

  const latestScore = useMemo(() => {
    if (!session?.scores.length) return null;
    return session.scores[session.scores.length - 1];
  }, [session?.scores]);

  if (!session && isLoading) {
    return (
      <div className="space-y-4 py-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-[85%]" />
      </div>
    );
  }

  if (!session && !setupConfig) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-(--border) bg-(--surface) p-6 text-center">
        <p className="text-lg font-semibold">No active interview session found.</p>
        <p className="mt-2 text-sm text-(--muted)">Pick a role and start from setup to begin the simulation.</p>
        <Button className="mt-4" onClick={() => router.push("/setup")}>Go to Setup</Button>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface)">
        <div className="flex items-center justify-between border-b border-(--border) px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Live Interview Session</p>
            <p className="text-xs capitalize text-(--muted)">
              {session.config.role} | {session.config.difficulty} {session.config.companyStyle ? `| ${session.config.companyStyle}` : ""}
            </p>
          </div>
          <Timer startedAt={session.startTime} />
        </div>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-3 py-4 sm:px-4">
          <AnimatePresence initial={false}>
            {session.messages.map((message) => (
              <motion.div key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <MessageBubble message={message} />
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading ? (
            <div className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface-2) px-3 py-2 text-sm text-(--muted)">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Thinking...
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-(--border) p-3 sm:p-4">
          {error ? (
            <div className="mb-3 flex items-center justify-between rounded-xl border border-(--accent)/40 bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] px-3 py-2 text-sm">
              <span className="inline-flex items-center gap-2 text-foreground">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </span>
              <Button variant="outline" size="sm" onClick={retryLastAction}>
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : null}

          {session.currentQuestionRequiresCode ? (
            <div className="mb-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-(--muted)">Code Editor</p>
              <CodeEditor value={code} language={session.currentLanguage} onChange={setCode} />
            </div>
          ) : null}

          <div className="flex gap-2">
            <Textarea
              ref={inputRef}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendAnswer();
                }
              }}
              className="min-h-19"
              placeholder="Type your answer and press Enter to submit"
            />
            <div className="flex flex-col gap-2">
              {supportsVoice ? (
                <Button type="button" variant={isListening ? "secondary" : "outline"} onClick={isListening ? stopVoiceCapture : startVoiceCapture}>
                  <Mic className="h-4 w-4" />
                </Button>
              ) : null}
              <Button onClick={sendAnswer} disabled={isLoading}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-(--border) bg-(--surface) p-4">
          <h3 className="text-sm font-semibold">Session Stats</h3>
          <div className="mt-3 space-y-2 text-sm">
            <p className="text-(--muted)">Questions Attempted: {session.scores.length}</p>
            <p className="text-(--muted)">Latest Score: {latestScore !== null ? `${latestScore.toFixed(1)}/10` : "-"}</p>
            <p className="text-(--muted)">Average Score: {session.scores.length ? `${average(session.scores).toFixed(1)}/10` : "-"}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-(--border) bg-(--surface) p-4">
          <h3 className="text-sm font-semibold">Current Prompt</h3>
          <p className="mt-2 text-sm text-(--muted)">{session.currentQuestion}</p>
        </div>

        <Button variant="outline" className="w-full" onClick={() => finalizeInterview(session)}>
          End Interview
        </Button>
      </aside>
    </div>
  );
}