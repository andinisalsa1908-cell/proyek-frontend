import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bot, Loader2, MessageCircle, Send, Trash2, X } from "lucide-react";
import {
  clearChatbotMessages,
  getChatbotMessages,
  sendChatbotMessage,
} from "../../services/chatbot/chatbotService";

const HIDDEN_PATHS = ["/login", "/register"];

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeMessages = (payload) => {
  const data = payload?.data ?? payload;
  if (!Array.isArray(data)) return [];
  return data
    .filter((item) => item && (item.role === "user" || item.role === "assistant"))
    .map((item) => ({
      id: item.id ?? `${item.role}-${item.created_at}-${Math.random()}`,
      role: item.role,
      content: item.content ?? "",
      created_at: item.created_at,
    }));
};

const renderInline = (text, keyPrefix) => {
  const parts = String(text).split(/(\*\*[^*\n]+?\*\*)/g);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

const MessageContent = ({ content }) => {
  const lines = String(content ?? "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems;
    listItems = [];
    blocks.push({ type: "list", items });
  };

  lines.forEach((line) => {
    const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    flushList();
    if (line.trim() === "") {
      blocks.push({ type: "spacer" });
      return;
    }
    blocks.push({ type: "paragraph", text: line });
  });

  flushList();

  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) => {
        if (block.type === "spacer") {
          return <div key={`spacer-${index}`} className="h-1" />;
        }

        if (block.type === "list") {
          return (
            <ul key={`list-${index}`} className="list-disc pl-5 space-y-1">
              {block.items.map((item, itemIndex) => (
                <li key={`li-${index}-${itemIndex}`}>
                  {renderInline(item, `li-${index}-${itemIndex}`)}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={`p-${index}`} className="whitespace-pre-wrap break-words">
            {renderInline(block.text, `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
};

const ChatbotWidget = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const token = localStorage.getItem("token");
  const hidden =
    HIDDEN_PATHS.includes(location.pathname) || !token;

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || loaded || hidden) return;

    let active = true;
    const fetchMessages = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getChatbotMessages();
        if (!active) return;
        setMessages(normalizeMessages(res.data));
        setLoaded(true);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Gagal memuat riwayat chat."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMessages();
    return () => {
      active = false;
    };
  }, [open, loaded, hidden]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open, loading, sending]);

  if (hidden) return null;

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;

    const tempId = `temp-${Date.now()}`;
    const tempUserMessage = {
      id: tempId,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMessage]);
    setInput("");
    setError("");
    setSending(true);

    try {
      const res = await sendChatbotMessage(content);
      const data = res.data?.data;
      const userMessage = data?.user_message;
      const assistantMessage = data?.assistant_message;

      setMessages((prev) => {
        const withoutTemp = prev.filter((msg) => msg.id !== tempId);
        const next = [...withoutTemp];
        if (userMessage) {
          next.push({
            id: userMessage.id,
            role: userMessage.role,
            content: userMessage.content,
            created_at: userMessage.created_at,
          });
        } else {
          next.push(tempUserMessage);
        }
        if (assistantMessage) {
          next.push({
            id: assistantMessage.id,
            role: assistantMessage.role,
            content: assistantMessage.content,
            created_at: assistantMessage.created_at,
          });
        }
        return next;
      });
      setLoaded(true);
    } catch (err) {
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setInput(content);
      setError(
        err.response?.data?.message || "Gagal mengirim pesan. Coba lagi."
      );
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleClear = async () => {
    if (clearing || messages.length === 0) return;
    const confirmed = window.confirm("Hapus semua riwayat chat?");
    if (!confirmed) return;

    setClearing(true);
    setError("");
    try {
      await clearChatbotMessages();
      setMessages([]);
      setLoaded(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Gagal menghapus riwayat chat."
      );
    } finally {
      setClearing(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-[9000] w-[calc(100vw-2rem)] sm:w-[380px] max-w-[380px] bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[70vh]">
          <div className="bg-[#24426d] text-white px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Bot size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm leading-tight">Asisten SummitGo</p>
                <p className="text-[11px] text-blue-100 truncate">
                  Tanyakan seputar pendakian & layanan
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                disabled={clearing || loading || messages.length === 0}
                className="p-2 rounded-full hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition"
                aria-label="Hapus riwayat chat"
                title="Hapus riwayat"
              >
                {clearing ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Trash2 size={18} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 transition"
                aria-label="Tutup chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div
            ref={listRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50 min-h-[280px]"
          >
            {loading ? (
              <div className="h-full min-h-[220px] flex items-center justify-center text-gray-400 text-sm gap-2">
                <Loader2 size={18} className="animate-spin" />
                Memuat riwayat...
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4">
                <div className="w-14 h-14 rounded-full bg-[#24426d]/10 text-[#24426d] flex items-center justify-center mb-3">
                  <Bot size={28} />
                </div>
                <p className="text-sm font-semibold text-[#24426d]">
                  Halo! Ada yang bisa saya bantu?
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Tanyakan informasi gunung, booking, atau layanan SummitGo.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isUser
                          ? "bg-[#24426d] text-white rounded-br-md"
                          : "bg-white text-gray-700 border border-gray-200 rounded-bl-md shadow-sm"
                      }`}
                    >
                      <MessageContent content={msg.content} />
                      <p
                        className={`text-[10px] mt-1 ${
                          isUser ? "text-blue-100/80" : "text-gray-400"
                        }`}
                      >
                        {formatTime(msg.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-500 border border-gray-200 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm shadow-sm flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin" />
                  Sedang mengetik...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-2 bg-red-50 border-t border-red-100 text-red-600 text-xs">
              {error}
            </div>
          )}

          <div className="p-3 border-t border-gray-200 bg-white">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ketik pesan..."
                rows={1}
                maxLength={2000}
                className="flex-1 resize-none rounded-2xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-[#24426d] max-h-32"
                disabled={sending}
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={sending || !input.trim()}
                className="w-10 h-10 rounded-full bg-[#24426d] text-white flex items-center justify-center hover:bg-[#1a3152] disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0"
                aria-label="Kirim pesan"
              >
                {sending ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5 px-1">
              Enter untuk kirim, Shift+Enter untuk baris baru.
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-4 right-4 sm:right-6 z-[9000] w-14 h-14 rounded-full bg-[#24426d] text-white shadow-xl hover:bg-[#1a3152] transition flex items-center justify-center"
        aria-label={open ? "Tutup chatbot" : "Buka chatbot"}
        title="Chatbot"
      >
        {open ? <X size={24} /> : <MessageCircle size={26} />}
      </button>
    </>
  );
};

export default ChatbotWidget;
