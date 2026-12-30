"use client";
import { useActionState, useEffect, useState } from "react";
import { emailLink, type Said } from "@/app/login/actions";

function useLink() {
  const [said, action, sending] = useActionState<Said, FormData>(emailLink, {});
  // a second press while sending sends nothing more
  return { said, sending, form: { action, onSubmit: (e: React.FormEvent) => { if (sending) e.preventDefault(); } } };
}

const Failed = ({ said }: { said: Said }) => said.failed && <p className="err" role="alert">{said.failed}</p>;

// S3's and S4's form. With `email` (S6, an expired link) there's nothing to type: only the button.
export function EmailLink({ next, email }: { next: string; email?: string }) {
  const { said, sending, form } = useLink();
  return (
    <form className="stack" noValidate {...form}>
      <input type="hidden" name="next" value={next} />
      {email ? <input type="hidden" name="email" value={email} /> : (
        <div className="field">
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={said.email}
            aria-invalid={said.bad ? true : undefined} aria-describedby={said.bad ? "bad" : undefined} />
          {said.bad && <p className="err" id="bad" role="alert">{said.bad}</p>}
        </div>
      )}
      <button className="btn" type="submit" aria-busy={sending || undefined}>{sending ? "Sending" : email ? "Email me a new link" : "Email me a link"}</button>
      <Failed said={said} />
    </form>
  );
}

// S5's "Send it again", 60 seconds after the last one.
export function SendAgain({ next, email }: { next: string; email: string }) {
  const { said, sending, form } = useLink();
  const [left, setLeft] = useState(60);
  useEffect(() => {
    const until = Date.now() + 60_000; // the clock, not a count of ticks: a tab in the background ticks slowly
    const tick = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [said.sent]);
  return (
    <form className="stack" {...form}>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="again" value="1" />
      <p className="ok" role="status">{said.sent && "Sent again."}</p>
      {left > 0 ? <p className="soft">Send it again in {left}s</p> : <button className="pill" type="submit" aria-busy={sending || undefined}>{sending ? "Sending" : "Send it again"}</button>}
      <Failed said={said} />
    </form>
  );
}
