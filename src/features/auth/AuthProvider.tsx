import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getAuthErrorMessage } from "./authErrors";
import { getSupabaseClient } from "../../services/supabase";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  initializationError: string | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    async function initializeAuth() {
      try {
        const client = getSupabaseClient();
        const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
          if (active) {
            setSession(nextSession);
            setInitializationError(null);
          }
        });
        unsubscribe = () => data.subscription.unsubscribe();

        const { data: sessionData, error } = await client.auth.getSession();
        if (error) {
          throw error;
        }
        if (active) {
          setSession(sessionData.session);
        }
      } catch (error) {
        if (active) {
          setInitializationError(getAuthErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void initializeAuth();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isLoading,
      initializationError,
      signOut: async () => {
        const { error } = await getSupabaseClient().auth.signOut();
        if (error) {
          throw error;
        }
      },
    }),
    [session, isLoading, initializationError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
