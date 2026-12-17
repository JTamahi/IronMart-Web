import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export type CartItem = {
  id: number;
  quantity: number;
};

export type AvailableProduct = {
  id: number;
  name: string;
  stock: number;
};

const GUEST_KEY = "cart:guest";

function keyFor(userId?: number): string {
  return userId ? `cart:user:${userId}` : GUEST_KEY;
}

function load(key: string): CartItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");

    if (!Array.isArray(value)) return [];

    return value.filter((item): item is CartItem => {
      if (typeof item !== "object" || item === null) return false;
      if (!("id" in item) || !("quantity" in item)) return false;

      return (
        typeof item.id === "number" &&
        Number.isInteger(item.id) &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      );
    });
  } catch {
    return [];
  }
}

function save(key: string, items: CartItem[]) {
  if (items.length === 0) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, JSON.stringify(items));
  }
}

export function useCart() {
  const { user } = useAuth();
  const userId = user?.id;
  const key = keyFor(userId);

  const [state, setState] = useState(() => ({ key, items: load(key) }));

  // Если пользователь сменился, сразу читаем его корзину, а не чужую.
  const items = state.key === key ? state.items : load(key);

  const write = useCallback(
    (next: CartItem[]) => {
      save(key, next);
      setState({ key, items: next });
    },
    [key]
  );

  useEffect(() => {
    // Старый общий ключ больше не используется.
    localStorage.removeItem("cart");
  }, []);

  useEffect(() => {
    if (!userId) return;

    const guest = load(GUEST_KEY);
    if (guest.length === 0) return;

    const merged = [...load(key)];

    for (const entry of guest) {
      const existing = merged.find((item) => item.id === entry.id);

      if (existing) {
        existing.quantity += entry.quantity;
      } else {
        merged.push({ ...entry });
      }
    }

    save(key, merged);
    localStorage.removeItem(GUEST_KEY);
    setState({ key, items: merged });
  }, [userId, key]);

  const quantityOf = useCallback(
    (productId: number) =>
      items.find((item) => item.id === productId)?.quantity ?? 0,
    [items]
  );

  const add = useCallback(
    (productId: number, stock: number, amount = 1): "ok" | "limit" => {
      const current = quantityOf(productId);

      if (current + amount > stock) return "limit";

      const next = current
        ? items.map((item) =>
            item.id === productId
              ? { ...item, quantity: item.quantity + amount }
              : item
          )
        : [...items, { id: productId, quantity: amount }];

      write(next);
      return "ok";
    },
    [items, quantityOf, write]
  );

  const setQuantity = useCallback(
    (productId: number, quantity: number) => {
      if (quantity <= 0) {
        write(items.filter((item) => item.id !== productId));
        return;
      }

      write(
        items.map((item) =>
          item.id === productId ? { ...item, quantity } : item
        )
      );
    },
    [items, write]
  );

  const remove = useCallback(
    (productId: number) => {
      write(items.filter((item) => item.id !== productId));
    },
    [items, write]
  );

  const clear = useCallback(() => write([]), [write]);

  // Сверяет корзину с актуальными остатками и возвращает сообщения об изменениях.
  const reconcile = useCallback(
    (available: AvailableProduct[]): string[] => {
      const notes: string[] = [];
      const next: CartItem[] = [];

      for (const item of items) {
        const product = available.find((entry) => entry.id === item.id);

        if (!product || product.stock <= 0) {
          notes.push(
            product
              ? `«${product.name}» закончился и удалён из корзины.`
              : "Один из товаров больше недоступен и удалён из корзины."
          );
          continue;
        }

        if (item.quantity > product.stock) {
          notes.push(
            `«${product.name}»: доступно только ${product.stock} уп., количество уменьшено.`
          );
          next.push({ ...item, quantity: product.stock });
          continue;
        }

        next.push(item);
      }

      if (notes.length > 0) write(next);

      return notes;
    },
    [items, write]
  );

  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    count,
    quantityOf,
    add,
    setQuantity,
    remove,
    clear,
    reconcile,
  };
}