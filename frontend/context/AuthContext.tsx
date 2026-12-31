"use client";

import { createContext, useCallback, useContext, useState, useEffect, ReactNode } from "react";
import api, { registerUnauthorizedHandler } from "@/lib/axios";
import { useRouter } from "next/navigation";

interface User {
  id: string;
  email: string;
  role: string;
  name?: string;
  avatarUrl?: string;
  onboardingComplete?: boolean;
  gradeLevel?: string;
  cognitiveLevel?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name?: string, gradeLevel?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: string[]) => boolean;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    router.replace("/auth/login?expired=1");
  }, [router]);

  useEffect(() => {
    registerUnauthorizedHandler(handleSessionExpired);
    return () => registerUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token" && !e.newValue) {
        setUser(null);
        router.replace("/auth/login");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [router]);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      try {
        const res = await api.get("/users/me");
        setUser(res.data);
      } catch (err) {
        console.error("Failed to restore session:", err);
        window.localStorage.removeItem("token");
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    void initializeAuth();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.post("/auth/login", { email, password: pass });
    window.localStorage.setItem("token", res.data.access_token);
    setUser(res.data.user);
    router.push("/dashboard");
  };

  const register = async (email: string, pass: string, name?: string, gradeLevel?: string) => {
    const res = await api.post("/auth/register", {
      email,
      password: pass,
      ...(name?.trim() ? { name: name.trim() } : {}),
      ...(gradeLevel?.trim() ? { gradeLevel: gradeLevel.trim() } : {}),
    });
    window.localStorage.setItem("token", res.data.access_token);
    setUser(res.data.user);
    router.push("/dashboard");
  };

  const refreshUser = async () => {
    const res = await api.get("/users/me");
    setUser(res.data);
  };

  const hasRole = useCallback(
    (...roles: string[]) => Boolean(user && roles.includes(user.role)),
    [user],
  );

  const logout = () => {
    window.localStorage.removeItem("token");
    setUser(null);
    router.push("/auth/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, register, refreshUser, hasRole, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
