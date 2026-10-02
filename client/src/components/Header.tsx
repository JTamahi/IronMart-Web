import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Header() {
  const { user, logout, isAdmin } = useAuth();

  return (
    <header>
      <div className="container">
        <nav>
          <Link to="/">IronMart</Link>
          <Link to="/catalog">Каталог</Link>
          <Link to="/cart">Корзина</Link>
          {user ? (
            <>
              <Link to="/account">Кабинет</Link>
              {isAdmin && <Link to="/admin/products">Админка</Link>}
              <button className="btn" onClick={logout}>
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Вход</Link>
              <Link to="/register">Регистрация</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}