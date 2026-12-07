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
  verifyEmail,
  type Customer,
  type RegisterResult,
} from "@/lib/auth";

interface AuthContextValue {
  customer: Customer | null;
  isLoggedIn: boolean;
  loading: boolean;
  // Re-read /api/auth/me and update the customer — after a profile
  // edit, so the menu and the profile show the new details at once.
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  // Registration creates the account UNVERIFIED and does NOT sign in
  // — the caller shows the code step, then verifyEmail signs in.
  register: (body: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<RegisterResult>;
  verifyEmail: (email: string, code: string) => Promise<void>;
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
      refresh: async () => {
        const token = getCustomerToken();
        if (!token) return;
        try {
          setCustomer(await fetchMe());
        } catch {
          clearCustomerToken();
          setCustomer(null);
        }
      },
      login: async (email, password) => {
        const { token, customer: c } = await loginCustomer({
          email,
          password,
        });
        setCustomerToken(token);
        setCustomer(c);
      },
      register: async (body) => {
        // No session is set here — the account is unverified until
        // the code is entered (verifyEmail below).
        return registerCustomer(body);
      },
      verifyEmail: async (email, code) => {
        const { token, customer: c } = await verifyEmail({ email, code });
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
