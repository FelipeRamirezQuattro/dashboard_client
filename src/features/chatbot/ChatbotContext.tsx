import { createContext, useContext, useEffect } from "react";
import type { PageAssistant } from "../../types/chatbot.types";

interface ChatbotContextValue {
  openChat: () => void;
  closeChat: () => void;
  /** What the open page can answer itself; null when the page has nothing to add. */
  pageAssistant: PageAssistant | null;
  setPageAssistant: (assistant: PageAssistant | null) => void;
}

const noop = () => undefined;

/** Provided by Layout. The defaults keep the chat window usable outside it. */
export const ChatbotContext = createContext<ChatbotContextValue>({
  openChat: noop,
  closeChat: noop,
  pageAssistant: null,
  setPageAssistant: noop,
});

export const useChatbotContext = () => useContext(ChatbotContext);

/**
 * Lets the open page add to the OSI Assistant for as long as it is mounted: suggested
 * questions and scripted answers. Questions it cannot answer go to the normal assistant.
 * Pass a memoized value.
 */
export const usePageAssistant = (assistant: PageAssistant | null) => {
  const { setPageAssistant } = useChatbotContext();
  useEffect(() => {
    setPageAssistant(assistant);
    return () => setPageAssistant(null);
  }, [assistant, setPageAssistant]);
};
