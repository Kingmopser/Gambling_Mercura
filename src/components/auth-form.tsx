"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, registerAction, type AuthState } from "@/app/actions/auth";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, undefined);

  return (
    <form action={formAction} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="field">
        <label className="label" htmlFor="email">
          E-Mail
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="du@beispiel.de" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">
          Passwort
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "register" ? 8 : 1}
          className="input"
          placeholder={mode === "register" ? "mindestens 8 Zeichen" : ""}
        />
      </div>
      {mode === "register" && (
        <div className="field">
          <label className="label" htmlFor="age">
            Alter
          </label>
          <input id="age" name="age" type="number" inputMode="numeric" min={18} max={120} required className="input num" placeholder="18+" />
          <p className="text-sm text-muted">Receipts ist erst ab 18.</p>
        </div>
      )}
      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-signal w-full" disabled={pending}>
        {pending ? "Einen Moment" : mode === "login" ? "Anmelden" : "Konto anlegen"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        {mode === "login" ? (
          <>
            Noch kein Konto?{" "}
            <Link href="/register" className="font-bold underline">
              Registrieren
            </Link>
          </>
        ) : (
          <>
            Schon dabei?{" "}
            <Link href="/login" className="font-bold underline">
              Anmelden
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
