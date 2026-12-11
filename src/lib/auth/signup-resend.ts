// Copy and small rules for the "check your inbox" screen after sign-up and the
// "Resend it" entry on /login for an unconfirmed account (owner, 2026-12-11:
// some sign-up mails land in spam/Promotions or never arrive). Pure: no
// React, Next or Supabase; runtime imports are relative only (vitest has no
// `@/` alias).
//
// The resend never says whether an address has an account: Supabase's
// /resend answers 200 for an unknown address and for an already-confirmed
// one, and the action passes that on unchanged — so the screen reads the same
// either way. The address itself stays in component state and the action's
// arguments, never in a URL.

import { sameSiteNext } from "./login-copy";

/** Supabase refuses a second confirmation mail to one user inside 60 s. */
export const RESEND_COOLDOWN_MS = 60_000;

// ── Where the confirmation link lands ──────────────────────────────────────

/**
 * `emailRedirectTo` for both `signUp` and `resend({ type: "signup" })`, so a
 * resent link lands exactly where the first one would have: /auth/callback
 * (the PKCE `?code=` exchange), carrying a same-site `next` when there is one.
 */
export function signupRedirectTo(siteUrl: string | undefined, rawNext: unknown): string {
  const base = (siteUrl ?? "").replace(/\/+$/, "");
  const next = sameSiteNext(rawNext);
  return next
    ? `${base}/auth/callback?next=${encodeURIComponent(next)}`
    : `${base}/auth/callback`;
}

// ── Cooldown ───────────────────────────────────────────────────────────────

/** Whole seconds left before another resend may go out; 0 once it may. */
export function cooldownSecondsLeft(
  sentAtMs: number | null,
  nowMs: number,
  cooldownMs: number = RESEND_COOLDOWN_MS,
): number {
  if (sentAtMs === null) return 0;
  const left = sentAtMs + cooldownMs - nowMs;
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

export const RESEND_BUTTON = "Resend email";
export const RESEND_PENDING = "Sending…";
export const SENT_AGAIN = "Sent again";

/**
 * The resend button's label: pending, then the countdown ("Sent again" while
 * it follows a resend that just went out), then the plain action.
 */
export function resendButtonLabel(
  secondsLeft: number,
  pending: boolean,
  sentAgain = false,
  idle: string = RESEND_BUTTON,
): string {
  if (pending) return RESEND_PENDING;
  if (secondsLeft > 0) return `${sentAgain ? SENT_AGAIN : RESEND_BUTTON} (${secondsLeft}s)`;
  return idle;
}

// ── Errors ─────────────────────────────────────────────────────────────────

export const RATE_LIMIT_LINE = "Please wait a minute before trying again.";

/** The parts of a Supabase AuthError this looks at. */
export type AuthErrorLike = {
  message?: string | null;
  code?: string | null;
  status?: number | null;
};

const RATE_LIMIT_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);
const RATE_LIMIT_TEXT = /rate limit|only request this after|too many requests/i;

/**
 * The line a resend failure shows: a rate limit (per-user 60 s, or the
 * project's hourly email cap) becomes one friendly line; anything else is
 * Supabase's own message, verbatim.
 */
export function resendErrorLine(error: AuthErrorLike): string {
  const message = (error.message ?? "").trim();
  if (
    (error.code && RATE_LIMIT_CODES.has(error.code)) ||
    error.status === 429 ||
    RATE_LIMIT_TEXT.test(message)
  ) {
    return RATE_LIMIT_LINE;
  }
  return message || "Something went wrong. Please try again.";
}

/** Whether a sign-in failure is Supabase's "Email not confirmed". */
export function isEmailNotConfirmed(error: AuthErrorLike): boolean {
  if (error.code === "email_not_confirmed") return true;
  return /email not confirmed/i.test(error.message ?? "");
}

/** The address as typed, trimmed. */
export function resendEmail(raw: unknown): string {
  return typeof raw === "string" ? raw.trim() : "";
}

// ── Check-your-inbox screen ────────────────────────────────────────────────

export const CHECK_INBOX_TITLE = "Check your inbox";
export const CHECK_INBOX_SENT_TO = "We sent a confirmation link to";
export const CHECK_INBOX_SPAM = "Check your inbox — and your spam or Promotions folder.";
export const CHECK_INBOX_VALID = "The link is valid for 24 hours. If it has expired, use Resend email.";
export const SENT_AGAIN_LINE = "Sent again. It can take a minute or two to arrive.";
export const WRONG_ADDRESS = "Wrong address?";
export const SIGN_UP_AGAIN = "Sign up again";

// ── /login, unconfirmed account ────────────────────────────────────────────

export const NOT_CONFIRMED_LINE = "This email isn't confirmed yet.";
export const DIDNT_GET_IT = "Didn't get the email? Resend it";
export const RESENT_LOGIN_LINE =
  "We sent the confirmation link again. Check your inbox — and your spam or Promotions folder.";
