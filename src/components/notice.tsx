// The not-found and error screens: an empty Polaroid and one short line, in the page's look.
export function Notice({ title, line }: { title: string; line: string }) {
  return (
    <main className="notice">
      <div className="pin" aria-hidden="true">
        <div className="polaroid"><div className="slot" /><div className="sig" /></div>
        <span className="dot tl" />
        <span className="dot br" />
      </div>
      <div className="who">
        <h1>{title}</h1>
        <p className="bio">{line}</p>
      </div>
    </main>
  );
}
