import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { streamChat } from "@/lib/ai-chat";
import { toast } from "sonner";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

const quickPrompts = [
  "What colors suit me?",
  "Best outfit for a date?",
  "Casual summer looks",
  "Office style tips",
];

const Chat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Hey! I'm your AI fashion stylist ✨ Ask me anything about fashion, colors, outfits, or style tips. I'm here to help you look your absolute best!",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now(), role: "user", content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    let assistantContent = "";

    const upsertAssistant = (chunk: string) => {
      assistantContent += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.id === -1) {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantContent } : m
          );
        }
        return [...prev, { id: -1, role: "assistant", content: assistantContent }];
      });
    };

    try {
      await streamChat({
        messages: newMessages
          .filter((m) => m.id !== 1) // exclude initial greeting
          .map(({ role, content }) => ({ role, content })),
        onDelta: (chunk) => upsertAssistant(chunk),
        onDone: () => {
          setIsLoading(false);
          // Replace temp id
          setMessages((prev) =>
            prev.map((m) => (m.id === -1 ? { ...m, id: Date.now() } : m))
          );
        },
        onError: (error) => {
          setIsLoading(false);
          toast.error(error);
        },
      });
    } catch {
      setIsLoading(false);
      toast.error("Failed to connect. Please try again.");
    }
  };

  return (
    <div className="flex flex-col h-screen max-h-screen pt-14">
      {/* Header */}
      <div className="px-5 pb-4">
        <h1 className="font-display text-3xl font-bold">
          Style <span className="text-gold-gradient">Chat</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          Your personal AI fashion advisor
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 space-y-4 pb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fade-up`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm font-body leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-gold-gradient text-primary-foreground rounded-br-md"
                  : "glass-card text-foreground rounded-bl-md"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start animate-fade-up">
            <div className="glass-card rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            </div>
          </div>
        )}

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => setInput(prompt)}
                className="px-3 py-2 rounded-2xl bg-secondary text-secondary-foreground text-xs font-body hover:bg-surface-hover transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-5 pb-24 pt-2">
        <div className="flex items-center gap-2 glass-card rounded-2xl px-4 py-2">
          <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask your stylist..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground text-sm font-body outline-none"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-primary-foreground disabled:opacity-30 transition-opacity"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
