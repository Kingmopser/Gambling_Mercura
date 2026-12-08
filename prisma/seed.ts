import "dotenv/config";
import bcrypt from "bcryptjs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildMatchBon } from "../src/lib/bon";
import { prisma } from "../src/lib/db";
import { deriveReceipt } from "../src/lib/derive";
import { PHOTO_DIR } from "../src/lib/files";
import { findTemplate, templateToReceipt } from "../src/lib/mercura/mock-data";
import { personaFromJson } from "../src/lib/persona";
import { refreshPersona } from "../src/lib/receipts";

export const TEST_PASSWORD = "receipts123";

interface DemoUser {
  email: string;
  name: string;
  age: number;
  gender: "woman" | "man" | "nonbinary";
  lookingFor: "women" | "men" | "everyone";
  city: string;
  bio: string;
  receipts: string[];
  guiltyPleasure?: string;
  whoPays?: string;
  color: string;
}

const DEMO: DemoUser[] = [
  { email: "mia@receipts.test", name: "Mia", age: 26, gender: "woman", lookingFor: "everyone", city: "München", bio: "Ramen-Expertin mit Kaffee-Nebenjob. Wer beim Teller teilen zögert, hat schon verloren.", receipts: ["osteria", "ramen", "cafe-flat-white", "bar", "thalia-books", "kino", "eis"], guiltyPleasure: "sweets", whoPays: "split", color: "#e2301a" },
  { email: "jonas@receipts.test", name: "Jonas", age: 28, gender: "man", lookingFor: "everyone", city: "München", bio: "Bouldern, Bücher, Biergarten. Meine Unterarme und mein Bücherregal sind gleich gut trainiert.", receipts: ["boulder", "cafe-cold-brew", "biergarten", "thalia-books", "lieferando", "pinakothek", "mvg"], guiltyPleasure: "nightlife", whoPays: "asker", color: "#1f7a4d" },
  { email: "lena@receipts.test", name: "Lena", age: 24, gender: "woman", lookingFor: "men", city: "München", bio: "Wochenmarkt am Samstag ist mein Kirchgang. Koche für zwei, esse für zwei, teile für niemanden.", receipts: ["rewe-week", "alnatura", "ikea", "baeckerei", "dm"], guiltyPleasure: "home", whoPays: "invite", color: "#2d5be3" },
  { email: "tom@receipts.test", name: "Tom", age: 31, gender: "man", lookingFor: "women", city: "Augsburg", bio: "Tankt, pendelt, schraubt. Sonntags Kino, Popcorn groß, Meinung größer.", receipts: ["tankstelle", "bauhaus", "kino", "aldi-saver", "mediamarkt"], whoPays: "coin", color: "#8a5a2b" },
  { email: "sara@receipts.test", name: "Sara", age: 29, gender: "woman", lookingFor: "everyone", city: "München", bio: "Zugticket immer in der Tasche. Nächster Halt: egal, Hauptsache Fensterplatz.", receipts: ["db-ice", "hostel", "cafe-flat-white", "pinakothek", "humana", "mvg"], guiltyPleasure: "travel", whoPays: "longest", color: "#c2410c" },
  { email: "noah@receipts.test", name: "Noah", age: 27, gender: "man", lookingFor: "everyone", city: "München", bio: "Kabel sortiert nach Farbe, Kaffee nach Röstdatum, Dates nach Steckdosen-Nähe.", receipts: ["mediamarkt", "gravis", "cafe-cold-brew", "edeka-small", "lieferando"], guiltyPleasure: "tech", whoPays: "split", color: "#0f766e" },
  { email: "emma@receipts.test", name: "Emma", age: 25, gender: "woman", lookingFor: "women", city: "München", bio: "Vintage-Jägerin mit Vetorecht. Dein Hemd ist schön, aber ich hätte es für 8 Euro gefunden.", receipts: ["humana", "zara", "cafe-flat-white", "eis", "bar"], guiltyPleasure: "fashion", whoPays: "asker", color: "#7c3aed" },
  { email: "luca@receipts.test", name: "Luca", age: 30, gender: "nonbinary", lookingFor: "everyone", city: "München", bio: "Nachts am lebendigsten. Negroni ist kein Drink, sondern eine Haltung.", receipts: ["bar", "biergarten", "lieferando", "kino", "eventim"], guiltyPleasure: "nightlife", whoPays: "invite", color: "#be123c" },
  { email: "hanna@receipts.test", name: "Hanna", age: 33, gender: "woman", lookingFor: "men", city: "Freising", bio: "Katze, Pflanzen, Thermoskanne. Die Katze entscheidet, ob du bleiben darfst.", receipts: ["fressnapf", "ikea", "alnatura", "dm", "baeckerei"], guiltyPleasure: "pets", whoPays: "split", color: "#4d7c0f" },
  { email: "felix@receipts.test", name: "Felix", age: 26, gender: "man", lookingFor: "women", city: "München", bio: "Laufschuhe im Rucksack, Riegel in der Tasche, Ausreden keine.", receipts: ["decathlon", "boulder", "alnatura", "mvg", "cafe-cold-brew"], guiltyPleasure: "sweets", whoPays: "coin", color: "#0369a1" },
  { email: "zoe@receipts.test", name: "Zoe", age: 23, gender: "woman", lookingFor: "everyone", city: "München", bio: "Museen an Donnerstagen, Lesungen an Freitagen, Diskussionen bis Sonntag.", receipts: ["pinakothek", "thalia-books", "eventim", "cafe-flat-white", "baeckerei"], guiltyPleasure: "culture", whoPays: "asker", color: "#b45309" },
  { email: "ben@receipts.test", name: "Ben", age: 35, gender: "man", lookingFor: "everyone", city: "Dachau", bio: "Baumarkt am Samstag, Grill am Sonntag. Ich habe mehr Dübel als Kontakte im Handy.", receipts: ["bauhaus", "ikea", "aldi-saver", "tankstelle", "biergarten"], whoPays: "invite", color: "#374151" },
  { email: "nina@receipts.test", name: "Nina", age: 28, gender: "woman", lookingFor: "men", city: "München", bio: "Sauna, Serum, Sonntagsbrunch. Selbstfürsorge ist, wenn der Bon länger ist als der Tag.", receipts: ["friseur", "douglas", "osteria", "cafe-cold-brew", "zara"], guiltyPleasure: "wellness", whoPays: "longest", color: "#db2777" },
  { email: "paul@receipts.test", name: "Paul", age: 29, gender: "man", lookingFor: "women", city: "München", bio: "Pizza am Freitag ist nicht verhandelbar. Ananas darauf ist ein Dealbreaker.", receipts: ["osteria", "lieferando", "edeka-small", "kino", "bar"], guiltyPleasure: "food_out", whoPays: "split", color: "#dc2626" },
  { email: "clara@receipts.test", name: "Clara", age: 27, gender: "woman", lookingFor: "everyone", city: "Rosenheim", bio: "Bahnfahren ist meine Meditation. Verspätungen sind nur längere Meditation.", receipts: ["db-ice", "mvg", "baeckerei", "thalia-books", "hostel"], guiltyPleasure: "travel", whoPays: "coin", color: "#0e7490" },
  { email: "max@receipts.test", name: "Max", age: 32, gender: "man", lookingFor: "everyone", city: "München", bio: "Flohmarkt-Rahmen, Second-Hand-Hemden, erste Pressung. Neu kaufen kann jeder.", receipts: ["humana", "pinakothek", "cafe-flat-white", "ikea", "eventim"], guiltyPleasure: "culture", whoPays: "asker", color: "#6d28d9" },
  { email: "ida@receipts.test", name: "Ida", age: 24, gender: "woman", lookingFor: "women", city: "München", bio: "Drei Kugeln, drei Meinungen, kein Bedauern.", receipts: ["eis", "baeckerei", "cafe-cold-brew", "kino", "zara"], guiltyPleasure: "sweets", whoPays: "split", color: "#ea580c" },
  { email: "leo@receipts.test", name: "Leo", age: 30, gender: "man", lookingFor: "everyone", city: "München", bio: "Powerbank immer geladen, Meinung auch. Kann dein WLAN reparieren, will aber nicht.", receipts: ["gravis", "mediamarkt", "lieferando", "mvg", "bar"], guiltyPleasure: "tech", whoPays: "invite", color: "#1d4ed8" },
  { email: "amira@receipts.test", name: "Amira", age: 26, gender: "woman", lookingFor: "men", city: "München", bio: "Bio-Markt, Tofu, Yogamatte. Und Freitagabend ein Negroni, zum Ausgleich.", receipts: ["alnatura", "decathlon", "cafe-flat-white", "bar", "rewe-week"], guiltyPleasure: "nightlife", whoPays: "coin", color: "#15803d" },
  { email: "oskar@receipts.test", name: "Oskar", age: 34, gender: "man", lookingFor: "women", city: "Landshut", bio: "Brezn, Helles, Fußball im Biergarten. Ich lache über meine eigenen Witze, einer muss es ja.", receipts: ["biergarten", "edeka-small", "tankstelle", "kino", "aldi-saver"], guiltyPleasure: "food_out", whoPays: "longest", color: "#a16207" },
];

