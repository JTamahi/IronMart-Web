import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../../api/api";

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

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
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
    setMessage("");
    try {
      await api.createProduct(
        toPayload({
          ...form,
          categoryId: form.categoryId || String(categories[0]?.id ?? ""),
        })
      );
      setForm(emptyForm);
      setMessage("Товар добавлен");
      await load();
    } catch (err) {
      setMessage(errorText(err, "Не удалось добавить товар"));
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditForm(toForm(p));
    setMessage("");
  };

  const saveEdit = async (id: number) => {
    try {
      await api.updateProduct(id, toPayload(editForm));
      setEditingId(null);
      setMessage("Изменения сохранены");
      await load();
    } catch (err) {
      setMessage(errorText(err, "Не удалось сохранить"));
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      await api.updateProduct(p.id, { isActive: !p.isActive });
      await load();
    } catch (err) {
      setMessage(errorText(err, "Не удалось изменить видимость"));
    }
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Удалить товар «${p.name}» полностью?`)) return;
    try {
      await api.deleteProduct(p.id);
      setMessage("Товар удалён");
      await load();
    } catch (err) {
      setMessage(errorText(err, "Не удалось удалить товар"));
    }
  };

  const fields = (
    f: ProductForm,
    set: (v: ProductForm) => void
  ) => (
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

  if (loading) return <div>Загрузка...</div>;
  if (error) return <div className="error">Ошибка: {error}</div>;

  return (
    <div>
      <h1>Товары</h1>

      {message && (
        <p role="status" style={{ marginTop: 8 }}>
          {message}
        </p>
      )}

      <form
        onSubmit={create}
        className="card"
        style={{ marginTop: 16, maxWidth: 420 }}
      >
        <h2>Новый товар</h2>
        {fields(form, setForm)}
        <button className="btn" type="submit">
          Добавить товар
        </button>
      </form>

      <label style={{ display: "block", marginTop: 24, maxWidth: 420 }}>
        Поиск товара
        <input
          type="search"
          placeholder="Название, категория или ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>

      <p style={{ marginTop: 8 }}>Найдено: {filtered.length}</p>

      <div className="grid" style={{ marginTop: 16 }}>
        {filtered.map((p) => (
          <div key={p.id} className="card">
            {editingId === p.id ? (
              <>
                {fields(editForm, setEditForm)}
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button className="btn" onClick={() => saveEdit(p.id)}>
                    Сохранить
                  </button>
                  <button className="btn" onClick={() => setEditingId(null)}>
                    Отмена
                  </button>
                </div>
              </>
            ) : (
              <>
                <strong>
                  #{p.id} {p.name}
                </strong>
                <div>Категория: {p.category}</div>
                <div>
                  {(p.priceMinor / 100).toFixed(2)} ₸ / {p.unit}
                </div>
                <div>Остаток: {p.stock}</div>
                <div>Активен: {p.isActive ? "да" : "нет"}</div>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    marginTop: 8,
                  }}
                >
                  <button className="btn" onClick={() => startEdit(p)}>
                    Изменить
                  </button>
                  <button className="btn" onClick={() => toggleActive(p)}>
                    {p.isActive ? "Скрыть" : "Показать"}
                  </button>
                  <button className="btn" onClick={() => remove(p)}>
                    Удалить
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}