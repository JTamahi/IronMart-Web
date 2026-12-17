import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { errorMessage } from "../api/errorMessage";
import { reverseGeocode } from "../api/geocode";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../cart/useCart";
import { formatPrice } from "../data/products";
import { MapView } from "../components/MapView";
import { DEFAULT_CENTER, DELIVERY_FEE_MINOR, STORE } from "../config/store";
import "./Checkout.css";

type ApiProduct = {
  id: number;
  name: string;
  priceMinor: number;
  stock: number;
};

type Housing = "HOUSE" | "APARTMENT";
type GeoState = "idle" | "loading" | "ok" | "error";
type Payment = "ON_RECEIPT" | "ONLINE";

function luhn(digits: string) {
  let sum = 0;
  let alternate = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let value = Number(digits[i]);

    if (alternate) {
      value *= 2;
      if (value > 9) value -= 9;
    }

    sum += value;
    alternate = !alternate;
  }

  return sum % 10 === 0;
}

function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function validateCard(card: {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
}): string | null {
  const digits = card.number.replace(/\s/g, "");

  if (!/^\d{16}$/.test(digits) || !luhn(digits)) {
    return "Проверьте номер карты";
  }

  if (card.holder.trim().length < 2) {
    return "Укажите имя владельца карты";
  }

  const match = /^(\d{2})\/(\d{2})$/.exec(card.expiry);

  if (!match) return "Срок действия карты в формате ММ/ГГ";

  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();

  if (month < 1 || month > 12) return "Некорректный месяц срока действия";

  if (
    year < now.getFullYear() ||
    (year === now.getFullYear() && month < now.getMonth() + 1)
  ) {
    return "Срок действия карты истёк";
  }

  if (!/^\d{3}$/.test(card.cvc)) return "CVC состоит из трёх цифр";

  return null;
}

