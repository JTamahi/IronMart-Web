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

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    request<{ token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<{ token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getProducts: () => request<any[]>("/api/products"),
  getProduct: (id: number) => request<any>(`/api/products/${id}`),

  createOrder: (data: any) => request<any>("/api/orders", {
    method: "POST",
    body: JSON.stringify(data),
  }),

  getMyOrders: () => request<any[]>("/api/orders/my"),

  getAdminProducts: () => request<any[]>("/api/admin/products"),
  createProduct: (data: any) => request<any>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  updateProduct: (id: number, data: any) =>
    request<any>(`/api/admin/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getAdminOrders: () => request<any[]>("/api/admin/orders"),
  updateOrderStatus: (id: number, status: string) =>
    request<any>(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};