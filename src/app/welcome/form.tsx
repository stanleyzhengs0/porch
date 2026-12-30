"use client";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { brand } from "@/lib/brand";
import { make, type Said } from "./actions";

// `answer`: about the handle brought here, so it is said without a script too. `called`: the name to start from (GitHub's). `noEmail`: GitHub gave no confirmed address, so S7 asks for one first (ACC-6; make() enforces it).
export function MakePage({ asked, answer, called, noEmail }: { asked: string; answer: Said; called: string; noEmail: boolean }) {
  const [first, action] = useActionState<Said, FormData>(make, {}); // without a script, the form's answer is a new page
  const [said, setSaid] = useState(first);
  const [handle, setHandle] = useState(said.handle ?? asked);
  const [live, setLive] = useState<Said>(said.handle === undefined ? answer : said);
  const [making, start] = useTransition();
  useEffect(() => {
    if (!handle) return;
    const old = new AbortController();
    const wait = setTimeout(async () => {
      const now = await fetch(`/welcome/answer?${new URLSearchParams({ handle })}`, { signal: old.signal }).then((r) => r.json()).catch(() => ({})); // offline: no answer, and the button still has the last word
      if (!old.signal.aborted) setLive(now);
    }, 300);
    return () => { old.abort(); clearTimeout(wait); };
  }, [handle]);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (making) return;
    const form = new FormData(e.currentTarget);
    setSaid({}); // so the same words again are a new alert
    start(async () => {
      let now: Said;
      try { now = await make({}, form); }
      catch (error) { unstable_rethrow(error); now = { failed: "That didn’t save. Try again." }; } // rethrown: the redirect to the new page
      setSaid(now);
      if (now.bad) setLive(now);
    });
  }
  return (
    <form className="stack" noValidate action={action} onSubmit={submit}>
      {noEmail && (
        <div className="field">
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={said.email}
            aria-invalid={said.badEmail ? true : undefined} aria-describedby={said.badEmail ? "bad-email why-email" : "why-email"} />
          <p className="soft" id="why-email">We use it to warn you before anything happens to your page.</p>
          {said.badEmail && <p className="err" id="bad-email" role="alert">{said.badEmail}</p>}
        </div>
      )}
      <div className="field">
        <label htmlFor="handle">Your name on {brand.name}</label>
        <div className="addr">
          <span aria-hidden="true">{brand.address}/</span>
          <input id="handle" name="handle" value={handle} onChange={(e) => { setHandle(e.target.value); setLive({}); }} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            autoComplete="off" aria-invalid={live.bad ? true : undefined} aria-describedby="answer" />
        </div>
        <p id="answer" role="status" className={`wrap ${live.bad ? "err" : "ok"}`}>{live.bad ?? live.free}</p>
      </div>
      <div className="field">
        <label htmlFor="name">What should we call you?</label>
        <input id="name" name="name" maxLength={60} autoComplete="name" defaultValue={said.name ?? called}
          aria-invalid={said.noName ? true : undefined} aria-describedby={said.noName ? "no-name" : undefined} />
        {said.noName && <p className="err" id="no-name" role="alert">{said.noName}</p>}
      </div>
      <button className="btn" type="submit" aria-busy={making || undefined}>{making ? "Making it" : "Make my page"}</button>
      {said.failed && <p className="err" role="alert">{said.failed}</p>}
    </form>
  );
}
