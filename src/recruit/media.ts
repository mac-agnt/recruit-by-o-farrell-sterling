/* Stock photography (Unsplash, hotlinked). Decorative only: every surface that
   uses a photo keeps a gradient underneath, so it still reads offline. */

const ID = {
  hotelNight: "1542314831-068cd1dbfeeb", palmCourt: "1551882547-ff40c63fe5fa", resort: "1520250497591-112f2f40a3f4",
  villa: "1566073771259-6a8506099945", fineDining: "1414235077428-338989a2e8c0", dining: "1517248135467-4c7edcad34c4",
  kitchen: "1556910103-1c02745aae4d", chef: "1577219491135-ce391730fb2c", whiteHotel: "1564501049412-61c2a3083791",
  poolDusk: "1571896349842-33c89424de2d", bar: "1514933651103-005eec06c04b", terrace: "1445019980597-93fa8acb246c",
  suite: "1611892440504-42a792e24d32", meeting: "1600880292203-757bb62b4baf", team: "1521737604893-d14cc237f11d",
  banquet: "1511578314322-379afb476865", conference: "1540575467063-178a50c2df87", classroom: "1524178232363-1fb2b075b655",
  atrium: "1455587734955-081b22074882", counter: "1556745753-b2904692b3cd",
} as const;

export type PhotoKey = keyof typeof ID;

export const photo = (key: PhotoKey, width = 1200) =>
  "https://images.unsplash.com/photo-" + ID[key] + "?auto=format&fit=crop&w=" + width + "&q=70";

/** A CSS background: optional scrim, the photo, then a brand gradient fallback. */
export const cover = (key: PhotoKey, width = 1200, scrim?: string) =>
  (scrim ? scrim + ", " : "") + "url(\"" + photo(key, width) + "\") center / cover no-repeat, linear-gradient(135deg, #242424, #141414)";

const EMPLOYER_PHOTO: Record<string, PhotoKey> = {
  "e-harbourview": "hotelNight", "e-cedarhouse": "palmCourt", "e-atlantic": "poolDusk", "e-larchfield": "villa",
  "e-saltmarsh": "resort", "e-corrib": "whiteHotel", "e-northlight": "banquet", "e-brightwater": "counter",
  "e-quayside": "conference", "e-linden": "suite", "e-fenwick": "atrium", "e-alder": "fineDining",
};
export const employerPhoto = (id?: string): PhotoKey => (id && EMPLOYER_PHOTO[id]) || "dining";

const PARTNER_PHOTOS: PhotoKey[] = ["classroom", "meeting", "kitchen", "team", "conference", "chef"];
export const coursePhoto = (id: string): PhotoKey =>
  PARTNER_PHOTOS[Array.from(id).reduce((t, ch) => t + ch.charCodeAt(0), 0) % PARTNER_PHOTOS.length];

/* Portraits for the named (fictional) demo people. Anonymous profiles never
   use these, and real people (the founder) keep their initials. */
const face = (id: string) => "https://images.unsplash.com/photo-" + id + "?auto=format&fit=facearea&facepad=2.6&w=160&h=160&q=70";
export const PORTRAIT: Record<string, string> = {
  AB: face("1573496359142-b8d87734a5a2"), SK: face("1580489944761-15a19d654956"), MD: face("1560250097-0b93528c311a"),
  RM: face("1494790108377-be9c29b29330"), OB: face("1507003211169-0a1dd7228f2d"), FN: face("1500648767791-00dcc994a43e"),
  LC: face("1438761681033-6461ffad8d80"), MT: face("1472099645785-5658abf4ff4e"), DF: face("1544005313-94ddf0286df2"),
  IM: face("1506794778202-cad84cf45f1d"),
};
