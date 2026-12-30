import { brand } from "@/lib/brand";

// The app icon: the mark from brand.ts, served as the SVG it is.
export const contentType = "image/svg+xml";

export default function Icon() {
  return new Response(brand.mark, { headers: { "content-type": contentType } });
}
