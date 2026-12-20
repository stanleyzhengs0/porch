// The first profile, as `npm run db:seed` writes it (src/db/seed.ts); the page reads the database, never this file.
export const porch = {
  name: "Stanley Zheng",
  bio: "Full-stack engineer, building with AI and filming what I make.",
  portrait: { src: "/me.jpg", alt: "Stanley drinking a coffee under a magnolia tree" },
  signature: "Stanley",
  timeZone: "America/New_York",
  links: [
    { platform: "youtube", label: "YouTube", handle: "@stanley_zheng", says: "Long builds and breakdowns", href: "https://www.youtube.com/@stanley_zheng" },
    // shortcut: TikTok and Instagram handles are stubs; swap in the real ones.
    { platform: "tiktok", label: "TikTok", handle: "@stanley_zheng", says: "Short clips from the desk", href: "https://www.tiktok.com/@stanley_zheng" },
    { platform: "instagram", label: "Instagram", handle: "@stanley_zheng", says: "Off work: coffee, film, travel", href: "https://www.instagram.com/stanley_zheng" },
  ],
} as const;
