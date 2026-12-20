// Each platform's mark, drawn in its own colour circle (.yt, .tt, .ig in globals.css).
// shortcut: a platform with no mark here draws an empty circle; add its mark when the editor (R3) lets the owner add one.
export const marks: Record<string, { cls: string; svg: React.ReactNode } | undefined> = {
  youtube: { cls: "yt", svg: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.5v11l9-5.5z" /></svg> },
  tiktok: { cls: "tt", svg: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.4-1.6z" /></svg> },
  instagram: { cls: "ig", svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.9" cy="7.1" r=".6" fill="currentColor" /></svg> },
};
