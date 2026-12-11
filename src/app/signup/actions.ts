"use server";

import { createClient } from "@/lib/supabase/server";
import { checkName } from "@/lib/auth/name";
import { sameSiteNext } from "@/lib/auth/login-copy";
import { resendEmail, resendErrorLine, signupRedirectTo } from "@/lib/auth/signup-resend";

// The shapes live in a plain module ("use server" files export only async
// functions — CLAUDE.md, platform invites).
import type { ResendResult, SignUpFormState } from "@/lib/auth/signup-resend-types";

export async function signUp(
  _prevState: SignUpFormState,
  formData: FormData,
): Promise<SignUpFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // One field, "Your name" (src/lib/auth/name.ts): normalised, never joined
  // from parts, and refused when empty or over NAME_MAX. It becomes the one
  // name shown everywhere (profiles.display_name, via handle_new_user).
  const checked = checkName(String(formData.get("name") ?? ""));
  if ("error" in checked) return { error: checked.error };
  // Where the confirmation link lands after the code exchange — a share link
  // (`/j/<code>`) opened by someone without an account comes back to it.
  // The resend on the check-your-inbox screen builds the same URL.
  const next = sameSiteNext(formData.get("next"));

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // display_name only: handle_new_user copies it into the profile, and the
      // "Confirm signup" email template greets {{ .Data.display_name }}.
      data: { display_name: checked.name },
      emailRedirectTo: signupRedirectTo(process.env.NEXT_PUBLIC_SITE_URL, next),
    },
  });

  if (error) {
    return { error: error.message };
  }

  // The address goes back into component state for the check-your-inbox
  // screen and its resend — never into a URL.
  return { success: true, email, next };
}

/**
 * "Resend email": a fresh sign-up confirmation mail to `email`, landing where
 * the sign-up's own link would have. Supabase answers an unknown or
 * already-confirmed address with a plain 200, and so does this — it never
 * says whether the address has an account. A rate limit becomes one friendly
 * line; any other Supabase error is shown verbatim.
 */
export async function resendSignupEmail(
  rawEmail: unknown,
  rawNext: unknown,
): Promise<ResendResult> {
  const email = resendEmail(rawEmail);
  if (!email) return { error: "Enter your email address first." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: signupRedirectTo(process.env.NEXT_PUBLIC_SITE_URL, rawNext),
    },
  });

  if (error) {
    return { error: resendErrorLine({ message: error.message, code: error.code, status: error.status }) };
  }
  return { sent: true };
}
