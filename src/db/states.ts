// The long-text state's profile and links differ from the config in every field the page shows, so a page that read the config would fail its tests.
export const unlikeConfig = {
  name: "Mara Okafor-Lindqvist", bio: "Long-form builds, start to end, filmed at my desk in Queens.",
  portraitAlt: "A stand-in portrait for the long-text state", portrait: "/./me.jpg", // the same file under another path
};
export const unlikeLink = { label: "Watch the builds", handle: "@every_build_from_a_blank_file_to_an_app", url: "https://example.com/their-channel" }; // 40 characters, nowhere to break
