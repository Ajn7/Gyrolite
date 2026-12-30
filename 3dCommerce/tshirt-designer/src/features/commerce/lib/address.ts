import { normalizeMobile } from "./phone";

export type AddressTag = "Home" | "Work";

/** A delivery address as the customer types it. */
export interface AddressForm {
  name: string;
  mobile: string;
  pincode: string;
  /** Flat, house no., building */
  line1: string;
  /** Area, street, sector */
  line2: string;
  landmark: string;
  city: string;
  state: string;
  tag: AddressTag;
}

export type AddressErrors = Partial<Record<keyof AddressForm, string>>;

const REQUIRED: Partial<Record<keyof AddressForm, string>> = {
  name: "Enter the full name",
  mobile: "Enter a 10-digit mobile number",
  pincode: "Enter a 6-digit pincode",
  line1: "Enter flat, house no. or building",
  line2: "Enter area, street or sector",
  city: "Enter the city",
  state: "Choose the state",
};

export function validateAddress(form: AddressForm): AddressErrors {
  const errors: AddressErrors = {};
  for (const [field, message] of Object.entries(REQUIRED)) {
    if (!form[field as keyof AddressForm].trim()) {
      errors[field as keyof AddressForm] = message;
    }
  }
  if (!errors.mobile && !normalizeMobile(form.mobile)) {
    errors.mobile = "Enter a valid 10-digit mobile number";
  }
  if (!errors.pincode && !/^[1-9]\d{5}$/.test(form.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit pincode";
  }
  return errors;
}

/** Multi-line delivery label stored on the order and shown to the seller. */
export function formatAddress(form: AddressForm): string {
  const area = [form.line2, form.landmark].map((v) => v.trim()).filter(Boolean);
  return [
    form.name.trim(),
    form.line1.trim(),
    area.join(", "),
    `${form.city.trim()}, ${form.state.trim()} ${form.pincode.trim()}`,
    `Mobile: ${normalizeMobile(form.mobile) ?? form.mobile.trim()}`,
  ].join("\n");
}
