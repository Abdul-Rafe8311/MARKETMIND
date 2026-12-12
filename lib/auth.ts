/** Sign-in rules and links shared by the sign-up, log-in and password pages. Passwords go straight to Supabase. */
import { checkEmail, type Checked } from "./phone";
import { APP_URL } from "./public-env";

export const PASSWORD_MIN = 8;
/** Supabase reads no more than this many characters. */
export const PASSWORD_MAX = 72;

export const WRONG_LOGIN = "Email or password is incorrect.";
export const TOO_MANY_TRIES = "Too many tries. Wait a minute and try again.";
export const TOO_MANY_EMAILS = "Too many emails sent. Wait a minute and try again.";

export function checkNewPassword(password: string): Checked<string> {
  if (password.length < PASSWORD_MIN) return { ok: false, error: `Use at least ${PASSWORD_MIN} characters.` };
  return { ok: true, value: password };
}

export const errorOf = <T>(result: Checked<T>): string | null => (result.ok ? null : result.error);

export const emailError = (email: string): string | null => errorOf(checkEmail(email));

/** Where Supabase sends people back to after they open an emailed link. */
export function callbackUrl(nextPath: string, origin: string = window.location.origin): string {
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", nextPath);
  return url.toString();
}

/** A password reset always comes back to the live site. */
export const resetRedirectUrl = (): string => callbackUrl("/reset-password", APP_URL || window.location.origin);

/** A link between the sign-in pages that keeps where the visitor was heading. */
export function authHref(page: "/login" | "/signup" | "/forgot-password", nextPath: string): string {
  return nextPath === "/dashboard" ? page : `${page}?next=${encodeURIComponent(nextPath)}`;
}

/** Puts the cursor in the first field with a message, once it has been drawn. */
export function focusFirstInvalid(): void {
  requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
}
