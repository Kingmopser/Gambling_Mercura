import { signOut } from "@/auth";

/** Clears a session whose user no longer exists (e.g. after a reseed or account deletion). */
export async function GET() {
  await signOut({ redirectTo: "/login" });
}
