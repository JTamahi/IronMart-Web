import { Outlet, NavLink, useLocation } from "react-router-dom";
import "./AdminLayout.css";

export function AdminLayout() {
  const location = useLocation();

  return (
    <main className="container admin">
      <div className="admin-header">
        <span className="im-eyebrow">IRONMART / УПРАВЛЕНИЕ</span>
        <h1>Панель администратора</h1>
      </div>

      <nav className="admin-nav" aria-label="Админ-панель">
        <NavLink to="/admin/products">Товары</NavLink>
        <NavLink to="/admin/orders">Заказы</NavLink>
        <NavLink to="/catalog" className="admin-nav-site">
          На сайт
        </NavLink>
      </nav>

      <div key={location.pathname} className="im-page">
        <Outlet />
      </div>
    </main>
  );
}