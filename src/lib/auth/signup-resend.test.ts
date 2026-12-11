import { describe, expect, it } from "vitest";
import {
  RATE_LIMIT_LINE,
  RESEND_BUTTON,
  RESEND_COOLDOWN_MS,
  RESEND_PENDING,
  SENT_AGAIN,
  cooldownSecondsLeft,
  isEmailNotConfirmed,
  resendButtonLabel,
  resendEmail,
  resendErrorLine,
  signupRedirectTo,
} from "./signup-resend";

const SITE = "https://blindr.example";

describe("signupRedirectTo", () => {
  it("lands on /auth/callback with no next", () => {
    expect(signupRedirectTo(SITE, null)).toBe(`${SITE}/auth/callback`);
    expect(signupRedirectTo(SITE, "")).toBe(`${SITE}/auth/callback`);
  });

  it("carries a same-site next, encoded", () => {
    expect(signupRedirectTo(SITE, "/j/ABC234")).toBe(
      `${SITE}/auth/callback?next=${encodeURIComponent("/j/ABC234")}`,
    );
  });

  it("drops a next a URL parser would send off-site", () => {
    for (const bad of ["//evil.example", "https://evil.example", "/\t/evil.example", "/\\evil.example", 42]) {
      expect(signupRedirectTo(SITE, bad)).toBe(`${SITE}/auth/callback`);
    }
  });

  it("tolerates a trailing slash on the site URL", () => {
    expect(signupRedirectTo(`${SITE}/`, null)).toBe(`${SITE}/auth/callback`);
  });
});

describe("cooldownSecondsLeft", () => {
  it("is 0 before anything was sent", () => {
    expect(cooldownSecondsLeft(null, 1_000)).toBe(0);
  });

  it("starts at 60 and counts down in whole seconds, rounding up", () => {
    expect(RESEND_COOLDOWN_MS).toBe(60_000);
    expect(cooldownSecondsLeft(0, 0)).toBe(60);
    expect(cooldownSecondsLeft(0, 1)).toBe(60);
    expect(cooldownSecondsLeft(0, 1_000)).toBe(59);
    expect(cooldownSecondsLeft(0, 59_001)).toBe(1);
  });

  it("is 0 at and after the cooldown", () => {
    expect(cooldownSecondsLeft(0, 60_000)).toBe(0);
    expect(cooldownSecondsLeft(0, 120_000)).toBe(0);
  });

  it("takes a custom cooldown", () => {
    expect(cooldownSecondsLeft(0, 0, 5_000)).toBe(5);
  });
});

describe("resendButtonLabel", () => {
  it("shows pending first, then the countdown, then the action", () => {
    expect(resendButtonLabel(30, true)).toBe(RESEND_PENDING);
    expect(resendButtonLabel(42, false)).toBe(`${RESEND_BUTTON} (42s)`);
    expect(resendButtonLabel(0, false)).toBe(RESEND_BUTTON);
  });

  it("says Sent again during the countdown after a resend, then offers it again", () => {
    expect(resendButtonLabel(59, false, true)).toBe(`${SENT_AGAIN} (59s)`);
    expect(resendButtonLabel(0, false, true)).toBe(RESEND_BUTTON);
  });

  it("takes its own idle label, keeping the countdown wording", () => {
    expect(resendButtonLabel(0, false, false, "Resend it")).toBe("Resend it");
    expect(resendButtonLabel(10, false, true, "Resend it")).toBe(`${SENT_AGAIN} (10s)`);
  });
});

describe("resendErrorLine", () => {
  it("maps rate limits to one friendly line", () => {
    expect(resendErrorLine({ code: "over_email_send_rate_limit", message: "x" })).toBe(RATE_LIMIT_LINE);
    expect(resendErrorLine({ code: "over_request_rate_limit" })).toBe(RATE_LIMIT_LINE);
    expect(resendErrorLine({ status: 429, message: "whatever" })).toBe(RATE_LIMIT_LINE);
    expect(
      resendErrorLine({ message: "For security purposes, you can only request this after 42 seconds." }),
    ).toBe(RATE_LIMIT_LINE);
    expect(resendErrorLine({ message: "email rate limit exceeded" })).toBe(RATE_LIMIT_LINE);
  });

  it("passes any other error through verbatim", () => {
    expect(resendErrorLine({ code: "email_address_invalid", status: 400, message: "Email address is invalid" })).toBe(
      "Email address is invalid",
    );
  });

  it("never shows an empty line", () => {
    expect(resendErrorLine({ message: "  " })).toMatch(/try again/);
    expect(resendErrorLine({})).toMatch(/try again/);
  });
});

describe("isEmailNotConfirmed", () => {
  it("matches Supabase's code or message", () => {
    expect(isEmailNotConfirmed({ code: "email_not_confirmed", message: "" })).toBe(true);
    expect(isEmailNotConfirmed({ message: "Email not confirmed" })).toBe(true);
  });

  it("does not match a wrong password", () => {
    expect(isEmailNotConfirmed({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(false);
  });
});

describe("resendEmail", () => {
  it("trims a string and refuses anything else", () => {
    expect(resendEmail("  a@b.example ")).toBe("a@b.example");
    expect(resendEmail(null)).toBe("");
    expect(resendEmail(["a@b.example"])).toBe("");
  });
});
