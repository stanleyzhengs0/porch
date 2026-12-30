"use client";
import { useActionState, useEffect, useState } from "react";
import { brand } from "@/lib/brand";
import { answer, make, type Answer, type Said } from "./actions";

export function MakePage({ asked }: { asked: string }) {
  const [said, action, making] = useActionState<Said, FormData>(make, {});
  const [handle, setHandle] = useState(said.handle ?? asked); // said: without a script, the form's answer is a new page
  const [live, setLive] = useState<Answer>(said);
  useEffect(() => { if (said.bad) setLive(said); }, [said]);
  useEffect(() => {
    if (!handle) return setLive({});
    let old = false;
    const wait = setTimeout(async () => {
      const now = await answer(handle).catch(() => ({})); // offline: no answer, and the button still has the last word
      if (!old) setLive(now);
    }, 300);
    return () => { old = true; clearTimeout(wait); };
  }, [handle]);
  return (
    <form className="stack" noValidate action={action} onSubmit={(e) => { if (making) e.preventDefault(); }}>
      <div className="field">
        <label htmlFor="handle">Your name on {brand.name}</label>
        <div className="addr">
          <span aria-hidden="true">{brand.address}/</span>
          <input id="handle" name="handle" value={handle} onChange={(e) => setHandle(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            autoComplete="off" aria-invalid={live.bad ? true : undefined} aria-describedby="answer" />
        </div>
        <p id="answer" role="status" className={`wrap ${live.bad ? "err" : "ok"}`}>{live.bad ?? live.free}</p>
      </div>
      <div className="field">
        <label htmlFor="name">What should we call you?</label>
        <input id="name" name="name" maxLength={60} autoComplete="name" defaultValue={said.name}
          aria-invalid={said.noName ? true : undefined} aria-describedby={said.noName ? "no-name" : undefined} />
        {said.noName && <p className="err" id="no-name" role="alert">{said.noName}</p>}
      </div>
      <button className="btn" type="submit" aria-busy={making || undefined}>{making ? "Making it" : "Make my page"}</button>
    </form>
  );
}
