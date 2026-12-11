"use client";

import { ResendEmailButton } from "@/components/auth/resend-email-button";
import {
  CHECK_INBOX_SENT_TO,
  CHECK_INBOX_SPAM,
  CHECK_INBOX_VALID,
  SENT_AGAIN_LINE,
  SIGN_UP_AGAIN,
  WRONG_ADDRESS,
} from "@/lib/auth/signup-resend";

/**
 * What replaces the sign-up form once Supabase has accepted it: where the mail
 * went, where to look for it, and a resend held for 60 s from `sentAt` (the
 * sign-up itself counts as the first send). The address only ever lives in
 * the caller's state.
 */
export function CheckInbox({
  email,
  next,
  sentAt,
  onStartOver,
}: {
  email: string;
  next: string | null;
  sentAt: number;
  onStartOver: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p role="status">
        {CHECK_INBOX_SENT_TO}{" "}
        <span className="font-medium [overflow-wrap:anywhere]">{email}</span>.
      </p>
      <p>{CHECK_INBOX_SPAM}</p>
      <p className="text-muted-foreground">{CHECK_INBOX_VALID}</p>
      <ResendEmailButton
        email={email}
        next={next}
        sentAt={sentAt}
        sentLine={SENT_AGAIN_LINE}
      />
      <p className="text-muted-foreground">
        {WRONG_ADDRESS}{" "}
        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center font-medium text-primary transition-colors hover:text-primary/80 max-md:min-h-11"
        >
          {SIGN_UP_AGAIN}
        </button>
      </p>
    </div>
  );
}
