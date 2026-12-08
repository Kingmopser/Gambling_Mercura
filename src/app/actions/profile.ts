"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signOut } from "@/auth";
import { CATEGORY_KEYS } from "@/lib/categories";
import { WHO_PAYS_OPTIONS } from "@/lib/bon";
import { prisma } from "@/lib/db";
import { deletePhoto } from "@/lib/files";
import { requireUserId } from "@/lib/session";

export type FormState = { error?: string; ok?: boolean } | undefined;

const GENDERS = ["woman", "man", "nonbinary"] as const;
const LOOKING = ["women", "men", "everyone"] as const;

const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter a name with at least 2 characters.").max(40, "That name is too long."),
  age: z.coerce.number().int().min(18, "Receipts is 18+ only.").max(120, "Please enter a realistic age."),
  city: z.string().trim().min(2, "Please enter a city.").max(60),
  bio: z.string().trim().max(300, "The bio can have at most 300 characters.").optional().default(""),
  gender: z.enum(GENDERS, { message: "Please select who you are." }),
  lookingFor: z.enum(LOOKING, { message: "Please select who you are looking for." }),
  whoPays: z.string().optional(),
  guiltyPleasure: z.string().optional(),
});

function cleanOptional(value: string | undefined, allowed: readonly string[]): string | null {
  if (!value) return null;
  return allowed.includes(value) ? value : null;
}

export async function saveProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    age: formData.get("age"),
    city: formData.get("city"),
    bio: formData.get("bio") ?? "",
    gender: formData.get("gender"),
    lookingFor: formData.get("lookingFor"),
    whoPays: formData.get("whoPays") ?? undefined,
    guiltyPleasure: formData.get("guiltyPleasure") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  await prisma.user.update({
    where: { id: userId },
    data: {
      name: d.name,
      age: d.age,
      city: d.city,
      bio: d.bio || null,
      gender: d.gender,
      lookingFor: d.lookingFor,
      whoPays: cleanOptional(d.whoPays, WHO_PAYS_OPTIONS.map((o) => o.value)),
      guiltyPleasure: cleanOptional(d.guiltyPleasure, CATEGORY_KEYS),
    },
  });
  revalidatePath("/settings");
  revalidatePath("/discover");
  return { ok: true };
}

export async function completeOnboardingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = await saveProfileAction(undefined, formData);
  if (result?.error) return result;
  await prisma.user.update({ where: { id: userId }, data: { onboardingDone: true } });
  redirect("/receipts");
}

export async function giveConsentAction() {
  const userId = await requireUserId();
  await prisma.user.update({ where: { id: userId }, data: { consentAt: new Date() } });
  revalidatePath("/receipts");
}

export async function deleteAccountAction() {
  const userId = await requireUserId();
  const photos = await prisma.photo.findMany({ where: { userId } });
  await Promise.all(photos.map((p) => deletePhoto(p.path)));
  await prisma.user.delete({ where: { id: userId } });
  await signOut({ redirect: false });
  redirect("/?deleted=1");
}
