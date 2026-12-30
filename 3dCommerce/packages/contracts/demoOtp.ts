import { createHmac } from "node:crypto";

/** Demo OTP login: lets any mobile number sign in with a fixed code. */
export function demoOtpCode(env: Record<string, string | undefined>): string | null {
  if (env.NODE_ENV === "production") return null;
  return env.GYROLITE_DEMO_OTP || null;
}

type AuthResult = Promise<{ error: { message: string } | null }>;

export interface DemoDeps {
  code: string;
  /** Server-only secret (service key) the demo passwords are derived from. */
  secret: string;
  signIn(credentials: { email: string; password: string }): AuthResult;
  createUser(user: {
    email: string;
    phone: string;
    password: string;
    email_confirm: boolean;
    phone_confirm: boolean;
  }): AuthResult;
}

/** Hidden email identity for a demo phone login, e.g. 917736708030@phone.gyrolite.local. */
function demoIdentity(phone: string, secret: string) {
  const digits = phone.replace(/\D/g, "");
  return {
    email: digits + "@phone.gyrolite.local",
    // Never guessable from the number alone: derived from the server secret.
    password: createHmac("sha256", secret).update(digits).digest("hex"),
  };
}

export async function demoSignIn(phone: string, token: string, d: DemoDeps): Promise<void> {
  if (token !== d.code) throw new Error("Incorrect or expired code");
  const identity = demoIdentity(phone, d.secret);
  if (!(await d.signIn(identity)).error) return;
  // First demo login for this number: create the confirmed account.
  const created = await d.createUser({
    ...identity,
    phone: phone.replace(/\D/g, ""),
    email_confirm: true,
    phone_confirm: true,
  });
  if (created.error) throw new Error(created.error.message);
  const { error } = await d.signIn(identity);
  if (error) throw new Error(error.message);
}
