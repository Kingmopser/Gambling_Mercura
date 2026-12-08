"use client";

import { useState } from "react";
import { deleteAccountAction } from "@/app/actions/profile";

export function DeleteAccount() {
  const [armed, setArmed] = useState(false);
  return (
    <div className="space-y-3">
      {!armed ? (
        <button type="button" className="btn w-full" onClick={() => setArmed(true)}>
          Delete all my data
        </button>
      ) : (
        <form action={deleteAccountAction} className="bon space-y-3">
          <p className="font-sans font-bold">Really delete everything?</p>
          <p className="font-sans text-sm text-ink-soft">Account, profile, photos, receipt data, persona, matches and messages. Immediately and permanently.</p>
          <div className="flex gap-2 font-sans">
            <button type="button" className="btn flex-1" onClick={() => setArmed(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-signal flex-1">
              Yes, delete
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
