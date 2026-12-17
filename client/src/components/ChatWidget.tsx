import { Fragment, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { sendChat } from "../api/chat";
import type { ChatMessage } from "../api/chat";
import "./ChatWidget.css";

const STORAGE_KEY = "ironmart-chat";

function loadHistory(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (m) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string"
      )
      .slice(-40);
  } catch {
    return [];
  }
}

const TOKENS = /(\[[^\]]+\]\(\/[^)\s]*\)|\*\*[^*]+\*\*)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(TOKENS).map((part, index) => {
    const link = /^\[([^\]]+)\]\((\/[^)\s]*)\)$/.exec(part);

    if (link) {
      return (
        <Link key={index} to={link[2]}>
          {link[1]}
        </Link>
      );
    }

    const bold = /^\*\*([^*]+)\*\*$/.exec(part);

    if (bold) return <strong key={index}>{bold[1]}</strong>;

    return <Fragment key={index}>{part}</Fragment>;
  });
}

function renderMessage(text: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let list: string[] = [];

  const flush = () => {
    if (list.length === 0) return;

    blocks.push(
      <ul key={`ul-${blocks.length}`}>
        {list.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>
    );

    list = [];
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);

    if (bullet) {
      list.push(bullet[1]);
      continue;
    }

    flush();

    if (line) {
      blocks.push(<p key={`p-${blocks.length}`}>{renderInline(line)}</p>);
    }
  }

  flush();

  return blocks;
}

export function ChatWidget() {
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const userKey = user ? "user" : "guest";
  const prevKey = useRef(userKey);

  useEffect(() => {
    if (prevKey.current === "user" && userKey === "guest") {
      setMessages([]);
      setError("");
    }

    prevKey.current = userKey;
  }, [userKey]);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function send(content: string) {
    const value = content.trim();

    if (!value || loading) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: value }];

    setMessages(next);
    setText("");
    setError("");
    setLoading(true);

    try {
      const reply = await sendChat(next);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось получить ответ"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(text);
  }

  function clearChat() {
    setMessages([]);
    setError("");
  }

  const suggestions = user
    ? [
        "Где мой последний заказ?",
        "Какие саморезы у вас есть?",
        "Сколько стоит доставка?",
      ]
    : [
        "Какие саморезы у вас есть?",
        "Как оформить заказ?",
        "Сколько стоит доставка?",
      ];

  return (
    <div className="imc-root">
      {open && (
        <section className="imc-panel" role="dialog" aria-label="Помощник IronMart">
          <div className="imc-top">
            <div className="imc-top-avatar" aria-hidden="true">
              IM
            </div>

            <div className="imc-top-text">
              <strong>Помощник IronMart</strong>
              <span>Отвечает ИИ · товары, заказы, доставка</span>
            </div>

            <button
              type="button"
              className="imc-icon-btn"
              onClick={clearChat}
              title="Очистить чат"
              aria-label="Очистить чат"
            >
              ↺
            </button>

            <button
              type="button"
              className="imc-icon-btn"
              onClick={() => setOpen(false)}
              title="Закрыть"
              aria-label="Закрыть чат"
            >
              ✕
            </button>
          </div>

          <div className="imc-messages" aria-live="polite">
            <div className="imc-row imc-row-assistant">
              <div className="imc-bubble">
                <p>
                  Здравствуйте! Я помогу подобрать крепёж, узнать про заказ,
                  доставку и оплату или найти нужный раздел сайта.
                </p>
              </div>
            </div>

            {messages.length === 0 && (
              <div className="imc-suggestions">
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="imc-chip"
                    onClick={() => send(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`imc-row imc-row-${message.role}`}
              >
                <div className="imc-bubble">
                  {message.role === "assistant"
                    ? renderMessage(message.content)
                    : message.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="imc-row imc-row-assistant">
                <div className="imc-bubble imc-typing" aria-label="Печатает">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {error && (
              <p className="imc-error" role="alert">
                {error}
              </p>
            )}

            <div ref={bottomRef} />
          </div>

          <form className="imc-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className="imc-input"
              type="text"
              placeholder="Напишите вопрос..."
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              disabled={loading}
            />

            <button
              type="submit"
              className="imc-send"
              disabled={loading || !text.trim()}
              aria-label="Отправить"
            >
              ➤
            </button>
          </form>

          <p className="imc-hint">ИИ может ошибаться, важные детали уточняйте по телефону.</p>
        </section>
      )}

      <button
        type="button"
        className={`imc-fab ${open ? "imc-fab-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Закрыть чат" : "Открыть чат с помощником"}
        aria-expanded={open}
      >
        {open ? (
          <span className="imc-fab-close" aria-hidden="true">
            ✕
          </span>
        ) : (
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <path
              d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
              fill="currentColor"
            />
            <circle cx="8.5" cy="10.5" r="1.4" fill="#171a1f" />
            <circle cx="12" cy="10.5" r="1.4" fill="#171a1f" />
            <circle cx="15.5" cy="10.5" r="1.4" fill="#171a1f" />
          </svg>
        )}
      </button>
    </div>
  );
}