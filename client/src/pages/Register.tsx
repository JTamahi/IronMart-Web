import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/api";

export function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError(null);

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name) {
      setError("Введите имя");
      return;
    }

    if (form.password.length < 6) {
      setError("Пароль должен содержать минимум 6 символов");
      return;
    }

    setLoading(true);

    try {
      await api.register({
        name,
        email,
        password: form.password,
        phone: form.phone.trim(),
      });

      navigate("/login", { replace: true });
    } catch (err: unknown) {
      let message =
        err instanceof Error ? err.message : "Ошибка регистрации";

      try {
        const body: unknown = JSON.parse(message);

        if (
          typeof body === "object" &&
          body !== null &&
          "message" in body &&
          typeof body.message === "string"
        ) {
          message = body.message;
        }
      } catch {
        // Ответ уже содержит обычный текст ошибки.
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Регистрация</h1>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <form
        onSubmit={submit}
        className="card"
        style={{ marginTop: 16, maxWidth: 320 }}
      >
        <label>
          Имя
          <input
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            maxLength={100}
            disabled={loading}
            required
          />
        </label>

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                email: event.target.value,
              }))
            }
            maxLength={255}
            disabled={loading}
            required
          />
        </label>

        <label>
          Пароль
          <input
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            minLength={6}
            disabled={loading}
            required
          />
        </label>

        <label>
          Телефон
          <input
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                phone: event.target.value,
              }))
            }
            maxLength={30}
            disabled={loading}
          />
        </label>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Регистрация..." : "Зарегистрироваться"}
        </button>

        <div style={{ marginTop: 8 }}>
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </div>
      </form>
    </div>
  );
}