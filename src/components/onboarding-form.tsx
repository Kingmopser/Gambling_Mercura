"use client";

import { useActionState, useState } from "react";
import { completeOnboardingAction, type FormState } from "@/app/actions/profile";
import { GENDER_OPTIONS, GuiltyPleasureChips, LOOKING_OPTIONS, RadioChips, WhoPaysChips } from "./profile-fields";
import { PhotoManager, type PhotoItem } from "./photo-manager";

const STEPS = ["Name", "Alter & Stadt", "Bio", "Fotos", "Wen suchst du", "Extras"];

export function OnboardingForm({ initial, photos }: { initial: { name: string; age: number | null; city: string; bio: string }; photos: PhotoItem[] }) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(completeOnboardingAction, undefined);
  const [values, setValues] = useState(initial);

  const canNext = [
    values.name.trim().length >= 2,
    (values.age ?? 0) >= 18 && values.city.trim().length >= 2,
    true,
    true,
    true,
    true,
  ][step];

  return (
    <form action={action} className="space-y-6">
      <ol className="flex gap-1" aria-label="Fortschritt">
        {STEPS.map((s, i) => (
          <li key={s} className={`h-2 flex-1 border-2 border-ink ${i <= step ? "bg-ink" : "bg-paper-bright"}`} aria-label={s} />
        ))}
      </ol>
      <p className="label">
        Schritt {step + 1} von {STEPS.length}: {STEPS[step]}
      </p>

      {/* All fields stay mounted so one submit carries everything. */}
      <div className={step === 0 ? "space-y-4" : "hidden"}>
        <h2 className="text-3xl font-black">Wie heißt du?</h2>
        <input name="name" className="input" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} placeholder="Vorname" maxLength={40} autoFocus />
      </div>
      <div className={step === 1 ? "space-y-4" : "hidden"}>
        <h2 className="text-3xl font-black">Alter und Stadt</h2>
        <div className="field">
          <label className="label" htmlFor="age">Alter</label>
          <input id="age" name="age" type="number" min={18} max={120} className="input num" value={values.age ?? ""} onChange={(e) => setValues({ ...values, age: e.target.value ? Number(e.target.value) : null })} />
        </div>
        <div className="field">
          <label className="label" htmlFor="city">Stadt</label>
          <input id="city" name="city" className="input" value={values.city} onChange={(e) => setValues({ ...values, city: e.target.value })} placeholder="München" maxLength={60} />
        </div>
      </div>
      <div className={step === 2 ? "space-y-4" : "hidden"}>
        <h2 className="text-3xl font-black">Ein Satz über dich</h2>
        <textarea name="bio" className="textarea" maxLength={300} value={values.bio} onChange={(e) => setValues({ ...values, bio: e.target.value })} placeholder="Was dein letzter Beleg über dich verrät, zum Beispiel." />
        <p className="text-sm text-muted num">{values.bio.length} / 300</p>
      </div>
      <div className={step === 3 ? "space-y-4" : "hidden"}>
        <h2 className="text-3xl font-black">Fotos</h2>
        <PhotoManager initial={photos} />
      </div>
      <div className={step === 4 ? "space-y-5" : "hidden"}>
        <h2 className="text-3xl font-black">Wen suchst du?</h2>
        <div className="field">
          <span className="label">Ich bin</span>
          <RadioChips name="gender" options={GENDER_OPTIONS} defaultValue="woman" />
        </div>
        <div className="field">
          <span className="label">Ich suche</span>
          <RadioChips name="lookingFor" options={LOOKING_OPTIONS} defaultValue="everyone" />
        </div>
      </div>
      <div className={step === 5 ? "space-y-5" : "hidden"}>
        <h2 className="text-3xl font-black">Extras, optional</h2>
        <div className="field">
          <span className="label">Wer zahlt beim ersten Date?</span>
          <WhoPaysChips />
        </div>
        <div className="field">
          <span className="label">Guilty Pleasure als Abzeichen</span>
          <GuiltyPleasureChips />
          <p className="text-sm text-muted">Erscheint nur, wenn du hier aktiv etwas wählst.</p>
        </div>
      </div>

      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        {step > 0 && (
          <button type="button" className="btn flex-1" onClick={() => setStep(step - 1)}>
            Zurück
          </button>
        )}
        {step < STEPS.length - 1 ? (
          // Keyed so the DOM node is replaced on the last step: a click on
          // "Weiter" must never turn into a submit of the same button.
          <button key="next" type="button" className="btn btn-ink flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>
            Weiter
          </button>
        ) : (
          <button key="submit" type="submit" className="btn btn-signal flex-1" disabled={pending}>
            {pending ? "Speichert" : "Fertig"}
          </button>
        )}
      </div>
    </form>
  );
}
