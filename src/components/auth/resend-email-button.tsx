"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { WineGlassLoader } from "@/components/wine-glass-loader";
import { resendSignupEmail } from "@/app/signup/actions";
import {
  cooldownSecondsLeft,
  resendButtonLabel,
} from "@/lib/auth/signup-resend";

/**
 * Re-sends the sign-up confirmation mail to `email` (held in the caller's
 * state, never a URL), then holds the button for Supabase's 60 s per-user
 * interval with a visible countdown. `sentAt` seeds that countdown — the
 * check-your-inbox screen passes the sign-up's own send time, /login passes
 * null. `sentLine` is what a successful resend shows.
 */
export function ResendEmailButton({
  email,
  next,
  sentAt: initialSentAt,
  sentLine,
  variant = "outline",
  idleLabel,
}: {
  email: string;
  next: string | null;
  sentAt: number | null;
  sentLine: string;
  variant?: "outline" | "default" | "link";
  idleLabel?: string;
}) {
  const [sentAt, setSentAt] = useState<number | null>(initialSentAt);
  const [now, setNow] = useState(() => Date.now());
  const [sentAgain, setSentAgain] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const secondsLeft = cooldownSecondsLeft(sentAt, now);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  function resend() {
    setError(null);
    startTransition(async () => {
      const result = await resendSignupEmail(email, next);
      if ("error" in result) {
        setError(result.error);
        setSentAgain(false);
        return;
      }
      const at = Date.now();
      setSentAt(at);
      setNow(at);
      setSentAgain(true);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant={variant}
        onClick={resend}
        disabled={pending || secondsLeft > 0}
        aria-live="polite"
        className="max-md:min-h-11"
      >
        {pending ? <WineGlassLoader /> : null}
        {resendButtonLabel(secondsLeft, pending, sentAgain, idleLabel)}
      </Button>
      {sentAgain && !error ? (
        <p role="status" className="text-sm text-muted-foreground">
          {sentLine}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
