// The first profile, as `npm run db:seed` writes it (src/db/seed.ts); the page reads the database, never this file.
export const porch = {
  handle: "stanleyzheng", // the page is /<handle> (#52): his bios point there, so it outlives R2 making / the product's home; lowercase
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
