
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import toast from "react-hot-toast";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Search,
  Clock3,
  Paperclip,
  Mic,
  Send,
  Code2,
  CookingPot,
  HeartPulse,
  // LayoutDashboard,
  Luggage,
  Wrench,
  Menu,
  MessageSquare,
  Trash2,
  Pencil,
  ArrowLeft,
  Plus,
  ArrowDown,
  Sun,
  Moon,
  Settings,
  Copy,
  RefreshCw,
  Save,
  Share2,
Link2,
LayoutDashboard,
X
} from "lucide-react";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

// CODE BLOCK WITH SYNTAX HIGHLIGHTING AND COPY BUTTON
function CodeBlock({ children, className }) {
  const code = String(children).replace(/\n$/, "");
  const match = /language-([\w-]+)/.exec(className || "");
  const language = match ? match[1] : "text";

  const isBlock = Boolean(match) || code.includes("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied successfully!");
    } catch (error) {
      console.error("Copy error:", error);
      toast.error("Unable to copy code.");
    }
  };

  if (!isBlock) {
    return (
      <code className="bg-blue-950/80 text-cyan-300 px-1.5 py-1 rounded font-mono text-sm">
        {children}
      </code>
    );
  }

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-blue-400/20 bg-[#0d1117]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-white/10">
        <span className="text-xs text-gray-400 uppercase">
          {language}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-2 text-xs text-gray-300 hover:text-white transition"
          title="Copy code"
        >
          <Copy size={14} />
          Copy code
        </button>
      </div>

      <SyntaxHighlighter
        language={language}
        style={oneDark}
        showLineNumbers
        wrapLongLines
        customStyle={{
          margin: 0,
          padding: "16px",
          background: "#0d1117",
          fontSize: "13px",
          lineHeight: "1.7"
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// MARKDOWN COMPONENTS
const markdownComponents = {
  h1: ({ children }) => (
    <h1 className="text-2xl font-bold mt-6 mb-3 text-white">
      {children}
    </h1>
  ),

  h2: ({ children }) => (
    <h2 className="text-xl font-bold mt-5 mb-3 text-white">
      {children}
    </h2>
  ),

  h3: ({ children }) => (
    <h3 className="text-lg font-semibold mt-4 mb-2 text-white">
      {children}
    </h3>
  ),

  p: ({ children }) => (
    <p className="mb-4 leading-7 text-blue-50">
      {children}
    </p>
  ),

  strong: ({ children }) => (
    <strong className="font-bold text-white">
      {children}
    </strong>
  ),

  em: ({ children }) => (
    <em className="italic text-blue-100">
      {children}
    </em>
  ),

  ul: ({ children }) => (
    <ul className="list-disc pl-7 mb-4 space-y-2 text-blue-50">
      {children}
    </ul>
  ),

  ol: ({ children }) => (
    <ol className="list-decimal pl-7 mb-4 space-y-2 text-blue-50">
      {children}
    </ol>
  ),

  li: ({ children }) => (
    <li className="pl-1 leading-7">
      {children}
    </li>
  ),

  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-blue-400 pl-4 my-4 text-blue-200">
      {children}
    </blockquote>
  ),

  code: CodeBlock,

  pre: ({ children }) => (
    <>{children}</>
  ),

  table: ({ children }) => (
    <div className="overflow-x-auto my-5 rounded-lg border border-blue-400/20">
      <table className="w-full border-collapse text-sm text-left">
        {children}
      </table>
    </div>
  ),

  thead: ({ children }) => (
    <thead className="bg-blue-900/70">
      {children}
    </thead>
  ),

  th: ({ children }) => (
    <th className="border border-blue-400/20 px-4 py-3 font-bold text-white">
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td className="border border-blue-400/20 px-4 py-3 text-blue-100">
      {children}
    </td>
  ),

  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-cyan-300 underline hover:text-cyan-200"
    >
      {children}
    </a>
  ),

  hr: () => (
    <hr className="border-blue-400/20 my-6" />
  )
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [input, setInput] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const [editingMessageId, setEditingMessageId] = useState(null);
const [editingContent, setEditingContent] = useState("");
const [editLoading, setEditLoading] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("home");

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState("");

  const [conversationId, setConversationId] = useState(null);
  const [sharedToken, setSharedToken] = useState(null);
const [shareLoading, setShareLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [clearHistoryLoading, setClearHistoryLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [isListening, setIsListening] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("intellchat-theme") || "dark"
  );

  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const wasAtBottomRef = useRef(true);

  const recognitionRef = useRef(null);
  const loadingRef = useRef(false);
  const messagesRef = useRef([]);
  const conversationIdRef = useRef(null);
  const fileInputRef = useRef(null);

  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  const firstName = user.full_name
    ? user.full_name.split(" ")[0]
    : "there";

  const suggestions = [
    {
      label: "Coding",
      icon: Code2,
      prompt: "Help me write and debug some code."
    },
    {
      label: "Cooking",
      icon: CookingPot,
      prompt: "Suggest an easy and delicious recipe."
    },
    {
      label: "Health",
      icon: HeartPulse,
      prompt: "Give me some general health and wellness tips."
    },
    {
      label: "Trips",
      icon: Luggage,
      prompt: "Help me plan my next vacation."
    },
    {
      label: "Troubleshoot",
      icon: Wrench,
      prompt: "Help me troubleshoot a technical problem."
    }
  ];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("intellchat-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(previous =>
      previous === "dark" ? "light" : "dark"
    );
  };

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (!container) return;

    if (wasAtBottomRef.current) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth"
      });

      setShowScrollButton(false);
    } else {
      setShowScrollButton(true);
    }
  }, [messages]);

  const handleChatScroll = () => {
    const container = scrollContainerRef.current;

    if (!container) return;

    const isAtBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight < 100;

    wasAtBottomRef.current = isAtBottom;
    setShowScrollButton(!isAtBottom);
  };

  const scrollToLatest = () => {
    const container = scrollContainerRef.current;

    if (!container) return;

    wasAtBottomRef.current = true;
    setShowScrollButton(false);

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth"
    });
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  // LOGOUT
  const handleLogout = (
    message = "Logged out successfully!",
    isSessionExpired = false
  ) => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    toast[isSessionExpired ? "error" : "success"](message);

    navigate("/login", { replace: true });
  };

  // LOAD CONVERSATION HISTORY
  const loadConversations = async () => {
    try {
      setHistoryLoading(true);

      const response = await api.get("/conversations");

      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error("History loading error:", err);

      if (err.response?.status === 401) {
        handleLogout(
          "Your session has expired. Please log in again.",
          true
        );
      } else {
        setError("Unable to load conversation history.");
      }
    } finally {
      setHistoryLoading(false);
    }
  };

  // OPEN SAVED CONVERSATION
  const openConversation = async (id) => {
    try {
      setError("");
      setLoading(true);

      const response = await api.get(`/conversations/${id}`);

      const loadedConversationId =
        response.data.conversation.id;

      setConversationId(loadedConversationId);
      conversationIdRef.current = loadedConversationId;

      localStorage.setItem(
        "intellchat-active-conversation",
        loadedConversationId
      );

   const loadedMessages = (
  response.data.messages || []
).map((message) => ({
  id: message.id,
  role: message.role,
  content: message.content
}));

      messagesRef.current = loadedMessages;
      setMessages(loadedMessages);

      wasAtBottomRef.current = true;
      setShowScrollButton(false);

      setInput("");
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setActiveMenu("home");
      setSearchQuery("");
    } catch (err) {
      console.error("Open conversation error:", err);

      if (err.response?.status === 404) {
        localStorage.removeItem(
          "intellchat-active-conversation"
        );
      }

      setError(
        err.response?.data?.message ||
        "Unable to open conversation."
      );
    } finally {
      setLoading(false);
    }
  };

  // RESTORE LAST ACTIVE CHAT AFTER REFRESH
  useEffect(() => {
    const initializeDashboard = async () => {
      await loadConversations();

      const savedConversationId = localStorage.getItem(
        "intellchat-active-conversation"
      );

      if (savedConversationId) {
        await openConversation(savedConversationId);
      }
    };

    initializeDashboard();
  }, []);

  // SEARCH CONVERSATIONS
  const handleSearch = async (value) => {
    setSearchQuery(value);

    if (!value.trim()) {
      loadConversations();
      return;
    }

    try {
      setHistoryLoading(true);

      const response = await api.get(
        `/conversations/search?q=${encodeURIComponent(value)}`
      );

      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error("Search error:", err);
      setError("Unable to search conversations.");
    } finally {
      setHistoryLoading(false);
    }
  };

  // RENAME CONVERSATION
  const renameConversation = async (conversation) => {
    const newTitle = window.prompt(
      "Enter a new conversation title:",
      conversation.title || ""
    );

    if (newTitle === null) return;

    if (!newTitle.trim()) {
      toast.error("Conversation title cannot be empty.");
      return;
    }

    try {
      await api.patch(`/conversations/${conversation.id}`, {
        title: newTitle.trim()
      });

      await loadConversations();

      toast.success("Conversation renamed successfully.");
    } catch (err) {
      console.error("Rename error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to rename conversation."
      );

      toast.error("Unable to rename conversation.");
    }
  };

  // DELETE ONE CONVERSATION
  const deleteConversation = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation? This cannot be undone."
    );

    if (!confirmed) return;

    try {
      await api.delete(`/conversations/${id}`);

      setConversations((previous) =>
        previous.filter(
          (conversation) => conversation.id !== id
        )
      );

      if (
        String(conversationIdRef.current) === String(id)
      ) {
        setConversationId(null);
        conversationIdRef.current = null;

        setMessages([]);
        messagesRef.current = [];

        localStorage.removeItem(
          "intellchat-active-conversation"
        );

        wasAtBottomRef.current = true;
        setShowScrollButton(false);
      }

      await loadConversations();

      toast.success("Conversation deleted successfully.");
    } catch (err) {
      console.error("Delete conversation error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete conversation."
      );

      toast.error("Unable to delete conversation.");
    }
  };

  // CLEAR ALL CONVERSATIONS
  const clearAllHistory = async () => {
    if (
      conversations.length === 0 ||
      clearHistoryLoading
    ) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete all ${conversations.length} conversation(s)? This action cannot be undone.`
    );

    if (!confirmed) return;

    setClearHistoryLoading(true);
    setError("");

    const idsToDelete = conversations.map(
      conversation => conversation.id
    );

    let deletedCount = 0;

    try {
      for (const id of idsToDelete) {
        await api.delete(`/conversations/${id}`);
        deletedCount++;
      }

      if (
        idsToDelete.some(
          id =>
            String(id) === String(conversationIdRef.current)
        )
      ) {
        setConversationId(null);
        conversationIdRef.current = null;

        setMessages([]);
        messagesRef.current = [];

        setInput("");
        setSelectedFile(null);

        localStorage.removeItem(
          "intellchat-active-conversation"
        );

        wasAtBottomRef.current = true;
        setShowScrollButton(false);
      }

      setConversations([]);
      setSearchQuery("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      toast.success("All chat history cleared successfully!");
    } catch (err) {
      console.error("Clear history error:", err);

      toast.error(
        `${deletedCount} conversation(s) deleted. Some conversations could not be deleted.`
      );

      await loadConversations();
    } finally {
      setClearHistoryLoading(false);
    }
  };

  // NEW CHAT
  const handleNewChat = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);
    setInput("");
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setMessages([]);
    messagesRef.current = [];

    setConversationId(null);
    conversationIdRef.current = null;

    localStorage.removeItem(
      "intellchat-active-conversation"
    );

    setError("");
    setLoading(false);
    loadingRef.current = false;
    setRegenerating(false);

    wasAtBottomRef.current = true;
    setShowScrollButton(false);

    setSearchQuery("");
    setActiveMenu("home");
  };

  const handleSuggestion = (prompt) => {
    setInput(prompt);
  };

  // COPY COMPLETE AI RESPONSE
  const copyMessage = async (content) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Response copied successfully!");
    } catch (error) {
      console.error("Copy response error:", error);
      toast.error("Unable to copy response.");
    }
  };

  // CREATE AND COPY SHARE LINK
const handleShareConversation = async () => {
  const currentId = conversationIdRef.current;

  if (!currentId) {
    toast.error("Please select a conversation first.");
    return;
  }

  try {
    setShareLoading(true);

    const response = await api.post(`/share/${currentId}`);

    const token = response.data.shareToken;

    setSharedToken(token);

    const shareUrl = `${window.location.origin}/shared/${token}`;

    await navigator.clipboard.writeText(shareUrl);

    toast.success("Share link copied successfully!");

  } catch (error) {
    console.error("Share conversation error:", error);
    toast.error("Unable to create share link.");
  } finally {
    setShareLoading(false);
  }
};

// REVOKE SHARE LINK
const handleRevokeShare = async () => {
  if (!sharedToken) return;

  try {
    await api.delete(`/share/${sharedToken}`);

    setSharedToken(null);

    toast.success("Share link revoked successfully!");

  } catch (error) {
    console.error("Revoke share error:", error);
    toast.error("Unable to revoke share link.");
  }
};

  // REGENERATE LATEST AI RESPONSE
  const regenerateResponse = async () => {
    const currentConversationId = conversationIdRef.current;
    const currentMessages = [...messagesRef.current];

    if (!currentConversationId || loadingRef.current) {
      return;
    }

    const assistantIndex = currentMessages.length - 1;
    const latestAssistant = currentMessages[assistantIndex];

    if (
      !latestAssistant ||
      latestAssistant.role !== "assistant" ||
      !latestAssistant.content.trim()
    ) {
      toast.error("No AI response available to regenerate.");
      return;
    }

    const previousContent = latestAssistant.content;
    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setError("");
    setRegenerating(true);
    setLoading(true);
    loadingRef.current = true;

    const updatedMessages = [...currentMessages];

    updatedMessages[assistantIndex] = {
      ...latestAssistant,
      content: ""
    };

    messagesRef.current = updatedMessages;
    setMessages(updatedMessages);

    wasAtBottomRef.current = true;
    setShowScrollButton(false);

    try {
      const response = await fetch(
        `${api.defaults.baseURL}/chat/${currentConversationId}/regenerate`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        let errorMessage = "Unable to regenerate response.";

        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {}

        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error("Streaming is not supported.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let streamedText = "";
      let displayedText = "";
      let pendingText = "";
      let streamCompleted = false;

      const delay = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

      const updateResponse = () => {
        const current = [...messagesRef.current];

        current[assistantIndex] = {
          ...current[assistantIndex],
          content: displayedText
        };

        messagesRef.current = current;
        setMessages(current);
      };

      const revealText = async (force = false) => {
        while (true) {
          let cutIndex = -1;

          const newlineIndex = pendingText.indexOf("\n");

          if (newlineIndex !== -1) {
            cutIndex = newlineIndex + 1;
          } else {
            const words = [
              ...pendingText.matchAll(/\S+/g)
            ];

            if (words.length >= 12) {
              const lastWord = words[11];

              cutIndex =
                lastWord.index + lastWord[0].length;
            } else if (force && pendingText.length > 0) {
              cutIndex = pendingText.length;
            }
          }

          if (cutIndex === -1) break;

          const textPart = pendingText.slice(0, cutIndex);

          pendingText = pendingText.slice(cutIndex);
          displayedText += textPart;

          updateResponse();

          await delay(350);
        }
      };

      const processEvent = async (eventText) => {
        const dataLines = eventText
          .split(/\r?\n/)
          .filter(line => line.startsWith("data:"))
          .map(line => line.slice(5).trim());

        if (!dataLines.length) return;

        const data = JSON.parse(dataLines.join("\n"));

        if (data.type === "start") {
          if (data.conversationId) {
            conversationIdRef.current = data.conversationId;
            setConversationId(data.conversationId);

            localStorage.setItem(
              "intellchat-active-conversation",
              data.conversationId
            );
          }
        }

        if (data.type === "chunk") {
          streamedText += data.content;
          pendingText += data.content;

          await revealText();
        }

        if (data.type === "done") {
          await revealText(true);
          streamCompleted = true;
        }

        if (data.type === "error") {
          throw new Error(
            data.message || "Regeneration failed."
          );
        }
      };

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, {
          stream: true
        });

        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || "";

        for (const eventText of events) {
          await processEvent(eventText);
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        await processEvent(buffer);
      }

      if (!streamCompleted || !streamedText.trim()) {
        throw new Error(
          "Regeneration ended unexpectedly. Please try again."
        );
      }

      await loadConversations();

      toast.success("AI response regenerated successfully!");

    } catch (err) {
      console.error("Regenerate response error:", err);

      const restoredMessages = [...messagesRef.current];

      restoredMessages[assistantIndex] = {
        ...restoredMessages[assistantIndex],
        content: previousContent
      };

      messagesRef.current = restoredMessages;
      setMessages(restoredMessages);

      setError(
        err.message || "Unable to regenerate AI response."
      );

      toast.error(
        err.message || "Unable to regenerate response."
      );

    } finally {
      loadingRef.current = false;
      setLoading(false);
      setRegenerating(false);
    }
  };

  // EDIT PREVIOUS USER MESSAGE AND REGENERATE AI RESPONSE
const handleEditMessage = async (messageId, messageIndex) => {
  if (!editingContent.trim() || editLoading) return;

  if (!conversationIdRef.current) {
    toast.error("Conversation not found.");
    return;
  }

  const token = sessionStorage.getItem("token");

  if (!token) {
    navigate("/login", { replace: true });
    return;
  }

  const previousMessages = [...messagesRef.current];
  const updatedContent = editingContent.trim();

  const updatedMessages = [
    ...previousMessages.slice(0, messageIndex),
    {
      ...previousMessages[messageIndex],
      content: updatedContent
    },
    {
      role: "assistant",
      content: ""
    }
  ];

  setEditLoading(true);
  setError("");
  setEditingMessageId(null);
  setEditingContent("");

  messagesRef.current = updatedMessages;
  setMessages(updatedMessages);

  try {
    const response = await fetch(
      `${api.defaults.baseURL}/chat/${conversationIdRef.current}/messages/${messageId}/edit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: updatedContent
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || "Unable to edit message."
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = "";
    let assistantContent = "";
    let streamCompleted = false;

    const updateAssistantMessage = (content) => {
      const currentMessages = [...messagesRef.current];

      currentMessages[currentMessages.length - 1] = {
        role: "assistant",
        content
      };

      messagesRef.current = currentMessages;
      setMessages(currentMessages);
    };

    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split("\n\n");
      buffer = events.pop() || "";

      for (const event of events) {
        const dataLine = event
          .split("\n")
          .find((line) => line.startsWith("data:"));

        if (!dataLine) continue;

        const data = JSON.parse(
          dataLine.replace(/^data:\s*/, "")
        );

        if (data.type === "chunk") {
          assistantContent += data.content || "";
          updateAssistantMessage(assistantContent);
        }

        if (data.type === "done") {
          streamCompleted = true;
        }

        if (data.type === "error") {
          throw new Error(
            data.message || "Response generation failed."
          );
        }
      }
    }

    if (!streamCompleted) {
      throw new Error("Response generation was interrupted.");
    }

    toast.success("Message updated successfully!");

    const conversationResponse = await api.get(
      `/conversations/${conversationIdRef.current}`
    );

    const loadedMessages = (
      conversationResponse.data.messages || []
    ).map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content
    }));

    messagesRef.current = loadedMessages;
    setMessages(loadedMessages);

    await loadConversations();

  } catch (error) {
    console.error("Edit message error:", error);

    messagesRef.current = previousMessages;
    setMessages(previousMessages);

    setError(error.message || "Unable to edit message.");
    toast.error(error.message || "Unable to edit message.");

  } finally {
    setEditLoading(false);
  }
};

  // SELECT A FILE
  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedExtensions = [
      ".pdf",
      ".docx",
      ".txt",
      ".csv"
    ];

    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError(
        "Only PDF, DOCX, TXT, and CSV files are allowed."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedFile(file);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // SEND MESSAGE WITH STREAMING
  const sendMessage = async (userMessage) => {
    const messageText = userMessage.trim();
    const fileToUpload = selectedFile;

    if (!messageText || loadingRef.current) return;

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    const previousMessages = [...messagesRef.current];
    const currentConversationId = conversationIdRef.current;

    setError("");
    setInput("");
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    const displayMessage = fileToUpload
      ? `${messageText}\n\n📎 ${fileToUpload.name}`
      : messageText;

    const updatedMessages = [
      ...previousMessages,
      {
        role: "user",
        content: displayMessage
      },
      {
        role: "assistant",
        content: ""
      }
    ];

    const assistantIndex = updatedMessages.length - 1;

    messagesRef.current = updatedMessages;
    setMessages(updatedMessages);

    wasAtBottomRef.current = true;
    setShowScrollButton(false);

    loadingRef.current = true;
    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("message", messageText);

      formData.append(
        "conversationHistory",
        JSON.stringify(
          previousMessages.map(item => ({
            role: item.role,
            content: item.content
          }))
        )
      );

      if (currentConversationId) {
        formData.append(
          "conversationId",
          currentConversationId
        );
      }

      if (fileToUpload) {
        formData.append("file", fileToUpload);
      }

      const response = await fetch(
        `${api.defaults.baseURL}/chat`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      if (!response.ok) {
        let errorMessage =
          "Unable to generate AI response.";

        try {
          const errorData = await response.json();

          errorMessage =
            errorData.message || errorMessage;
        } catch {}

        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error("Streaming is not supported.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let streamedText = "";
      let displayedText = "";
      let pendingText = "";
      let streamCompleted = false;

      const delay = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

      const updateAssistantMessage = () => {
        const currentMessages = [
          ...messagesRef.current
        ];

        currentMessages[assistantIndex] = {
          role: "assistant",
          content: displayedText
        };

        messagesRef.current = currentMessages;
        setMessages(currentMessages);
      };

      const revealLines = async (force = false) => {
        while (true) {
          let cutIndex = -1;

          const newlineIndex = pendingText.indexOf("\n");

          if (newlineIndex !== -1) {
            cutIndex = newlineIndex + 1;
          } else {
            const words = [
              ...pendingText.matchAll(/\S+/g)
            ];

            if (words.length >= 12) {
              const lastWord = words[11];

              cutIndex =
                lastWord.index + lastWord[0].length;
            } else if (
              force &&
              pendingText.length > 0
            ) {
              cutIndex = pendingText.length;
            }
          }

          if (cutIndex === -1) break;

          const line = pendingText.slice(0, cutIndex);

          pendingText = pendingText.slice(cutIndex);
          displayedText += line;

          updateAssistantMessage();

          await delay(350);
        }
      };

      const processEvent = async (eventText) => {
        const dataLines = eventText
          .split(/\r?\n/)
          .filter(line => line.startsWith("data:"))
          .map(line => line.slice(5).trim());

        if (!dataLines.length) return;

        const data = JSON.parse(dataLines.join("\n"));

        if (data.type === "start") {
          if (data.conversationId) {
            conversationIdRef.current =
              data.conversationId;

            setConversationId(data.conversationId);

            localStorage.setItem(
              "intellchat-active-conversation",
              data.conversationId
            );
          }
        }

        if (data.type === "chunk") {
          streamedText += data.content;
          pendingText += data.content;

          await revealLines();
        }

        if (data.type === "done") {
          await revealLines(true);

          streamCompleted = true;

          if (data.conversationId) {
            conversationIdRef.current =
              data.conversationId;

            setConversationId(data.conversationId);

            localStorage.setItem(
              "intellchat-active-conversation",
              data.conversationId
            );
          }
        }

        if (data.type === "error") {
          throw new Error(
            data.message || "AI generation failed."
          );
        }
      };

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, {
          stream: true
        });

        const events = buffer.split(/\r?\n\r?\n/);

        buffer = events.pop() || "";

        for (const eventText of events) {
          await processEvent(eventText);
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        await processEvent(buffer);
      }

      if (!streamCompleted) {
        throw new Error(
          "AI streaming ended unexpectedly. Please try again."
        );
      }

      if (!streamedText.trim()) {
        throw new Error(
          "The AI returned an empty response."
        );
      }

      await loadConversations();

    } catch (err) {
      console.error("Chat Streaming Error:", err);

      setError(
        err.message || "Unable to connect to the AI."
      );

      if (!messagesRef.current[assistantIndex]?.content) {
        const remainingMessages =
          messagesRef.current.filter(
            (_, index) => index !== assistantIndex
          );

        messagesRef.current = remainingMessages;
        setMessages(remainingMessages);
      }

    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  // VOICE INPUT
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported. Use Google Chrome."
      );

      return;
    }

    if (loadingRef.current) return;

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognitionRef.current = recognition;

    let finalTranscript = "";

    setInput("");
    setError("");
    setIsListening(true);

    recognition.onresult = (event) => {
      let interimTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];
        const transcript = result[0].transcript;

        if (result.isFinal) {
          finalTranscript += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }

      setInput(
        (finalTranscript + interimTranscript).trim()
      );
    };

    recognition.onerror = (event) => {
      console.error(
        "Speech recognition error:",
        event.error
      );

      if (event.error !== "no-speech") {
        setError(
          "Voice recognition error: " + event.error
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch (error) {
      console.error(error);

      setIsListening(false);
      setError("Unable to start microphone.");
    }
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    setIsListening(false);
  };

  const showConversationList =
    activeMenu === "history" ||
    activeMenu === "search";

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-0 sm:p-4 lg:p-8 transition-colors duration-300"
      style={{
        background: "var(--app-bg)",
        color: "var(--text-primary)"
      }}
    >
      <div
        className="relative w-full max-w-[1450px] min-h-0 h-[calc(100dvh-24px)] sm:h-[calc(100dvh-48px)] lg:h-[calc(100dvh-80px)] flex rounded-2xl overflow-hidden shadow-2xl border transition-colors duration-300"
        style={{
          background: "var(--panel-bg)",
          borderColor: "var(--border-color)"
        }}
      >
        {/* SIDEBAR DRAWER */}
        {sidebarOpen && (
          <>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 z-30 bg-black/50 backdrop-blur-[2px]"
            />

            <aside
              className="absolute z-40 inset-y-0 left-0 w-[min(290px,85vw)] flex flex-col p-5 shadow-2xl border-r rounded-l-2xl transition-transform duration-300"
              style={{
                background: "var(--panel-bg)",
                color: "var(--text-primary)",
                borderColor: "var(--border-color)"
              }}
            >
              <div className="flex items-center justify-between mb-8">
                <button
                  onClick={() => {
                    handleNewChat();
                    setSidebarOpen(false);
                  }}
                  title="IntelliChat Home"
                  className="flex items-center gap-3 min-w-0"
                >
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Bot size={27} className="text-white" />
                  </div>

                  <span className="font-bold text-lg truncate">
                    IntelliChat
                  </span>
                </button>

                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setSidebarOpen(false)}
                  className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center hover:bg-blue-500/15"
                >
                  <ArrowLeft size={19} />
                </button>
              </div>

              <button
                onClick={() => {
                  handleNewChat();
                  setSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 mb-5 bg-blue-600 hover:bg-blue-500 text-white font-medium transition"
              >
                <Plus size={18} />
                New chat
              </button>

              <button
  onClick={handleShareConversation}
  disabled={!conversationId || shareLoading}
  className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 mb-3 bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition disabled:opacity-40 disabled:cursor-not-allowed"
>
  <Share2 size={18} />
  {shareLoading ? "Creating link..." : "Share conversation"}
</button>

{sharedToken && (
  <button
    onClick={handleRevokeShare}
    className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 mb-5 bg-red-600/10 hover:bg-red-600/20 text-red-400 font-medium transition"
  >
    <Link2 size={18} />
    Revoke share link
  </button>
)}

              <div className="flex flex-col gap-2">
                {[
                  {
                    id: "search",
                    icon: Search,
                    label: "Search conversations"
                  },
                  {
                    id: "history",
                    icon: Clock3,
                    label: "Chat history"
                  }
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveMenu(item.id);
                        setError("");
                        setSearchQuery("");
                        setSidebarOpen(false);
                        loadConversations();
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${
                        activeMenu === item.id
                          ? "bg-blue-600 text-white"
                          : "hover:bg-blue-500/15"
                      }`}
                    >
                      <Icon size={19} />
                      <span className="text-sm font-medium">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* ADMIN DASHBOARD - ONLY FOR ADMINS */}
              {JSON.parse(sessionStorage.getItem("user") || "{}").role === "admin" && (
                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    navigate("/admin");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 mt-3 rounded-xl text-sm font-medium text-violet-400 hover:bg-violet-500/10 transition"
                >
                  <LayoutDashboard size={20} />
                  <span>Admin Dashboard</span>
                </button>
              )}
              <div className="flex-1" />

              <button
                onClick={() => {
                  setSidebarOpen(false);
                  navigate("/settings");
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition hover:bg-gray-500/10"
              >
                <Settings size={20} />
                <span>Settings</span>
              </button>

              <button
                onClick={() => handleLogout()}
                className="mt-2 w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-500/10 text-red-500 transition"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                  {firstName.charAt(0).toUpperCase()}
                </div>

                <span className="text-sm font-medium">
                  Log out
                </span>
              </button>
            </aside>
          </>
        )}

        {/* MAIN PANEL */}
        <main className="flex-1 min-w-0 min-h-0 p-0 sm:p-2 lg:p-4">
          <div
            className="relative h-full min-h-0 rounded-none sm:rounded-[24px] lg:rounded-[28px] border overflow-hidden flex flex-col transition-colors duration-300"
            style={{
              background:
                theme === "dark"
                  ? "linear-gradient(135deg,#07366A,#031E3B,#021326)"
                  : "linear-gradient(135deg,#ffffff,#eaf2ff,#dbeafe)",
              borderColor: "var(--border-color)"
            }}
          >
            <div
              className={`absolute top-0 left-0 w-full h-80 blur-3xl pointer-events-none ${
                theme === "dark"
                  ? "bg-blue-500/10"
                  : "bg-blue-300/20"
              }`}
            />

            <div
              className={`absolute bottom-0 right-0 w-96 h-96 blur-3xl pointer-events-none ${
                theme === "dark"
                  ? "bg-blue-600/5"
                  : "bg-sky-300/20"
              }`}
            />

            {/* HEADER */}
            <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-6 lg:px-8 py-3 sm:py-5 border-b border-blue-400/10">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className={
                    theme === "dark"
                      ? "text-blue-200 hover:text-white"
                      : "text-slate-600 hover:text-blue-700"
                  }
                >
                  <Menu size={22} />
                </button>

                <div className="px-2.5 sm:px-4 py-2 rounded-full border border-blue-300/30 bg-blue-400/10 flex items-center gap-2 min-w-0">
                  <Bot size={18} className="text-cyan-500" />

                  <span
                    className={`text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap ${
                      theme === "dark"
                        ? "text-white"
                        : "text-slate-800"
                    }`}
                  >
                    IntelliChat AI
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                <button
                  onClick={toggleTheme}
                  title={
                    theme === "dark"
                      ? "Switch to light theme"
                      : "Switch to dark theme"
                  }
                  aria-label="Toggle website theme"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition hover:scale-110 ${
                    theme === "dark"
                      ? "border-blue-300/40 bg-blue-400/10 text-yellow-300 hover:bg-blue-400/20"
                      : "border-blue-300 bg-white text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {theme === "dark"
                    ? <Sun size={20} />
                    : <Moon size={20} />}
                </button>

                <button
                  onClick={handleNewChat}
                  className={`px-2.5 sm:px-4 py-2 rounded-full border text-xs sm:text-sm whitespace-nowrap transition ${
                    theme === "dark"
                      ? "border-blue-400/40 hover:bg-blue-500/20 text-white"
                      : "border-blue-300 hover:bg-blue-100 text-blue-900"
                  }`}
                >
                  <MessageSquare
                    size={14}
                    className="inline sm:mr-2"
                  />

                  <span className="hidden sm:inline">
                    New Chat
                  </span>
                </button>
              </div>
            </header>

            {/* MAIN CONTENT */}
            <section className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
              {showConversationList ? (
                <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-8 py-5 sm:py-8">
                  <div className="max-w-[850px] mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div>
                        <h1
                          className={`text-2xl sm:text-3xl font-bold ${
                            theme === "dark"
                              ? "text-white"
                              : "text-slate-900"
                          }`}
                        >
                          {activeMenu === "search"
                            ? "Search Conversations"
                            : "Chat History"}
                        </h1>

                        <p
                          className={`text-sm mt-2 ${
                            theme === "dark"
                              ? "text-blue-200/70"
                              : "text-slate-600"
                          }`}
                        >
                          Find and manage your saved conversations.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {activeMenu === "history" &&
                          conversations.length > 0 && (
                            <button
                              type="button"
                              onClick={clearAllHistory}
                              disabled={
                                clearHistoryLoading ||
                                historyLoading
                              }
                              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-3 rounded-xl border border-red-400/40 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 size={17} />

                              <span>
                                {clearHistoryLoading
                                  ? "Clearing..."
                                  : "Clear All History"}
                              </span>
                            </button>
                          )}

                        <button
                          onClick={handleNewChat}
                          title="New chat"
                          className="p-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white"
                        >
                          <Plus size={20} />
                        </button>
                      </div>
                    </div>

                    {activeMenu === "search" && (
                      <div
                        className={`flex items-center gap-3 mb-6 rounded-xl border px-4 py-3 ${
                          theme === "dark"
                            ? "border-blue-400/30 bg-[#08294A]"
                            : "border-blue-200 bg-white"
                        }`}
                      >
                        <Search
                          size={19}
                          className="text-blue-500"
                        />

                        <input
                          value={searchQuery}
                          onChange={(e) =>
                            handleSearch(e.target.value)
                          }
                          placeholder="Search by conversation title or message..."
                          className={`w-full bg-transparent outline-none ${
                            theme === "dark"
                              ? "text-white placeholder-blue-200/50"
                              : "text-slate-900 placeholder-slate-400"
                          }`}
                        />
                      </div>
                    )}

                    {historyLoading ? (
                      <p className="text-center text-blue-500 py-10">
                        Loading conversations...
                      </p>
                    ) : conversations.length === 0 ? (
                      <div
                        className={`text-center py-16 rounded-2xl border ${
                          theme === "dark"
                            ? "border-blue-400/20 bg-blue-950/20"
                            : "border-blue-200 bg-white"
                        }`}
                      >
                        <MessageSquare
                          size={38}
                          className="mx-auto mb-4 text-blue-400"
                        />

                        <p
                          className={
                            theme === "dark"
                              ? "text-blue-100 font-medium"
                              : "text-slate-800 font-medium"
                          }
                        >
                          No conversations found
                        </p>

                        <p className="text-sm text-slate-500 mt-2">
                          Start a new chat to see it here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {conversations.map((conversation) => (
                          <div
                            key={conversation.id}
                            className={`flex items-center gap-3 p-4 rounded-xl border transition ${
                              theme === "dark"
                                ? "border-blue-400/20 bg-[#08294A]/70 hover:bg-blue-900/40"
                                : "border-blue-200 bg-white hover:bg-blue-50"
                            }`}
                          >
                            <button
                              onClick={() =>
                                openConversation(conversation.id)
                              }
                              className="flex-1 min-w-0 text-left"
                            >
                              <p
                                className={`font-semibold truncate ${
                                  theme === "dark"
                                    ? "text-white"
                                    : "text-slate-900"
                                }`}
                              >
                                {conversation.title ||
                                  "New conversation"}
                              </p>

                              <p className="text-xs text-slate-500 mt-2">
                                {conversation.created_at
                                  ? new Date(
                                      conversation.created_at
                                    ).toLocaleString()
                                  : "Saved conversation"}

                                {conversation.message_count !==
                                  undefined &&
                                  ` • ${conversation.message_count} messages`}
                              </p>
                            </button>

                            <button
                              title="Rename conversation"
                              onClick={() =>
                                renameConversation(conversation)
                              }
                              className="p-2 rounded-lg text-blue-500 hover:bg-blue-500/20"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              title="Delete conversation"
                              onClick={() =>
                                deleteConversation(conversation.id)
                              }
                              className="p-2 rounded-lg text-red-500 hover:bg-red-500/20"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => setActiveMenu("home")}
                      className="mt-7 flex items-center gap-2 text-sm text-blue-500 hover:text-blue-700"
                    >
                      <ArrowLeft size={17} />
                      Back to chat
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {messages.length === 0 ? (
                    <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 sm:px-8 py-5 sm:py-6 overflow-y-auto">
                      <div className="ai-orb-container mb-7">
                        <div className="ai-orb">
                          <div className="ai-orb-inner" />
                          <div className="ai-orb-ring" />
                          <div className="ai-orb-highlight" />
                        </div>
                      </div>

                      <div className="text-center mb-10">
                        <h1
                          className={`text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4 ${
                            theme === "dark"
                              ? "text-white"
                              : "text-slate-900"
                          }`}
                        >
                          <span className="bg-gradient-to-r from-blue-500 via-cyan-500 to-blue-500 bg-clip-text text-transparent">
                            Welcome Back {firstName}!
                          </span>
                        </h1>

                        <p
                          className={
                            theme === "dark"
                              ? "text-blue-100/80 text-sm sm:text-base"
                              : "text-slate-600 text-sm sm:text-base"
                          }
                        >
                          What would you like to explore today?
                        </p>
                      </div>

                      <div className="flex flex-wrap justify-center gap-3 max-w-[850px]">
                        {suggestions.map((item) => {
                          const Icon = item.icon;

                          return (
                            <button
                              key={item.label}
                              onClick={() =>
                                handleSuggestion(item.prompt)
                              }
                              className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-medium transition ${
                                theme === "dark"
                                  ? "border-blue-300/30 bg-gradient-to-r from-[#0B3157] to-[#061E39] text-white hover:from-blue-700 hover:to-blue-600"
                                  : "border-blue-200 bg-white text-blue-900 hover:bg-blue-100"
                              }`}
                            >
                              <Icon
                                size={17}
                                className="text-blue-500"
                              />

                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div
                      ref={scrollContainerRef}
                      onScroll={handleChatScroll}
                      className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-8 py-4 sm:py-6"
                    >
                      <div className="max-w-[900px] mx-auto space-y-8">
                        {messages.map((message, index) => (
  <div
    key={message.id || index}
    className={`flex gap-2 sm:gap-4 ${
      message.role === "user"
        ? "justify-end"
        : "justify-start"
    }`}
  >
    {message.role === "assistant" && (
      <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-700 flex items-center justify-center text-white">
        <Bot size={22} />
      </div>
    )}

    <div
      className={`max-w-[88%] sm:max-w-[85%] min-w-0 rounded-2xl px-4 sm:px-5 py-4 ${
        message.role === "user"
          ? "bg-blue-600/90 text-white rounded-tr-sm"
          : theme === "dark"
            ? "bg-[#08294A]/90 border border-blue-400/20 text-blue-50 rounded-tl-sm"
            : "bg-white border border-blue-200 text-slate-800 rounded-tl-sm shadow-sm"
      }`}
    >
      {message.role === "user" ? (
        editingMessageId === message.id ? (
          <div className="space-y-3">
            <textarea
              value={editingContent}
              onChange={(e) => setEditingContent(e.target.value)}
              className="w-full min-h-[100px] rounded-lg bg-white/10 border border-white/30 p-3 text-white outline-none resize-y"
              disabled={editLoading}
              autoFocus
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleEditMessage(message.id, index)}
                disabled={
                  editLoading || !editingContent.trim()
                }
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-blue-700 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50"
              >
                <Save size={14} />
                {editLoading ? "Generating..." : "Save & Regenerate"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingMessageId(null);
                  setEditingContent("");
                }}
                disabled={editLoading}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 text-white text-xs hover:bg-white/20 disabled:opacity-50"
              >
                <X size={14} />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="whitespace-pre-wrap break-words leading-7">
              {message.content}
            </p>

            {message.id && !loading && !editLoading && (
              <div className="flex justify-end mt-2 pt-2 border-t border-white/20">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMessageId(message.id);
                    setEditingContent(message.content);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/80 hover:bg-white/10 transition"
                  title="Edit message"
                >
                  <Pencil size={14} />
                  Edit
                </button>
              </div>
            )}
          </>
        )
      ) : (
        <div
          className={`break-words ${
            theme === "light" ? "light-markdown" : ""
          }`}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
          >
            {message.content}
          </ReactMarkdown>

          {/* RESPONSE ACTIONS */}
          {message.content.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-blue-400/10">

              {/* REGENERATE LATEST RESPONSE */}
              {index === messages.length - 1 && (
                <button
                  type="button"
                  onClick={regenerateResponse}
                  disabled={loading || !conversationId}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-blue-400 hover:bg-blue-500/10 transition disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Regenerate AI response"
                >
                  <RefreshCw
                    size={15}
                    className={
                      regenerating ? "animate-spin" : ""
                    }
                  />

                  {regenerating
                    ? "Regenerating..."
                    : "Regenerate"}
                </button>
              )}

              {/* COPY RESPONSE */}
              <button
                type="button"
                onClick={() => copyMessage(message.content)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-blue-400 hover:bg-blue-500/10 transition"
                title="Copy complete response"
              >
                <Copy size={15} />
                Copy Response
              </button>
            </div>
          )}
        </div>
      )}
    </div>

    {message.role === "user" && (
      <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white">
        {firstName.charAt(0).toUpperCase()}
      </div>
    )}
  </div>
))}
                        <div ref={messagesEndRef} />
                      </div>
                    </div>
                  )}

                  {/* SCROLL TO LATEST */}
                  {messages.length > 0 &&
                    showScrollButton && (
                      <button
                        type="button"
                        onClick={scrollToLatest}
                        className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-xl border border-blue-300/30 transition"
                      >
                        <ArrowDown size={17} />
                        Scroll to latest
                      </button>
                    )}

                  {error && (
                    <div className="mx-4 sm:mx-auto sm:w-full sm:max-w-[900px] mb-3 px-4 py-3 rounded-xl border border-red-400/30 bg-red-500/10 text-red-600 text-sm">
                      {error}
                    </div>
                  )}

                  {/* MESSAGE COMPOSER */}
                  <div className="w-full max-w-[980px] mx-auto px-2 sm:px-6 pb-2 sm:pb-5 pt-2 sm:pt-3">
                    <form
                      onSubmit={handleSubmit}
                      className={`relative rounded-[22px] border shadow-xl focus-within:border-cyan-400 transition ${
                        theme === "dark"
                          ? "border-blue-400/70 bg-gradient-to-br from-[#0B3157] via-[#08294A] to-[#0A3765] shadow-blue-950/40"
                          : "border-blue-200 bg-white shadow-blue-100"
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.txt,.csv"
                        className="hidden"
                        onChange={handleFileSelect}
                      />

                      <textarea
                        value={input}
                        onChange={(e) =>
                          setInput(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.shiftKey
                          ) {
                            e.preventDefault();
                            handleSubmit(e);
                          }
                        }}
                        rows={2}
                        placeholder={
                          isListening
                            ? "Listening... Speak now"
                            : "Ask me anything..."
                        }
                        disabled={loading}
                        className={`w-full bg-transparent outline-none resize-none p-5 sm:p-6 text-sm sm:text-base disabled:opacity-60 ${
                          theme === "dark"
                            ? "text-white placeholder-blue-100/70"
                            : "text-slate-900 placeholder-slate-400"
                        }`}
                      />

                      {selectedFile && (
                        <div className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-xl border border-cyan-400/30 bg-blue-950/10 px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Paperclip
                              size={19}
                              className="text-cyan-500 shrink-0"
                            />

                            <div className="min-w-0">
                              <p
                                className={`text-sm truncate ${
                                  theme === "dark"
                                    ? "text-white"
                                    : "text-slate-800"
                                }`}
                              >
                                {selectedFile.name}
                              </p>

                              <p className="text-xs text-slate-500">
                                {(selectedFile.size / 1024).toFixed(1)} KB
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            title="Remove attachment"
                            onClick={removeSelectedFile}
                            disabled={loading}
                            className="text-red-500 hover:text-red-400 text-sm disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 pb-3 sm:pb-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            title="Upload a document"
                            disabled={loading}
                            onClick={() =>
                              fileInputRef.current?.click()
                            }
                            className="w-10 h-10 rounded-full border border-blue-300/70 flex items-center justify-center hover:bg-blue-400/20 transition disabled:opacity-40"
                          >
                            <Paperclip size={19} />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            title={
                              isListening
                                ? "Stop listening"
                                : "Start voice input"
                            }
                            onClick={
                              isListening
                                ? stopVoiceInput
                                : startVoiceInput
                            }
                            disabled={loading}
                            className={`w-10 h-10 rounded-full border flex items-center justify-center transition ${
                              isListening
                                ? "border-red-400 bg-red-500/20 text-red-500 animate-pulse"
                                : "border-blue-300/70 hover:bg-blue-400/20"
                            } disabled:opacity-40`}
                          >
                            <Mic size={19} />
                          </button>

                          <button
                            type="submit"
                            disabled={
                              (!input.trim() && !selectedFile) ||
                              loading
                            }
                            title="Send message"
                            className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center hover:scale-105 hover:shadow-lg hover:shadow-blue-500/40 disabled:opacity-40 transition"
                          >
                            <Send size={20} />
                          </button>
                        </div>
                      </div>
                    </form>

                    {isListening && (
                      <p className="text-center text-sm text-cyan-500 mt-2 animate-pulse">
                        <Mic
                          size={14}
                          className="inline mr-2"
                        />
                        Listening... Speak clearly into your microphone.
                      </p>
                    )}

                    <p
                      className={`text-center text-xs mt-3 ${
                        theme === "dark"
                          ? "text-blue-200/40"
                          : "text-slate-500"
                      }`}
                    >
                      IntelliChat can make mistakes. Check important information.
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* FOOTER */}
            <footer
              className={`relative z-10 px-3 sm:px-6 py-2 sm:py-3 flex justify-between items-center border-t border-blue-400/10 ${
                theme === "dark"
                  ? "text-blue-200/50"
                  : "text-slate-500"
              }`}
            >
              <p className="text-xs">
                © 2026 IntelliChat. All rights reserved.
              </p>

              <p className="text-xs hidden sm:block">
                Powered by Groq
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
