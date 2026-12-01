
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";
import { Bot, User, Loader2, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function SharedConversation() {
  const { token } = useParams();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSharedConversation = async () => {
      try {
        const response = await api.get(`/share/${token}`);

        setConversation(response.data.conversation);
        setMessages(response.data.messages || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load this shared conversation."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSharedConversation();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#071426] flex items-center justify-center text-white">
        <Loader2 className="animate-spin mr-2" />
        Loading shared conversation...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#071426] flex flex-col items-center justify-center text-white p-6">
        <AlertCircle size={48} className="text-red-400 mb-4" />
        <h1 className="text-2xl font-bold mb-2">
          Conversation unavailable
        </h1>
        <p className="text-gray-400 mb-6 text-center">
          {error}
        </p>
        <Link
          to="/login"
          className="bg-blue-600 px-5 py-3 rounded-xl hover:bg-blue-500"
        >
          Go to IntelliChat
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071426] text-white">
      <header className="border-b border-blue-400/20 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-700 flex items-center justify-center">
            <Bot size={24} />
          </div>

          <div>
            <h1 className="font-bold text-lg">
              IntelliChat
            </h1>
            <p className="text-xs text-gray-400">
              Shared conversation · Read only
            </p>
          </div>
        </div>

        <Link
          to="/login"
          className="bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-500 text-sm"
        >
          Open IntelliChat
        </Link>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="text-xl font-semibold mb-2">
          {conversation?.title || "Shared conversation"}
        </h2>

        <p className="text-sm text-gray-400 mb-8">
          This is a read-only shared conversation.
        </p>

        <div className="space-y-6">
          {messages.map((message, index) => (
            <div
              key={message.id || index}
              className={`flex gap-3 ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-700 flex items-center justify-center">
                  <Bot size={20} />
                </div>
              )}

              <div
                className={`max-w-[85%] min-w-0 rounded-2xl px-5 py-4 ${
                  message.role === "user"
                    ? "bg-blue-600 rounded-tr-sm"
                    : "bg-[#08294A] border border-blue-400/20 rounded-tl-sm"
                }`}
              >
                {message.role === "user" ? (
                  <p className="whitespace-pre-wrap break-words leading-7">
                    {message.content}
                  </p>
                ) : (
                  <div className="break-words">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>

              {message.role === "user" && (
                <div className="w-9 h-9 shrink-0 rounded-xl bg-blue-600 flex items-center justify-center">
                  <User size={20} />
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
