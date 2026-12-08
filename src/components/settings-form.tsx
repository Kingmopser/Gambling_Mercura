"use client";

import { useActionState } from "react";
import { saveProfileAction, type FormState } from "@/app/actions/profile";
import { GENDER_OPTIONS, GuiltyPleasureChips, LOOKING_OPTIONS, RadioChips, WhoPaysChips } from "./profile-fields";

export interface SettingsValues {
  name: string;
  age: number | null;
  city: string;
  bio: string;
  gender: string | null;
  lookingFor: string | null;
  whoPays: string | null;
  guiltyPleasure: string | null;
}

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfileAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <div className="field">
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" className="input" defaultValue={values.name} maxLength={40} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="field">
          <label className="label" htmlFor="age">Age</label>
          <input id="age" name="age" type="number" min={18} max={120} className="input num" defaultValue={values.age ?? ""} required />
        </div>
        <div className="field">
          <label className="label" htmlFor="city">City</label>
          <input id="city" name="city" className="input" defaultValue={values.city} maxLength={60} required />
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor="bio">Bio</label>
        <textarea id="bio" name="bio" className="textarea" defaultValue={values.bio} maxLength={300} />
      </div>
      <div className="field">
        <span className="label">I am</span>
        <RadioChips name="gender" options={GENDER_OPTIONS} defaultValue={values.gender} />
      </div>
      <div className="field">
        <span className="label">Looking for</span>
        <RadioChips name="lookingFor" options={LOOKING_OPTIONS} defaultValue={values.lookingFor} />
      </div>
      <div className="field">
        <span className="label">Who pays on the first date?</span>
        <WhoPaysChips defaultValue={values.whoPays} />
      </div>
      <div className="field">
        <span className="label">Guilty pleasure badge</span>
        <GuiltyPleasureChips defaultValue={values.guiltyPleasure} />
        <p className="text-sm text-muted">Only visible if you actively pick one here.</p>
      </div>
      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok && <p className="notice">Saved.</p>}
      <button type="submit" className="btn btn-ink w-full" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}
