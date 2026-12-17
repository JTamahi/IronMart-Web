import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api/api";
import { errorMessage } from "../api/errorMessage";
import "./Auth.css";

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const change =
    (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));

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

    if (form.password !== form.confirm) {
      setError("Пароли не совпадают");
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
      setError(errorMessage(err, "Ошибка регистрации"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="im-auth">
      <section className="im-auth-brand">
        <span className="im-eyebrow">IRONMART / FASTENERS</span>
        <h1>Создайте аккаунт</h1>
        <p>
          Регистрация занимает меньше минуты и открывает доступ к заказам
          и личному кабинету.
        </p>

        <ul className="im-auth-points">
          <li><Check /> Пароль хранится в зашифрованном виде</li>
          <li><Check /> Заказы всегда под рукой</li>
          <li><Check /> Контакты нужны только для связи по заказу</li>
        </ul>
      </section>

      <section className="im-auth-panel">
        <form className="im-auth-form" onSubmit={submit}>
          <h2>Регистрация</h2>
          <p className="im-auth-sub">Заполните данные для нового аккаунта</p>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          <label>
            Имя
            <input
              type="text"
              autoComplete="name"
              placeholder="Как к вам обращаться"
              value={form.name}
              onChange={change("name")}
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
              placeholder="name@example.com"
              value={form.email}
              onChange={change("email")}
              maxLength={255}
              disabled={loading}
              required
            />
          </label>

          <label>
            Телефон
            <input
              type="tel"
              autoComplete="tel"
              placeholder="+7 700 000 00 00"
              value={form.phone}
              onChange={change("phone")}
              maxLength={30}
              disabled={loading}
            />
          </label>

          <label>
            Пароль
            <div className="im-auth-password">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Минимум 6 символов"
                value={form.password}
                onChange={change("password")}
                minLength={6}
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

          <label>
            Повторите пароль
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Ещё раз пароль"
              value={form.confirm}
              onChange={change("confirm")}
              disabled={loading}
              required
            />
          </label>

          <button className="btn im-auth-submit" type="submit" disabled={loading}>
            {loading ? "Регистрация..." : "Зарегистрироваться"}
          </button>

          <p className="im-auth-switch">
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </p>
        </form>
      </section>
    </main>
  );
}