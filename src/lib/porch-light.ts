// The porch light: on from 7 am to 11 pm in the owner's time zone, with his time.
export function porchLight(now: Date, timeZone: string) {
  const hour = +new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(now).toLowerCase();
  const on = hour >= 7 && hour < 23;
  return { on, words: `Porch light’s ${on ? "on" : "off"} · ${time} for me` };
}
