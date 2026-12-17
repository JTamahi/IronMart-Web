import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../../api/api";
import { formatPrice } from "../../data/products";

type Product = {
  id: number;
  name: string;
  description: string | null;
  priceMinor: number;
  stock: number;
  unit: string;
  isActive: boolean;
  categoryId: number;
  category: string;
};

type Category = { id: number; name: string };

type ProductForm = {
  name: string;
  description: string;
  price: string;
  stock: string;
  unit: string;
  categoryId: string;
};

type Notice = { text: string; kind: "ok" | "error" };

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  stock: "",
  unit: "уп.",
  categoryId: "",
};

function errorText(err: unknown, fallback: string) {
  const raw = err instanceof Error ? err.message : "";
  try {
    const body = JSON.parse(raw);
    if (body && typeof body.message === "string") return body.message;
  } catch {
    // не JSON
  }
  return fallback;
}

function toForm(p: Product): ProductForm {
  return {
    name: p.name,
    description: p.description ?? "",
    price: String(p.priceMinor / 100),
    stock: String(p.stock),
    unit: p.unit,
    categoryId: String(p.categoryId),
  };
}

function toPayload(f: ProductForm) {
  return {
    name: f.name.trim(),
    description: f.description.trim() || null,
    priceMinor: Math.round(Number(f.price) * 100),
    stock: Number(f.stock),
    unit: f.unit.trim(),
    categoryId: Number(f.categoryId),
  };
}

