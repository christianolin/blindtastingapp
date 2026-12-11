import { Wordmark } from "@/components/wordmark";
import { SignUpForm } from "./signup-form";

// `?next=` (a share link opened without an account) rides through the form
// into the confirmation link, the same way /login carries it. The form owns
// its card so the check-your-inbox screen can retitle it after sign-up.
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-4">
      <Wordmark />
      <SignUpForm next={next ?? null} />
    </div>
  );
}
