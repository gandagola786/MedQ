export const exams = ["FCPS Part 1"];
export const defaults: any = {
  Questions: [],
  Flashcards: [],
  FlashSubjects: [],
  Lessons: [],
  Papers: [],
  Rooms: [
    {
      id: "general",
      title: "Study lounge",
      body: "Discuss concepts and share study tips. Never share patient information.",
      status: "Published",
    },
  ],
  Announcements: [
    {
      id: "welcome",
      title: "Welcome to MedQ",
      body: "Try your first practice session and review your progress.",
      status: "Published",
    },
  ],
  Pricing: exams.map((exam, i) => ({
    id: `P${i}`,
    exam,
    price: 3000,
    days: 90,
    status: "Published",
  })),
  Curriculum: [],
  Settings: [
    {
      id: "site",
      days: 7,
      referral: 3,
      whatsapp: "",
      currency: "Rs",
      cta: "I would like to activate Premium",
      chat: true,
      topics: true,
      multiChapter: true,
      poolFilters: true,
      timedMode: true,
      explanations: true,
      otp: false,
      sms: false,
      fallback: false,
      delay: 60,
      expiry: 5,
      limit: 3,
      template: "Your MedQ code is {code}",
      sender: "",
    },
  ],
};
export const day = 86400000;
export const date = (n = Date.now()) => new Date(n).toISOString().slice(0, 10);
export const unique = (a: any[]) => Array.from(new Set(a.filter(Boolean)));
export const belongs = (row: any, key: string, value: string) =>
  !value ||
  !row[key] ||
  row[key] === "All" ||
  String(row[key])
    .split(",")
    .map((s) => s.trim())
    .includes(value);
export function stats(u: any) {
  let log = u?.log || [],
    today = date(),
    streak = 0;
  for (
    let i = log.some((l: any) => date(l.time) === today) ? 0 : 1;
    log.some((l: any) => date(l.time) === date(Date.now() - day * i));
    i++
  )
    streak++;
  return {
    xp: log.reduce((s: number, l: any) => s + l.xp, 0),
    streak,
    today: log.filter((l: any) => l.q && date(l.time) === today).length,
  };
}

export const palette = [
  ["#8f7140", "#F7F5F0"], ["#343B48", "#eef0f2"], ["#252525", "#F7F5F0"],
  ["#A7A29A", "#F7F5F0"], ["#C5A46D", "#F7F5F0"], ["#343B48", "#F7F5F0"],
  ["#8f7140", "#eef0f2"], ["#252525", "#eef0f2"],
];
export function subjectColor(name = "") {
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}
export const normText = (v = "") =>
  String(v).toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** Publish-blocking problems on an MCQ (empty = safe to publish). */
export function questionIssues(q: any): string[] {
  const issues: string[] = [];
  if (!String(q?.stem || "").trim()) issues.push("missing stem");
  if (
    !Array.isArray(q?.options) ||
    q.options.length !== 5 ||
    q.options.some((o: any) => !String(o || "").trim())
  )
    issues.push("missing options");
  if (!Number.isInteger(q?.correct) || q.correct < 0 || q.correct > 4)
    issues.push("missing correct answer");
  if (!String(q?.why || "").trim()) issues.push("missing explanation");
  return issues;
}
/** Empty is allowed (not configured); otherwise country code + 9-15 digits. */
export const validWhatsApp = (v: unknown) => {
  const raw = String(v ?? "").trim();
  if (!raw) return true;
  const digits = raw.replace(/\D/g, "");
  return (
    /^\+?[\d\s()-]+$/.test(raw) &&
    digits.length >= 9 &&
    digits.length <= 15 &&
    !digits.startsWith("0")
  );
};
