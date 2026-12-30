/** Indian mobile numbers are 10 digits starting with 6, 7, 8 or 9. */
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

/** Normalise an Indian mobile number to E.164 (+91XXXXXXXXXX), or null if invalid. */
export function normalizeMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return INDIAN_MOBILE.test(local) ? `+91${local}` : null;
}
