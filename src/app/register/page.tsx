import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <PublicShell title="Create account">
      <AuthForm mode="register" />
    </PublicShell>
  );
}
