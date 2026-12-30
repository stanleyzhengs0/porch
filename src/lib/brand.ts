// BRAND-1: the product's name, its home address and its mark, written here and nowhere else (brand.test.ts). A page's own address is PORCH_URL's (env.ts).
export const brand = {
  name: "Outro",
  address: "outro.link",
  mark: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#ec5300"/></svg>', // the app icon (src/app/icon.tsx)
} as const;
