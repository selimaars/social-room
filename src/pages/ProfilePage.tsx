import { useEffect, useState } from "react";
import { LogOut, Save, UserRound } from "lucide-react";
import { Navigate } from "react-router-dom";
import type { FormEvent } from "react";
import { getAuthErrorMessage } from "../features/auth/authErrors";
import { useAuth } from "../features/auth/AuthProvider";
import { getSupabaseClient } from "../services/supabase";

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const userId = user?.id ?? null;
  const [fullName, setFullName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    async function loadProfile() {
      if (!userId) {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error: profileError } = await getSupabaseClient()
          .from("profiles")
          .select("full_name")
          .eq("id", userId)
          .maybeSingle();
        if (profileError) {
          throw profileError;
        }
        if (!data) {
          throw new Error("Профиль не найден. Выйдите и войдите снова.");
        }
        if (active) {
          setFullName(data.full_name);
        }
      } catch (loadError) {
        if (active) {
          setError(getAuthErrorMessage(loadError));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) {
      setError("Нет авторизованной сессии. Войдите снова.");
      return;
    }
    const normalizedName = fullName.trim();
    if (!normalizedName) {
      setError("Укажите имя.");
      return;
    }

    setError(null);
    setNotice(null);
    setIsSaving(true);
    try {
      const { error: updateError } = await getSupabaseClient()
        .from("profiles")
        .update({ full_name: normalizedName })
        .eq("id", userId)
        .select("id")
        .single();
      if (updateError) {
        throw updateError;
      }
      setNotice("Профиль сохранён.");
    } catch (saveError) {
      setError(getAuthErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    setError(null);
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (signOutError) {
      setError(getAuthErrorMessage(signOutError));
    } finally {
      setIsSigningOut(false);
    }
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-room-purple">
          SOCIAL ROOM
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">
          Профиль
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-room-muted sm:text-[15px]">
          Настройки и данные вашей учётной записи.
        </p>
      </div>

      <section className="max-w-2xl rounded-2xl border border-room-line bg-white p-6 shadow-soft sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-room-lavender text-room-purple">
            <UserRound aria-hidden="true" size={21} />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Данные аккаунта</h2>
            <p className="mt-1 text-xs text-room-muted">
              Аккаунт защищён Supabase Auth
            </p>
          </div>
        </div>

        {isLoading ? (
          <p aria-live="polite" className="mt-7 text-sm text-room-muted">
            Загружаем профиль…
          </p>
        ) : (
          <form className="mt-7 space-y-5" onSubmit={handleSave}>
            <div>
              <span className="block text-xs font-semibold">
                Электронная почта
              </span>
              <p className="mt-2 rounded-xl bg-room-canvas px-4 py-3 text-sm text-room-muted">
                {user.email}
              </p>
            </div>
            <label className="block text-xs font-semibold">
              Имя
              <input
                autoComplete="name"
                className="mt-2 w-full rounded-xl border border-room-line bg-white px-4 py-3 text-sm font-normal outline-none transition focus:border-room-purple focus:ring-2 focus:ring-room-lavender"
                maxLength={100}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-room-rose bg-room-rose/50 px-4 py-3 text-sm text-room-ink"
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="rounded-xl bg-room-mint/60 px-4 py-3 text-sm text-room-ink"
              >
                {notice}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-room-purple px-4 py-3 text-sm font-semibold text-white transition hover:bg-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                <Save aria-hidden="true" size={16} />
                {isSaving ? "Сохраняем…" : "Сохранить профиль"}
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-room-line px-4 py-3 text-sm font-semibold text-room-ink transition hover:bg-room-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSigningOut}
                onClick={handleSignOut}
                type="button"
              >
                <LogOut aria-hidden="true" size={16} />
                {isSigningOut ? "Выходим…" : "Выйти"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