export function Checkout() {
  const { user } = useAuth();
  const { items, clear, reconcile } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);

  const [picked, setPicked] = useState<[number, number] | null>(null);
  const [geoState, setGeoState] = useState<GeoState>("idle");
  const geoRequest = useRef(0);

  const [payment, setPayment] = useState<Payment>("ON_RECEIPT");
  const [card, setCard] = useState({
    number: "",
    holder: "",
    expiry: "",
    cvc: "",
  });

  const [form, setForm] = useState({
    phone: "",
    deliveryMethod: "PICKUP" as "PICKUP" | "DELIVERY",
    street: "",
    housing: "HOUSE" as Housing,
    apartment: "",
    entrance: "",
    floor: "",
  });

  const loadProducts = useCallback(async () => {
    try {
      const response = await fetch("/api/products");

      if (response.ok) {
        setProducts(await response.json());
        setLoaded(true);
      }
    } catch {
      // сводка просто не покажет названия
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!loaded || success) return;

    const notes = reconcile(
      products.map((product) => ({
        id: product.id,
        name: product.name,
        stock: product.stock,
      }))
    );

    if (notes.length > 0) setNotices(notes);
  }, [loaded, products, reconcile, success]);

  const lines = useMemo(
    () =>
      items.flatMap((entry) => {
        const product = products.find((item) => item.id === entry.id);
        if (!product) return [];

        return [
          {
            id: product.id,
            name: product.name,
            quantity: entry.quantity,
            total: product.priceMinor * entry.quantity,
          },
        ];
      }),
    [items, products]
  );

  const itemsTotal = lines.reduce((sum, line) => sum + line.total, 0);
  const deliveryFee =
    form.deliveryMethod === "DELIVERY" ? DELIVERY_FEE_MINOR : 0;
  const grandTotal = itemsTotal + deliveryFee;

  async function handlePick(lat: number, lng: number) {
    setPicked([lat, lng]);
    setGeoState("loading");

    const requestId = ++geoRequest.current;
    const text = await reverseGeocode(lat, lng);

    if (requestId !== geoRequest.current) return;

    if (text) {
      setForm((current) => ({ ...current, street: text }));
      setGeoState("ok");
    } else {
      setGeoState("error");
    }
  }

  function buildAddress(): string {
    const parts = [form.street.trim()];

    if (form.housing === "APARTMENT") {
      parts.push(`кв. ${form.apartment.trim()}`);

      if (form.entrance.trim()) {
        parts.push(`подъезд ${form.entrance.trim()}`);
      }

      if (form.floor.trim()) {
        parts.push(`этаж ${form.floor.trim()}`);
      }
    } else {
      parts.push("частный дом");
    }

    return parts.join(", ");
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading || !user) return;

    setError(null);

    if (lines.length === 0) {
      setError("В корзине нет доступных товаров");
      return;
    }

    let address = "";

    if (form.deliveryMethod === "DELIVERY") {
      if (form.street.trim().length < 5) {
        setError(
          "Укажите адрес доставки: выберите точку на карте или введите вручную"
        );
        return;
      }

      if (form.housing === "APARTMENT" && !form.apartment.trim()) {
        setError("Укажите номер квартиры");
        return;
      }

      address = buildAddress();

      if (address.length > 200) {
        setError("Адрес слишком длинный, сократите его");
        return;
      }
    }

    if (payment === "ONLINE") {
      const cardError = validateCard(card);

      if (cardError) {
        setError(cardError);
        return;
      }
    }

    setLoading(true);

    try {
      if (payment === "ONLINE") {
        // учебная имитация обработки платежа
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }

      await api.createOrder({
        phone: form.phone.trim(),
        address,
        deliveryMethod: form.deliveryMethod,
        paymentMethod: payment,
        items: lines.map((line) => ({
          productId: line.id,
          quantity: line.quantity,
        })),
      });

      clear();
      setSuccess(
        payment === "ONLINE"
          ? "Оплата прошла успешно, заказ оформлен. Переходим в личный кабинет..."
          : "Заказ оформлен. Переходим в личный кабинет..."
      );
      setTimeout(() => navigate("/account"), 1400);
    } catch (err: unknown) {
      setError(errorMessage(err, "Не удалось оформить заказ"));
      await loadProducts();
    } finally {
      setLoading(false);
    }
  };

  const noticeBlock =
    notices.length > 0 ? (
      <div className="im-notice" role="status">
        {notices.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    ) : null;

  if (!user) {
    return (
      <main className="container im-checkout">
        <div className="im-checkout-notice">
          <h1>Войдите, чтобы оформить заказ</h1>
          <p>Корзина сохранится, после входа можно продолжить.</p>
          <Link className="btn" to="/login">
            Войти
          </Link>
        </div>
      </main>
    );
  }

  if (items.length === 0 && !success) {
    return (
      <main className="container im-checkout">
        {noticeBlock}

        <div className="im-checkout-notice">
          <h1>Корзина пуста</h1>
          <p>Добавьте товары из каталога, чтобы оформить заказ.</p>
          <Link className="btn" to="/catalog">
            Перейти в каталог
          </Link>
        </div>
      </main>
    );
  }

  const submitLabel = loading
    ? payment === "ONLINE"
      ? "Обработка платежа..."
      : "Отправка..."
    : payment === "ONLINE"
      ? `Оплатить ${formatPrice(grandTotal)}`
      : "Оформить заказ";

  return (
    <main className="container im-checkout">
      <div className="im-checkout-heading">
        <span className="im-eyebrow">IRONMART / ЗАКАЗ</span>
        <h1>Оформление заказа</h1>
        <p>Проверьте состав и укажите контакты для связи.</p>
      </div>

      {noticeBlock}

      <div className="im-checkout-layout">
        <form className="im-checkout-form" onSubmit={submit}>
          <h2>Данные получателя</h2>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="success" role="status">
              {success}
            </div>
          )}

          <label>
            Телефон
            <input
              type="tel"
              autoComplete="tel"
              placeholder="+7 700 000 00 00"
              value={form.phone}
              onChange={(event) =>
                setForm({ ...form, phone: event.target.value })
              }
              maxLength={30}
              disabled={loading}
              required
            />
          </label>

          <label>Способ получения</label>
          <div className="im-choice-group">
            {(
              [
                ["PICKUP", "Самовывоз", "Бесплатно"],
                ["DELIVERY", "Доставка", `+ ${formatPrice(DELIVERY_FEE_MINOR)}`],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`im-choice ${
                  form.deliveryMethod === value ? "im-choice-active" : ""
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={value}
                  checked={form.deliveryMethod === value}
                  onChange={() => setForm({ ...form, deliveryMethod: value })}
                  disabled={loading}
                />
                <span className="im-choice-text">
                  {label}
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </div>

          {form.deliveryMethod === "PICKUP" && (
            <>
              <div className="im-pickup-card">
                <strong>{STORE.name}</strong>
                <p>{STORE.address}</p>
                <p>Часы работы: {STORE.hours}</p>
                <p>Телефон: {STORE.phone}</p>
              </div>

              <MapView center={STORE.position} marker={STORE.position} zoom={16} />
            </>
          )}

          {form.deliveryMethod === "DELIVERY" && (
            <>
              <p className="im-map-hint">
                Нажмите на карту, чтобы выбрать место доставки: адрес
                подставится автоматически.
              </p>

              <MapView
                center={picked ?? DEFAULT_CENTER}
                marker={picked}
                zoom={13}
                pickable
                onPick={handlePick}
              />

              <label>
                Адрес доставки
                <input
                  autoComplete="street-address"
                  placeholder="Город, улица, дом"
                  value={form.street}
                  onChange={(event) =>
                    setForm({ ...form, street: event.target.value })
                  }
                  maxLength={120}
                  disabled={loading}
                />
              </label>

              {geoState === "loading" && (
                <p className="im-geo-status">Определяем адрес...</p>
              )}

              {geoState === "error" && (
                <p className="im-geo-status">
                  Не удалось определить адрес по карте, введите его вручную.
                </p>
              )}

              <label>Тип жилья</label>
              <div className="im-choice-group">
                {(
                  [
                    ["HOUSE", "Частный дом"],
                    ["APARTMENT", "Квартира"],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={`im-choice ${
                      form.housing === value ? "im-choice-active" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="housing"
                      value={value}
                      checked={form.housing === value}
                      onChange={() => setForm({ ...form, housing: value })}
                      disabled={loading}
                    />
                    <span className="im-choice-text">{label}</span>
                  </label>
                ))}
              </div>

              {form.housing === "APARTMENT" && (
                <div className="im-address-grid">
                  <label>
                    Квартира
                    <input
                      inputMode="numeric"
                      placeholder="15"
                      value={form.apartment}
                      onChange={(event) =>
                        setForm({ ...form, apartment: event.target.value })
                      }
                      maxLength={10}
                      disabled={loading}
                    />
                  </label>

                  <label>
                    Подъезд
                    <input
                      inputMode="numeric"
                      placeholder="2"
                      value={form.entrance}
                      onChange={(event) =>
                        setForm({ ...form, entrance: event.target.value })
                      }
                      maxLength={10}
                      disabled={loading}
                    />
                  </label>

                  <label>
                    Этаж
                    <input
                      inputMode="numeric"
                      placeholder="5"
                      value={form.floor}
                      onChange={(event) =>
                        setForm({ ...form, floor: event.target.value })
                      }
                      maxLength={10}
                      disabled={loading}
                    />
                  </label>
                </div>
              )}
            </>
          )}

          <label>Способ оплаты</label>
          <div className="im-choice-group">
            {(
              [
                ["ON_RECEIPT", "При получении", "Наличными или картой"],
                ["ONLINE", "Картой на сайте", "Оплата сразу"],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`im-choice ${
                  payment === value ? "im-choice-active" : ""
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={value}
                  checked={payment === value}
                  onChange={() => setPayment(value)}
                  disabled={loading}
                />
                <span className="im-choice-text">
                  {label}
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </div>

          {payment === "ONLINE" && (
            <div className="im-card-form">
              <p className="im-pay-note">
                Демо-оплата: данные карты не сохраняются и никуда не
                отправляются. Тестовая карта: 4242 4242 4242 4242, срок любой
                будущий, CVC любые три цифры.
              </p>

              <label>
                Номер карты
                <input
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="0000 0000 0000 0000"
                  value={card.number}
                  onChange={(event) =>
                    setCard({
                      ...card,
                      number: formatCardNumber(event.target.value),
                    })
                  }
                  disabled={loading}
                />
              </label>

              <label>
                Имя владельца
                <input
                  autoComplete="cc-name"
                  placeholder="IVAN IVANOV"
                  value={card.holder}
                  onChange={(event) =>
                    setCard({ ...card, holder: event.target.value })
                  }
                  maxLength={40}
                  disabled={loading}
                />
              </label>

              <div className="im-card-row">
                <label>
                  Срок
                  <input
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="ММ/ГГ"
                    value={card.expiry}
                    onChange={(event) =>
                      setCard({
                        ...card,
                        expiry: formatExpiry(event.target.value),
                      })
                    }
                    disabled={loading}
                  />
                </label>

                <label>
                  CVC
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="•••"
                    value={card.cvc}
                    onChange={(event) =>
                      setCard({
                        ...card,
                        cvc: event.target.value.replace(/\D/g, "").slice(0, 3),
                      })
                    }
                    disabled={loading}
                  />
                </label>
              </div>
            </div>
          )}

          <button
            className="btn im-checkout-submit"
            type="submit"
            disabled={loading || Boolean(success)}
          >
            {submitLabel}
          </button>
        </form>

        <aside className="im-checkout-summary">
          <h2>Ваш заказ</h2>

          {lines.map((line) => (
            <div className="im-checkout-line" key={line.id}>
              <span>
                {line.name} × {line.quantity}
              </span>
              <strong>{formatPrice(line.total)}</strong>
            </div>
          ))}

          <div className="im-checkout-line">
            <span>Товары</span>
            <strong>{formatPrice(itemsTotal)}</strong>
          </div>

          <div className="im-checkout-line">
            <span>Доставка</span>
            <strong>
              {form.deliveryMethod === "DELIVERY"
                ? formatPrice(DELIVERY_FEE_MINOR)
                : "Бесплатно"}
            </strong>
          </div>

          <div className="im-checkout-total">
            <span>Итого</span>
            <strong>{formatPrice(grandTotal)}</strong>
          </div>
        </aside>
      </div>
    </main>
  );
}