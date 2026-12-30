import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import TopBar from "./TopBar";
import Sidebar from "./Sidebar";
import { cn } from "@odessa-separator/ui";
import ChatbotWidget from "../../features/chatbot/ChatbotWidget";
import { ChatbotContext } from "../../features/chatbot/ChatbotContext";
import type { PageAssistant } from "../../types/chatbot.types";

const STORAGE_KEY = "osi_sidebar_collapsed";

const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) === "true";
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [pageAssistant, setPageAssistant] = useState<PageAssistant | null>(null);
  const [desktopViewport, setDesktopViewport] = useState(() => {
    return typeof window !== "undefined" ? window.innerWidth >= 1024 : true;
  });
  const [userCollapsedBeforeChat, setUserCollapsedBeforeChat] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    const handleResize = () => setDesktopViewport(window.innerWidth >= 1024);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleToggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      if (!chatOpen) {
        setUserCollapsedBeforeChat(null);
      }
      return next;
    });
  };

  const handleChatOpenChange = (open: boolean) => {
    setChatOpen(open);

    if (open && desktopViewport) {
      setUserCollapsedBeforeChat(collapsed);
      if (!collapsed) {
        setCollapsed(true);
      }
      return;
    }

    if (!open && userCollapsedBeforeChat !== null) {
      setCollapsed(userCollapsedBeforeChat);
      localStorage.setItem(STORAGE_KEY, String(userCollapsedBeforeChat));
      setUserCollapsedBeforeChat(null);
    }
  };

  return (
    <ChatbotContext.Provider
      value={{
        openChat: () => handleChatOpenChange(true),
        closeChat: () => handleChatOpenChange(false),
        pageAssistant,
        setPageAssistant,
      }}
    >
    <div className="min-h-screen bg-bg text-text">
      {/* Sidebar always visible on desktop */}
      <Sidebar collapsed={collapsed} onToggle={handleToggle} />

      {/* Main content area offset by sidebar */}
      <div
        className={cn(
          "transition-[margin] duration-200 ease-in-out motion-reduce:transition-none",
          collapsed ? "lg:ml-16" : "lg:ml-64",
          chatOpen && desktopViewport && "mr-[560px]",
        )}
      >
        <TopBar sidebarCollapsed={collapsed} />
        <main className="pt-14 pb-28 sm:pb-32">
          <Outlet />
        </main>
      </div>

      <ChatbotWidget isOpen={chatOpen} onOpenChange={handleChatOpenChange} />
    </div>
    </ChatbotContext.Provider>
  );
};

export default Layout;
