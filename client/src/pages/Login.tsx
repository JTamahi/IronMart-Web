import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/api";
import { errorMessage } from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await api.login({ email: email.trim(), password });
      login(res.token);
      navigate("/catalog");
    } catch (err: unknown) {
      setError(errorMessage(err, "Не удалось войти"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="im-auth">
      <section className="im-auth-brand">
        <span className="im-eyebrow">IRONMART / FASTENERS</span>
        <h1>С возвращением</h1>
        <p>
          Войдите, чтобы оформлять заказы, следить за их статусом и
          управлять покупками в личном кабинете.
        </p>

        <ul className="im-auth-points">
          <li><Check /> Быстрое оформление заказа</li>
          <li><Check /> История и статусы заказов</li>
          <li><Check /> Отмена нового заказа в один клик</li>
        </ul>
      </section>

      <section className="im-auth-panel">
        <form className="im-auth-form" onSubmit={submit}>
          <h2>Вход</h2>
          <p className="im-auth-sub">Введите данные вашего аккаунта</p>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              required
            />
          </label>

          <label>
            Пароль
            <div className="im-auth-password">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Ваш пароль"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
                required
              />
              <button
                type="button"
                className="im-auth-toggle"
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? "Скрыть" : "Показать"}
              </button>
            </div>
          </label>

          <button className="btn im-auth-submit" type="submit" disabled={loading}>
            {loading ? "Вход..." : "Войти"}
          </button>

          <p className="im-auth-switch">
            Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
          </p>
        </form>
      </section>
    </main>
  );
}