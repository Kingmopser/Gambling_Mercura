import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Barcode } from "@/components/barcode";
import { Chat } from "@/components/chat";
import { CATEGORY_LABELS } from "@/lib/categories";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/guards";
import type { MatchBon } from "@/lib/bon";

export const metadata: Metadata = { title: "Match" };

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireOnboardedUser();
  const { id } = await params;
  const match = await prisma.match.findFirst({
    where: { id, OR: [{ userAId: user.id }, { userBId: user.id }] },
    include: { userA: true, userB: true, messages: { orderBy: { createdAt: "asc" }, take: 200 } },
  });
  if (!match) notFound();
  const other = match.userAId === user.id ? match.userB : match.userA;
  const bon = JSON.parse(match.bonJson) as MatchBon;
  const me = user.name ?? "Du";

  return (
    <AppShell title={other.name ?? "Match"} back="/matches">
      <div className="space-y-6 mt-2">
        <article className="bon" aria-label="Match-Bon">
          <div className="bon-title">Match-Bon</div>
          <div className="text-center bon-muted">
            {me.toUpperCase()} &amp; {(other.name ?? "").toUpperCase()}
          </div>
          <div className="text-center bon-muted">{match.createdAt.toLocaleDateString("de-DE")}</div>
          <hr className="bon-rule" />
          <div className="bon-row text-2xl font-black">
            <span>ÜBEREINSTIMMUNG</span>
            <span className="text-signal">{bon.percentage} %</span>
          </div>
          <hr className="bon-rule" />
          <div className="bon-muted mb-1">GEMEINSAME KATEGORIEN</div>
          {bon.shared.length === 0 ? (
            <div className="bon-row">
              <span>KEINE GEMEINSAMEN POSTEN</span>
              <span>0</span>
            </div>
          ) : (
            bon.shared.map((c) => (
              <div className="bon-row" key={c}>
                <span>{CATEGORY_LABELS[c].toUpperCase()}</span>
                <span>x2</span>
              </div>
            ))
          )}
          <hr className="bon-rule" />
          <div className="bon-row">
            <span>WECHSELGELD</span>
            <span>{bon.difference.delta} Pkt.</span>
          </div>
          <p className="font-sans text-sm text-ink-soft">{bon.difference.description}</p>
          <hr className="bon-rule" />
          <div className="bon-muted mb-1">DATE-VORSCHLAG</div>
          <p className="font-sans font-bold">{bon.dateSuggestion}</p>
          <hr className="bon-rule" />
          <Barcode value={match.id} />
        </article>

        <section>
          <h2 className="label mb-3">Chat</h2>
          <Chat
            matchId={match.id}
            otherName={other.name ?? "Match"}
            icebreakers={bon.icebreakers}
            initial={match.messages.map((m) => ({
              id: m.id,
              senderId: m.senderId,
              body: m.body,
              createdAt: m.createdAt.toISOString(),
              mine: m.senderId === user.id,
            }))}
          />
        </section>
      </div>
    </AppShell>
  );
}
