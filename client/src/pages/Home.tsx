import { Link } from "react-router-dom";

export function Home() {
  return (
    <div className="container">
      <h1>IronMart</h1>
      <p>Учебный проект: продажа строительных материалов.</p>
      <p>
        <Link className="btn" to="/catalog">
          Перейти в каталог
        </Link>
      </p>
    </div>
  );
}