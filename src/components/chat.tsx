"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Msg {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  mine: boolean;
}

export function Chat({ matchId, initial, icebreakers, otherName }: { matchId: string; initial: Msg[]; icebreakers: string[]; otherName: string }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(initial.at(-1)?.createdAt ?? null);

  const poll = useCallback(async () => {
    const url = last.current ? `/api/matches/${matchId}/messages?after=${encodeURIComponent(last.current)}` : `/api/matches/${matchId}/messages`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return;
    const next: Msg[] = await res.json();
    if (next.length === 0) return;
    setMessages((m) => {
      const known = new Set(m.map((x) => x.id));
      return [...m, ...next.filter((x) => !known.has(x.id))];
    });
    last.current = next.at(-1)!.createdAt;
  }, [matchId]);

  useEffect(() => {
    const t = setInterval(poll, 3000);
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(body: string) {
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/matches/${matchId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Senden fehlgeschlagen.");
        return;
      }
      setMessages((m) => [...m, json]);
      last.current = json.createdAt;
      setText("");
    } catch {
      setError("Keine Verbindung.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2 min-h-32">
        {messages.length === 0 && (
          <p className="text-sm text-muted text-center py-4">Noch keine Nachrichten. Nimm einen Eisbrecher oder schreib was Eigenes.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] px-3 py-2 border-2 ${m.mine ? "bg-ink text-paper-bright border-ink" : "bg-paper-bright border-ink"}`}>
              {!m.mine && <p className="text-[0.65rem] uppercase tracking-wider text-muted font-bold">{otherName}</p>}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`num text-[0.65rem] mt-1 ${m.mine ? "text-paper/70" : "text-muted"}`}>
                {new Date(m.createdAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      {messages.length === 0 && (
        <div className="space-y-2">
          <p className="label">Eisbrecher</p>
          {icebreakers.map((ib) => (
            <button key={ib} type="button" className="btn w-full text-left justify-start font-medium text-sm" onClick={() => send(ib)} disabled={sending}>
              {ib}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form
        className="flex gap-2 sticky bottom-24"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Nachricht an ${otherName}`} maxLength={1000} aria-label="Nachricht" />
        <button type="submit" className="btn btn-ink" disabled={sending || !text.trim()}>
          Senden
        </button>
      </form>
    </div>
  );
}
