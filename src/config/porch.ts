// The first profile, as `npm run db:seed` writes it (src/db/seed.ts); the page reads the database, never this file.
import { ownerHandle } from "../lib/handle.ts";

export const porch = {
  handle: ownerHandle,
  name: "Stanley Zheng",
  bio: "Software Engineer addicted to coffee and filming my life",
  portrait: { src: "/me.jpg", alt: "Stanley drinking an espresso by a sunny window" },
  timeZone: "America/New_York",
  links: [
    { platform: "youtube", label: "YouTube", handle: "@stanley_zheng", href: "https://www.youtube.com/@stanley_zheng" },
    { platform: "tiktok", label: "TikTok", handle: "@stanley_zheng", href: "https://www.tiktok.com/@stanley_zheng" },
    { platform: "instagram", label: "Instagram", handle: "@stanleyzhengss", href: "https://www.instagram.com/stanleyzhengss/" },
  ],
} as const;
