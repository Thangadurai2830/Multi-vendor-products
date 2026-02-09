import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiChat, HiX, HiPaperAirplane } from "react-icons/hi";
import { getBotResponse } from "../../utils/chatbotResponses";
import Button from "../common/Button";

const BOT_NAME = "MultiVendor Support";
const TYPING_DELAY_MS = 600;

function renderMessageText(text) {
  if (!text) return text;
  // Split by **bold** and by URLs to make links clickable
  const parts = text
    .split(/(\*\*[^*]+\*\*|https?:\/\/[^\s]+)/g)
    .filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("http://") || part.startsWith("https://")) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline break-all"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const panelRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const sendUserMessage = (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      time: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const { text: botText } = getBotResponse(trimmed);
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: "bot",
        text: botText,
        time: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, TYPING_DELAY_MS);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendUserMessage(input);
  };

  const handleQuickReply = (label) => {
    sendUserMessage(label);
  };

  const quickReplies = [
    "Track my order",
    "Shipping & delivery",
    "Returns & refunds",
    "Become a vendor",
    "Contact support",
    "View FAQ",
  ];

  return (
    <>
      {/* Floating action button - gradient circle, chat-style icon */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen((o) => !o)}
          className="w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-shadow hover:shadow-xl bg-gradient-to-b from-blue-400/90 to-purple-600 text-white border-2 border-white/20"
          aria-label={isOpen ? "Close chat" : "Open chat"}
        >
          {isOpen ? <HiX size={26} /> : <HiChat size={26} />}
        </motion.button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-24 right-6 z-50 w-full max-w-md sm:max-w-sm bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
            style={{ height: "min(560px, 80vh)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                  <HiChat size={22} />
                </div>
                <div>
                  <h2 className="font-semibold text-base">{BOT_NAME}</h2>
                  <p className="text-xs text-white/80">
                    Ask me anything about orders, shipping, vendors & more
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <HiX size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {messages.length === 0 && !isTyping && (
                <div className="text-center py-6">
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                    Hi! I can help with orders, shipping, returns, becoming a
                    vendor, and more.
                  </p>
                  <p className="text-gray-400 dark:text-gray-500 text-xs mb-3">
                    Try one of these:
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {quickReplies.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => handleQuickReply(label)}
                        className="px-3 py-1.5 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-br-md"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-md"
                    }`}
                  >
                    {msg.role === "bot" && (
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {BOT_NAME}
                      </p>
                    )}
                    <div className="whitespace-pre-wrap break-words">
                      {renderMessageText(msg.text)}
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md px-4 py-3 bg-gray-100 dark:bg-gray-700 flex gap-1">
                    <span
                      className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick replies when there are messages */}
            {messages.length > 0 && !isTyping && (
              <div className="px-4 pb-2 flex flex-wrap gap-2 shrink-0">
                {quickReplies.slice(0, 4).map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleQuickReply(label)}
                    className="px-3 py-1.5 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-gray-200 dark:border-gray-700 shrink-0"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your question..."
                  className="flex-1 min-w-0 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!input.trim()}
                  className="shrink-0 min-w-[44px] min-h-[44px] rounded-xl"
                  icon={<HiPaperAirplane size={18} />}
                />
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Chatbot;
