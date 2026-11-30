import { Outlet, NavLink } from "react-router-dom";
import "./AdminLayout.css";

export function AdminLayout() {
  return (
    <div className="container">
      <nav className="admin-nav" aria-label="Админ-панель">
        <NavLink to="/admin/products">Товары</NavLink>
        <NavLink to="/admin/orders">Заказы</NavLink>
        <NavLink to="/catalog" className="admin-nav-site">
          На сайт
        </NavLink>
      </nav>

      <Outlet />
    </div>
  );
}