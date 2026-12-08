import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "./db";

export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function requireUserId(): Promise<string> {
  const id = await currentUserId();
  if (!id) redirect("/login");
  return id;
}

export async function requireUser() {
  const id = await requireUserId();
  const user = await prisma.user.findUnique({ where: { id }, include: { photos: { orderBy: { position: "asc" } } } });
  if (!user) redirect("/login");
  return user;
}
