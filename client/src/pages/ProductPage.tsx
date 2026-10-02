import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/api";

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .getProduct(Number(id))
      .then(setProduct)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="container">Загрузка...</div>;
  if (error) return <div className="container error">Ошибка: {error}</div>;
  if (!product) return <div className="container">Товар не найден</div>;

  const price = (product.priceMinor / 100).toFixed(2);

  return (
    <div className="container">
      <h1>{product.name}</h1>
      <p>Цена: {price} ₸ / {product.unit}</p>
      <p>Остаток: {product.stock}</p>
      {product.description && <p>{product.description}</p>}
    </div>
  );
}