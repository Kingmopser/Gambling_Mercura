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
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "register" ? 8 : 1}
          className="input"
          placeholder={mode === "register" ? "at least 8 characters" : ""}
        />
      </div>
      {mode === "register" && (
        <div className="field">
          <label className="label" htmlFor="age">
            Age
          </label>
          <input id="age" name="age" type="number" inputMode="numeric" min={18} max={120} required className="input num" placeholder="18+" />
          <p className="text-sm text-muted">Receipts is 18+ only.</p>
        </div>
      )}
      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-signal w-full" disabled={pending}>
        {pending ? "One moment" : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        {mode === "login" ? (
          <>
            No account yet?{" "}
            <Link href="/register" className="font-bold underline">
              Register
            </Link>
          </>
        ) : (
          <>
            Already a member?{" "}
            <Link href="/login" className="font-bold underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
