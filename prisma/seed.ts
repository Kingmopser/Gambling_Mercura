import "dotenv/config";
import bcrypt from "bcryptjs";
import { buildMatchBon } from "../src/lib/bon";
import { prisma } from "../src/lib/db";
import { deriveReceipt } from "../src/lib/derive";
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
}

const DEMO: DemoUser[] = [
  { email: "mia@receipts.test", name: "Mia", age: 26, gender: "woman", lookingFor: "everyone", city: "Munich", bio: "Ramen expert with a coffee side hustle. If you hesitate to share plates, you have already lost.", receipts: ["osteria", "ramen", "cafe-flat-white", "bar", "thalia-books", "kino", "eis"], guiltyPleasure: "sweets", whoPays: "split" },
  { email: "jonas@receipts.test", name: "Jonas", age: 28, gender: "man", lookingFor: "everyone", city: "Munich", bio: "Bouldering, books, beer garden. My forearms and my bookshelf are equally well trained.", receipts: ["boulder", "cafe-cold-brew", "biergarten", "thalia-books", "lieferando", "pinakothek", "mvg"], guiltyPleasure: "nightlife", whoPays: "asker" },
  { email: "lena@receipts.test", name: "Lena", age: 24, gender: "woman", lookingFor: "men", city: "Munich", bio: "Saturday farmers' market is my church. I cook for two, eat for two, share with nobody.", receipts: ["rewe-week", "alnatura", "ikea", "baeckerei", "dm"], guiltyPleasure: "home", whoPays: "invite" },
  { email: "tom@receipts.test", name: "Tom", age: 31, gender: "man", lookingFor: "women", city: "Augsburg", bio: "Fuels up, commutes, fixes things. Sunday cinema, large popcorn, larger opinions.", receipts: ["tankstelle", "bauhaus", "kino", "aldi-saver", "mediamarkt"], whoPays: "coin" },
  { email: "sara@receipts.test", name: "Sara", age: 29, gender: "woman", lookingFor: "everyone", city: "Munich", bio: "Train ticket always in my pocket. Next stop: anywhere, as long as it has a window seat.", receipts: ["db-ice", "hostel", "cafe-flat-white", "pinakothek", "humana", "mvg"], guiltyPleasure: "travel", whoPays: "longest" },
  { email: "noah@receipts.test", name: "Noah", age: 27, gender: "man", lookingFor: "everyone", city: "Munich", bio: "Cables sorted by colour, coffee by roast date, dates by distance to the nearest power socket.", receipts: ["mediamarkt", "gravis", "cafe-cold-brew", "edeka-small", "lieferando"], guiltyPleasure: "tech", whoPays: "split" },
  { email: "emma@receipts.test", name: "Emma", age: 25, gender: "woman", lookingFor: "women", city: "Munich", bio: "Vintage hunter with veto rights. Nice shirt, but I would have found it for 8 euros.", receipts: ["humana", "zara", "cafe-flat-white", "eis", "bar"], guiltyPleasure: "fashion", whoPays: "asker" },
  { email: "luca@receipts.test", name: "Luca", age: 30, gender: "nonbinary", lookingFor: "everyone", city: "Munich", bio: "Most alive after dark. A Negroni is not a drink, it is a stance.", receipts: ["bar", "biergarten", "lieferando", "kino", "eventim"], guiltyPleasure: "nightlife", whoPays: "invite" },
  { email: "hanna@receipts.test", name: "Hanna", age: 33, gender: "woman", lookingFor: "men", city: "Freising", bio: "Cat, plants, thermos. The cat decides whether you get to stay.", receipts: ["fressnapf", "ikea", "alnatura", "dm", "baeckerei"], guiltyPleasure: "pets", whoPays: "split" },
  { email: "felix@receipts.test", name: "Felix", age: 26, gender: "man", lookingFor: "women", city: "Munich", bio: "Running shoes in the backpack, protein bar in the pocket, excuses none.", receipts: ["decathlon", "boulder", "alnatura", "mvg", "cafe-cold-brew"], guiltyPleasure: "sweets", whoPays: "coin" },
  { email: "zoe@receipts.test", name: "Zoe", age: 23, gender: "woman", lookingFor: "everyone", city: "Munich", bio: "Museums on Thursdays, readings on Fridays, arguments until Sunday.", receipts: ["pinakothek", "thalia-books", "eventim", "cafe-flat-white", "baeckerei"], guiltyPleasure: "culture", whoPays: "asker" },
  { email: "ben@receipts.test", name: "Ben", age: 35, gender: "man", lookingFor: "everyone", city: "Dachau", bio: "Hardware store on Saturday, barbecue on Sunday. I own more wall plugs than phone contacts.", receipts: ["bauhaus", "ikea", "aldi-saver", "tankstelle", "biergarten"], whoPays: "invite" },
  { email: "nina@receipts.test", name: "Nina", age: 28, gender: "woman", lookingFor: "men", city: "Munich", bio: "Sauna, serum, Sunday brunch. Self-care is when the receipt is longer than the day.", receipts: ["friseur", "douglas", "osteria", "cafe-cold-brew", "zara"], guiltyPleasure: "wellness", whoPays: "longest" },
  { email: "paul@receipts.test", name: "Paul", age: 29, gender: "man", lookingFor: "women", city: "Munich", bio: "Pizza on Friday is non-negotiable. Pineapple on it is a dealbreaker.", receipts: ["osteria", "lieferando", "edeka-small", "kino", "bar"], guiltyPleasure: "food_out", whoPays: "split" },
  { email: "clara@receipts.test", name: "Clara", age: 27, gender: "woman", lookingFor: "everyone", city: "Rosenheim", bio: "Train rides are my meditation. Delays are just longer meditation.", receipts: ["db-ice", "mvg", "baeckerei", "thalia-books", "hostel"], guiltyPleasure: "travel", whoPays: "coin" },
  { email: "max@receipts.test", name: "Max", age: 32, gender: "man", lookingFor: "everyone", city: "Munich", bio: "Flea market frames, second-hand shirts, first pressings. Anyone can buy new.", receipts: ["humana", "pinakothek", "cafe-flat-white", "ikea", "eventim"], guiltyPleasure: "culture", whoPays: "asker" },
  { email: "ida@receipts.test", name: "Ida", age: 24, gender: "woman", lookingFor: "women", city: "Munich", bio: "Three scoops, three opinions, zero regrets.", receipts: ["eis", "baeckerei", "cafe-cold-brew", "kino", "zara"], guiltyPleasure: "sweets", whoPays: "split" },
  { email: "leo@receipts.test", name: "Leo", age: 30, gender: "man", lookingFor: "everyone", city: "Munich", bio: "Power bank always charged, opinions too. Can fix your wifi, would rather not.", receipts: ["gravis", "mediamarkt", "lieferando", "mvg", "bar"], guiltyPleasure: "tech", whoPays: "invite" },
  { email: "amira@receipts.test", name: "Amira", age: 26, gender: "woman", lookingFor: "men", city: "Munich", bio: "Organic market, tofu, yoga mat. And a Negroni on Friday night, for balance.", receipts: ["alnatura", "decathlon", "cafe-flat-white", "bar", "rewe-week"], guiltyPleasure: "nightlife", whoPays: "coin" },
  { email: "oskar@receipts.test", name: "Oskar", age: 34, gender: "man", lookingFor: "women", city: "Landshut", bio: "Pretzels, lager, football in the beer garden. I laugh at my own jokes, somebody has to.", receipts: ["biergarten", "edeka-small", "tankstelle", "kino", "aldi-saver"], guiltyPleasure: "food_out", whoPays: "longest" },
];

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
  console.log("Resetting database...");
  await prisma.message.deleteMany();
  await prisma.match.deleteMany();
  await prisma.swipe.deleteMany();
  await prisma.personaSnapshot.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.photo.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
  const ids: Record<string, string> = {};

  for (const [index, d] of DEMO.entries()) {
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
    // Demo portraits are bundled in public/demo (served from the app itself).
    await prisma.photo.create({ data: { userId: user.id, path: `/demo/p${index + 1}.jpg`, position: 0 } });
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
  await prisma.message.create({ data: { matchId: match.id, senderId: mia.id, body: "Good question. I say filter, but only in the morning." } });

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
