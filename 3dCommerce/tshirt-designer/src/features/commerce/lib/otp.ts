/** Length of the one-time code sent by SMS. */
export const OTP_LENGTH = 6;

/** True when the code is exactly six digits. */
export function isValidOtp(code: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);
}
