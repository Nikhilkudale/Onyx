import axios from "axios";
import { Product, SpringLog, MySQLTable } from "../types";

// Base gateway router URL fallback to the unified Port 3000
const rawUrl = import.meta.env.VITE_API_GATEWAY_URL;
const API_URL = (rawUrl && (rawUrl.startsWith("http://") || rawUrl.startsWith("https://") || rawUrl.startsWith("/")))
  ? rawUrl
  : "/api";

const api = axios.create({
  baseURL: API_URL,
});

// JWT Authorization Filter Interceptor in TypeScript
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("onyx_jwt_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const apiService = {
  // 1. Auth & Identity Services
  auth: {
    async login(email: string, password: string) {
      const response = await api.post("/auth/login", { email, password });
      if (response.data.success && response.data.token) {
        localStorage.setItem("onyx_jwt_token", response.data.token);
      }
      return response.data;
    },
    async register(fullName: string, email: string, username: string, password: string, role: string) {
      const response = await api.post("/auth/register", { fullName, email, username, password, role });
      if (response.data.success && response.data.token) {
        localStorage.setItem("onyx_jwt_token", response.data.token);
      }
      return response.data;
    },
    async getMe() {
      const response = await api.get("/auth/me");
      return response.data;
    },
    logout() {
      localStorage.removeItem("onyx_jwt_token");
    }
  },

  // 2. Product Catalog Services
  products: {
    async list(category: string = "All", search: string = "") {
      const response = await api.get<Product[]>("/products", {
        params: { category, search }
      });
      return response.data;
    },
    async getCategories() {
      const response = await api.get<string[]>("/products/categories");
      return response.data;
    },
    async get(id: number) {
      const response = await api.get<Product>(`/products/${id}`);
      return response.data;
    },
    async decrementStock(id: number, qty: number) {
      const response = await api.put<Product>(`/products/${id}/stock`, null, {
        params: { qty }
      });
      return response.data;
    }
  },

  // 3. Transactions & Checkout Services
  orders: {
    async checkout(orderPayload: any) {
      const response = await api.post("/orders/checkout", orderPayload);
      return response.data;
    },
    async listForUser(userId: number) {
      const response = await api.get<any[]>(`/orders/user/${userId}`);
      return response.data;
    },
    async updateStatus(orderId: number, status: string) {
      const response = await api.patch<any>(`/orders/${orderId}/status`, null, {
        params: { status }
      });
      return response.data;
    }
  },

  // 4. Core System Developer Telemetry Logs
  developer: {
    async getLogs() {
      const response = await api.get<SpringLog[]>("/developer/logs");
      return response.data;
    },
    async getTables() {
      const response = await api.get<MySQLTable[]>("/developer/tables");
      return response.data;
    },
    async reset() {
      const response = await api.post("/developer/reset");
      return response.data;
    },
    async restock(amount: number) {
      const response = await api.post("/developer/restock", null, {
        params: { amount }
      });
      return response.data;
    }
  }
};
