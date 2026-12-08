import type { Metadata } from "next";
import { photoUrl } from "@/lib/photo-url";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/guards";
import type { MatchBon } from "@/lib/bon";

export const metadata: Metadata = { title: "Matches" };

export default async function MatchesPage() {
  const user = await requireOnboardedUser();
  const matches = await prisma.match.findMany({
    where: { OR: [{ userAId: user.id }, { userBId: user.id }] },
    include: {
      userA: { include: { photos: { orderBy: { position: "asc" }, take: 1 } } },
      userB: { include: { photos: { orderBy: { position: "asc" }, take: 1 } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell title="Matches">
      {matches.length === 0 ? (
        <div className="bon mt-6 text-center">
          <div className="bon-title">No match yet</div>
          <hr className="bon-rule" />
          <p className="font-sans text-ink-soft">As soon as you like each other, your match receipt shows up here.</p>
          <hr className="bon-rule" />
          <Link href="/discover" className="btn btn-signal w-full font-sans">
            Discover
          </Link>
        </div>
      ) : (
        <ul className="mt-2 divide-y-2 divide-rule">
          {matches.map((m) => {
            const other = m.userAId === user.id ? m.userB : m.userA;
            const bon = JSON.parse(m.bonJson) as MatchBon;
            const lastMsg = m.messages[0];
            const photo = other.photos[0] ? photoUrl(other.photos[0].path) : null;
            return (
              <li key={m.id}>
                <Link href={`/matches/${m.id}`} className="flex gap-3 py-3 items-center">
                  <div className="photo-frame w-16 !aspect-square shrink-0">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" />
                    ) : (
                      <div className="h-full flex items-center justify-center font-black text-xl">{other.name?.slice(0, 1)}</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <span className="font-black truncate">{other.name}</span>
                      <span className="num text-sm text-signal font-bold">{bon.percentage} %</span>
                    </div>
                    <p className="text-sm text-ink-soft truncate">{lastMsg ? lastMsg.body : "New match receipt. No messages yet."}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
