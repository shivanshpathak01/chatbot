export type InterviewRole = "frontend" | "backend" | "dsa";
export type InterviewDifficulty = "easy" | "medium" | "hard";
export type CompanyStyle = "google" | "amazon" | "startup";

export type ChatRole = "ai" | "user";

export interface EvaluationBlock {
  score: number;
  mistakes: string[];
  idealAnswer: string;
  tips: string[];
}

export interface InterviewMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
  evaluation?: EvaluationBlock;
  isThinking?: boolean;
}

export interface InterviewConfig {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  companyStyle?: CompanyStyle;
  practiceMode?: boolean;
}

export interface InterviewApiResponse {
  interviewerMessage: string;
  nextQuestion: string;
  requiresCode: boolean;
  language: string;
  interviewComplete: boolean;
  evaluation?: EvaluationBlock;
  strengths?: string[];
  weakAreas?: string[];
  suggestions?: string[];
}

export interface InterviewResult {
  id: string;
  config: InterviewConfig;
  durationSeconds: number;
  finalScore: number;
  scores: number[];
  strengths: string[];
  weakAreas: string[];
  suggestions: string[];
  createdAt: number;
  transcript?: InterviewMessage[];
}

export interface InterviewSessionState {
  id: string;
  config: InterviewConfig;
  messages: InterviewMessage[];
  currentQuestion: string;
  currentQuestionRequiresCode: boolean;
  currentLanguage: string;
  startTime: number;
  strengths: string[];
  weakAreas: string[];
  suggestions: string[];
  scores: number[];
}