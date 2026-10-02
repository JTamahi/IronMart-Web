import { Link } from "react-router-dom";

type ProductCardProps = {
  id: number;
  name: string;
  priceMinor: number;
  unit: string;
  stock: number;
  imageUrl?: string;
  onAdd?: () => void;
};

export function ProductCard({
  id,
  name,
  priceMinor,
  unit,
  stock,
  imageUrl,
  onAdd,
}: ProductCardProps) {
  const price = (priceMinor / 100).toFixed(2);
  const inStock = stock > 0;

  return (
    <div className="card">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 4 }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: 140,
            background: "#eee",
            borderRadius: 4,
            marginBottom: 8,
          }}
        />
      )}
      <h3>
        <Link to={`/products/${id}`}>{name}</Link>
      </h3>
      <p>{price} ₸ / {unit}</p>
      <p style={{ fontSize: 13, color: inStock ? "#006400" : "#b00020" }}>
        {inStock ? `В наличии: ${stock}` : "Нет в наличии"}
      </p>
      {onAdd && (
        <button
          className="btn"
          disabled={!inStock}
          onClick={onAdd}
          style={{ marginTop: 8 }}
        >
          В корзину
        </button>
      )}
    </div>
  );
}