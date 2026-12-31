"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  validateAddress,
  type AddressErrors,
  type AddressForm,
} from "../lib/address";
import { INDIAN_STATES } from "../lib/states";

const EMPTY: AddressForm = {
  name: "",
  mobile: "",
  pincode: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  tag: "Home",
};

type TextField = Exclude<keyof AddressForm, "tag" | "state">;

const FIELDS: {
  field: TextField;
  label: string;
  inputMode?: "numeric" | "tel";
  autoComplete: string;
}[] = [
  { field: "name", label: "Full name", autoComplete: "name" },
  {
    field: "mobile",
    label: "Mobile number",
    inputMode: "tel",
    autoComplete: "tel-national",
  },
  {
    field: "pincode",
    label: "Pincode",
    inputMode: "numeric",
    autoComplete: "postal-code",
  },
  {
    field: "line1",
    label: "Flat, house no., building",
    autoComplete: "address-line1",
  },
  {
    field: "line2",
    label: "Area, street, sector",
    autoComplete: "address-line2",
  },
  { field: "landmark", label: "Landmark (optional)", autoComplete: "off" },
  { field: "city", label: "City", autoComplete: "address-level2" },
];

export interface NewAddressFormProps {
  onSave: (form: AddressForm, isDefault: boolean) => Promise<void> | void;
}

export function NewAddressForm({ onSave }: NewAddressFormProps) {
  const [form, setForm] = useState<AddressForm>(EMPTY);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof AddressForm>(key: K, value: AddressForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateAddress(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      await onSave(form, isDefault);
    } finally {
      // If onSave unmounts this form (common), this is a harmless no-op.
      setSaving(false);
    }
  };

  const describe = (field: keyof AddressForm) =>
    errors[field]
      ? { "aria-invalid": true, "aria-describedby": `address-${field}-error` }
      : {};

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-4 grid gap-4 border border-neutral-200 p-4 sm:grid-cols-2"
    >
      {FIELDS.map(({ field, label, inputMode, autoComplete }) => (
        <div
          key={field}
          className={
            field === "line1" || field === "line2" ? "sm:col-span-2" : ""
          }
        >
          <label htmlFor={`address-${field}`} className="meta text-neutral-500">
            {label}
          </label>
          <input
            id={`address-${field}`}
            value={form[field]}
            inputMode={inputMode}
            autoComplete={autoComplete}
            onChange={(e) => set(field, e.target.value)}
            {...describe(field)}
            className="mt-1.5 h-10 w-full border border-neutral-300 px-3 text-sm outline-none focus:border-neutral-900 aria-[invalid=true]:border-red-500"
          />
          <FieldError field={field} errors={errors} />
        </div>
      ))}
      <div>
        <label htmlFor="address-state" className="meta text-neutral-500">
          State
        </label>
        <select
          id="address-state"
          value={form.state}
          onChange={(e) => set("state", e.target.value)}
          {...describe("state")}
          className="mt-1.5 h-10 w-full border border-neutral-300 bg-white px-2 text-sm outline-none focus:border-neutral-900 aria-[invalid=true]:border-red-500"
        >
          <option value="">Choose a state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <FieldError field="state" errors={errors} />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="meta text-neutral-500">Save as</legend>
        <div className="mt-2 flex gap-2">
          {(["Home", "Work"] as const).map((tag) => (
            <label
              key={tag}
              className={`cursor-pointer border px-4 py-2 text-sm font-semibold ${
                form.tag === tag
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-300"
              }`}
            >
              <input
                type="radio"
                name="address-tag"
                className="sr-only"
                checked={form.tag === tag}
                onChange={() => set("tag", tag)}
              />
              {tag}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => setIsDefault(e.target.checked)}
          className="accent-neutral-900"
        />
        Make this my default address
      </label>
      <Button type="submit" size="lg" className="sm:col-span-2" loading={saving}>
        Save address
      </Button>
    </form>
  );
}

function FieldError({
  field,
  errors,
}: {
  field: keyof AddressForm;
  errors: AddressErrors;
}) {
  if (!errors[field]) return null;
  return (
    <p id={`address-${field}-error`} className="mt-1 text-xs text-red-600">
      {errors[field]}
    </p>
  );
}
