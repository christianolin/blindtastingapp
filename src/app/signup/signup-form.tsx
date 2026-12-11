"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WineGlassLoader } from "@/components/wine-glass-loader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NAME_HINT, NAME_LABEL, NAME_MAX } from "@/lib/auth/name";
import { CHECK_INBOX_TITLE } from "@/lib/auth/signup-resend";
import type { SignUpFormState } from "@/lib/auth/signup-resend-types";
import { signUp } from "./actions";
import { CheckInbox } from "./check-inbox";

type Sent = { email: string; next: string | null; sentAt: number };

/**
 * The sign-up card: the form, then — once Supabase accepted it — the
 * check-your-inbox screen in the same card. "Sign up again" brings the form
 * back with the name and address as typed, so a typo is one field to fix.
 */
export function SignUpForm({ next = null }: { next?: string | null }) {
  const [sent, setSent] = useState<Sent | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [state, formAction, pending] = useActionState<SignUpFormState, FormData>(
    async (prev, formData) => {
      const result = await signUp(prev, formData);
      if (result && "success" in result) {
        setSent({ email: result.email, next: result.next, sentAt: Date.now() });
      }
      return result;
    },
    null,
  );

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{sent ? CHECK_INBOX_TITLE : "Create your account"}</CardTitle>
      </CardHeader>
      <CardContent>
        {sent ? (
          <CheckInbox
            email={sent.email}
            next={sent.next}
            sentAt={sent.sentAt}
            onStartOver={() => setSent(null)}
          />
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">{NAME_LABEL}</Label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                maxLength={NAME_MAX}
                required
                autoFocus
                aria-describedby="name-hint"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <p id="name-hint" className="text-xs text-muted-foreground">
                {NAME_HINT}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>
            {state && "error" in state ? (
              <p role="alert" className="text-sm text-destructive">{state.error}</p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <WineGlassLoader /> Creating account…
                </>
              ) : (
                "Sign up"
              )}
            </Button>
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
                className="font-medium text-primary transition-colors hover:text-primary/80">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
