import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Header.css";

export function Header() {
  const { user, logout, isAdmin } = useAuth();

  return (
    <header>
      <div className="container im-header-inner">
        <Link className="im-brand" to="/">
          <span className="im-brand-mark">IM</span>
          IronMart
        </Link>

        <nav className="im-nav">
          <NavLink to="/catalog">Каталог</NavLink>
          <NavLink to="/quiz">Викторина</NavLink>
          <NavLink to="/cart">Корзина</NavLink>
          {user && <NavLink to="/account">Кабинет</NavLink>}
          {isAdmin && <NavLink to="/admin/products">Админка</NavLink>}
        </nav>

        <div className="im-header-actions">
          {user ? (
            <button type="button" className="im-logout" onClick={logout}>
              Выйти
            </button>
          ) : (
            <>
              <Link className="im-header-login" to="/login">
                Вход
              </Link>
              <Link className="btn im-header-register" to="/register">
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}