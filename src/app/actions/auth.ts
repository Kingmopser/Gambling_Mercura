"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";

export type AuthState = { error?: string } | undefined;

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(8, "The password needs at least 8 characters."),
  age: z.coerce.number().int().min(18, "Receipts is 18+ only.").max(120, "Please enter a realistic age."),
});

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    age: formData.get("age"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "There is already an account with this email. Sign in instead." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.user.create({ data: { email, passwordHash, age: parsed.data.age } });

  try {
    await signIn("credentials", { email, password: parsed.data.password, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) return { error: "Account created, but signing in failed. Please sign in." };
    throw err;
  }
  redirect("/onboarding");
}

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
  next: z.string().optional(),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase().trim(),
      password: parsed.data.password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) return { error: "Email or password is wrong." };
    throw err;
  }
  const next = parsed.data.next && parsed.data.next.startsWith("/") ? parsed.data.next : "/discover";
  redirect(next);
}

export async function logoutAction() {
  await signOut({ redirect: false });
  redirect("/");
}
