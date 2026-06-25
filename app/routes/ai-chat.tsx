import { useState } from "react";
import { Card, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";

export function meta() {
  return [{ title: "AI Assistant — WorkFlow AI" }];
}

interface Message {
  role: "user" | "ai";
  content: string;
  relatedTasks?: string[];
  confidence?: string;
}

export default function AiChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const question = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai-qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: data.answer,
          relatedTasks: data.relatedTasks,
          confidence: data.confidence,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">AI Assistant</h1>
        <p className="text-gray-500 mt-1">
          Ask about task history, team performance, or past processes.
        </p>
      </div>

      <Card className="mb-4">
        <div className="space-y-4 min-h-[400px] max-h-[500px] overflow-y-auto">
          {messages.length === 0 && (
            <div className="text-center text-gray-400 py-16">
              <p className="text-lg mb-2">Ask me anything about your tasks</p>
              <div className="text-sm space-y-1">
                <p>"Who handled logo design before?"</p>
                <p>"What was the process for the last website redesign?"</p>
                <p>"Which tasks are overdue this week?"</p>
                <p>"Who has the highest completion rate?"</p>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-900"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                {msg.relatedTasks && msg.relatedTasks.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <p className="text-xs text-gray-500 mb-1">Related tasks:</p>
                    {msg.relatedTasks.map((t, j) => (
                      <span
                        key={j}
                        className="inline-block text-xs bg-white rounded px-2 py-0.5 mr-1 mb-1 text-gray-600"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {msg.confidence && (
                  <p className="text-xs mt-1 opacity-60">
                    Confidence: {msg.confidence}
                  </p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg px-4 py-3">
                <p className="text-sm text-gray-500">AI is thinking...</p>
              </div>
            </div>
          )}
        </div>
      </Card>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about tasks, team, or processes..."
          className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          disabled={loading}
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
