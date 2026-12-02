"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearCustomerToken,
  fetchMe,
  getCustomerToken,
  loginCustomer,
  registerCustomer,
  setCustomerToken,
  type Customer,
} from "@/lib/auth";

interface AuthContextValue {
  customer: Customer | null;
  isLoggedIn: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (body: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on load: a stored token is only trusted after
  // the server confirms it with /api/auth/me.
  useEffect(() => {
    const token = getCustomerToken();
    if (!token) {
      setLoading(false);
      return;
    }
    void fetchMe()
      .then(setCustomer)
      .catch(() => {
        clearCustomerToken();
        setCustomer(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      customer,
      isLoggedIn: customer !== null,
      loading,
      login: async (email, password) => {
        const { token, customer: c } = await loginCustomer({
          email,
          password,
        });
        setCustomerToken(token);
        setCustomer(c);
      },
      register: async (body) => {
        const { token, customer: c } = await registerCustomer(body);
        setCustomerToken(token);
        setCustomer(c);
      },
      logout: () => {
        clearCustomerToken();
        setCustomer(null);
      },
    }),
    [customer, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
