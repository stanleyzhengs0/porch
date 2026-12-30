// HAN-3: well-known names, kept for their owners, who write to the support address for theirs. Lowercase, without separators.
// Whole names only: "pineapple" is free. A brand that is also a common first name or surname goes in under its longer name (mercedesbenz).
import { brand } from "./brand.ts";

const held = `
  porch support official ${brand.name.toLowerCase()}

  instagram tiktok youtube youtubemusic facebook messenger whatsapp threads twitter snapchat pinterest reddit linkedin tumblr discord telegram
  signal wechat weibo douyin bilibili kuaishou xiaohongshu rednote kakaotalk bluesky mastodon twitch kick vimeo dailymotion rumble bereal clubhouse quora
  medium substack patreon onlyfans fansly kofi buymeacoffee gofundme kickstarter linktree beacons milkshake bandcamp soundcloud spotify applemusic
  deezer tidal audible shazam letterboxd goodreads strava tinder bumble hinge grindr etsy ebay depop vinted poshmark shopify squarespace wix
  wordpress github gitlab stackoverflow figma canva notion slack zoom dropbox roblox minecraft fortnite

  google gmail googlemaps android chrome apple iphone icloud appstore amazon amazonprime aws alexa kindle microsoft windows xbox meta openai chatgpt
  anthropic claude nvidia intel samsung sony playstation nintendo huawei xiaomi lenovo dell ibm oracle salesforce adobe cisco vercel cloudflare netflix
  disney disneyplus hulu hbo hbomax paramount warnerbros universal marvel pixar starwars pokemon lego hasbro mattel barbie
  nike adidas puma reebok newbalance underarmour lululemon converse vans asics gucci prada chanel dior louisvuitton hermes versace burberry balenciaga
  rolex cartier tiffanyandco zara uniqlo shein temu gap levis primark sephora loreal maybelline fentybeauty rarebeauty skims
  cocacola coke pepsi redbull monsterenergy starbucks mcdonalds burgerking kfc subway dominos pizzahut tacobell wendys dunkin chipotle nestle nespresso
  heineken budweiser oreo nutella walmart target costco ikea homedepot bestbuy tesco aldi lidl carrefour alibaba aliexpress
  uber ubereats lyft airbnb booking expedia tripadvisor doordash deliveroo instacart fedex ups dhl usps
  toyota honda ford bmw mercedesbenz audi volkswagen porsche ferrari lamborghini tesla nissan hyundai kia volvo spacex starlink boeing airbus
  emirates ryanair easyjet lufthansa britishairways deltaairlines unitedairlines americanairlines marriott hilton
  visa mastercard americanexpress amex paypal venmo cashapp stripe klarna revolut monzo wise coinbase binance robinhood chasebank jpmorgan
  bankofamerica wellsfargo citibank goldmansachs hsbc barclays verizon tmobile vodafone comcast shell exxonmobil chevron unilever pfizer
  nfl nba mlb nhl fifa uefa premierleague formula1 olympics ufc wwe espn realmadrid fcbarcelona manchesterunited
  bbc cnn foxnews nytimes washingtonpost theguardian reuters bloomberg forbes wikipedia

  nasa fbi cia nsa irs fda cdc fema dhs tsa epa fcc ftc nih noaa usda uscis uspto pentagon whitehouse potus supremecourt senate congress
  usarmy usnavy usairforce usmarines nypd lapd interpol europol unicef unesco unhcr unitednations worldhealthorganization who wto imf worldbank nato
  europeanunion europeancommission europarl ecb nhs govuk hmrc metpolice scotlandyard parliament royalfamily downingstreet mi5 mi6
  redcross amnesty greenpeace wwf vatican police government medicare socialsecurity
`;

// How a name reads at a glance: no separators, and one letter for each group that look alike.
const plain = (name: string) => name.toLowerCase().replace(/[._-]/g, "").replace(/0/g, "o").replace(/[1i]/g, "l").replace(/3/g, "e").replace(/5/g, "s");
const heldPlain = new Set(held.trim().split(/\s+/).map(plain));

export const isHeld = (handle: string) => heldPlain.has(plain(handle));
