import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { owner, sessionUser, signOut } from "@/auth";
import { Closed } from "@/components/closed";
import { brand } from "@/lib/brand";
import { cleanName } from "@/lib/first-letter";
import { landing, signUpOpen } from "@/lib/signin";
import { check } from "./check";
import { MakePage } from "./form";

export const dynamic = "force-dynamic"; // PORCH_OPEN is read at request time, not baked in at build
export const generateMetadata = (): Metadata => ({ title: signUpOpen() ? "Pick your name" : `${brand.name} isn’t open yet`, robots: { index: false } });

// S7
export default async function Welcome({ searchParams }: { searchParams: Promise<{ handle?: string | string[]; name?: string | string[] }> }) {
  if (!signUpOpen()) return <Closed />;
  const user = await sessionUser();
  if (!user) redirect("/login?next=/welcome");
  if (await owner()) redirect(landing(undefined));
  const { handle, name } = await searchParams;
  const asked = typeof handle === "string" ? handle : "";
  return (
    <main className="door">
      <h1>Pick your name</h1>
      <p>This is the address you’ll put in your bios. You can change it later, and the old one keeps working.</p>
      <MakePage asked={asked} answer={asked ? await check(asked) : {}} called={cleanName(typeof name === "string" ? name : user.name ?? "")} noEmail={!user.email} />
      <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
        <button className="txt" type="submit">Sign out</button>
      </form>
    </main>
  );
}
