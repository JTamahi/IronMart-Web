const API_BASE = "/api";

async function request<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem("token");

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  };

  const res = await fetch(API_BASE + url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const text = await res.text();

    throw new Error(text || `HTTP ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json();
}

export const api = {
  register: (
    data: {
      name: string;
      email: string;
      password: string;
      phone?: string;
    }
  ) =>
    request<{ token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<{ token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getMe: () => request<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: "USER" | "ADMIN";
  }>("/auth/me"),

  getProducts: () => request<any[]>("/products"),

  getProduct: (id: number) => request<any>(`/products/${id}`),

  createOrder: (data: any) =>
    request<any>("/orders", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getMyOrders: () => request<any[]>("/orders/my"),

  cancelMyOrder: (id: number) =>
    request<{ id: number; status: string }>(`/orders/${id}/cancel`, {
      method: "PATCH",
    }),

  getAdminProducts: () => request<any[]>("/admin/products"),

  createProduct: (data: any) =>
    request<any>("/admin/products", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProduct: (id: number, data: any) =>
    request<any>(`/admin/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

      deleteProduct: (id: number) =>
    request<void>(`/admin/products/${id}`, { method: "DELETE" }),

  getAdminCategories: () =>
    request<{ id: number; name: string }[]>("/admin/categories"),

  getAdminOrders: () => request<any[]>("/admin/orders"),

  updateOrderStatus: (id: number, status: string) =>
    request<any>(`/admin/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};