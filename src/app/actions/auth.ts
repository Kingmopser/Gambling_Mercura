"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";

export type AuthState = { error?: string } | undefined;

const registerSchema = z.object({
  email: z.string().email("Bitte eine gültige E-Mail-Adresse eingeben."),
  password: z.string().min(8, "Das Passwort braucht mindestens 8 Zeichen."),
  age: z.coerce.number().int().min(18, "Receipts ist erst ab 18.").max(120, "Bitte ein realistisches Alter angeben."),
});

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    age: formData.get("age"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Mit dieser E-Mail gibt es schon ein Konto. Melde dich an." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.user.create({ data: { email, passwordHash, age: parsed.data.age } });

  try {
    await signIn("credentials", { email, password: parsed.data.password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) return { error: "Konto angelegt, aber die Anmeldung schlug fehl. Bitte einloggen." };
    throw err;
  }
  redirect("/onboarding");
}

const loginSchema = z.object({
  email: z.string().email("Bitte eine gültige E-Mail-Adresse eingeben."),
  password: z.string().min(1, "Bitte das Passwort eingeben."),
  next: z.string().optional(),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase().trim(),
      password: parsed.data.password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) return { error: "E-Mail oder Passwort stimmen nicht." };
    throw err;
  }
  const next = parsed.data.next && parsed.data.next.startsWith("/") ? parsed.data.next : "/discover";
  redirect(next);
}

export async function logoutAction() {
  await signOut({ redirect: false });
  redirect("/");
}
