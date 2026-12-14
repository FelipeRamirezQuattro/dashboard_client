import React, { useEffect, useRef, useState } from "react";
import { Button, Input } from "@odessa-separator/ui";
import { X } from "lucide-react";
import type { Well } from "./fixture";
import { answerFor, ENTRIES, FALLBACK, type Answer, type SectionId } from "./assistant";

const READING_MS = 1000;
const LINE_MS = 350;
const HIGHLIGHT = ["ring-4", "ring-accent", "ring-offset-4", "ring-offset-bg"];
/** Makes room beside the page so the docked panel does not cover it. */
const DOCK_PADDING = "sm:pr-96";

const showSection = (id: SectionId) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  el.classList.add(...HIGHLIGHT);
  window.setTimeout(() => el.classList.remove(...HIGHLIGHT), 2000);
};

interface Exchange {
  question: string;
  answer: Answer;
}

const Reply: React.FC<{ answer: Answer; onSource: (id: SectionId) => void; onGrow: () => void }> = ({
  answer,
  onSource,
  onGrow,
}) => {
  const scripted = answer !== FALLBACK;
  const total = answer.lines.length + (answer.note ? 1 : 0);
  // 0 is the reading state; the fixed reply skips it.
  const [shown, setShown] = useState(scripted ? 0 : total);

  useEffect(() => {
    onGrow();
    if (shown >= total) return;
    const timer = window.setTimeout(() => setShown(shown + 1), shown === 0 ? READING_MS : LINE_MS);
    return () => window.clearTimeout(timer);
  }, [shown, total, onGrow]);

  return (
    <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-muted p-3 text-sm">
      {shown === 0 && <p className="animate-pulse text-text-muted">Reading the well's records</p>}
      {answer.lines.slice(0, shown).map((line) => (
        <p key={line}>{line}</p>
      ))}
      {answer.note && shown === total && <p className="font-semibold">{answer.note}</p>}
      {shown === total && answer.sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-text-muted">Sources</span>
          {answer.sources.map((s) => (
            <Button key={`${s.app}-${s.record}`} variant="outline" size="sm" onClick={() => onSource(s.section)}>
              {`${s.app} ${s.record}`}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

const AskPanel: React.FC<{ well: Well; open: boolean; onClose: () => void }> = ({ well, open, onClose }) => {
  const [log, setLog] = useState<Exchange[]>([]);
  const [text, setText] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToEnd = React.useCallback(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add(DOCK_PADDING);
    inputRef.current?.focus({ preventScroll: true });
    return () => document.body.classList.remove(DOCK_PADDING);
  }, [open]);

  const ask = (question: string) => {
    setLog((entries) => [...entries, { question, answer: answerFor(question, well) }]);
  };

  const onSource = (id: SectionId) => {
    // On a phone the panel covers the page, so close it to show the section.
    if (window.innerWidth < 640) onClose();
    showSection(id);
  };

  return (
    <aside
      aria-label={`Ask this well: ${well.name}`}
      hidden={!open}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="fixed inset-y-0 right-0 z-50 w-full border-l border-border bg-surface text-text shadow-lg sm:w-96"
    >
      <div className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-text-muted">Demo: scripted answers from sample data.</p>
            <h2 className="text-lg font-semibold">Ask this well</h2>
            <p className="text-sm text-text-muted">{well.name}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div ref={logRef} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {log.map((entry, i) => (
            <div key={i} className="flex flex-col gap-2">
              <p className="self-end rounded-card border border-accent px-3 py-2 text-sm">{entry.question}</p>
              <Reply answer={entry.answer} onSource={onSource} onGrow={scrollToEnd} />
            </div>
          ))}
        </div>

        <div role="group" aria-label="Suggested questions" className="flex flex-wrap gap-2">
          {ENTRIES.map((e) => (
            <button
              key={e.question}
              type="button"
              onClick={() => ask(e.question)}
              className="rounded-full border border-border px-3 py-1 text-left text-sm hover:bg-surface-muted"
            >
              {e.question}
            </button>
          ))}
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            ask(text.trim());
            setText("");
          }}
        >
          <Input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Ask about this well" />
          <Button type="submit">Ask</Button>
        </form>
      </div>
    </aside>
  );
};

export default AskPanel;
