export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function sendChat(messages: ChatMessage[]): Promise<string> {
  const token = localStorage.getItem("token");

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ messages }),
  });

  const text = await response.text();

  let body: { reply?: string; message?: string } = {};

  try {
    body = JSON.parse(text);
  } catch {
    // ответ не JSON
  }

  if (!response.ok) {
    throw new Error(body.message || "Не удалось получить ответ помощника");
  }

  if (!body.reply) {
    throw new Error("Пустой ответ помощника");
  }

  return body.reply;
}