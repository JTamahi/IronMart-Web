import { useEffect, useState } from "react";
import { api } from "../api/api";
import { ProductCard } from "../components/ProductCard";

type Product = {
  id: number;
  name: string;
  priceMinor: number;
  unit: string;
  stock: number;
  imageUrl?: string;
};

export function Catalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setCart] = useState<{ id: number; quantity: number }[]>([]);

  useEffect(() => {
    api
      .getProducts()
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    const raw = localStorage.getItem("cart");
    if (raw) setCart(JSON.parse(raw));
  }, []);

  const addToCart = (id: number) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === id);
      const next = exists
        ? prev.map((i) => (i.id === id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev, { id, quantity: 1 }];
      localStorage.setItem("cart", JSON.stringify(next));
      return next;
    });
  };

  if (loading) return <div className="container">Загрузка...</div>;
  if (error) return <div className="container error">Ошибка: {error}</div>;

  return (
    <div className="container">
      <h1>Каталог</h1>
      <div className="grid" style={{ marginTop: 16 }}>
        {products.map((p) => (
          <ProductCard key={p.id} {...p} onAdd={() => addToCart(p.id)} />
        ))}
      </div>
    </div>
  );
}