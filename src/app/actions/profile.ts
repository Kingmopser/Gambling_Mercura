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
  name: z.string().trim().min(2, "Bitte einen Namen mit mindestens 2 Zeichen angeben.").max(40, "Der Name ist zu lang."),
  age: z.coerce.number().int().min(18, "Receipts ist erst ab 18.").max(120, "Bitte ein realistisches Alter angeben."),
  city: z.string().trim().min(2, "Bitte eine Stadt angeben.").max(60),
  bio: z.string().trim().max(300, "Die Bio darf höchstens 300 Zeichen haben.").optional().default(""),
  gender: z.enum(GENDERS, { message: "Bitte auswählen, wer du bist." }),
  lookingFor: z.enum(LOOKING, { message: "Bitte auswählen, wen du suchst." }),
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
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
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
