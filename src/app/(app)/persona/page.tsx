import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PersonaBon } from "@/components/persona-bon";
import { ShareBonButton } from "@/components/share-bon-button";
import { TraitBars } from "@/components/trait-bars";
import { CATEGORY_LABELS, type Category } from "@/lib/categories";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/guards";
import { MIN_RECEIPTS, personaFromJson, TRAIT_KEYS, TRAIT_META, type Traits } from "@/lib/persona";

export const metadata: Metadata = { title: "Persona" };

export default async function PersonaPage() {
  const user = await requireOnboardedUser();
  const persona = personaFromJson(user.personaJson);
  const done = await prisma.receipt.count({ where: { userId: user.id, status: "DONE" } });

  if (!persona) {
    const left = Math.max(0, MIN_RECEIPTS - done);
    return (
      <AppShell title="Your receipt persona">
        <div className="bon mt-6 text-center">
          <div className="bon-title">Not printed yet</div>
          <hr className="bon-rule" />
          <p className="font-sans text-ink-soft">
            <span className="num font-black text-ink">{left}</span> more {left === 1 ? "receipt" : "receipts"} and your persona appears here.
          </p>
          <div className="flex justify-center gap-1 my-4">
            {Array.from({ length: MIN_RECEIPTS }).map((_, i) => (
              <span key={i} className={`h-3 w-10 border-2 border-ink ${i < done ? "bg-ink" : ""}`} />
            ))}
          </div>
          <hr className="bon-rule" />
          <Link href="/receipts" className="btn btn-signal w-full font-sans">
            Upload receipts
          </Link>
        </div>
      </AppShell>
    );
  }

  const snapshots = await prisma.personaSnapshot.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });

  return (
    <AppShell title="Your receipt persona">
      <div className="space-y-6 mt-4">
        <PersonaBon persona={persona} name={user.name ?? "You"} guiltyPleasure={user.guiltyPleasure} id={user.id} />
        <ShareBonButton persona={persona} name={user.name ?? "You"} guiltyPleasure={user.guiltyPleasure} />

        <section className="space-y-3">
          <h2 className="label">Your traits</h2>
          <TraitBars traits={persona.traits} />
        </section>

        <section className="space-y-2">
          <h2 className="label">What others see</h2>
          <p className="text-sm text-ink-soft">
            Label, tagline, the four traits and your top categories
            {user.guiltyPleasure ? ` plus your guilty pleasure badge "${CATEGORY_LABELS[user.guiltyPleasure as Category]}"` : ""}. No items, amounts or merchants.{" "}
            <Link href="/settings" className="underline font-bold text-ink">
              Change badge
            </Link>
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="label">Persona history</h2>
          {snapshots.length <= 1 ? (
            <p className="text-sm text-ink-soft">The history fills up as new receipts change your persona.</p>
          ) : (
            <ol className="relative border-l-2 border-ink ml-2 space-y-4">
              {snapshots.map((s, i) => {
                const traits = JSON.parse(s.traitsJson) as Traits;
                const prev = i > 0 ? (JSON.parse(snapshots[i - 1].traitsJson) as Traits) : null;
                return (
                  <li key={s.id} className="pl-5 relative">
                    <span className="absolute -left-[7px] top-1.5 h-3 w-3 bg-signal" />
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-black">{s.label}</span>
                      <span className="num text-muted">
                        {s.receiptCount} receipts · {s.createdAt.toLocaleDateString("en-GB")}
                      </span>
                    </div>
                    {prev && (
                      <p className="text-xs text-ink-soft mt-1">
                        {TRAIT_KEYS.map((k) => {
                          const d = traits[k] - prev[k];
                          if (Math.abs(d) < 3) return null;
                          return (
                            <span key={k} className="mr-3 num whitespace-nowrap">
                              {TRAIT_META[k].high} {d > 0 ? "+" : ""}
                              {d}
                            </span>
                          );
                        })}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </AppShell>
  );
}
