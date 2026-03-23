"use client";

import { create } from "zustand";
import api from "@/lib/api";
import type { User } from "@/types/models";
import type { LoginRequest, TokenResponse } from "@/types/api";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (req: LoginRequest) => Promise<void>;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,

  login: async (req) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ data: TokenResponse }>("/auth/login", req);
      const { access_token, user } = res.data.data;
      localStorage.setItem("token", access_token);
      localStorage.setItem("user", JSON.stringify(user));
      document.cookie = `token=${access_token}; path=/`;
      set({ token: access_token, user, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
    set({ user: null, token: null });
    window.location.href = "/login";
  },

  hydrate: () => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        set({ token, user });
      } catch {
        // ignore
      }
    }
  },
}));
