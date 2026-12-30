# Outro: the whole app after R1

What every screen shows, the rules behind it, and how each rule is proved. Decided with the owner on 2026-12-21
([plan](../plan.md)). R1's own criteria stay in [`SPEC.md`](../../SPEC.md). The build order is in [stories.md](stories.md), motion in
[motion.md](motion.md), tables in [data.md](data.md), stand-ins for outside services in [local-proof.md](local-proof.md).

**How to read it.** §1 is the shared frame, §2 the screens with their real words, §3 the requirements with their checks, §4 the
journeys, §5 the law and terms behind the rules, §6 choices made where the owner's decisions were silent.
Words in **bold quotes** ship exactly as written. `{…}` is filled in. `outro.link` stands for the product domain until R1's story 8 settles it.
Straight quotes here; the app uses curly ones.

## 1. The frame every screen shares

- **Look.** The settled public page (#38): paper ground, Geist, pills and circles, the owner's Polaroid with the hand-drawn "About me" and arrow; each creator picks a Polaroid or a circle (S31). Tokens
  from `src/app/globals.css`. No cards with shadows, no gradients, no icons without a word beside them, except Share, the drag handle and the accounts row on S2 (each labelled for VoiceOver).
- **Widths.** Phone (390) first; works at 320 with no sideways scroll. Admin is one 640px column; from 1100px Page and Look add the live preview beside it, and Stats and Share use two columns.
- **Admin navigation**, in this order: **Page · Look · Stats · Share · Settings**. A pill bar fixed to the bottom on a phone (above the safe area),
  the same pill at the top from 768px. "Look" appears with R2 and "Stats" with R3. The current one is ink on paper, as the stats range toggle is today.
- **Banners** sit above an admin screen's title, one at a time, the most serious first: suspended, warning, held part, payment failed,
  email bouncing, domain problem, broken links, offline. Suspended and offline are worded below; the others are links:
  **"Fix this by {date}"** and **"We turned off one part of your page"** (→ S18) · **"We couldn't take your $29"** (→ S26) ·
  **"We can't reach you at {email}. Update it so you don't miss a warning."** (→ S16) · **"{domain} stopped pointing to Outro on {date}."** (→ S30) · **"{n} links on your page look broken"** (→ S8).
- **Buttons.** One ink pill per screen for the main action; everything else is underlined text or a paper pill. A destructive action is never the ink pill,
  except on the screen whose only purpose it is.
- **Saving.** The editor saves each change as you make it. The word beside the title says **"Saving"**, **"Saved"** or **"Not saved. Try again"** (a button).
  Settings screens save with a button, except S34, which saves like the editor.
- **States every admin screen has** (a screen in §2 lists only what differs):

| State | What it shows |
|---|---|
| Loading | The server sends the finished screen, so there is no spinner or skeleton. A pressed button keeps its width, goes to 60% opacity and says what it's doing ("Saving") after 300 ms |
| Error | The existing error screen: an empty Polaroid, **"Something went wrong"**, **"Try again in a minute."**, **"Try again"**. A failed action keeps what was typed and says so beside the button: **"That didn't save. Try again."** |
| Offline | Banner: **"You're offline. Changes will save when you're back."** Fields stay editable, the word by the title says "Not saved", and unsaved changes are sent once when the connection returns |
| Long text | Names, handles and addresses wrap; they never push a row wider than the column. One-line lists cut with "…" and keep the full text for VoiceOver |
| Signed out | Goes to `/login?next=…` and back after signing in |
| Suspended | Banner: **"Your page is paused. See why and appeal."** (to S18). Page, Look and Share can't be changed and say so. Stats, Settings, the download, cancelling and deleting all still work |

## 2. The screens

### Release 2

#### S1. Home, `/`
Who: everyone, once sign-up is open (HOME-1). Purpose: say what Outro is and claim a handle. The design is home A in
`mocks/home/` ("See which post sent them", the owner's pick on 2026-12-22 over B, which stays there for comparison). **No price
anywhere on S1**: the owner found "$29" beside a page of links looked like a scam. The price is shown on S26, before anyone pays.
Post links (S29) ship in R2 and stats by post in R3; S1 and the switch that opens sign-up come with R3, so S1's promise is live the day sign-up opens (HOME-3, the owner's order of 2026-12-28).

In order:
1. Beside each other from 1100px: heading **"See which post sent them"**; line **"A free page for the link in your bio. Give each
   post its own link, and Outro shows you which one brought people in."**; the claim field: `outro.link/` then the field (label
   **"Your name on Outro"**), button **"Claim it"** (→ S3 with the name). Under it, live: **"{handle} is free"**, or HAN's messages (S7).
2. Noor's stats, the one thing to press: **"Noor Vale's stats"**, **"Last 30 days"**, Views, Clicks, Click rate, **"Posts"**, her four posts as bars.
   Pressing one says **"{Post} sent {486} people."** and **"{231} of them tapped a link on her page."** Under it **"Tap a post. Noor is made up, and so are her numbers."**
   On a phone (390×844) the heading, the claim field and the top of this card with its first post share the first screen.
3. **"It looks like your work"**, a line, and three made-up pages in their looks: Noor Vale (Paper), Sam Okoro (Night), Northpier Coffee (Sage).
   Made-up creators only: no real person, no quotes, no counts of users.
4. **"Free, and yours to take with you."**, the download line, from R4 **"Moving from another page?"** **"Paste it in."** (→ S32);
   **"Pick the name people will type to find you."** and the claim field again.
5. Footer: **"Sign in"**, **"Terms"**, **"Privacy"**, **"Report a page"**, **"Every page shown here is made up."**, **"We don't train AI on your page."** (→ S23)

