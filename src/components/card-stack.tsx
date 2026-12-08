"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PublicProfile } from "@/lib/profiles";
import { ProfileCardBody } from "./profile-card";
import { IconHeart, IconX } from "./icons";

type Candidate = PublicProfile & { score: number };
type Verdict = "like" | "pass";

export function CardStack({ initial }: { initial: Candidate[] }) {
  const [cards, setCards] = useState<Candidate[]>(initial);
  const [drag, setDrag] = useState<{ dx: number; dy: number; active: boolean }>({ dx: 0, dy: 0, active: false });
  const [leaving, setLeaving] = useState<Verdict | null>(null);
  const [match, setMatch] = useState<{ matchId: string; name: string; percentage?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const busy = useRef(false);

  const top = cards[0];

  const commit = useCallback(
    async (verdict: Verdict) => {
      if (!top || busy.current) return;
      busy.current = true;
      setLeaving(verdict);
      setError(null);
      try {
        const res = await fetch("/api/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toId: top.id, liked: verdict === "like" }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) setError(json.error ?? "Das hat nicht geklappt.");
        else if (json.matched) setMatch({ matchId: json.matchId, name: top.name, percentage: json.percentage });
      } catch {
        setError("Keine Verbindung. Bitte noch einmal.");
      }
      setTimeout(() => {
        setCards((c) => c.slice(1));
        setLeaving(null);
        setDrag({ dx: 0, dy: 0, active: false });
        busy.current = false;
      }, 320);
    },
    [top],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (match) return;
      if (e.key === "ArrowRight") commit("like");
      if (e.key === "ArrowLeft") commit("pass");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit, match]);

  function onPointerDown(e: React.PointerEvent) {
    if (busy.current) return;
    start.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ dx: 0, dy: 0, active: true });
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!start.current) return;
    setDrag({ dx: e.clientX - start.current.x, dy: e.clientY - start.current.y, active: true });
  }
  function onPointerUp() {
    if (!start.current) return;
    const dx = drag.dx;
    start.current = null;
    if (dx > 110) commit("like");
    else if (dx < -110) commit("pass");
    else setDrag({ dx: 0, dy: 0, active: false });
  }

  if (!top) {
    return (
      <div className="bon mt-6 text-center">
        <div className="bon-title">Stapel leer</div>
        <hr className="bon-rule" />
        <p className="font-sans text-ink-soft">Gerade niemand Neues in der Nähe. Schau später wieder rein oder lade weitere Belege hoch, damit die Sortierung genauer wird.</p>
        <hr className="bon-rule" />
        <Link href="/matches" className="btn w-full font-sans">
          Zu deinen Matches
        </Link>
      </div>
    );
  }

  const dx = leaving === "like" ? 700 : leaving === "pass" ? -700 : drag.dx;
  const dy = leaving ? -40 : drag.dy * 0.3;
  const rot = dx / 18;
  const likeOpacity = Math.min(1, Math.max(0, dx / 90));
  const passOpacity = Math.min(1, Math.max(0, -dx / 90));

  return (
    <div className="space-y-4">
      <div className="stack">
        {cards
          .slice(0, 3)
          .map((c, i) => {
            const isTop = i === 0;
            const style = isTop
              ? { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, zIndex: 3 }
              : { transform: `translateY(${i * 10}px) scale(${1 - i * 0.04})`, zIndex: 3 - i };
            return (
              <article
                key={c.id}
                className="card"
                style={style}
                data-dragging={isTop && drag.active && !leaving}
                onPointerDown={isTop ? onPointerDown : undefined}
                onPointerMove={isTop ? onPointerMove : undefined}
                onPointerUp={isTop ? onPointerUp : undefined}
                onPointerCancel={isTop ? onPointerUp : undefined}
                aria-hidden={!isTop}
              >
                {isTop && (
                  <>
                    <span className="card-verdict like" style={{ opacity: likeOpacity, zIndex: 5 }}>
                      Like
                    </span>
                    <span className="card-verdict pass" style={{ opacity: passOpacity, zIndex: 5 }}>
                      Pass
                    </span>
                  </>
                )}
                <ProfileCardBody profile={c} score={c.score} />
              </article>
            );
          })
          .reverse()}
      </div>

      <div className="flex justify-center gap-6">
        <button type="button" className="btn btn-round" onClick={() => commit("pass")} aria-label="Pass (Pfeil links)">
          <IconX width={28} height={28} />
        </button>
        <button type="button" className="btn btn-round btn-signal" onClick={() => commit("like")} aria-label="Like (Pfeil rechts)">
          <IconHeart width={28} height={28} />
        </button>
      </div>
      <p className="text-center text-xs text-muted">Wischen, tippen oder Pfeiltasten.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {match && (
        <div className="fixed inset-0 z-40 bg-ink/70 flex items-center justify-center p-6" role="dialog" aria-modal="true" aria-label="Match">
          <div className="bon pop w-full max-w-sm text-center">
            <p className="stamp mb-3">Match</p>
            <div className="bon-title text-xl">Du und {match.name}</div>
            {match.percentage !== undefined && <p className="num text-4xl font-black mt-2">{match.percentage} %</p>}
            <p className="font-sans text-ink-soft mt-2">Euer Match-Bon ist gedruckt. Mit Date-Vorschlag und Eisbrechern.</p>
            <hr className="bon-rule" />
            <div className="flex flex-col gap-2 font-sans">
              <Link href={`/matches/${match.matchId}`} className="btn btn-signal">
                Match-Bon ansehen
              </Link>
              <button type="button" className="btn" onClick={() => setMatch(null)}>
                Weiter entdecken
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
