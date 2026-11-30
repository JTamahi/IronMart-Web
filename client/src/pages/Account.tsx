import { useEffect, useState } from "react";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";

type Profile = Awaited<ReturnType<typeof api.getMe>>;

export function Account() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    let active = true;

    setProfile(null);
    setError("");
    setLoading(true);

    api.getMe()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => {
        if (active) {
          setError("Не удалось загрузить профиль. Попробуйте войти снова.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return <div className="container">Необходимо войти.</div>;

  return (
    <main className="container">
      <h1>Личный кабинет</h1>

      {loading && <p>Загрузка профиля...</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && profile && (
        <section className="card" style={{ marginTop: 16, maxWidth: 480 }}>
          <h2>Профиль</h2>
          <p><strong>Имя:</strong> {profile.name}</p>
          <p><strong>Email:</strong> {profile.email}</p>
          <p><strong>Телефон:</strong> {profile.phone || "Не указан"}</p>
          <p><strong>Роль:</strong> {profile.role}</p>
        </section>
      )}
    </main>
  );
}