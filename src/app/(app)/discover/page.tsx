import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { CardStack } from "@/components/card-stack";
import { requireOnboardedUser } from "@/lib/guards";
import { personaFromJson } from "@/lib/persona";
import { discoverCandidates } from "@/lib/profiles";

export const metadata: Metadata = { title: "Entdecken" };

export default async function DiscoverPage() {
  const user = await requireOnboardedUser();
  const persona = personaFromJson(user.personaJson);

  if (!persona) {
    return (
      <AppShell title="Entdecken">
        <div className="bon mt-6 text-center">
          <div className="bon-title">Erst die Persona</div>
          <hr className="bon-rule" />
          <p className="font-sans text-ink-soft">Entdecken sortiert nach Ähnlichkeit deiner Persona. Dafür brauchst du mindestens drei ausgewertete Belege.</p>
          <hr className="bon-rule" />
          <Link href="/receipts" className="btn btn-signal w-full font-sans">
            Belege hochladen
          </Link>
        </div>
      </AppShell>
    );
  }

  const candidates = await discoverCandidates(user.id);
  return (
    <AppShell title="Entdecken">
      <div className="mt-2">
        <CardStack initial={candidates} />
      </div>
    </AppShell>
  );
}
