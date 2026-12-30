import type { Citation } from "./brainKnowledge.types";

export interface ChatMessage {
  id: string;
  message: string;
  sender: "user" | "bot";
  timestamp: Date;
  isSpoken?: boolean; // Track if message was delivered via voice
  citations?: Citation[];
  /** Records a page-scripted answer used; selecting one takes the user to it on the page. */
  pageSources?: PageAssistantSource[];
}

export interface PageAssistantSource {
  label: string;
  onSelect: () => void;
}

export interface PageAssistantReply {
  /** One line per sentence, revealed one at a time. */
  lines: string[];
  sources: PageAssistantSource[];
}

/**
 * A page's own skills inside the OSI Assistant: suggested questions and scripted answers
 * built from the records on that page. No model is called for these.
 */
export interface PageAssistant {
  id: string;
  title: string;
  /** Shown above the suggestions, for example that the answers are scripted. */
  note?: string;
  /** Shown while the scripted answer is being prepared. */
  readingLabel: string;
  suggestions: string[];
  /** Sent with questions that go to the normal assistant, so the server can use the page. */
  context?: Record<string, unknown>;
  /** Null when the page has no scripted answer; the normal assistant then answers. */
  answer: (question: string) => PageAssistantReply | null;
}

export interface ChatResponse {
  reply: string;
  timestamp: string;
  confidence?: number;
  sessionId?: string;
  source?:
    | "static"
    | "file_bank"
    | "onedrive"
    | "app"
    | "ai"
    | "workflow_brain"
    | "n8n"
    | "error";
  routedTo?: string;
  documents?: ChatDocumentResult[];
  metadata?: { citations?: Citation[]; [k: string]: unknown };
}

export interface ChatDocumentResult {
  id: string;
  name: string;
  url: string;
  source: "local" | "onedrive";
  description?: string;
  tags?: string[];
}

export interface ChatContextTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  sessionId?: string;
  target?: ChatTarget;
  workflowBrainCategoryId?: string;
  context?: {
    history?: ChatContextTurn[];
    target?: ChatTarget;
  };
}

export interface ChatTarget {
  type: "auto" | "workflow_brain" | "external_app" | "file_bank";
  workflowBrainCategoryId?: string;
  appName?: string;
  documentSource?: "all" | "local" | "onedrive";
}

export interface ChatHistoryResponse {
  sessionId: string;
  history: ChatContextTurn[];
}

export interface VoiceSettings {
  enabled: boolean;
  autoSpeak: boolean; // Auto-speak bot responses
  language: string;
  voiceIndex: number | null; // Index of selected voice
  rate: number; // Speech rate (0.1 to 10)
  pitch: number; // Speech pitch (0 to 2)
  volume: number; // Speech volume (0 to 1)
}
