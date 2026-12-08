import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { CardStack } from "@/components/card-stack";
import { requireOnboardedUser } from "@/lib/guards";
import { personaFromJson } from "@/lib/persona";
import { discoverCandidates } from "@/lib/profiles";

export const metadata: Metadata = { title: "Discover" };

export default async function DiscoverPage() {
  const user = await requireOnboardedUser();
  const persona = personaFromJson(user.personaJson);

  if (!persona) {
    return (
      <AppShell title="Discover">
        <div className="bon mt-6 text-center">
          <div className="bon-title">Persona first</div>
          <hr className="bon-rule" />
          <p className="font-sans text-ink-soft">Discover sorts people by how similar their persona is to yours. You need at least three analysed receipts for that.</p>
          <hr className="bon-rule" />
          <Link href="/receipts" className="btn btn-signal w-full font-sans">
            Upload receipts
          </Link>
        </div>
      </AppShell>
    );
  }

  const candidates = await discoverCandidates(user.id);
  return (
    <AppShell title="Discover">
      <div className="mt-2">
        <CardStack initial={candidates} />
      </div>
    </AppShell>
  );
}
