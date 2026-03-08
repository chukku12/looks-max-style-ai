import { useState } from "react";
import { Send, Sparkles } from "lucide-react";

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

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg: Message = { id: Date.now(), role: "user", content: input };
    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: Date.now() + 1,
        role: "assistant",
        content:
          "Great question! To give you the best advice, I'd recommend uploading a photo in the Analyze tab first. That way I can tailor my suggestions to your body type, skin tone, and personal style. In the meantime, here are some universal tips: stick to well-fitted clothes, build a capsule wardrobe with neutral basics, and don't be afraid to add one bold accent piece! 🔥",
      },
    ]);
    setInput("");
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
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm font-body leading-relaxed ${
                msg.role === "user"
                  ? "bg-gold-gradient text-primary-foreground rounded-br-md"
                  : "glass-card text-foreground rounded-bl-md"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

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
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-primary-foreground disabled:opacity-30 transition-opacity"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
