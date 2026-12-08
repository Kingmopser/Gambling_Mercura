import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "Registrieren" };

export default function RegisterPage() {
  return (
    <PublicShell title="Konto anlegen">
      <AuthForm mode="register" />
    </PublicShell>
  );
}