States: signed in (the claim fields are replaced by **"Go to your page"**); closed (`PORCH_OPEN` off: `/` is the owner's page, as in R1); no script (the button still works, the check happens on S7); before R4 (HOME-3): no import line, since S32 doesn't exist yet.

#### S2. A public page, `/{handle}`, `/{handle}/{post}` and, on R6, an own domain
Who: everyone. Purpose: get a visitor to the right link.

In order: Share (top right, as today) · the photo as the creator set it on S31 (a Polaroid with "About me" and its arrow, or a circle), over the banner if there is one · name · bio · the accounts row, if S31 has it on (one round mark per account link, in the links' order, each named for VoiceOver: **"Instagram, @maya.clay"**; those links then leave the list) · the video (R5) · the links, with any headings between them · the
email sign-up (R5) · footer: **"Made with Outro"** (free plan only, to S1), **"Report"** (to S19), **"Privacy"** (to S23).

States:

| State | What it shows |
|---|---|
| New, no links | Polaroid, name, bio, footer. No list, no "nothing here" line |
| No photo | The empty Polaroid, with the name's first letter in the hand lettering |
| No bio | The name alone, no gap |
| Long text | A 60-letter name, 160-letter bio and 60-letter link name wrap at 320px |
| A part held (SAFE) | That part is left out, as if hidden; visitors see no message |
| Suspended | An empty Polaroid, **"This page is paused"**, **"If it's yours, sign in to see why."**, **"Sign in"**. Answers 403 and `noindex` |
| Unknown handle, or deleted | S25 |
| Old handle | Goes to the new one, keeping the post part |
| Database down | The error screen |
| Offline | The browser's own page; Outro adds none |

#### S3. Sign up, `/signup`
Purpose: start an account. In order: heading **"Make your page"** · if a handle came along: **"outro.link/{handle} is next."** · field **"Your email"** · button **"Email me a link"** · "or" · **"Continue with GitHub"** · **"By continuing you agree to the terms. Here's our privacy page."** (links to S22 and S23) · **"Have a page already? Sign in"**.

States: bad address **"That doesn't look like an email address."** · sending **"Sending"** · too many tries **"Too many tries. Wait an hour, then try again."** · mail down **"We couldn't send the email. Try again in a minute."** · closed (`PORCH_OPEN` off) heading **"Outro isn't open yet"**, line **"Only its owner can sign in for now."**, no form · already signed in goes to S8.

#### S4. Sign in, `/login`
The same form with heading **"Sign in"**, no terms line, and **"New here? Make a page"**.

States (added to S3's): GitHub declined or failed **"Sign-in didn't finish. Try again."** · GitHub account whose email already has a Outro account **"That email already has a Outro account. Sign in with an email link instead."** · link used or old **"That link has expired. Ask for a new one."** · an email with no account gets the same "Check your email", and the link starts a new account (S7).

#### S5. Check your email, `/login/sent`
Heading **"Check your email"** · **"We sent a link to {email}. It works for one hour."** · **"Send it again"** (after 60 seconds; before: "Send it again in {n}s") · **"Use a different email"**.
States: sent again **"Sent again."** · opened directly with no address: goes to S4.

#### S6. Finish signing in, `/login/confirm`
Where the email's link lands. One button, so a mail scanner that opens the link can't use it up. Heading **"Sign in to Outro"** · **"as {email}"** · button **"Sign in"**.
States: expired, used or altered link: heading **"That link has expired"**, **"Ask for a new one."**, button **"Email me a new link"**.

#### S7. Claim a handle, `/welcome`
Who: signed in, no page yet (every other admin path comes here). In order: heading **"Pick your name"** · **"This is the address you'll put in your bios. You can change it later, and the old one keeps working."** · field with `outro.link/` in front · the live answer · **"What should we call you?"** (the page's name, prefilled from GitHub or empty) · button **"Make my page"** · **"Sign out"**.

| Answer | Words |
|---|---|
| Free | **"{handle} is free"** |
| Taken, reserved, or once used by someone else | **"{handle} is taken. Try {handle}-1 or add a word."** The same words for all three, so nobody learns who had it |
| Held (a well-known name) | **"{handle} is held for its owner. If that's you, write to {support address}."** |
| Too short or long | **"Use 3 to 30 characters."** |
| Wrong characters | **"Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number."** |
| Lost the race on submit | **"Someone just took {handle}. Try another."** |

GitHub gave no confirmed email: an extra field first, **"Your email"**, **"We use it to warn you before anything happens to your page."**; the page is made after the link in that email (E2, with S5 as the waiting screen) is used.
That link opens S6's screen with its own words: heading **"Confirm your email"** · **"{email}, for outro.link/{handle}"** · button **"Confirm"**. It works only for the account that asked, signed in there; anywhere else there is no button: **"Open this link in the browser where you signed in with GitHub."** · **"Didn't ask for this? Close this page."**

#### S8. Page (the editor), `/admin`
Purpose: change the page and see it at once. In order: title **"Page"** and the saving word · the address `outro.link/{handle}` with **"Copy"** and **"Open"** ·
the profile row (the photo as framed, name, bio, **"Edit"** → S10) · **"Add a link"** (ink pill) and **"Add heading"** (paper pill) · the links and headings as rows (a heading row: handle, its words in small capitals, switch) · on a phone, a floating **"Preview"** pill above the navigation. From 1100px the live preview sits on the right, in a phone-width frame of paper.

A link row, left to right: drag handle · platform mark · name and address · on/off switch · the row opens S9. Pressing the handle without dragging shows **"Move up"** and **"Move down"** (EDIT-2). Under the name, when it applies: **"Hidden"**, **"Shows {Fri 3 Jan, 9:00 am}"**, **"Ended {4 Jan}"**, **"Held. See why"**, **"Looks broken: {reason}"**.

| State | What it shows |
|---|---|
| Empty | Three next steps, each gone once done: **"Add a photo"** (→ S10), **"Add your first link"** (→ S9), **"Pick a look"** (→ S31, once R2.16 ships); no progress bar, no plan. Under them **"Paste any address: a channel, a shop, a song."**; from R4 also **"Coming from Linktree? Bring your links"** (→ S32) |
| Limit (100 links) | "Add a link" is off, with **"That's 100 links, the most a page can have. Delete one to add another."** |
| Deleted a link | Toast for 6 s: **"{name} deleted"**, **"Undo"** |
| Every link hidden | **"All your links are hidden, so visitors see only your photo and bio."** |
| Preview open (phone) | The page fills the screen with **"Close"**; links in it don't open and nothing is counted |

#### S9. A link, a sheet over S8 (`/admin?link={id}`, or `new`)
A bottom sheet on a phone, a panel in the column on wider screens. In order: heading **"New link"** or the link's name · **"Address"** · **"Name"** (prefilled from the platform only while it is empty; changing the address never renames a link) · **"Small line under it"** (optional, prefilled with the @handle when the address has one) · **"Colour"** (R2: **"Same as my other links"** or one of S31's colours) · **"Show on my page"** switch · schedule (R4): **"Show from"**, **"Hide after"**, line **"Times are in {New York} time."** · **"Done"** · **"Delete link"**.

| State | Words |
|---|---|
| No address yet | **"Paste an address first."** |
| Not an address | **"That isn't a web address. It should look like example.com/page."** |
| Kind not allowed (`javascript:`, `data:`, `file:` …) | **"Outro links can open a website, an email address or a phone number. This one does something else."** |
| Private address (localhost, 192.168…) | **"Only you can open that address. Use a public one."** |
| Has a password in it | **"Take the username and password out of that address first."** |
| Flagged as dangerous | **"Google lists that address as dangerous, so Outro can't link to it. Think it's a mistake? Tell us."** (→ S18's form) |
| Held | Banner in the sheet: **"We turned this link off on {date}: {reason}. Change the address or appeal."** |
| Looks broken (R4) | **"This link looked broken on {Mon 6 Jan}: {page not found}. Check it, or say it's fine."** with **"It's fine"** |
| End before start (R4) | **"It ends before it starts. Pick a later end."** |
| Nothing typed and closed | No link is made |

#### S10. Profile, a sheet over S8 (`/admin?profile`)
Heading **"Your photo, name and bio"** · the photo, framed as S31 says, with **"Change photo"** (a new photo opens a crop step shaped like the frame: drag to place, pinch or slide to size, **"Use photo"**; the banner gets the same, wide) / **"Remove"** · **"Describe the photo"** (help: "Read aloud to people who can't see it.") · **"Name"** (60) · **"Bio"** (160, in the last 20, **"{n} letters left"**) · switch **"Show 'About me' by the photo"** · **"Time zone"** · **"Done"**.

States: uploading (the photo at 60% until saved) · small **"This photo is small and may look blurry. Use it anyway, or pick a bigger one."** (under 400px wide, or 1200px for a banner) · too big **"That photo is over 10 MB. Pick a smaller one."** · not a photo **"Use a JPEG, PNG, WebP or HEIC photo."** · can't read it **"We couldn't open that photo. Try another."** · no name **"Your page needs a name."** · no photo: **"Add a photo"** · removed: toast **"Photo removed"**, **"Undo"**.

#### S11. Share, `/admin/share`
In order: the address, large, **"Copy"** · the QR code on white, **"Show full screen"** (→ S12), **"Download PNG"**, **"Download SVG"**; line **"Works even if you change your name on Outro."** · **"Share"** (the phone's own share sheet, beside "Copy") · **"Put it in your bio"**: three short steps each for Instagram, TikTok and YouTube, with TikTok's note **"TikTok shows the Website field only on some accounts."** · **"A link for each post"** (S29).
States: copied **"Copied"** · suspended: the code stays, the banner explains.

#### S12. In person, `/{handle}/qr` signed in as the page's owner (`/admin/share/qr` and `/qr` go here)
For showing a phone in person (#13). The code large on white, the name, the address, **"Close"**. On an iPhone, one line under the address: **"On iPhone? Hold the top of your phone to theirs."** Because the screen sits at the QR code's own address, iOS's "Bringing devices together" AirDrops that address, and the other phone opens the page as a scan does. Anyone else at this address gets S2, counted as **"In person"**. Fits 320×568 without scrolling; dark mode keeps the white ground.

#### S13. Stats, `/admin/stats`
Today's screen, for each account. In order: range toggle **"7 days" "30 days" "12 months"** · Views, Clicks, Click rate · Views by day · Links · Devices · **"Where they came from"**. All of it for every page, from R3; nothing is behind a plan until pricing (R6) is decided.
Every page opens with **"Posts"**, right under the totals, since it answers the question S1 asks: **"{Post} sent the most people: {486} of {1,684}."**, the five best as bars, and **"Make a link for your next one"** (→ S29). A post counted through its own link draws a solid bar; one matched by the time it was posted draws a striped bar, with the legend **"Exact link"** / **"Guessed from timing"** and the reason under its name (**"Posted 6:10 pm, so we matched by time"**), so colour and pattern are never the only cue. One card, **"Outro noticed"**, gives a single plain observation from the numbers and one action (**"Make a link"**), never an upsell. From 1100px the screen is a grid of cards: totals with views by day, taps, where they came from, posts, the observation, and **"This week"**, a timeline of posts and peaks.

| State | What it shows |
|---|---|
| No views yet | Zeros, and **"No visits yet. Put outro.link/{handle} in a bio and they'll show here."** |
| 12 months | Twelve bars, headed **"Views by month"**; 365 don't fit a phone |
| No post links | S29's empty words and **"Make link"** (→ S29) |
| Deleted links with clicks | One row, **"Deleted links"** |
| Suspended | Past numbers stay |

#### S29. Links for posts, on S11
**"A link for each post"** / **"Put a different one in each video or post and see which sent people."** · **"What's it for?"** (name, 60) · **"Make link"** · rows: name, `outro.link/{handle}/{post}`, visits, **"Copy"**, **"Delete"**. Below, **"I just posted"**: the app (Instagram, TikTok, YouTube, Other), the time (now, or changed), **"Save"**: a post with no link of its own, kept so visits through your bio can be matched to it (POST-4). Making a post link counts as posting it at that moment, unless the time is changed. Two hours after an Instagram or TikTok post saved this way, S8 and S29 show one card: **"Swap your bio link for {post}?"** · **"Make a link"** · **"Not this time"**.

| State | Words |
|---|---|
| Empty | **"No post links yet. Make one for your next video."** |
| Limit (500) | **"That's 500 post links, the most a page can have. Delete one to add another."** |
| No name typed | **"Give it a name, like the video's title."** |
| Deleted | Toast **"Deleted. The link still opens your page."**, **"Undo"** |

#### S14. Settings, `/admin/settings`
Rows, each opening its screen: **"Name on Outro"** outro.link/{handle} (→ S15) · **"Email"** {email} (→ S16) · **"Plan"** Free, or "$29 a year, renews 21 Dec 2027" (R6) · **"Own domain"** (R6) · **"Email sign-ups"** (R5) · **"Download everything"** · **"Help"** (opens an email to Outro's support address, line **"A person reads every message and answers within 2 working days."**) · **"Sign out"** · **"Delete my page"** (→ S17).

Download everything: a tap starts `porch-{handle}-{date}.zip`; line **"Your page as a web page you can host anywhere, your links, your stats and your email sign-ups."** States: making it **"Getting it ready"** · failed **"The download didn't finish. Try again."**

#### S15. Change your name on Outro, `/admin/settings/handle`
Heading **"Change your name on Outro"** · the field and S7's answers · **"outro.link/{old} will keep sending people to your page. Your QR code and post links keep working."** · **"Change it"**.
States: too soon **"You can change it again on {date}."** (once every 7 days) · 5 old names kept **"You've changed names 5 times, the most Outro keeps. Write to {support address}."** · taking back your own old name works · done **"Your page is now outro.link/{new}."**

#### S16. Change your email, `/admin/settings/email`
**"Email"** · **"New email"** · **"Send a link to it"**. Then **"Open the link we sent to {new}. Until then we'll keep using {old}."**, **"Send it again"**, **"Never mind"**.
States: the same address **"That's already your email."** · an address with another account: the same "Open the link we sent" words, and the email sent there says someone tried (MAIL) · done **"Your email is now {new}. Other devices have been signed out."**

#### S17. Delete, `/admin/settings/delete`
Heading **"Delete your page"** · **"This deletes outro.link/{handle}, your links, stats and email sign-ups, right away. It can't be undone."** · with a plan: **"Your plan ends now, and you won't be charged again."** · **"Download everything first"** · **"Type {handle} to delete it"** · **"Delete my page"**.
States: name doesn't match (button off) · failed **"We couldn't finish. Your page is off, and we'll keep trying to delete the rest. We'll email you when it's done."** · done: S1 with **"Your page is deleted."**

#### S18. What happened to my page, `/admin/notice`
Who: an account with a held part, a warning or a suspension. In order: heading by kind · what · why (the rule, in words, linked to S22) · how it was found (**"A visitor reported it."**, **"An automatic check found it."** or **"We found it."**) · what to do · the appeal.

| Kind | Heading and words |
|---|---|
| Held | **"We turned off one part of your page"** / **"{Link name} is off since {date} because {reason}. The rest of your page is up."** / **"Change it"**. If our automatic check held it, a clean new address turns it back on at once. If a person did, **"I've fixed it"** → **"Thanks. We'll look, then turn it back on."** |
| Warning | **"Fix this by {date}"** / **"{What} breaks our rule on {rule}. If it isn't fixed by {date}, your page will be paused."** / **"I've fixed it"** → **"Thanks. We'll look, and your page stays up while we do."** |
| Suspended | **"Your page is paused"** / **"Since {date}, because {reason}. We warned you on {date}."** / **"You can still download everything, cancel your plan or delete your account."** / with a plan: **"Your plan won't renew while your page is paused."** |
| Nothing written in the appeal | **"Tell us why first."** |
| Address refused (from S9) | **"Tell us why {address} is safe"** / the appeal form below / **"We'll check it by hand. Until then it can't go on your page."** |
| Nothing | **"Nothing's wrong with your page."** |

Appeal: **"Think we got it wrong?"** · **"Tell us why"** (1,000) · **"Send appeal"** · **"A person reads it and answers within 5 working days."** States: sent **"Sent {date}. We'll email you the answer."** · answered: the answer and its date, and **"You can also take this to a court, or, in the EU, a dispute body."** (lawyer) · one open appeal at a time.

#### S19. Report a page, `/report?page={handle}`
Who: anyone, no account. Heading **"Report a page"** · **"Which page?"** (prefilled) · **"What's wrong?"**: **"It's a scam or steals passwords" · "It pretends to be someone else" · "It's sexual or harmful content involving a child" · "It uses my work without permission" · "Something else against the law" · "It breaks Outro's rules another way"** · **"Tell us more"** (required for all but the first; 2,000) · **"Your email"** (optional: "Only if you want an answer.") · **"Send report"**.
States: no reason picked **"Pick what's wrong."** · nothing more said **"Tell us a little more."** · done **"Thanks. A person will look at it."** · unknown page **"We can't find that page. Check the name."** · too many **"Too many reports from here today. Write to {support address}."** · copyright chosen: also **"For a formal copyright notice, follow the steps in our terms."** (link to S22)

#### S20. Desk, `/ops`
Who: the operator only (R1's owner account); anyone else gets the 404. Purpose: work through what needs a person. Lists, oldest first: **"Reports"** · **"Questions"** · **"Fixes to check"** · **"Appeals"** · **"Couldn't email"** · **"Stuck jobs"**. A row: handle, what, when; opens S21. State: nothing waiting **"Nothing needs you."**

#### S21. One page at the desk, `/ops/{handle}`
The page's links, photo, name and bio; its reports; its history. Actions: **"Hold this part"** · **"Warn"** · **"Pause page"** (only after a warning's date has passed, OPS-2) · **"Lift"** · **"Answer appeal"** · **"Give the paid plan until {date}"** · **"Give a held name"**. Each asks for a reason from the list and a note in words, and shows the email it will send before it sends it.
States: no such handle **"No page has that name."** · action failed **"Nothing was changed. Try again."**

#### S22. Terms and rules, `/terms` · S23. Privacy, `/privacy`
Plain text pages in the page column, each with **"Last changed {date}"**. Terms hold the rules (each with an anchor the notices link to), the closing promise, copyright notices, refunds. The words are drafted in the story and read by a lawyer before opening (LAW).

#### S24. Error · S25. Not found
Error: as in §1. Not found: today's screen, with **"No page here"**, **"Check the spelling, or make this one yours."**, **"Claim {handle}"** when the name is free (never for a deleted or held one), else **"Go to Outro"**.

#### S31. Look, `/admin/look`
Heading **"Look"** and two parts, **"Profile"** and **"Links"**, the preview above them as on S8. Every pick shows on your page at once; **"Saved"**. Above the parts, **"Start from a look"**: six small pages drawn with your own photo and name (Paper, Lilac, Sage, Sky, Blush, Night), each setting the photo frame, background and link style in one tap; the parts below then fine-tune it. Under the parts, line **"Every look here is free, and stays free."** Text on every background and link fill takes ink or white, whichever reads better. Settings are drawn on the grey ground in white cards, one card per setting. A setting with styles to pick (photo frame, banner, shape, fill) is a row of small drawn tiles, each a picture of the result with its name under it; a colour is a row of round swatches; an on/off setting is a switch. A row holds as many tiles as the table gives it and scrolls sideways once they pass the screen's width, the next one peeking in (LOOK-7).
- **Profile:** **"Photo"**: tiles **"Circle"**, **"Soft circle"** (a blurred rim), **"Polaroid"** (circle first) · **"Background"**: Paper ("Light by day, dark by night."), Lilac, Sage, Sky, Blush, Night, **"From my photo"** (your photo, blurred and darkened behind everything; its text takes white or ink by the photo's brightness; greyed out with **"Add a photo first"** while there is none) · **"Banner"**: tiles **"None"**, **"Colour"** (the background's darker shade), **"Photo"** (uploaded as S10's is). A banner runs behind the top four fifths of the photo, so only its lower edge sits on the background, never half of it.
- **Links:** **"Shape"**: **"Pill"**, **"Rounded"**, **"Square"** · **"Fill"**: **"Solid"**, **"Outline"**, **"Hard shadow"** · **"Colour"**: six · **"App icon on each link"**: a switch, on at first · **"Accounts as icons"**: a switch (off at first; on, links to Instagram, TikTok, YouTube, X, Threads, Facebook, Snapchat, Pinterest, Twitch, Spotify and email become a row of marks under the bio) · line **"This styles every link. To make one stand out, open it on your Page and give it its own colour."**

States: failed: the old pick returns with "That didn't save. Try again." · suspended: can't change · no photo: the preview uses the empty slot.

### Release 4

#### S32. Bring your links, `/admin/import`
1. Heading **"Bring your links from Linktree"** · **"Your Linktree address"** · **"Next"**.
2. **"Linktree doesn't let other sites read its pages, so you do the copying. It takes a minute."** · **"1. Open linktr.ee/{name}"** (a link) · **"2. Select the whole page and copy it."** · **"3. Paste it here."** (a large box) · **"On a phone, it can be easier to paste one address per line."**
3. **"We found {8} links"**: rows with a tick, name, address · **"These are my links, or I'm allowed to use them."** (tick) · **"Add {8} links"**.

States: not a Linktree address **"That isn't a Linktree address. It looks like linktr.ee/yourname. You can also paste your links below."** (the box opens) · nothing found **"We didn't find any links in that. Try copying the whole page, or paste one address per line."** · some refused **"Left out {2}: they aren't web, email or phone links."** (one: **"Left out 1: it isn't a web, email or phone link."**) · flagged **"Left out {1}: Google lists it as dangerous."** · already there **"Already on your page"** (unticked) · over the limit **"Your page has room for {12}. Pick which."** · done: S8, **"Added {8} links. They're at the bottom of your page."**

### Release 5

#### S33. Video, a sheet over S8 (`/admin?video`)
S8 gains **"Add a video"** under "Add a link"; once there is one, a row above the links instead (mark, title, address, switch, no handle, since the video is always first). **"YouTube address"** (help: "A video, or your channel's address to always show your newest.") · **"Title"** (prefilled **"Watch"**) · **"Show on my page"** · **"Done"** · **"Remove"**.
States: not YouTube **"Outro can show YouTube videos. For anything else, add a link."** · an @name address **"We need your channel's long address. In YouTube, open Settings, then Advanced settings, and copy your Channel ID."**

On S2, before a tap: a 16:9 paper card with the title, a play mark and **"Plays from YouTube, which may set cookies."** After a tap: YouTube's own player in the same box. States: script off, a plain link to the video · video gone or not embeddable: YouTube's own message.

#### S34. Email sign-ups, `/admin/signups`
Switch **"Collect email addresses on my page"** · **"What are people signing up for?"** (100, prefilled "News from {name}") · preview of the form · **"{124} people"** · **"Download CSV"** · the latest 50: email, date, **"Remove"** (toast **"{email} removed"**, **"Undo"**) · line **"You're responsible for what you send them. Include your postal address and a way to leave; the CSV has a leave link for each person."**
States: empty **"Nobody yet. People confirm by email before they show here."** · limit (5,000) **"That's 5,000 people, the most Outro keeps. Download them, then remove some."** and the form leaves the page · suspended: download works, collecting is off.

On S2, the form: the text · **"Your email"** · **"Sign up"** · **"{Name} will get your address and can email you. You can leave any time."** with a link to S23. States: sent **"Check your email to finish."** (always the same words) · bad address, as S3 · too many or the day's emails used up **"Sign-ups are busy. Try again tomorrow."** · offline **"That didn't send. Try again."**

#### S35. Confirm a sign-up, `/signups/confirm` · S36. Leave, `/signups/leave`
Confirm: **"Get emails from {name}?"** · {the text} · **"Yes, sign me up"**; done **"You're on the list."** with a link to the page; expired **"That link has expired. Sign up again on the page."**
Leave: **"Stop emails from {name}?"** · **"Leave the list"**; done **"You're off the list. If {name} already downloaded it, they have been told to remove you."**; already off: the same done words.

### Pricing, last (R6)

The owner, 2026-12-28: pricing and payment come at the very end. These screens are kept as written for then.

#### S26. Plan, `/admin/plan`
On the free plan: heading **"$29 a year"** · **"Your own domain"**, **"No Outro logo"**, **"Which app sent people, for the last 12 months"** · **"Everything you have now stays free."** · the terms, right above the button: **"$29 today, then $29 on {21 December} each year until you cancel. We'll email you 30 days and 7 days before. Cancel any time in one tap. Changed your mind? Your money back within 14 days."** · button **"Pay $29"** (→ Stripe's page).

| State | Words |
|---|---|
| Paid | **"You're on the $29 plan"** / **"Renews {21 December 2027} for $29."** / **"Cancel plan"** / **"Receipts and card"** (→ Stripe) / within 14 days of a charge: **"Withdraw and get $29 back"** (→ S28) |
| Cancelled | **"Your plan ends {date}. You won't be charged again."** / **"Keep my plan"** |
| Payment failed | **"We couldn't take your $29"** / **"Your bank said no on {date}. We'll try again. Everything stays on until {date}."** / **"Update card"** / **"Cancel plan"** |
| Disputed | **"Your bank is looking at a payment"** / **"Your plan won't renew. It stays on until {date}, unless the bank returns the money first."** |
| Given by us | **"You have the paid plan until {date}."** / **"It won't renew and you won't be charged."** |
| Plan ended | The free screen, with **"Your plan ended on {date}. Your page, links and stats are all still here."** |
| Suspended | No "Pay $29"; cancel and withdraw still work |
| Stripe down | **"We couldn't reach our payment company. You haven't been charged. Try again in a minute."** When cancelling: **"We couldn't reach our payment company. Your plan isn't cancelled yet. Try again in a minute."** |

#### S27. Back from paying, `/admin/plan/done`
**"Payment received"** / **"Turning on your plan"**, then S26, its heading now **"You're on the $29 plan. Connect your domain?"** (→ S30).
States: after 30 s **"This is taking longer than usual. You've paid once; don't pay again. We'll email you when it's on."** · left without paying: S26 with **"You weren't charged."**

#### S28. Withdraw, `/admin/plan/withdraw`
Heading **"Get your $29 back"** · name, email, plan, the date paid · **"Your plan ends now and $29 goes back to the card you used. Your page stays up on the free plan."** · **"Confirm withdrawal"** · **"Keep my plan"**.
States: done **"Done. Your $29 is on its way; banks take 5 to 10 days."** · more than 14 days: **"It's been more than 14 days. You can still cancel, and your plan runs until {date}."** · refund failed **"The refund didn't go through. Nothing has changed; we've been told and will email you."**

#### S30. Own domain, `/admin/domain`

| State | Words |
|---|---|
| Free | **"Use your own domain"** / **"Part of the $29 plan. You bring a domain you've bought; we connect it."** / **"See the plan"** |
| None yet | Heading **"Own domain"** (also while making it secure and disconnecting) · field **"Your domain"**, **"like example.com or links.example.com"**, **"Connect"** |
| Waiting | **"Add these at the company you bought {domain} from"**: a table of Type, Name, Value, each with **"Copy"** · **"Check now"** · **"This can take up to 48 hours. We'll email you when it works."** Each record says **"Found"** or **"Not found yet"** |
| Making it secure | **"Found it. Making {domain} secure; a few minutes."** |
| Working | **"{domain} is your page"** / **"outro.link/{handle} works too, always."** / **"Disconnect"** |
| Problem | **"{domain} stopped pointing to Outro on {date}."** / the missing record / **"We'll disconnect it on {date}. Your page is safe at outro.link/{handle}."** |
| Plan ended | **"{domain} now sends people to outro.link/{handle}."** / **"See the plan"** |
| Disconnecting | **"First delete these records where you bought {domain}, so nobody else can use them."** / the records / **"Disconnect"** |
| Not a domain | **"That isn't a domain. It should look like example.com."** |
| Already used on Outro | **"{domain} is on another Outro page. If it's yours, add the record below and we'll move it."** and the TXT record |
| Outro's own or a shared one | **"You can only connect a domain you own."** |

### Emails

From **"Outro"**. Plain words, text and simple HTML, no pictures that report back, no counted links. Dates in the page's time zone. Every one ends **"Outro · {postal address} · {support address}"**.

| ID | To, when | Subject | Body |
|---|---|---|---|
| E1 | Anyone, asks to sign in | Sign in to Outro | "Open this to sign in: {link}. It works for one hour, once. Didn't ask? Ignore this; nobody gets in without it." |
| E2 | New address, changing email | Confirm your new email for Outro | "Open this to use {new} for outro.link/{handle}: {link}. Didn't ask? Ignore this." If the address already has an account: "Someone tried to use this address for another Outro page. Nothing changed." |
| E3 | Old address, email changed | Your Outro email changed | "outro.link/{handle} now uses {new, partly hidden}. Wasn't you? Write to {support address} now." |
| E4 | Creator, a part is held | We turned off one part of your page | "{What} on outro.link/{handle} is off because {reason}. {How found}. The rest of your page is up. Fix it or appeal: {link}" |
| E5 | Creator, warned | Fix this by {date} to keep your page up | "{What} breaks our rule on {rule}: {note}. Fix it by {date}, {time}, then tell us here: {link}. If it isn't fixed, your page will be paused. Think we're wrong? Appeal at the same link." |
| E6 | Creator, suspended or lifted | Your page is paused / Your page is back | "Since {date}, because {reason}. We warned you on {date}. You can still download everything and appeal: {link}. {Your plan won't renew while it's paused.}" / "outro.link/{handle} is up again. {Your plan's renewal is still off; turn it on here if you want it: {link}}" |
| E7 | Creator, appeal answered | Our answer to your appeal | "{Answer}. {What happens now}." |
| E8 | Creator, 30 and 7 days before renewal | Your Outro plan renews on {date} for $29 | "On {date} we'll charge $29 to your card ending {1234} for another year of the Outro plan (own domain, no logo, full stats). It renews every year. Don't want it? Cancel in one tap: {link}. Your page stays up either way." |
| E9 | Creator, plan started or renewed | You're on the $29 plan | "You paid $29 on {date}. It renews on {date} for $29, every year until you cancel. Cancel here: {link}. Changed your mind? Get your money back until {date}: {link}." |
| E10 | Creator, cancelled | Your plan is cancelled | "You won't be charged again. The plan runs until {date}. After that your page stays up on the free plan, and {domain} will send people to it." |
| E11 | Creator, payment failed (day 0, 7 and 18) | We couldn't take your $29 | "Your bank said no on {date}. Update your card: {link}. Everything stays on until {date}. After that you're on the free plan; your page stays up." |
| E12 | Creator, plan ended (or a given plan ends in 30 days) | Your plan has ended / Your plan ends on {date} | "You're on the free plan. Your page, links and stats are all here. {domain} now sends people to outro.link/{handle}." |
| E13 | Creator, withdrew | Your $29 is on its way back | "You withdrew on {date}, {time}. We've sent $29 back to your card; banks take 5 to 10 days. Your page stays up on the free plan." |
| E14 | Creator, links newly broken, at most weekly | {2} links on your page look broken | "{Name}: {page not found}. {Name}: {the site is gone}. They're still on your page. Check them: {link}" |
| E15 | Creator, domain working, in trouble, disconnected | {domain} is your page / {domain} stopped working / {domain} is disconnected | Working: "It took {time}. outro.link/{handle} works too." Trouble: "{Record} is missing. Put it back by {date} or we'll disconnect it: {link}." Disconnected: "It no longer points to Outro. Your page is at outro.link/{handle}. If you still own it, delete any records that point to Outro." |
| E16 | A visitor signing up | Confirm: emails from outro.link/{handle} | "Someone typed this address on outro.link/{handle}. To get their emails, open: {link}. It wasn't you? Do nothing. To never hear about this page: {leave link}." |
| E17 | Creator, deleted | Your Outro page is deleted | "outro.link/{handle}, your links, stats and sign-ups are gone. {You won't be charged again.} Copies in our backups are gone within {7} days." |
| E18 | Reporter who left an email | We got your report / What we did | "Thanks for reporting outro.link/{handle}. A person will look." / "{We turned off that part. / We paused the page. / We didn't find anything against our rules.} Not happy? Reply to this email." |
| E19 | Operator, new report, appeal or stuck job | Outro desk: {what} | "{Handle}: {what}. {link}" |

## 3. The requirements

Each line passes or fails on its check. **Proof:** *unit* (`npm test`, on a throwaway Postgres), *e2e* (Playwright on the built app with the local
stand-ins), *shot* (a screenshot graded against the approved mock), *owner* (a person on the live thing). "S8" and "E8" point to §2; a check that
says "the words of S8" compares them exactly. Every e2e runs in the six projects unless it says "one project".

### SYS: rules for every screen

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| SYS-1 | No account can read, count or change another's rows, through any function | The isolation test covers every new `src/db/` export and every new table with a `profile_id`; an uncovered export fails it by name | unit |
| SYS-2 | The page being changed comes from the session, never from the request | For every admin action and route, B's session sent A's ids changes nothing of A's and answers 404 | e2e, one project |
| SYS-3 | Every admin screen has the states in §1's table | Each admin route is opened signed out, offline (one change, then back online: it saves once) and with the database down; the words match | e2e, one project |
| SYS-4 | Every screen works at 320, 390, 768 and 1440 px, light and dark, by keyboard and VoiceOver names, and scores 95 or more in Lighthouse (SEO on public pages) | No sideways scroll, axe clean, every new route in `tools/lighthouse.mjs`; touch targets are at least 44px | e2e, CI, shot |
| SYS-5 | Admin, sign-in and desk pages can't be framed, cached or indexed; every page has a content policy that allows only Outro and, after a tap, youtube-nocookie.com | Headers read on every route: `frame-ancestors 'none'`, `no-store`, `noindex`; an injected inline script doesn't run | e2e, one project |
| SYS-6 | Forms that anyone can send are limited: 5 sign-in emails per address and 20 per network an hour, 5 reports per network a day | The next one gets the screen's "too many" words and does nothing; the network is kept only as a salted hash, gone within a day | unit, e2e |
| SYS-7 | One daily job runs every timed task; running it twice, or missing a day, does no harm | Run twice at one fixed time: the second changes nothing and sends nothing; run after a 3-day gap: everything due happens once; one failing task doesn't stop the others and shows on S20 | unit |
| SYS-8 | Old data goes: visits after 13 months, unconfirmed sign-ups after 7 days, deleted links, used tokens, closed reports after 12 months | Rows a day past each limit are gone after the job; rows a day inside stay | unit |
| BRAND-1 | The product's name, address and logo come from one file | Every screen, email, page title, share text and QR label takes "Outro", "outro.link" and the mark from `src/lib/brand.ts` (the address from `PORCH_URL`); a test reads the built pages, the emails in the fake inbox and `src/`, and fails on the name or address written anywhere else; changing the name in that one file changes it everywhere in the test run | unit, e2e |
| SYS-9 | A production server refuses to start with any stand-in switched on, or with a key missing | The env check names each one and prints no value | unit |

### ACC: signing up and in

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| ACC-1 | A person signs up or in with an email link | From S3: the email arrives, S6's button signs in, S7 opens; the link works once and for one hour; S5 and S6 show their words | e2e |
| ACC-2 | Opening the emailed link does nothing until the button is pressed | Fetching the link three times leaves it usable | e2e, one project |
| ACC-3 | A person signs up or in with GitHub | The full round trip against the GitHub stand-in lands on S7 (new) or S8 (known); GitHub's tokens are never stored | e2e, one project |
| ACC-4 | Only an email GitHub marks verified is used | With an unverified primary, no user gets that email and S7 asks for one; the real owner of that address, signing in by email, gets their own new account | unit, e2e |
| ACC-5 | A GitHub sign-in never joins an existing account by matching email | S4's "already has a Outro account" words; no `accounts` row | e2e, one project |
| ACC-6 | An account can't have a page without a confirmed email | GitHub with no email: `/admin` leads to S7's email step until the link is used | e2e, one project |
| ACC-7 | S4 never says whether an address has an account | Known and unknown addresses give the same page, status and words | e2e, one project |
| ACC-8 | Sign-up is closed until the owner opens it | `PORCH_OPEN` unset: S3's closed words, an unknown email or GitHub account gets no user row, the owner still gets in | unit, e2e |
| ACC-9 | A person changes their email by confirming the new one | S16's words; the old address works until then; E3 goes to the old one; other sessions end; the link can't be used for another account | e2e, one project |
| ACC-10 | After sign-in a person lands where they were going, only inside `/admin` | `next` to another host, `//host` or `/ops` is ignored | unit |

### HAN: handles

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| HAN-1 | A handle is 3 to 30 of a–z, 0–9, dot, dash, underscore; starts and ends with a letter or number; no two separators together; stored lowercase | A table of good and bad handles, including spaces, accents, Cyrillic look-alikes, full-width letters and emoji, gives S7's words | unit |
| HAN-2 | No handle can be a Outro address | Every top-level route, file in `public/`, and route planned in §2 is reserved; a new one missing from the list fails the test | unit |
| HAN-3 | Well-known names are held | The held list (`src/lib/held.ts`: large brands, platforms, public bodies, "porch", "support", "official") matches with separators removed and 0/o, 1/l/i, 3/e, 5/s swapped; S7's held words | unit |
| HAN-4 | Two people can't get one handle | 20 claims at once: one wins, the rest see "Someone just took" | unit |
| HAN-5 | A handle can change once every 7 days, up to 5 times | S15's words at each limit | unit, e2e |
| HAN-6 | An old handle keeps sending people to the page, with the post part, for as long as the account exists | `/{old}` and `/{old}/{post}` answer 307 to the new one; the post is still counted | e2e, one project |
| HAN-7 | A handle once used is never given to someone else, even after the account is deleted | Claiming a deleted account's current or old handle gives "taken"; only a keyed hash of it is kept | unit |
| HAN-8 | S7 makes the page | The page exists at `/{handle}` with the name, no links, in the Paper look; a second submit makes no second page; one page per account | e2e |

### PAGE: the public page

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| PAGE-1 | Every account's page shows S2's parts in order, from its own rows, with its own title, description and share card | Two accounts' pages differ in every shown field; every S2 state for R2 matches | e2e, shot |
| PAGE-2 | An unknown handle gets S25, and offers it only if it can be claimed | Free, deleted, held and reserved names each checked | e2e |
| PAGE-3 | Visitors get no cookie and no third-party request, on a real browser's user agent | Safari and Chrome agents, on `/{handle}`, the 404 and the paused page: no `Set-Cookie`, no storage, no other host | e2e |
| PAGE-4 | A link renders only if its address passes URL-1, whatever the database holds | A `javascript:` address written straight to the database isn't on the page | e2e, one project |
| PAGE-5 | Links a creator adds carry `rel="noopener nofollow ugc"` | Read from the page | e2e, one project |
| PAGE-6 | A photo is stored without its location or camera data, at 640px, and served by an unguessable name | A photo with GPS goes in; the served file has none, is WebP, under 150 KB; HEIC, PNG, a 10.1 MB file, a renamed text file and a 30,000px image give S10's words | unit, e2e |
| PAGE-7 | Free pages say "Made with Outro"; every page has Report and Privacy | Footer read; each link opens its screen | e2e |

### HOME and LAW

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| HOME-1 | Until `PORCH_OPEN` is on, the owner's page is served at both `/` and `/stanleyzheng` (no redirect), with the canonical URL at `/stanleyzheng`, exactly as R1 left it; after, `/` is S1 and the page stays at `/stanleyzheng`, where the owner's bios point | Both settings checked: `/` answers 200 with the page and a canonical link to `/stanleyzheng` while closed, S1 once open; `/stanleyzheng` works in both | e2e |
| HOME-2 | S1's claim field carries the handle through sign-up to S7 | Typed on S1, still there after the email link | e2e |
| HOME-3 | S1 promises only what is live | Everything S1 names (post links, stats, the QR code, the download) is live when `PORCH_OPEN` turns on; a line for a later release (the import, R4) is absent until it ships | e2e, shot |
| LAW-1 | Terms (S22) hold the rules, how pages are held, warned and paused, refunds, copyright notices, the 90-day closing promise and the data-processing terms; privacy (S23) names each outside company, what it gets, and how long everything is kept | Every rule S18 and S21 can cite has an anchor; every retention time matches the code's constants; every service in local-proof.md is named | unit, owner |
| LAW-5 | Outro says plainly that it doesn't use pages, photos or visits to train AI, and doesn't sell visitor data | S22 and S23 say so in one sentence each, and S1's footer links to it | e2e |
| LAW-2 | A lawyer has read S18, S19, S22, S23 and E4 to E7 before sign-up opens, and the operator has the steps for child-abuse material in writing | The owner says so on the release's issue | owner |
| LAW-3 | A lawyer has read S26, S28 and E8 to E13, and an accountant has answered on sales tax and VAT, before payment opens | The owner says so on the release's issue | owner |
| LAW-4 | A lawyer has read S34 to S36, E16 and the data-processing terms before email sign-ups open | The owner says so on the release's issue | owner |

### EDIT and URL: the editor

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| EDIT-1 | A person adds, changes, hides and deletes a link, and the public page changes on the next load | Each done on a phone and a desktop project; S8 and S9 words match | e2e, shot |
| EDIT-2 | Links reorder by dragging and by keyboard, and only the handle starts a drag | Touch drag, mouse drag and "Move up"/"Move down" each save; a swipe that starts anywhere but the handle scrolls and moves nothing; two tabs reordering at once lose no link | e2e |
| EDIT-3 | A deleted link can be undone for 6 s and keeps its place and clicks | Undo restores both; without undo, S13 shows "Deleted links" | e2e, one project |
| EDIT-4 | Every change says whether it is saved, and none is lost | Failing save: the text stays, "Not saved. Try again" works; leaving with unsaved text asks first | e2e |
| EDIT-5 | The live preview is the real page's own components and follows each keystroke | Preview and public page hold the same text and order; no visit is counted; links in it don't open | e2e, shot |
| EDIT-6 | The profile sheet changes name, bio, photo (cropped to its frame, small ones warned), its description, "About me" and the time zone | Each shows on the public page; limits and errors match S10 | e2e, shot |
| EDIT-7 | Pasting an address names the platform | 12 platforms by host, look-alike hosts (`youtube.com.evil.test`) get the plain mark | unit |
| EDIT-9 | A person adds, renames, hides, moves and deletes a heading between links | S8's **"Add heading"** puts **"New heading"** (40 letters at most) at the top of the list; it moves like a link; S2 shows it between the links in order; a hidden one shows nothing; a heading with nothing under it still shows; headings count toward the 100 | e2e |
| EDIT-8 | A page holds up to 100 links; text limits are S9's and S10's | The 101st is refused on the server too; over-long text is refused, not cut | unit, e2e |
| URL-1 | A link's address is `https`, `http`, `mailto` or `tel`, public, with no username or password | A table with `javascript:`, `JaVa\tscript:`, `data:`, `file:`, `vbscript:`, `intent:`, `//host`, localhost, private and link-local addresses in every notation, `user@host`; bare `example.com` becomes `https://example.com` | unit |

### STAT and SHARE

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| STAT-1 | Each visit and tap counts for the page it happened on | Two pages and a QR code's address: each hit lands on the right one; a tap naming another page's link stores nothing | e2e, unit |
| STAT-2 | Every page shows views, clicks, click rate, views by day, clicks per link and devices, for 7 and 30 days | S13's words and empty state, for an account that isn't the operator's | e2e, shot |
| STAT-3 | Every page also shows which app sent people, where they came from, and 12 months | `?days=365` gives twelve months by month; visits counted since R2 are there | unit, e2e |
| STAT-4 | The source app is named from the browser's own label or the referring site, and only the name is stored | A table of real in-app user agents (Instagram, TikTok, YouTube, Facebook, X, LinkedIn, Snapchat, Pinterest); an unknown one is "Direct"; no user agent, IP or full referrer in any row | unit |
| STAT-5 | A flood of false visits can't take the page or another account's stats down | The hit endpoint refuses bodies over 2 KB and bots, as today; the per-network limit is set in Vercel's firewall | unit, owner |
| SHARE-1 | S11 copies and shares the address, says how to put it in each bio, and offers the QR code as PNG and SVG | Both files decode to `/{handle}/qr` on Outro's address | unit, e2e |
| SHARE-2 | A QR code keeps working after a handle change | The old file's address still reaches the page, and counts | e2e, one project |
| SHARE-3 | S12 shows the code full screen, readable by a phone in light and dark | A decoder reads the screenshots; the owner scans it once | e2e, owner |
| SHARE-5 | Two iPhones held together on S12 hand over the page | S12 is the page's QR address; signed in as the owner it shows the code, anyone else lands on S2 and counts as "In person"; the hand check: two iPhones on iOS 17 or later, S12 open in Safari, held top to top, the other lands on S2 | e2e, owner |
| SHARE-4 | A scan, or phones held together, counts as "In person" | S13 lists it under "Where they came from" (the operator's page in R2, every page from R3) | e2e, one project |
| POST-1 | Anyone makes, copies and deletes a link per post | S29's words; `posts.csv` joins the download; the address part is made from the name, unique on the page, never a reserved name, and can't be edited after | e2e, unit |
| POST-2 | A post link shows the page itself and counts the visit and its taps to that post, with no cookie | S13's "Posts" lists views and clicks per post; the page's canonical address is the plain one | e2e |
| POST-4 | A visit through the bio can be matched to the post before it, and says so | A visit with no post link, from an app (STAT-4) with a post saved in the 48 hours before it, counts to the newest such post as "guessed", drawn striped with **"Posted {time}, so we matched by time"**; with none, it stays "Your bio"; exact and guessed counts are never added into one number without the split; no platform is read (Instagram and TikTok reading waits for their app reviews, a later release) | unit, e2e |
| POST-5 | The swap card shows once per post, two hours after it | Saved at 6:10 pm: no card at 8:09, the card at 8:10 on S8 and S29; "Make a link" opens S29 with the name filled; "Not this time" or a link made hides it for good | e2e |
| POST-3 | A post link never breaks | Deleted or mistyped: it still opens the page | e2e, one project |

### SAFE and OPS: keeping bad pages out without hurting good ones

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| SAFE-1 | Every address is checked against Google Web Risk before it shows | A flagged address gives S9's words and isn't saved; if the check can't be reached the link is saved, shown and re-checked by the daily job | unit, e2e |
| SAFE-2 | Links already on a page are re-checked weekly; one that turns dangerous is held at once | The link leaves the page, E4 goes out, the rest stays up; a clean re-check after the address changes lifts it | unit, e2e |
| SAFE-3 | A hold takes one part off the page (a link, the photo, the name and bio, the video, the email form), never the whole page | A link, the photo, the name and bio, each held: S2 without it, S8 and S18 say why (the video and the form join in R5, VID-1 and SIGN-1) | e2e, shot |
| SAFE-4 | A page is paused only by a person, only after a warning with at least 7 days, and never while "I've fixed it" waits for a look | Pausing without a warning, too early, or with a fix waiting is refused by the server; no code path pauses a page on its own | unit |
| SAFE-5 | Every hold, warning and pause says what, why, how it was found and how to appeal | E4 to E6 and S18 hold all four | unit, e2e |
| SAFE-6 | A person can appeal a hold, a warning, a pause or a refused address, and gets a written answer | S18's words; one open appeal; E7; an accepted appeal lifts it, or lets the address in | e2e |
| SAFE-7 | A paused account can sign in, read stats, download, appeal and delete | Each done while paused; changing the page is refused | e2e |
| SAFE-8 | A paused page shows S2's paused screen at its handle, its old handles and its QR address | All three, on the 403; lifting the pause brings the page back as it was | e2e |
| SAFE-9 | Anyone can report a page without an account | S19's words; E18 if they left an email; the page's owner is never told who reported | e2e, shot |
| OPS-1 | S20 and S21 exist only for the operator | Every other account and a signed-out visitor get the plain 404, for pages and actions | e2e |
| OPS-2 | S21's actions do what they say and are kept as a history with the reason, note and time | Each action, then its row and email | e2e |
| OPS-5 | A person can reach a human, and is answered within the time S14 states | S14's Help opens an email to the support address; the desk lists **"Questions"** with their age, oldest first, and one older than 2 working days is marked | e2e, owner |
| OPS-3 | The operator can give a held name to an account | HAN-3's name lands on that account, and its old one still redirects | e2e, one project |
| OPS-4 | The operator can give the paid plan until a date | Anyone who prepaid at the payment check gets a year this way; it never charges or renews; E12 at 30 days before | unit, e2e |

### DATA: taking it with you, and leaving

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| DATA-1 | "Download everything" gives a zip with `index.html` (the page, working offline with its photo), `links.csv`, `visits.csv`, `profile.json`, the photo and a `README.txt` (later releases add `posts.csv` and `signups.csv`) | Unzipped with the system's own tool; `index.html` opens from disk and matches the public page; row counts match the database; nothing of B's is in A's | unit, e2e, shot |
| DATA-2 | It works at any time, paused or held included | Downloaded in each state; it includes held text and links, but not a photo held as illegal | e2e, one project |
| DATA-3 | A spreadsheet can't be tricked by it | Cells starting with `=`, `+`, `-`, `@`, tab or return get a leading `'` in every CSV | unit |
| DATA-4 | Deleting an account removes the page at once and every row soon after | S17's words; no row with that `profile_id`, user, session or photo is left; E17 | unit, e2e |
| DATA-5 | Deleting also ends the plan at Stripe and removes the domain at Vercel; if either can't be reached, the page is off and the daily job finishes it | Both stand-ins down, then up: the page is gone at once, nothing is charged, the rows go when both succeed | unit |

### MAIL

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| MAIL-1 | The emails in §2 are sent with those words, once each | Each kind's text compared, as its story adds it; a retried action or job sends no second copy | unit |
| MAIL-2 | No email tracks its reader | No remote image, no rewritten link | unit |
| MAIL-3 | If a creator's address bounces, they are told in the app and the operator sees it | A signed bounce from the stand-in puts the banner **"We can't reach you at {email}. Update it so you don't miss a warning."** on admin and a row on S20; a forged one does nothing | unit, e2e |
| MAIL-4 | Sign-in, warning and payment emails still go out on a busy day | Sign-up confirmations (E16) stop at half of `MAIL_DAILY_CAP`; the others use all of it | unit |

### PLAN: money

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| PLAN-1 | One function decides whether a page is paid, from the subscription's row and the time | A table of every state in S26, at the second before and after each date | unit |
| PLAN-2 | A person pays $29 on Stripe's page and the plan turns on | S26 to S27 through the Stripe stand-in; E9; the terms shown and the time are stored with the Stripe subscription | e2e |
| PLAN-3 | Stripe's messages are trusted only if signed, handled once, in any order | Bad signature, a replay, a duplicate, every ordering of the start and renewal messages, a test-mode message in production: the end state is the same or nothing happens | unit |
| PLAN-4 | Nobody pays twice | Two tabs, back and forward, and paying while already paid give one live subscription; a second payment is refunded | unit, e2e |
| PLAN-5 | A reminder goes 30 and 7 days before every renewal, with date, price and cancel link | E8 at each, once; a day missed still sends the 30-day one between 45 and 15 days before; one that couldn't be delivered is on S20 | unit |
| PLAN-6 | "Cancel plan" cancels in one tap, with no question, offer or survey | One tap on S26: the renewal is off at the Stripe stand-in, S26's cancelled words, "Keep my plan" undoes it, E10. If Stripe can't be reached it says so and nothing claims to be cancelled | e2e |
| PLAN-7 | Within 14 days of any charge, renewals included, a person withdraws and gets all of it back | S28's two steps; the refund at the stand-in; plan ends at once; E13; day 15 gives the late words | unit, e2e |
| PLAN-8 | A failed renewal keeps everything on for 21 days | E11 on days 0, 7 and 18; a card fixed on day 20 carries on; day 21 ends the plan | unit |
| PLAN-9 | A disputed payment turns renewal off and never pauses the page | Opened: S26's words. Lost: the plan ends. Won: it runs to its date | unit |
| PLAN-10 | When a plan ends, for any reason, the page stays up with every link, theme, post link and number kept | Footer logo returns; the download and the QR code still work; own domain sends people to `/{handle}` (307, with the post part); nothing is deleted; paying again brings it all back | e2e |
| PLAN-11 | Paying removes "Made with Outro" | Gone on the next load; Report and Privacy stay | e2e |
| PLAN-12 | Pausing a page turns its renewal off; cancelling and withdrawing still work while paused | The Stripe stand-in shows renewal off; lifting the pause doesn't turn it back on by itself (E6 says how) | e2e |

### DOM: own domain

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| DOM-1 | A paying person connects a domain by adding the records S30 shows | The records come from Vercel's answer plus Outro's own TXT record; each of S30's states | e2e, shot |
| DOM-2 | A domain shows a page only while its DNS holds that page's own TXT record | B typing A's domain gets nothing without B's record; a domain still pointing at Outro after A leaves can't be taken by B | unit |
| DOM-3 | An unproved claim blocks nobody | B claims first without proof; A proves and gets it | unit |
| DOM-4 | The records are checked daily; three days missing disconnects the domain | E15 on day 1 and at the end; back on day 2 carries on; the page never leaves `/{handle}` | unit |
| DOM-5 | An own domain serves only the public page, its post links and what they load | `/admin`, `/login`, `/ops` and `/api/auth` there go to Outro's address; no session cookie is ever set there; an unknown host gets 404; visits there count for the page; a paused page is paused there too | e2e, one project |
| DOM-6 | The own domain is the page's canonical address while it works; `/{handle}` keeps answering | Meta tags read in both states; `www.` goes to the plain domain | e2e, one project |
| DOM-7 | Names that aren't yours to connect are refused | Outro's own domain and its subdomains, `vercel.app`, IP addresses, a bare public suffix (`co.uk`), non-ASCII (stored as punycode and shown both ways) | unit |
| DOM-8 | Disconnecting tells the person to delete the records first, then removes it from Vercel | S30's words; gone at the stand-in; a failed removal is retried by the daily job | e2e, one project |

### LOOK (release 2), TIME, CHK, IMP (release 4)

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| LOOK-1 | A person starts from one of six looks, then styles the profile: circle, soft circle or Polaroid, one of seven backgrounds, no banner, a colour banner or a photo banner; the page changes on the next load | S31's Profile; each choice on S2 with long text, no photo, a banner and the footer | e2e, shot |
| LOOK-2 | A person styles the links: shape, fill, colour and app icons for all, and an own colour for one | S31's Links and S9's colour; each on S2, and one link in its own colour among the rest | e2e, shot |
| LOOK-4 | A look a person has is never taken away or put behind a plan later | S31 says **"Every look here is free, and stays free."**; S22 says the same; a seeded account using every choice keeps its page unchanged across a plan change | e2e |
| LOOK-5 | Accounts as icons turns account links into a row of marks | On: those links leave the list and show in the row in their order, each a 44px target named "{Platform}, {handle}" for VoiceOver; off: they are links again; a link the platform list doesn't know stays a link | e2e, shot |
| LOOK-6 | "From my photo" draws the page over the creator's own photo, blurred | The photo at 640px is blurred and darkened by the server, and served like the photo (PAGE-6); text on it meets LOOK-3 on its brightest part; removing the photo moves the page to Paper | e2e, shot, unit |
| LOOK-7 | A new style or setting is a row in one table, not a new screen | Each setting's choices come from one table (id, name, its tile's drawing, the default); S31 draws whatever the table holds, scrolling a row sideways past the screen's width; a page stores its look as setting → choice id, and a choice that is unknown or retired draws the setting's default, so no page ever breaks; adding a choice to the table in a test shows it on S31 and S2 with no other change | unit, shot |
| LOOK-3 | Every background and link colour is readable | Text at least 4.5:1 and "About me" at least 3:1 on what's behind them, link text on each fill (ink or white, picked by contrast) for all six link colours on all six backgrounds, computed from the tokens in §6 | unit |
| TIME-1 | A link shows from and until the times set, in the page's time zone | The second before and after each edge; the spring hour that doesn't exist moves forward; the autumn hour that happens twice takes the first; a tap on an ended link still open in a tab counts | unit, e2e |
| TIME-2 | S8 and S9 say when a link will show or ended | Their words, in the page's zone | e2e, shot |
| CHK-1 | The server fetches a user's address only through one guarded function | Refused: any port but 80 and 443; private, loopback, link-local (169.254.169.254), carrier, reserved and multicast addresses, v4 and v6, mapped and in odd notations; a public name resolving to one; a name that changes between the check and the connection; the same on each of at most 5 redirects. It sends no cookie, stops at 10 s, reads no body and never shows what came back | unit |
| CHK-2 | No other code can fetch an address a user typed | A scan of `src/` finds `fetch` and `http` only in the listed service files | unit |
| CHK-3 | Visible web links are checked weekly; one is "broken" only when it fails twice, a day apart, with not found, gone, no such site, or no secure connection | A table: 404, 410, no DNS, bad certificate → broken; 401, 403, 429, 5xx, timeouts → no alarm; recovery clears it | unit |
| CHK-4 | A person hears about broken links by one email a week at most, and on S8 | E14; "It's fine" silences that address until it changes; the link is never hidden for them | unit, e2e |
| IMP-1 | Outro never opens a Linktree page itself | In step 1 to 3 no request leaves the server or the browser for linktr.ee; the person follows the link | e2e |
| IMP-2 | A pasted page or list becomes a list of links to pick from | Fixtures: rich text from Safari, Chrome and Firefox, plain lines, 500 links, hostile HTML (nothing runs or loads); Linktree's own footer links are left out | unit, e2e |
| IMP-3 | Imported links obey every rule a typed one does | URL-1, SAFE-1 and EDIT-8 through the import; S32's "left out" words | unit, e2e |
| IMP-4 | Only links come over, after the person says they may use them | No name, bio or photo is read; without the tick nothing is added | e2e, one project |

### VID and SIGN: release 5

| ID | Requirement | Passes when | Proof |
|---|---|---|---|
| VID-1 | A page can show one YouTube video or a channel's newest | Every YouTube address form is read; S33's words for the rest; only an id is stored, never HTML; the video can be held | unit, e2e |
| VID-2 | Nothing loads from YouTube until the visitor taps | No request before; after, only `youtube-nocookie.com`'s player, unaltered, not started for them; the tap counts as a click | e2e, shot |
| SIGN-1 | A visitor signs up and is on the list only after confirming | S2's form, E16, S35; unconfirmed people are never shown or exported; the form can be held | e2e, shot |
| SIGN-2 | The form never says whether an address is already there, and can't be used to pester someone | New, waiting, confirmed and left addresses get the same words; at most one E16 per page a day and three in all per address, and 10 sign-ups per network an hour; E16 holds nothing the page's owner wrote except the handle | unit |
| SIGN-3 | What was agreed is kept: the words shown, when, and when confirmed | In the row and the CSV; no IP address | unit |
| SIGN-4 | S34 turns it on, lists people, removes them and exports them | S34's words; the CSV has email, dates, words agreed and a leave link; it joins the download; DATA-3 holds | e2e, shot |
| SIGN-5 | A person can leave from any email or CSV link, for good | S36; gone from the list; the same address can't be re-added without confirming again | e2e |

## 4. The journeys

Walked against §2 for missing screens and states. Each is one Playwright test in its release's acceptance run, on a phone.

| ID | Journey | Path |
|---|---|---|
| J1 | A visitor taps a link | Bio in an app → S2 → the link (R1's job, now per account) |
| J2 | First visit to a live page | S1 (claim "maya") → S3 → S5 → email E1 → S6 → S7 → S8 empty → S9 (add) → S10 (photo) → preview → S11 (copy) → S2 |
| J3 | The same with GitHub, and with a hidden GitHub email | S3 → GitHub → S7 (or its email step) → S8 |
| J4 | Coming back | S4 → E1 → S6 → S8; link expired → S6 expired → S5 |
| J5 | Meeting someone | S11 → S12 → their phone (a scan, or two iPhones held together) → S2; later S13 "In person" |
| J6 | Changing the name | S14 → S15 → old address still opens S2 |
| J7 | Paying | S13 (free row) → S26 → Stripe → S27 → S26 paid → S30 → records → E15 → own domain opens S2 |
| J8 | Learning which video worked | S11 (S29) → link in a video → S2 → S13 "Posts" |
| J9 | A renewal | E8 at 30 and 7 days → S26 → cancel → E10 → plan ends → E12 → S2 still up, domain sends people there |
| J10 | A renewal they regret | E9 → S26 → S28 → E13 → free |
| J11 | A card that fails | E11 → S26 → Stripe → paid; or 21 days → E12 → free |
| J12 | Coming from Linktree | S8 empty → S32 → S8 with links → S31 (look) |
| J13 | A link dies | Weekly check → E14 → S8 → S9 → fixed, or "It's fine" |
| J14 | A bad link | S9 refuses it; or later held → E4 → S18 → S9 → lifted |
| J15 | A page that breaks the rules | S19 → S20 → S21 (warn) → E5 → S18 "I've fixed it" → S20 → closed; or 7 days → pause → E6 → S2 paused → S18 appeal → S21 → E7 |
| J16 | Collecting emails | S34 on → S2 form → E16 → S35 → S34 list → CSV; the person leaves → S36 |
| J17 | Leaving | S14 (download) → S17 → E17 → S1; the old address shows S25 and can't be claimed |
| J18 | A new email address | S14 → S16 → E2 → S16 done, E3 to the old one → S4 with the new one |
| J19 | Adding a video | S8 → S33 → S2 (tap to play) |
| J20 | Reading before joining | S3 → S22 → S23 → back to S3 with the email still typed |

S24 has no journey of its own: SYS-3 opens it from every admin screen, and R1 already does from the page.

## 5. The law and the terms behind the rules

Checked 2026-12-21 against the sources linked. **"Lawyer"** means Outro's reading needs one before the release opens; nothing here is legal advice.

| Topic | What the source says | What Outro does | Who confirms |
|---|---|---|---|
| **Reading Linktree pages** | **Not allowed.** [Linktree's terms](https://linktr.ee/s/terms/) (in effect 5 July 2026): nobody, "as a user, a Profile Visitor or in any other capacity", may "use scripts, bots, scraping tools or other automated means or processes to access, download, extract, aggregate or otherwise collect content or information from Linktree user profiles". [robots.txt](https://linktr.ee/robots.txt) disallows `/` for unlisted crawlers. [Vercel](https://vercel.com/docs/limits/fair-use-guidelines) also lists scrapers as "never fair use" | The person pastes their Linktree address, opens it and copies the page themselves; Outro reads only the paste (IMP-1). The same terms say people keep the rights in their own content | Lawyer: that a person's own copy and paste is fine. Written permission from Linktree would allow fetching |
| Renewal reminders | [California 17602](https://california.public.law/codes/business_and_professions_code_section_17602)(b): for a term of a year or more, 15 to 45 days before; (h): a yearly reminder naming the product, the price, how often, how to cancel. [New York 527-a](https://www.nysenate.gov/legislation/laws/GBS/527-A): 15 to 45 days before the cancellation deadline | E8 at 30 days covers both; the 7-day one is extra (PLAN-5) | Lawyer, other states and countries included |
| Cancelling | California 17602(d): online, "without engaging any further steps that obstruct or delay". New York: as easy as signing up | PLAN-6 | Lawyer |
| Consent to renew | California 17602(a): clear terms, affirmative consent, proof kept at least 3 years, or a year after the end if longer | The terms sit above the button; the words and time are stored with the Stripe subscription, which outlives the account (PLAN-2) | Lawyer |
| Price changes | California: notice 7 to 30 days before. New York: 5 business days to 30 days before | Not built. A price change needs its own story first | Lawyer, then |
| EU withdrawal | [Directive 2023/2673](https://eur-lex.europa.eu/eli/dir/2023/2673/oj/eng), Article 11a: a function labelled "withdraw from contract here" or unambiguous words, then "confirm withdrawal"; [Directive 2011/83](https://eur-lex.europa.eu/eli/dir/2011/83/oj/eng) gives the 14 days | S28, for everyone, on renewals too (PLAN-7) | Lawyer: the labels, and whether renewals need it |
| Sales tax and VAT | Not researched: it depends on where buyers are. Stripe lists [Tax at 0.5% and Managed Payments at 3.5% a payment](https://stripe.com/pricing) | The price is shown as $29; nothing is added until answered | Accountant, before R3 opens |
| Warnings, reasons, appeals | [EU Digital Services Act](https://eur-lex.europa.eu/eli/reg/2022/2065/oj/eng): Article 16 a way to report; Article 17 a statement of reasons for any hold or suspension, by the date it starts. Section 3 (internal appeals) doesn't apply to micro and small firms | S18, S19, E4 to E7, E18; appeals offered anyway | Lawyer: whether an EU representative is needed |
| Child sexual abuse material | [18 USC 2258A](https://www.law.cornell.edu/uscode/text/18/2258A): a provider that learns of it must report "as soon as reasonably possible" | Hold the part at once; the report itself is made by the operator, by hand | **Lawyer, before sign-up opens:** registration, what to keep, how to handle it |
| Copyright | [17 USC 512](https://www.law.cornell.edu/uscode/text/17/512) protects hosts that name an agent; [registration](https://www.copyright.gov/dmca-directory/faq.html) costs $6 and lasts 3 years | S19 and S22 carry the steps | Owner registers; lawyer reads the terms |
| Email sign-ups | [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) Article 7: be able to show consent; Article 28: a contract between the creator (who decides) and Outro (who stores). [CAN-SPAM](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business): a postal address, a way out, honoured in 10 business days | Double opt-in, the words kept, leave links (SIGN); the creator sends, Outro doesn't | Lawyer: data-processing terms, minimum age |
| No cookies | [ePrivacy Directive](https://eur-lex.europa.eu/eli/dir/2002/58/2009-12-19) Article 5(3) also covers reading information from a device | No cookie, no stored IP or user agent (PAGE-3, STAT-4). The page does read the browser's label, the referring site and whether it has a touch screen | Lawyer: whether that needs consent in the EU |
| Hosting logs | Vercel handles every request, so it sees IP addresses even though Outro stores none | S23 says so | Lawyer |
| Web Risk | Google's free Safe Browsing API [can't be used commercially](https://developers.google.com/safe-browsing/terms). [Web Risk](https://cloud.google.com/web-risk/pricing) can: 100,000 checks a month free, then $0.50 per 1,000. Each check sends Google the link's address, never a visitor's | SAFE-1, SAFE-2; S23 says so | — |
| Vercel plan | Hobby is for ["personal or non-commercial use"](https://vercel.com/legal/terms) and [50 domains a project](https://vercel.com/docs/plans/hobby); Pro has no domain limit | Pro before sign-up opens | Owner |
| YouTube | [Developer policies](https://developers.google.com/youtube/terms/developer-policies): don't alter or cover the player; link to YouTube's terms. [Privacy-enhanced mode](https://support.google.com/youtube/answer/171780) is `youtube-nocookie.com` | VID-2; S23 links YouTube's terms and Google's privacy policy | — |

## 6. Choices made where the decisions were silent

| Choice | Why |
|---|---|
| A **hold** on one part, at once; the 7-day warning before pausing a **page** | The owner decided nobody is paused without warning. A phishing link can't wait 7 days, but the link can go while the page stays |
| Looks, stats, scheduling, video, email sign-ups, import and link checks are free | Pricing is decided last (the owner, 2026-12-28); until then nothing is behind a plan |
| Email **links**, not passwords or codes | No password to leak; Auth.js does it already. S6's button protects links from mail scanners |
| Old handles redirect as long as the account lives; names are never reused | Linktree says only to [update the link wherever you shared it](https://linktr.ee/help/articles/5434119-change-linktree-username). A reused name would inherit someone's old bio links |
| One handle change every 7 days | As Linktree |
| Stats history: 12 months for every page until pricing is decided, visits kept 13 months | Linktree's free plan shows [28 days, Pro 365](https://linktr.ee/help/en/articles/5434178-understanding-your-insights) |
| Visits by app and post are in every download, even on the free plan | "Full download of page and data at any time" is a promise; the paid plan sells the screen, not the data |
| "Report" stays on paid pages | "No Outro logo" is kept; a way to report a page can't be sold away |
| The QR code always holds Outro's address, never the own domain | Printed codes must outlive a lapsed domain |
| Outro checks its own TXT record as well as Vercel's | Vercel asks for one only [when another Vercel account uses the domain](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains), which wouldn't stop one Outro account taking another's |
| "About me" has an off switch | It suits a person, not every shop or band |
| Photos live in Postgres, 640px, under 150 KB | No extra account, and they are in the same backup and isolation test. Move them out if the database passes 5 GB |
| Five themes became S31's choices: three photo frames, seven backgrounds, three banners, and link shape, fill and colour; each a table row (LOOK-7) | The owner, 2026-12-28: basic choices for the profile and the links, the Polaroid not the default |
| Paper follows the visitor's light or dark setting; the other five look the same for everyone | The creator picked that look |

**The backgrounds' tokens** (contrast computed 2026-12-21; the lowest text ratio on any ground is 5.18. Blush added 2026-12-28: its lowest is 4.84, the accent on `--press`. Lilac replaced Cream 2026-12-28, at the owner's word: its lowest is 5.82, the accent on `--press`). Paper and Night use `globals.css`'s two existing sets.

| Token | Lilac | Sage | Sky | Blush |
|---|---|---|---|---|
| `--paper` | #efebf5 | #e6ebe1 | #e3eaf2 | #f4e4e1 |
| `--raised` | #faf8fd | #f7faf4 | #f7fafd | #fff7f5 |
| `--press` | #e3ddee | #d9e0d2 | #d4deea | #ebd6d2 |
| `--track` | #cfc6df | #c6cfbd | #bfccdb | #dcc3be |
| `--ink` | #1d1828 | #18211a | #131c28 | #2b1714 |
| `--soft` | #574e69 | #4c5a4c | #465468 | #6e4f4a |
| `--accent`, `--bar` | #5b3fa8 | #2f6b3f | #1f55c4 | #9e3b2a |
| `--frame` | #fdfcff | #f9fbf6 | #fbfcfe | #fffaf9 |
| `--slot` | #d8d0e6 | #cdd6c6 | #c9d5e3 | #e2c9c4 |
| `--scribble` | #5b3fa8 | #2f6b3f | #1f55c4 | #9e3b2a |
