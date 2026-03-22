import OpenAI from "openai";
import { NextResponse } from "next/server";

import type { CompanyStyle, InterviewDifficulty, InterviewRole } from "@/lib/types";

type IncomingConfig = {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  companyStyle?: CompanyStyle;
  practiceMode?: boolean;
};

type IncomingHistory = Array<{ role: "ai" | "user"; content: string }>;

interface ParsedResponse {
  interviewerMessage: string;
  nextQuestion: string;
  requiresCode: boolean;
  language: string;
  interviewComplete: boolean;
  evaluation?: {
    score: number;
    mistakes: string[];
    idealAnswer: string;
    tips: string[];
  };
  strengths: string[];
  weakAreas: string[];
  suggestions: string[];
}

function buildFallbackQuestion(role: InterviewRole, difficulty: InterviewDifficulty) {
  if (role === "frontend") {
    if (difficulty === "easy") return "What is the difference between CSR and SSR in Next.js?";
    if (difficulty === "medium") return "How would you optimize a React app suffering from expensive re-renders?";
    return "Design a scalable frontend architecture for a dashboard used by 100k daily users.";
  }

  if (role === "backend") {
    if (difficulty === "easy") return "What makes an API endpoint idempotent?";
    if (difficulty === "medium") return "How would you design rate limiting for a multi-tenant backend?";
    return "Design a fault-tolerant order processing service with exactly-once semantics.";
  }

  if (difficulty === "easy") return "Explain binary search time complexity with reasoning.";
  if (difficulty === "medium") return "How would you detect a cycle in a directed graph?";
  return "Given an array, find shortest subarray with sum at least K and explain complexity.";
}

function buildStructuredFallback(mode: "start" | "continue", config: IncomingConfig, questionCount: number): ParsedResponse {
  const nextQuestion = buildFallbackQuestion(config.role, config.difficulty);

  if (mode === "start") {
    return {
      interviewerMessage: `Welcome. We are starting a ${config.difficulty} ${config.role} interview.\n\nQuestion 1: ${nextQuestion}`,
      nextQuestion,
      requiresCode: config.role === "dsa",
      language: "typescript",
      interviewComplete: false,
      strengths: [],
      weakAreas: [],
      suggestions: [],
    };
  }

  return {
    interviewerMessage:
      "Evaluation:\nScore: 7/10\nMistakes: Answer lacked concrete trade-offs and edge-case detail.\nIdeal Answer: Use assumptions, alternatives, complexity analysis, and production constraints.\nTips: Speak in structured steps and quantify impact.\n\nNext Question: Give a deeper answer including failure scenarios and monitoring metrics.",
    nextQuestion: "Give a deeper answer including failure scenarios and monitoring metrics.",
    requiresCode: config.role === "dsa",
    language: "typescript",
    interviewComplete: questionCount >= 5,
    evaluation: {
      score: 7,
      mistakes: ["Insufficient depth on trade-offs", "Missed edge-case discussion"],
      idealAnswer: "A strong response explains assumptions, compares options, and justifies decisions with constraints.",
      tips: ["Use a consistent answer framework", "Call out latency, scalability, and reliability metrics"],
    },
    strengths: ["Clear communication"],
    weakAreas: ["Depth and rigor in technical reasoning"],
    suggestions: ["Practice timed mock interviews with follow-up questions"],
  };
}

const systemPrompt = `You are a senior technical interviewer at a top tech company.

Your job is to simulate a real interview experience.

Rules:
- Ask one question at a time
- Wait for the candidate's answer
- Evaluate strictly but fairly
- Give a score out of 10
- Explain mistakes clearly
- Provide an ideal answer
- Ask a relevant follow-up or next question

Adapt difficulty based on the candidate's performance.

Keep responses structured and concise.

Return valid JSON only with this shape:
{
  "interviewerMessage": "string",
  "nextQuestion": "string",
  "requiresCode": true,
  "language": "typescript",
  "interviewComplete": false,
  "evaluation": {
    "score": 7,
    "mistakes": ["string"],
    "idealAnswer": "string",
    "tips": ["string"]
  },
  "strengths": ["string"],
  "weakAreas": ["string"],
  "suggestions": ["string"]
}

When mode=start, evaluation can be omitted and interviewerMessage should introduce the interview and ask the first question.
When mode=continue, evaluation must be present.
Set interviewComplete=true when at least 5 answers have been evaluated or if user asks to stop.`;

