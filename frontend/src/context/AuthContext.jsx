import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = checking or unknown
  const [status, setStatus] = useState("loading"); // loading | authed | anon

  const bootstrap = useCallback(async () => {
    const token = localStorage.getItem("caamp_token");
    if (!token) {
      setUser(null);
      setStatus("anon");
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
      setStatus("authed");
    } catch (e) {
      localStorage.removeItem("caamp_token");
      setUser(null);
      setStatus("anon");
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("caamp_token", data.token);
      setUser(data.user);
      setStatus("authed");
      return { ok: true, user: data.user };
    } catch (e) {
      return { ok: false, error: formatApiErrorDetail(e.response?.data?.detail) || e.message };
    }
  };

  const register = async (payload) => {
    try {
      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("caamp_token", data.token);
      setUser(data.user);
      setStatus("authed");
      return { ok: true, user: data.user };
    } catch (e) {
      return { ok: false, error: formatApiErrorDetail(e.response?.data?.detail) || e.message };
    }
  };

  const googleLogin = async (payload) => {
    try {
      const { data } = await api.post("/auth/google", payload);
      localStorage.setItem("caamp_token", data.token);
      setUser(data.user);
      setStatus("authed");
      return { ok: true, user: data.user };
    } catch (e) {
      return { ok: false, error: formatApiErrorDetail(e.response?.data?.detail) || e.message };
    }
  };

  const logout = () => {
    localStorage.removeItem("caamp_token");
    setUser(null);
    setStatus("anon");
  };

  return (
    <AuthCtx.Provider value={{ user, status, login, register, googleLogin, logout, refresh: bootstrap }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