function avatarSvg(initial: string, color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
<rect width="400" height="500" fill="#f3eee3"/>
<rect x="24" y="24" width="352" height="452" fill="${color}"/>
<circle cx="200" cy="200" r="110" fill="#fffdf7"/>
<rect x="60" y="340" width="280" height="110" fill="#fffdf7"/>
<text x="200" y="232" font-family="Helvetica, Arial, sans-serif" font-size="110" font-weight="800" text-anchor="middle" fill="${color}">${initial}</text>
</svg>`;
}

async function seedReceipts(userId: string, ids: string[], stepSnapshots: boolean) {
  const now = new Date();
  for (let i = 0; i < ids.length; i++) {
    const parsed = templateToReceipt(findTemplate(ids[i]), now);
    const derived = deriveReceipt(parsed);
    if (derived.kind !== "ok") continue;
    const d = derived.data;
    await prisma.receipt.create({
      data: {
        userId,
        status: "DONE",
        source: "mock",
        fileName: `${ids[i]}.pdf`,
        mimeType: "application/pdf",
        purchasedAt: d.purchasedAt ? new Date(d.purchasedAt) : null,
        hourOfDay: d.hourOfDay,
        weekday: d.weekday,
        itemCount: d.itemCount,
        total: d.total,
        merchantCategory: d.merchantCategory,
        categoriesJson: JSON.stringify(d.categories),
        discountItems: d.discountItems,
        createdAt: new Date(now.getTime() - (ids.length - i) * 86_400_000),
      },
    });
    if (stepSnapshots && i >= 2) await refreshPersona(userId);
  }
  await refreshPersona(userId);
}

async function main() {
  console.log("Resetting database…");
  await prisma.message.deleteMany();
  await prisma.match.deleteMany();
  await prisma.swipe.deleteMany();
  await prisma.personaSnapshot.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.photo.deleteMany();
  await prisma.user.deleteMany();
  await mkdir(PHOTO_DIR, { recursive: true });

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
  const ids: Record<string, string> = {};

  for (const d of DEMO) {
    const user = await prisma.user.create({
      data: {
        email: d.email,
        passwordHash,
        name: d.name,
        age: d.age,
        gender: d.gender,
        lookingFor: d.lookingFor,
        city: d.city,
        bio: d.bio,
        guiltyPleasure: d.guiltyPleasure ?? null,
        whoPays: d.whoPays ?? null,
        consentAt: new Date(),
        onboardingDone: true,
      },
    });
    ids[d.email] = user.id;
    const file = `seed-${d.name.toLowerCase()}.svg`;
    await writeFile(path.join(PHOTO_DIR, file), avatarSvg(d.name.slice(0, 1), d.color));
    await prisma.photo.create({ data: { userId: user.id, path: file, position: 0 } });
    await seedReceipts(user.id, d.receipts, d.email === "mia@receipts.test" || d.email === "jonas@receipts.test");
    console.log(`  ${d.name.padEnd(6)} ${d.receipts.length} receipts`);
  }

  // Mia and Jonas already matched each other.
  const mia = await prisma.user.findUniqueOrThrow({ where: { email: "mia@receipts.test" } });
  const jonas = await prisma.user.findUniqueOrThrow({ where: { email: "jonas@receipts.test" } });
  await prisma.swipe.create({ data: { fromId: mia.id, toId: jonas.id, liked: true } });
  await prisma.swipe.create({ data: { fromId: jonas.id, toId: mia.id, liked: true } });
  const [a, b] = [mia.id, jonas.id].sort();
  const pa = personaFromJson(a === mia.id ? mia.personaJson : jonas.personaJson)!;
  const pb = personaFromJson(b === mia.id ? mia.personaJson : jonas.personaJson)!;
  const bon = buildMatchBon(
    { name: a === mia.id ? "Mia" : "Jonas", persona: pa },
    { name: b === mia.id ? "Mia" : "Jonas", persona: pb },
    `${a}:${b}`,
  );
  const match = await prisma.match.create({ data: { userAId: a, userBId: b, bonJson: JSON.stringify(bon) } });
  await prisma.message.create({ data: { matchId: match.id, senderId: jonas.id, body: bon.icebreakers[0] } });
  await prisma.message.create({ data: { matchId: match.id, senderId: mia.id, body: "Gute Frage. Ich sag Filter, aber nur morgens." } });

  // A few demo users already liked Mia so her first likes turn into matches.
  for (const email of ["paul@receipts.test", "luca@receipts.test", "noah@receipts.test"]) {
    await prisma.swipe.create({ data: { fromId: ids[email], toId: mia.id, liked: true } });
  }
  for (const email of ["lena@receipts.test", "zoe@receipts.test", "amira@receipts.test"]) {
    await prisma.swipe.create({ data: { fromId: ids[email], toId: jonas.id, liked: true } });
  }

  console.log(`Seeded ${DEMO.length} profiles. Match: Mia & Jonas (${bon.percentage} %).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