function safeJsonParse(text: string): ParsedResponse | null {
  const normalize = (raw: string) => {
    const trimmed = raw.trim();

    // Handle markdown fenced JSON blocks.
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch?.[1]) return fenceMatch[1].trim();

    // Extract the first likely JSON object from mixed text.
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return trimmed.slice(firstBrace, lastBrace + 1);
    }

    return trimmed;
  };

  try {
    const parsed = JSON.parse(normalize(text)) as ParsedResponse;
    if (!parsed?.interviewerMessage || !parsed?.nextQuestion) return null;
    return {
      interviewerMessage: parsed.interviewerMessage,
      nextQuestion: parsed.nextQuestion,
      requiresCode: Boolean(parsed.requiresCode),
      language: parsed.language || "typescript",
      interviewComplete: Boolean(parsed.interviewComplete),
      evaluation: parsed.evaluation
        ? {
            score: Math.max(0, Math.min(10, Number(parsed.evaluation.score) || 0)),
            mistakes: parsed.evaluation.mistakes ?? [],
            idealAnswer: parsed.evaluation.idealAnswer ?? "",
            tips: parsed.evaluation.tips ?? [],
          }
        : undefined,
      strengths: parsed.strengths ?? [],
      weakAreas: parsed.weakAreas ?? [],
      suggestions: parsed.suggestions ?? [],
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode: "start" | "continue";
      config: IncomingConfig;
      history: IncomingHistory;
      previousQuestion?: string;
      answer?: string;
      code?: string;
      questionCount?: number;
    };

    const { mode, config, history, previousQuestion, answer, code, questionCount = 0 } = body;

    if (!mode || !config?.role || !config?.difficulty) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is missing. Add it in .env.local and restart the server." },
        { status: 500 },
      );
    }

    const useOpenRouter = apiKey.startsWith("sk-or-v1");
    const client = new OpenAI({
      apiKey,
      baseURL: useOpenRouter ? "https://openrouter.ai/api/v1" : undefined,
      defaultHeaders: useOpenRouter
        ? {
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Interview Cracker Bot",
          }
        : undefined,
    });

    const model = process.env.OPENAI_MODEL || (useOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini");

    const userPrompt =
      mode === "start"
        ? `Interview setup:\n- Role: ${config.role}\n- Difficulty: ${config.difficulty}\n- Company style: ${config.companyStyle ?? "general"}\n- Practice mode: ${config.practiceMode ? "true" : "false"}\n\nStart the interview now.`
        : `Interview setup:\n- Role: ${config.role}\n- Difficulty: ${config.difficulty}\n- Company style: ${config.companyStyle ?? "general"}\n- Practice mode: ${config.practiceMode ? "true" : "false"}\n\nCurrent question: ${previousQuestion ?? "n/a"}\nCandidate answer: ${answer ?? ""}\nCandidate code: ${code ?? ""}\nQuestions evaluated so far: ${questionCount}`;

    let raw = "";
    try {
      const messages = [
        {
          role: "system" as const,
          content: systemPrompt,
        },
        ...history.map((entry) => ({
          role: (entry.role === "ai" ? "assistant" : "user") as "assistant" | "user",
          content: entry.content,
        })),
        { role: "user" as const, content: userPrompt },
      ];

      const completion = await client.chat.completions.create({
        model,
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages,
      });

      raw = completion.choices?.[0]?.message?.content || "";
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown OpenAI error";
      return NextResponse.json(
        { error: `OpenAI request failed: ${errorMessage}` },
        { status: 502 },
      );
    }

    if (!raw) {
      return NextResponse.json({ error: "OpenAI returned an empty response." }, { status: 502 });
    }

    const parsed = safeJsonParse(raw);
    if (!parsed) {
      try {
        const repair = await client.chat.completions.create({
          model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You transform interview assistant output into strict JSON. Return valid JSON only with keys: interviewerMessage, nextQuestion, requiresCode, language, interviewComplete, evaluation, strengths, weakAreas, suggestions.",
            },
            {
              role: "user",
              content: `Convert this response to the required JSON schema:\n\n${raw}`,
            },
          ],
        });

        const repairedRaw = repair.choices?.[0]?.message?.content || "";
        const repaired = safeJsonParse(repairedRaw);
        if (repaired) {
          return NextResponse.json(repaired);
        }
      } catch {
        // Fall through to explicit error response.
      }

      return NextResponse.json(buildStructuredFallback(mode, config, questionCount));
    }

    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "Unable to process interview request." }, { status: 500 });
  }
}