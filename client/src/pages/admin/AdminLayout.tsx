import { Outlet, Link } from "react-router-dom";

export function AdminLayout() {
  return (
    <div>
      <div className="container">
        <nav style={{ marginBottom: 16 }}>
          <Link to="/admin/products">Товары</Link>{" | "}
          <Link to="/admin/orders">Заказы</Link>{" | "}
          <Link to="/catalog">На сайт</Link>
        </nav>
      </div>
      <div className="container">
        <Outlet />
      </div>
    </div>
  );
}