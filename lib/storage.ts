import type { InterviewResult, InterviewSessionState } from "@/lib/types";

const ACTIVE_SESSION_KEY = "interview-cracker-active-session";
const RESULT_KEY = "interview-cracker-last-result";
const HISTORY_KEY = "interview-cracker-history";

export function saveActiveSession(session: InterviewSessionState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
}

export function getActiveSession(): InterviewSessionState | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as InterviewSessionState;
  } catch {
    return null;
  }
}

export function clearActiveSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACTIVE_SESSION_KEY);
}

export function saveLastResult(result: InterviewResult) {
  if (typeof window === "undefined") return;
  localStorage.setItem(RESULT_KEY, JSON.stringify(result));

  const history = getHistory();
  localStorage.setItem(HISTORY_KEY, JSON.stringify([result, ...history].slice(0, 20)));
}

export function getLastResult(): InterviewResult | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(RESULT_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as InterviewResult;
  } catch {
    return null;
  }
}

export function getHistory(): InterviewResult[] {
  if (typeof window === "undefined") return [];

  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw) as InterviewResult[];
  } catch {
    return [];
  }
}