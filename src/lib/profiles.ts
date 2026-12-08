import { prisma } from "./db";
import { photoUrl } from "@/lib/photo-url";
import { rankCandidates } from "./matching";
import { personaFromJson, type Persona } from "./persona";

/** What other members may see. Nothing from receipts beyond the persona. */
export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  bio: string | null;
  photos: string[];
  persona: Persona;
  guiltyPleasure: string | null;
  whoPays: string | null;
}

type UserRow = {
  id: string;
  name: string | null;
  age: number | null;
  city: string | null;
  bio: string | null;
  personaJson: string | null;
  guiltyPleasure: string | null;
  whoPays: string | null;
  photos: Array<{ path: string; position: number }>;
};

export function toPublicProfile(u: UserRow): PublicProfile | null {
  const persona = personaFromJson(u.personaJson);
  if (!persona || !u.name || !u.age) return null;
  return {
    id: u.id,
    name: u.name,
    age: u.age,
    city: u.city ?? "",
    bio: u.bio,
    photos: [...u.photos].sort((a, b) => a.position - b.position).map((p) => photoUrl(p.path)),
    persona,
    guiltyPleasure: u.guiltyPleasure,
    whoPays: u.whoPays,
  };
}

function wants(lookingFor: string | null, gender: string | null): boolean {
  if (!lookingFor || lookingFor === "everyone") return true;
  if (lookingFor === "women") return gender === "woman";
  if (lookingFor === "men") return gender === "man";
  return true;
}

export async function discoverCandidates(userId: string): Promise<Array<PublicProfile & { score: number }>> {
  const me = await prisma.user.findUnique({ where: { id: userId } });
  const myPersona = personaFromJson(me?.personaJson);
  if (!me || !myPersona) return [];

  const swiped = await prisma.swipe.findMany({ where: { fromId: userId }, select: { toId: true } });
  const exclude = new Set(swiped.map((s) => s.toId));
  exclude.add(userId);

  const users = await prisma.user.findMany({
    where: { onboardingDone: true, personaJson: { not: null }, id: { notIn: [...exclude] } },
    include: { photos: true },
  });

  const candidates = users
    .filter((u) => wants(me.lookingFor, u.gender) && wants(u.lookingFor, me.gender))
    .map(toPublicProfile)
    .filter((p): p is PublicProfile => p !== null);

  return rankCandidates(myPersona, candidates);
}