function stockChip(stock: number) {
  if (stock === 0) {
    return <span className="admin-chip admin-chip-danger">Нет в наличии</span>;
  }

  if (stock <= 5) {
    return <span className="admin-chip admin-chip-warn">Мало: {stock}</span>;
  }

  return <span className="admin-chip admin-chip-ok">В наличии: {stock}</span>;
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<ProductForm>(emptyForm);

  const load = async () => {
    try {
      const [list, cats] = await Promise.all([
        api.getAdminProducts(),
        api.getAdminCategories(),
      ]);
      setProducts(list);
      setCategories(cats);
      setError("");
    } catch (err) {
      setError(errorText(err, "Не удалось загрузить данные"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(
    () => ({
      total: products.length,
      active: products.filter((p) => p.isActive).length,
      low: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      out: products.filter((p) => p.stock === 0).length,
    }),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.description ?? ""} ${p.id}`
        .toLowerCase()
        .includes(q)
    );
  }, [products, search]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await api.createProduct(
        toPayload({
          ...form,
          categoryId: form.categoryId || String(categories[0]?.id ?? ""),
        })
      );
      setForm(emptyForm);
      setShowForm(false);
      setNotice({ text: "Товар добавлен", kind: "ok" });
      await load();
    } catch (err) {
      setNotice({
        text: errorText(err, "Не удалось добавить товар"),
        kind: "error",
      });
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditForm(toForm(p));
    setNotice(null);
  };

  const saveEdit = async (id: number) => {
    try {
      await api.updateProduct(id, toPayload(editForm));
      setEditingId(null);
      setNotice({ text: "Изменения сохранены", kind: "ok" });
      await load();
    } catch (err) {
      setNotice({
        text: errorText(err, "Не удалось сохранить"),
        kind: "error",
      });
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      await api.updateProduct(p.id, { isActive: !p.isActive });
      await load();
    } catch (err) {
      setNotice({
        text: errorText(err, "Не удалось изменить видимость"),
        kind: "error",
      });
    }
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Удалить товар «${p.name}» полностью?`)) return;
    try {
      await api.deleteProduct(p.id);
      setNotice({ text: "Товар удалён", kind: "ok" });
      await load();
    } catch (err) {
      setNotice({
        text: errorText(err, "Не удалось удалить товар"),
        kind: "error",
      });
    }
  };

  const fields = (f: ProductForm, set: (v: ProductForm) => void) => (
    <>
      <label>
        Название
        <input
          value={f.name}
          onChange={(e) => set({ ...f, name: e.target.value })}
          required
        />
      </label>
      <label>
        Описание
        <input
          value={f.description}
          onChange={(e) => set({ ...f, description: e.target.value })}
        />
      </label>
      <label>
        Категория
        <select
          value={f.categoryId || String(categories[0]?.id ?? "")}
          onChange={(e) => set({ ...f, categoryId: e.target.value })}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Цена, ₸
        <input
          type="number"
          min="0"
          step="0.01"
          value={f.price}
          onChange={(e) => set({ ...f, price: e.target.value })}
          required
        />
      </label>
      <label>
        Остаток
        <input
          type="number"
          min="0"
          step="1"
          value={f.stock}
          onChange={(e) => set({ ...f, stock: e.target.value })}
          required
        />
      </label>
      <label>
        Единица
        <input
          value={f.unit}
          onChange={(e) => set({ ...f, unit: e.target.value })}
          required
        />
      </label>
    </>
  );

  if (loading) return <div className="admin-empty">Загрузка...</div>;
  if (error) return <div className="error">Ошибка: {error}</div>;

  return (
    <div>
      <div className="admin-stats">
        <div className="admin-stat">
          <span>Всего товаров</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="admin-stat">
          <span>Показаны в каталоге</span>
          <strong>{stats.active}</strong>
        </div>
        <div className="admin-stat admin-stat-warn">
          <span>Заканчиваются</span>
          <strong>{stats.low}</strong>
        </div>
        <div className="admin-stat admin-stat-danger">
          <span>Нет в наличии</span>
          <strong>{stats.out}</strong>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={`admin-message ${
            notice.kind === "error" ? "admin-message-error" : ""
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="admin-toolbar">
        <label className="admin-search">
          <span>Поиск товара</span>
          <input
            type="search"
            placeholder="Название, категория или ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => setShowForm((value) => !value)}
        >
          {showForm ? "Закрыть форму" : "Новый товар"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="admin-panel">
          <h2>Новый товар</h2>
          <div className="admin-form-grid">{fields(form, setForm)}</div>
          <button className="admin-btn admin-btn-primary" type="submit">
            Добавить товар
          </button>
        </form>
      )}

      <p className="admin-meta">Найдено: {filtered.length}</p>

      {filtered.length === 0 ? (
        <div className="admin-empty">Ничего не найдено</div>
      ) : (
        <div className="admin-grid">
          {filtered.map((p) => (
            <article
              key={p.id}
              className={`admin-product ${
                p.isActive ? "" : "admin-product-hidden"
              }`}
            >
              {editingId === p.id ? (
                <>
                  <div className="admin-form-grid admin-form-compact">
                    {fields(editForm, setEditForm)}
                  </div>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() => saveEdit(p.id)}
                    >
                      Сохранить
                    </button>
                    <button
                      type="button"
                      className="admin-btn"
                      onClick={() => setEditingId(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="admin-product-top">
                    <span className="admin-id">#{p.id}</span>
                    <span className="admin-chip">{p.category}</span>
                    {!p.isActive && (
                      <span className="admin-chip admin-chip-muted">
                        Скрыт
                      </span>
                    )}
                  </div>

                  <div className="admin-product-body">
                    <h3>{p.name}</h3>
                    <p className="admin-product-desc">
                      {p.description ?? "Описание отсутствует."}
                    </p>

                    <div className="admin-price">
                      {formatPrice(p.priceMinor)} <span>/ {p.unit}</span>
                    </div>

                    {stockChip(p.stock)}
                  </div>

                  <div className="admin-actions">
                    <button
                      type="button"
                      className="admin-btn"
                      onClick={() => startEdit(p)}
                    >
                      Изменить
                    </button>
                    <button
                      type="button"
                      className="admin-btn"
                      onClick={() => toggleActive(p)}
                    >
                      {p.isActive ? "Скрыть" : "Показать"}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => remove(p)}
                    >
                      Удалить
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}