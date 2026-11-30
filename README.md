# IronMart

Интернет-магазин крепёжных изделий. Учебный full-stack проект.

## Технологии

React, TypeScript, Vite, Node.js, Express, PostgreSQL, JWT, bcryptjs.

## Запуск

1. Создайте базу PostgreSQL и загрузите схему из `database/ironmarDB.sql`.
2. В папке `server` создайте файл `.env` по образцу `.env.example`.
3. Запустите backend:

```bash
cd server
npm install
npm run dev
```

4. Запустите frontend:

```bash
cd client
npm install
npm run dev
```

Frontend: http://localhost:5173, API: http://localhost:3000.

## Роли

- `USER` — просмотр каталога, заказы, личный кабинет.
- `ADMIN` — управление товарами и заказами.

Администратор назначается вручную в базе:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';
```

## REST API

| Метод и путь                       | Доступ   | Назначение        |
| ---------------------------------- | -------- | ----------------- |
| POST /api/auth/register            | все      | Регистрация       |
| POST /api/auth/login               | все      | Вход, выдача JWT  |
| GET /api/auth/me                   | вошедший | Профиль           |
| GET /api/products                  | все      | Каталог           |
| GET /api/products/:id              | все      | Карточка товара   |
| POST /api/orders                   | вошедший | Оформление заказа |
| GET /api/orders/my                 | вошедший | Мои заказы        |
| PATCH /api/orders/:id/cancel       | вошедший | Отмена заказа     |
| GET /api/admin/products            | ADMIN    | Список товаров    |
| POST /api/admin/products           | ADMIN    | Создание товара   |
| PATCH /api/admin/products/:id      | ADMIN    | Изменение товара  |
| DELETE /api/admin/products/:id     | ADMIN    | Удаление товара   |
| GET /api/admin/categories          | ADMIN    | Категории         |
| GET /api/admin/orders              | ADMIN    | Все заказы        |
| PATCH /api/admin/orders/:id/status | ADMIN    | Смена статуса     |

PostgreSQL
password: qwerty123
port: 5432
