"use client";

import { useState } from "react";
import { deleteAccountAction } from "@/app/actions/profile";

export function DeleteAccount() {
  const [armed, setArmed] = useState(false);
  return (
    <div className="space-y-3">
      {!armed ? (
        <button type="button" className="btn w-full" onClick={() => setArmed(true)}>
          Alle Daten löschen
        </button>
      ) : (
        <form action={deleteAccountAction} className="bon space-y-3">
          <p className="font-sans font-bold">Wirklich alles löschen?</p>
          <p className="font-sans text-sm text-ink-soft">Konto, Profil, Fotos, Belegdaten, Persona, Matches und Nachrichten. Sofort und endgültig.</p>
          <div className="flex gap-2 font-sans">
            <button type="button" className="btn flex-1" onClick={() => setArmed(false)}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-signal flex-1">
              Ja, löschen
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
