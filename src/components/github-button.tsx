import { signIn } from "@/auth";

export function GitHubButton({ next, className }: { next: string; className: string }) {
  return (
    <form action={async () => { "use server"; await signIn("github", { redirectTo: next }); }}>
      <button className={className} type="submit">Continue with GitHub</button>
    </form>
  );
}
