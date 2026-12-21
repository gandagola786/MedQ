import { cleanup } from "@/db/cleanup";
import { NextRequest, NextResponse } from "next/server";
import { db, store, repo } from "@/db";
import { initial } from "@/db/seed";
import { day, date, belongs, exams } from "../../data";
import {
  randomBytes,
  randomInt,
  scryptSync,
  createHash,
  timingSafeEqual,
} from "node:crypto";
let cache: any = null,
  cacheUntil = 0;
const uid = () => randomBytes(16).toString("hex"),
  hash = (s: string) => createHash("sha256").update(s).digest("hex");
function pass(p: string, s = uid()) {
  return s + ":" + scryptSync(p, s, 64).toString("hex");
}
const eq = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function valid(p: string, h: string) {
  return !!h && h.includes(":") && eq(pass(p, h.split(":")[0]), h);
}
// Compared against when an account does not exist, so login timing does
// not reveal whether an email is registered.
const dummy = pass("not-a-real-password", "0".repeat(32));
const idList = (v: any, max: number) =>
  Array.isArray(v) &&
  v.length <= max &&
  v.every((x) => typeof x === "string" && x.length <= 64)
    ? [...new Set<string>(v)]
    : null;
const ACTIONS = new Set([
  "load", "login", "register", "logout", "forgot", "reset", "mobile",
  "contact", "board", "badges", "quiz-batch", "flashcards-load", "lesson",
  "report", "chat", "send", "react", "delete", "vote", "edit", "pin",
  "profile", "password", "redeem", "otp", "fallback", "verify", "read",
  "silence", "marks", "save", "dashboard", "backup", "catalog", "vouchers",
  "disable", "resolve", "student", "announce", "inbox-status", "cleanup",
]);
function check(v: any, msg = "Please sign in to continue."): asserts v {
  if (!v) throw new Error("!" + msg);
}
function safe(u: any) {
  if (!u) return null;
  const { password, otp, reset, ...rest } = u;
  return { ...rest, sent: otp?.time };
}
function phone(n: string) {
  return String(n || "")
    .slice(0, 32)
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^0/, "92");
}
const active = (u: any, exam: string) =>
  u?.access?.some((g: any) => g.end > Date.now() && g.exam === exam);
function grant(u: any, exam: string, days: number, type: string) {
  const start = Math.max(
    Date.now(),
    ...u.access.filter((g: any) => g.exam === exam).map((g: any) => g.end),
  );
  u.access.push({ id: uid(), exam, start, end: start + days * day, type });
}
async function provider(path: string, body: any) {
  const res = await fetch(
    path === "sms"
      ? "https://api.httpsms.com/v1/messages/send"
      : "https://api.otp.com/api/v1/otp/" + path,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(path === "sms"
          ? { "x-api-key": process.env.HTTPSMS_KEY || "" }
          : { Authorization: `Bearer ${process.env.OTP_KEY}` }),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    },
  );
  check(res.ok, "Verification provider unavailable. Try later.");
  return res.json();
}
export async function POST(req: NextRequest) {
  try {
    check(
      Number(req.headers.get("content-length") || 0) <= 20000000,
      "Request too large.",
    );
    const b = await req.json();
    check(b && typeof b === "object" && !Array.isArray(b), "Invalid request.");
    const a = b.action,
      admin = b.admin === true,
      now = Date.now(),
      key = admin ? "mqadmin" : "mqstudent",
      cookie = req.cookies.get(key)?.value || "",
      sid = "s:" + hash(cookie),
      email = String(b.email || "")
        .trim()
        .toLowerCase(),
      pw = String(b.password || ""),
      mobile = phone(b.mobile),
      ip =
        (
          req.headers.get("x-real-ip") ||
          req.headers.get("x-forwarded-for")?.split(",")[0] ||
          "unknown"
        )
          .trim()
          .slice(0, 64) || "unknown";
    check(ACTIONS.has(a), "Unknown action.");
    check(
      req.headers.get("x-mediq") === "1" &&
        req.headers.get("sec-fetch-site") !== "cross-site",
      "Invalid origin",
    );
    let csrf = req.cookies.get("mqcsrf")?.value || uid();
    check(
      a === "load" || (req.cookies.has("mqcsrf") && b.csrf === csrf),
      "Refresh this page and try again.",
    );
    await store();
    let newToken = "",
      ttl = 0;
    const result = await db.transaction(async (tx) => {
      const { get, put, del, add, all } = repo(tx),
        session = await get(sid),
        logged = session?.until > now && session.admin === admin,
        root = admin && logged;
      let u =
        logged && !admin
          ? await get("u:" + session.id, !["load", "chat"].includes(a))
          : null;
      if (u?.status !== "Active" || u.version !== session?.version) u = null;
      const updating = root && a === "catalog";
      let cat =
        (!updating && cacheUntil > now
          ? cache
          : await get("catalog", updating)) || initial;
      if (!updating && cacheUntil <= now) {
        cache = cat;
        cacheUntil = now + 12000;
      }
      cat = { ...initial, ...cat };
      for (const k of Object.keys(initial))
        if (!Array.isArray(cat[k])) cat[k] = initial[k];
      cat.Settings = [{ ...initial.Settings[0], ...(cat.Settings[0] || {}) }];
      const s = cat.Settings[0];
      const knownExam = (x: any) =>
        typeof x === "string" &&
        x.length <= 120 &&
        (exams.includes(x) ||
          cat.Pricing.some((r: any) => r.exam === x) ||
          cat.Curriculum.some((r: any) => r.exam === x));
      if (["quiz-batch", "flashcards-load", "lesson"].includes(a)) {
        const kind =
            a === "lesson"
              ? "Lessons"
              : a === "quiz-batch"
                ? "Questions"
                : "Flashcards",
          exam = u?.exam || b.exam;
        const ids = idList(b.ids, kind === "Questions" ? 7 : 1000);
        check(ids, "Invalid content selection.");
        b.ids = ids;
        const items = cat[kind].filter(
          (x: any) =>
            b.ids.includes(x.id) &&
            x.status === "Published" &&
            belongs(x, "exam", exam) &&
            (active(u, exam) || (kind === "Questions" && x.preview)),
        );
        return { items };
      }
      async function badges() {
        const counts: Record<string, number> = {};
        if (s.chat && u) {
          for (const room of [
            ...cat.Rooms.filter((r: any) => r.status === "Published").map(
              (r: any) => r.id,
            ),
            "dm-" + u.id,
          ]) {
            const seen = await get("seen:" + u.id + ":" + room);
            const latest = (await all("last:" + room + ":")).filter(
              (m: any) =>
                m.by !== u.id &&
                m.time > Math.max(seen?.time || 0, now - 7 * day),
            );
            if (!u.silenced?.includes(room)) counts[room] = latest.length;
          }
        }
        return {
          unread: Object.values(counts).reduce((a, b) => a + b, 0),
          counts,
        };
      }
      if (a === "badges") {
        check(u);
        return {
          ...(await badges()),
          announcements: cat.Announcements.filter(
            (x: any) =>
              x.status === "Published" && belongs(x, "exam", u?.exam),
          ),
        };
      }
      const write = () => put("u:" + u.id, u),
        users = () => all("u:");
      const login = async () => {
        newToken = uid();
        ttl = admin ? 28800 : b.remember ? 30 * 86400 : 86400;
        await put("s:" + hash(newToken), {
          admin,
          id: u?.id,
          version: u?.version,
          until: now + ttl * 1000,
        });
      };
      async function limit(name: string, n: number, ms: number) {
        const k = "limit:" + hash(name),
          v = await get(k, true);
        if (v?.until > now) {
          check(v.n < n, "Too many attempts. Please wait and try again.");
          v.n++;
          await put(k, v);
        } else await put(k, { id: k, n: 1, until: now + ms });
      }
      async function redeem() {
        check(
          typeof b.voucher === "string" && b.voucher.trim().length <= 64,
          "Voucher invalid or expired.",
        );
        check(!b.exam || knownExam(b.exam), "Invalid exam.");
        const k = "v:" + b.voucher.trim().toUpperCase(),
          v = await get(k, true);
        check(v && !v.used && v.expires > now, "Voucher invalid or expired.");
        v.used = u.id;
        grant(u, b.exam || u.exam, v.days, "Voucher");
        await put(k, v);
      }
      if (a === "logout") {
        await del(sid);
        return {};
      }
      if (a === "mobile") {
        await limit("check" + ip, 30, 60000);
        return {
          taken: /^\d{9,15}$/.test(mobile) && !!(await get("m:" + mobile)),
        };
      }
      if (a === "contact") {
        await limit("contact" + ip, 10, 3600000);
        check(
          (!email || (email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) &&
            String(b.name || "").trim() &&
            String(b.message || "").trim().length >= 3 &&
            String(b.message).length <= 3000,
          "Write your name and a short message.",
        );
        const cid = uid();
        await put("inbox:" + now + cid, {
          id: cid, time: now, name: String(b.name).slice(0, 120),
          email: email || u?.email || "", by: u?.id || "",
          message: String(b.message).slice(0, 3000), status: "New",
        });
        return { sent: true };
      }
      if (a === "forgot" && !admin) {
        await limit("forgot-ip" + ip, 30, 3600000);
        await limit("forgot" + email.slice(0, 254), 5, 3600000);
        const e = await get("e:" + hash(email));
        const v = e ? await get("u:" + e.id, true) : null;
        if (v && v.status === "Active") {
          const code = String(randomInt(100000, 1000000));
          v.reset = { digest: hash(code + v.id), until: now + 30 * 60000, tries: 0 };
          await put("u:" + v.id, v);
          // No mail provider is configured by default, so the code is also
          // visible to the admin (Resets tab) to share with the student.
          await put("reset:" + v.id, {
            id: v.id, name: v.name, email: v.email, code,
            time: now, until: v.reset.until,
          });
        }
        return { sent: true };
      }
      if (a === "reset" && !admin) {
        await limit("reset-ip" + ip, 30, 3600000);
        await limit("reset" + email.slice(0, 254), 10, 3600000);
        const e = await get("e:" + hash(email));
        const v = e ? await get("u:" + e.id, true) : null;
        check(
          pw.length <= 256 && /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(pw),
          "Use 8+ characters, including a letter and number.",
        );
        if (!v?.reset || v.reset.until < now || v.reset.tries >= 5)
          return { error: "Code expired. Request a new one." };
        if (
          !/^\d{6}$/.test(String(b.code || "")) ||
          !eq(hash(String(b.code) + v.id), v.reset.digest)
        ) {
          v.reset.tries++;
          await put("u:" + v.id, v);
          return { error: "Incorrect code." };
        }
        v.password = pass(pw);
        v.version++;
        delete v.reset;
        await put("u:" + v.id, v);
        await del("reset:" + v.id);
        return { reset: true };
      }
      if (a === "register" && !admin) {
        await limit("register" + ip, 30, 3600000);
        check(
          typeof b.exam === "string" &&
            typeof b.name === "string" &&
            b.name.length <= 150 &&
            b.exam.length <= 120,
          "Check name and exam.",
        );
        check(
          email.length <= 254 &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
            /^\d{9,15}$/.test(mobile) &&
            b.name?.trim() &&
            knownExam(b.exam),
          "Check your email, mobile number and name.",
        );
        check(
          pw.length <= 256 && /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(pw),
          "Use 8+ characters, including a letter and number.",
        );
        check(
          !(await get("e:" + hash(email))) && !(await get("m:" + mobile)),
          "Email or mobile already registered.",
        );
        const id = uid().slice(0, 12);
        u = {
          id,
          email,
          mobile,
          name: b.name.trim(),
          exam: b.exam,
          password: pass(pw),
          version: 1,
          status: "Active",
          verified: false,
          created: now,
          ref:
            typeof b.ref === "string" && b.ref.length <= 64 ? b.ref : "",
          friends: [],
          access: [],
          log: [],
          marks: [],
          history: [],
          answers: {},
          read: [],
          seen: {},
        };
        await add("e:" + hash(email), { id });
        await add("m:" + mobile, { id });
        if (!s.otp && +s.days) grant(u, u.exam, +s.days, "Trial");
        if (b.voucher) await redeem();
        await login();
      } else if (a === "login") {
        await limit("login-ip" + ip, 100, 900000);
        await limit("login" + email.slice(0, 254), 8, 900000);
        if (admin) {
          if (
            !process.env.ADMIN_PASSWORD ||
            pw.length > 256 ||
            email !== process.env.ADMIN_EMAIL?.toLowerCase() ||
            !eq(hash(pw), hash(process.env.ADMIN_PASSWORD))
          )
            return {
              error:
                "Invalid admin credentials or administrator not configured.",
            };
        } else {
          const e =
            email.length <= 254 ? await get("e:" + hash(email)) : null;
          u = e ? await get("u:" + e.id, true) : null;
          if (
            pw.length > 256 ||
            !valid(pw, u?.password || dummy) ||
            !u ||
            u.status !== "Active"
          )
            return { error: "Invalid credentials or inactive account." };
        }
        await del("limit:" + hash("login" + email.slice(0, 254)));
        await login();
      } else if (a === "load") {
      } else if (a === "board") {
        const scores = (await users())
          .filter((v: any) => !v.hidden && !v.test && v.status === "Active")
          .map((v: any) => ({
            name: v.name,
            id: v.id,
            avatar: v.avatar,
            xp: v.log
              .filter(
                (l: any) =>
                  l.time >= Math.min(now, Math.max(0, Number(b.from) || 0)),
              )
              .reduce((n: number, l: any) => n + l.xp, 0),
          }));
        return { scores: scores.sort((x: any, y: any) => y.xp - x.xp) };
      } else if (a === "report") {
        check(u || root);
        check(
          typeof b.item === "string" &&
            b.item.length <= 200 &&
            typeof b.reason === "string" &&
            b.reason.trim(),
          "Write a reason for this report.",
        );
        await limit("report" + (u?.id || "admin"), 20, 3600000);
        const id = uid();
        await put("r:" + id, {
          id,
          time: now,
          by: u?.id || "admin",
          item: b.item,
          reason: b.reason.slice(0, 3000),
          status: "Pending",
        });
        return {};
      } else if (
        ["chat", "send", "react", "delete", "vote", "edit", "pin"].includes(a)
      ) {
        check(root || u);
        check(root || (s.chat && !u.removed), "Community disabled.");
        const room = String(b.room);
        check(
          /^[a-zA-Z0-9-]+$/.test(room) &&
            (root ||
              room === "dm-" + u.id ||
              (!room.startsWith("dm-") &&
                cat.Rooms.some(
                  (r: any) => r.status === "Published" && r.id === room,
                ))),
          "Room unavailable.",
        );
        const k = "c:" + room + ":",
          by = root ? "admin" : u.id;
        if (a !== "chat") {
          check(root || !u.muted, "You are muted.");
          await limit("chat" + by, 20, 15000);
          if (a === "send") {
            check(
              typeof b.text === "string" && (b.text.trim() || b.file),
              "Write a message.",
            );
            const id = now + "-" + uid();
            // Only the two attachment types the client renders, as inline
            // base64 (about 1 MB decoded); no external or script URLs.
            const file =
              b.file == null
                ? undefined
                : typeof b.file === "object" &&
                    typeof b.file.url === "string" &&
                    b.file.url.length <= 1400000 &&
                    /^data:(image\/webp|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(
                      b.file.url,
                    ) &&
                    (b.file.name == null ||
                      (typeof b.file.name === "string" &&
                        b.file.name.length <= 120))
                  ? {
                      url: b.file.url,
                      name: (
                        String(b.file.name || "attachment")
                          .split(/[\\/]/)
                          .pop() || "attachment"
                      ).slice(0, 120),
                    }
                  : null;
            const choices =
              b.choices == null
                ? undefined
                : Array.isArray(b.choices) &&
                    b.choices.length >= 1 &&
                    b.choices.length <= 10 &&
                    b.choices.every(
                      (x: any) =>
                        typeof x === "string" &&
                        x.trim() &&
                        x.trim().length <= 120,
                    )
                  ? b.choices.map((x: string) => x.trim())
                  : null;
            check(
              b.text.length <= 2500 && file !== null && choices !== null,
              "Check message and attachment size.",
            );
            await put("last:" + room + ":" + id, { id, by, time: now });
            await put(k + id, {
              id,
              room,
              by,
              name: u?.name || "MedQ team",
              time: now,
              text: b.text,
              file,
              choices,
              reply:
                typeof b.reply === "string" ? b.reply.slice(0, 300) : "",
              votes: {},
              reactions: {},
            });
          } else {
            check(
              typeof b.id === "string" && b.id.length <= 80,
              "Message not found.",
            );
            const m = await get(k + b.id, true);
            check(m, "Message not found.");
            m.reactions ||= {};
            m.votes ||= {};
            if (a === "react") {
              check(
                ["\u{1F44D}", "\u2764\uFE0F", "\u2764"].includes(b.emoji),
                "Invalid reaction.",
              );
              m.reactions[by] = m.reactions[by] === b.emoji ? "" : b.emoji;
            } else if (a === "vote") {
              check(
                Array.isArray(m.choices) &&
                  Number.isInteger(b.choice) &&
                  b.choice >= 0 &&
                  b.choice < m.choices.length,
                "Invalid vote.",
              );
              m.votes[by] = b.choice;
            } else if (a === "pin") {
              check(root, "Only the MedQ team can pin messages.");
              m.pinned = !m.pinned;
            } else {
              check(root || by === m.by);
              if (a === "delete") {
                await del(k + b.id);
                await del("last:" + room + ":" + b.id);
                await put("updated:" + room, { time: now });
                return {};
              }
              check(
                typeof b.text === "string" &&
                  b.text.trim() &&
                  b.text.length <= 2500,
                "Write a message.",
              );
              m.text = b.text;
            }
            await put(k + b.id, m);
          }
        }
        if (a !== "chat") await put("updated:" + room, { time: now });
        const stamp = (await get("updated:" + room))?.time || 0;
        if (a === "chat" && b.stamp === stamp && b.since > now - 60000)
          return { unchanged: true };
        const messages = (await all(k)).filter(
          (m: any) => m.time > now - 7 * day,
        );
        if (u) await put("seen:" + u.id + ":" + room, { time: now });
        return {
          stamp,
          since: now,
          messages,
          members: (await users())
            .filter(
              (v: any) =>
                v.status === "Active" &&
                (root || !room.startsWith("dm-") || u?.id === v.id),
            )
            .map((v: any) => ({ id: v.id, name: v.name })),
        };
      } else if (root) {
        const id = uid(),
          audit = {
            id,
            time: now,
            action: a,
            target: String(b.id || b.collection || "").slice(0, 120),
          };
        if (!["dashboard", "backup"].includes(a))
          await put("audit:" + now + id, audit);
        if (a === "backup") return { backup: await repo(tx).dump() };
        if (a === "catalog") {
          check(Object.keys(initial).includes(b.collection));
          check(
            Array.isArray(b.rows) && b.rows.length <= 50000,
            "Invalid catalog rows.",
          );
          if (b.collection === "Settings") {
            const w = String(b.rows[0]?.whatsapp || "").trim(),
              digits = w.replace(/\D/g, "");
            check(
              !w ||
                (/^\+?[\d\s()-]+$/.test(w) &&
                  digits.length >= 9 &&
                  digits.length <= 15 &&
                  !digits.startsWith("0")),
              "WhatsApp number must include the country code, e.g. +92 3xx xxxxxxx.",
            );
            check(
              !b.rows[0]?.otp || b.rows[0]?.sms || b.rows[0]?.fallback,
              "Enable an SMS or WhatsApp OTP channel before requiring verification.",
            );
            check(
              !b.rows[0]?.sms ||
                String(b.rows[0]?.template || "").includes("{code}"),
              "SMS template must include {code}.",
            );
          }
          if (b.collection === "Pricing")
            for (const r of b.rows)
              check(
                knownExam(r.exam) &&
                  Number(r.price) > 0 &&
                  Number(r.price) <= 1000000 &&
                  Number.isInteger(Number(r.days)) &&
                  Number(r.days) >= 1 &&
                  Number(r.days) <= 3650,
                "Check pricing: FCPS Part 1, a price above 0 and 1-3650 days.",
              );
          cat[b.collection] = b.rows;
          await put("catalog", cat);
          if (b.report && typeof b.report === "object")
            await put("import:" + now + id, {
              id,
              time: now,
              mode: String(b.report.mode || "").slice(0, 40),
              processed: Number(b.report.processed) || 0,
              skipped: Number(b.report.skipped) || 0,
              title: b.collection,
            });
          cacheUntil = 0;
        }
        if (a === "vouchers") {
          const count = Number(b.count),
            days = Number(b.days),
            expiry = Number(b.expiry);
          check(
            Number.isInteger(count) &&
              count >= 1 &&
              count <= 500 &&
              Number.isFinite(days) &&
              days >= 1 &&
              days <= 3650 &&
              Number.isFinite(expiry) &&
              expiry >= 1 &&
              expiry <= 3650,
            "Check voucher count, days and expiry.",
          );
          for (let i = 0; i < count; i++) {
            const code = uid().slice(0, 12).toUpperCase();
            await add("v:" + code, {
              id: code,
              days,
              label: String(b.label || "").slice(0, 120),
              expires: now + expiry * day,
            });
          }
        }
        if (a === "disable") {
          check(typeof b.id === "string" && b.id.length <= 64);
          await del("v:" + b.id);
        }
        if (a === "resolve") {
          check(
            typeof b.id === "string" &&
              ["Pending", "Reviewed", "Resolved", "Dismissed"].includes(
                b.status,
              ),
            "Invalid report status.",
          );
          const r = await get("r:" + b.id);
          check(r, "Report not found.");
          await put("r:" + b.id, { ...r, status: b.status });
        }
        if (a === "student") {
          const ids = idList(b.ids, 500);
          check(ids && ids.length, "Select at least one student.");
          for (const id of ids) {
            const v = await get("u:" + id, true);
            check(v);
            if (b.email && v.email !== email) {
              check(
                email.length <= 254 &&
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
                  !(await get("e:" + hash(email))),
                "Email invalid or registered.",
              );
              await del("e:" + hash(v.email));
              await add("e:" + hash(email), { id });
              v.email = email;
              v.version++;
            }
            if (mobile && mobile !== v.mobile) {
              check(
                /^\d{9,15}$/.test(mobile) && !(await get("m:" + mobile)),
                "Invalid or registered mobile.",
              );
              await del("m:" + v.mobile);
              await add("m:" + mobile, { id });
              v.mobile = mobile;
              v.verified = false;
              delete v.otp;
            }
            v.access = Array.isArray(v.access) ? v.access : [];
            if (b.grant) {
              check(
                knownExam(b.exam) &&
                  Number.isFinite(Number(b.days)) &&
                  Number(b.days) >= 1 &&
                  Number(b.days) <= 3650,
                "Check exam and days.",
              );
              grant(
                v,
                b.exam,
                Number(b.days),
                String(b.type || "Premium").slice(0, 40),
              );
            }
            if (b.accessId) {
              const g = v.access.find((x: any) => x.id === b.accessId);
              check(g, "Subscription not found.");
              check(
                b.revoke ||
                  (Number.isFinite(Number(b.days)) &&
                    Math.abs(Number(b.days)) <= 3650),
                "Check days.",
              );
              g.end = b.revoke ? now : g.end + Number(b.days) * day;
            }
            if (b.password) {
              check(
                pw.length >= 8 && pw.length <= 256,
                "Use 8+ characters",
              );
              v.password = pass(pw);
              v.version++;
              delete v.reset;
              await del("reset:" + id);
            }
            if (b.name != null) {
              check(
                typeof b.name === "string" &&
                  b.name.trim() &&
                  b.name.trim().length <= 150,
                "Check name.",
              );
              v.name = b.name.trim();
            }
            if (b.avatar != null) {
              check(
                b.avatar === "" ||
                  (typeof b.avatar === "string" &&
                    /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(
                      b.avatar,
                    ) &&
                    b.avatar.length < 150000),
                "Invalid avatar.",
              );
              v.avatar = b.avatar;
            }
            for (const f of ["muted", "removed", "test", "hidden"])
              if (b[f] != null) v[f] = !!b[f];
            if (b.status != null) {
              check(
                ["Active", "Disabled", "Deleted"].includes(b.status),
                "Invalid status.",
              );
              v.status = b.status;
            }
            if (b.status && b.status !== "Active") v.version++;
            await put("u:" + id, v);
          }
        }
        if (a === "announce") {
          check(String(b.title || "").trim() && String(b.body || "").trim(),
            "Write a title and message.");
          const exam = b.exam || "All";
          check(exam === "All" || knownExam(exam), "Invalid exam.");
          const recipients = (await users()).filter(
            (v: any) => v.status === "Active" && !v.test &&
              (exam === "All" || v.exam === exam),
          ).length;
          cat.Announcements = [
            ...cat.Announcements,
            { id: uid().slice(0, 12), title: String(b.title).slice(0, 160),
              body: String(b.body).slice(0, 3000), exam,
              status: "Published", sentAt: now, recipients },
          ];
          await put("catalog", cat);
          cacheUntil = 0;
        }
        if (a === "inbox-status") {
          check(
            ["New", "Read", "Done"].includes(b.status || "Read"),
            "Invalid status.",
          );
          const rows = await all("inbox:");
          const row = rows.find((x: any) => x.id === b.id);
          if (row) await put("inbox:" + row.time + row.id,
            { ...row, status: b.status || "Read" });
        }
        if (a === "cleanup") await cleanup(tx);
      } else {
        check(u);
        if (a === "profile") {
          if (b.exam) check(knownExam(b.exam), "Invalid exam");
          if (b.avatar)
            check(
              typeof b.avatar === "string" &&
                /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(b.avatar) &&
                b.avatar.length < 150000,
              "Invalid avatar.",
            );
          if (b.name != null) {
            check(
              typeof b.name === "string" &&
                b.name.trim() &&
                b.name.trim().length <= 150,
              "Check name.",
            );
            u.name = b.name.trim();
          }
          // Existing records keep any legacy fields; only these are writable.
          for (const f of ["avatar", "exam"])
            if (b[f] != null) u[f] = b[f];
          // Study-planner exam date, stored on the account so the
          // dashboard reads it on every device. "" clears it.
          if (b.examDate != null) {
            const d = String(b.examDate);
            const parsed = /^\d{4}-\d{2}-\d{2}$/.test(d)
              ? new Date(d + "T00:00:00Z")
              : null;
            check(
              d === "" ||
                (parsed &&
                  !isNaN(parsed.getTime()) &&
                  parsed.toISOString().slice(0, 10) === d &&
                  parsed.getUTCFullYear() >= 2020 &&
                  parsed.getUTCFullYear() <= 2100),
              "Choose a valid exam date.",
            );
            u.examDate = d;
          }
          if (b.hidden != null) u.hidden = !!b.hidden;
          if (mobile && mobile !== u.mobile) {
            check(
              /^\d{9,15}$/.test(mobile) && !(await get("m:" + mobile)),
              "Invalid or registered number.",
            );
            await del("m:" + u.mobile);
            await add("m:" + mobile, { id: u.id });
            u.mobile = mobile;
            u.verified = false;
            delete u.otp;
          }
        }
        if (a === "password") {
          check(
            typeof b.current === "string" &&
              b.current.length <= 256 &&
              valid(b.current, u.password) &&
              pw.length <= 256 &&
              /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(pw),
            "Check current password and new password requirements.",
          );
          u.password = pass(pw);
          // Version bump invalidates every other session; the current one
          // is deleted and replaced below.
          u.version++;
          delete u.reset;
          await del("reset:" + u.id);
          await del(sid);
          await login();
        }
        if (a === "redeem") await redeem();
        if (a === "otp" || a === "fallback") {
          check(s.otp && !u.verified, "Verification not enabled.");
          await limit(
            "otp" + u.mobile,
            Math.min(20, Math.max(1, +s.limit || 3)),
            3600000,
          );
          const wa = a === "fallback" || !s.sms;
          check(wa ? s.fallback : s.sms, "Channel not enabled.");
          check(
            !u.otp ||
              now - u.otp.time >= 1000 * (a === "fallback" ? +s.delay : 60),
            "Wait before requesting another code.",
          );
          const code = String(randomInt(100000, 1000000)),
            to = "+" + u.mobile;
          if (wa) {
            const out = await provider("send", { recipient: to });
            u.otp = { ...u.otp, remote: out.otp_id, time: now };
          } else {
            await provider("sms", {
              to,
              from: s.sender,
              content: s.template.replace("{code}", code),
              encrypted: false,
            });
            u.otp = { digest: hash(code), time: now, smsAt: now };
          }
        }
        if (a === "verify") {
          await limit("try" + u.mobile, 5, 900000);
          const o = u.otp,
            expiry = Math.min(60, Math.max(1, +s.expiry || 5)),
            code = String(b.code || "");
          let ok =
            o &&
            /^\d{4,10}$/.test(code) &&
            o.smsAt + 60000 * expiry > now &&
            !!o.digest &&
            eq(hash(code), o.digest);
          if (!ok && o?.remote && o.time + 60000 * expiry > now)
            ok = (
              await provider("verify", {
                otp_id: o.remote,
                code,
              })
            ).matched;
          if (!ok) return { error: "Incorrect or expired code." };
          u.verified = true;
          delete u.otp;
          if (!u.rewarded) {
            if (!u.access.some((x: any) => x.type === "Trial") && +s.days)
              grant(u, u.exam, +s.days, "Trial");
            const v =
              u.ref && u.ref !== u.id && (await get("u:" + u.ref, true));
            if (v) {
              grant(v, v.exam, +s.referral, "Referral");
              v.friends.push({ name: u.name, time: now, days: +s.referral });
              await put("u:" + v.id, v);
            }
            u.rewarded = true;
          }
        }
        if (a === "read" || a === "silence" || a === "marks") {
          const ids = idList(b.ids, a === "marks" ? 10000 : 500);
          check(ids, "Invalid selection.");
          if (a === "read") u.read = ids;
          if (a === "silence") u.silenced = ids;
          if (a === "marks") u.marks = ids;
        }
        if (a === "save") {
          const raw = b.quiz;
          check(raw && typeof raw === "object" && !Array.isArray(raw),
            "Invalid quiz.");
          const ids = idList(raw.ids, 500);
          check(
            typeof raw.id === "string" &&
              raw.id.length >= 1 &&
              raw.id.length <= 64 &&
              ids?.length &&
              ids.length === raw.ids.length &&
              typeof raw.title === "string" &&
              raw.title.length <= 200 &&
              Number.isInteger(raw.pos) &&
              raw.pos >= 0 &&
              raw.pos < ids.length &&
              raw.choices &&
              typeof raw.choices === "object" &&
              !Array.isArray(raw.choices) &&
              Object.entries(raw.choices).every(
                ([k, v]: any) =>
                  ids.includes(k) &&
                  Number.isInteger(v) &&
                  v >= 0 &&
                  v <= 4,
              ),
            "Invalid quiz.",
          );
          // Store only the fields the client uses, nothing client-invented.
          const q = {
            id: raw.id,
            ids: ids as string[],
            pos: raw.pos,
            title: raw.title,
            started: Number.isFinite(raw.started) ? raw.started : now,
            choices: raw.choices,
            timed: !!raw.timed,
            done: !!raw.done,
          };
          u.history = Array.isArray(u.history) ? u.history : [];
          if (!u.history.some((h: any) => h.id === q.id)) {
            u.current = q;
            const items = cat.Questions.filter(
              (x: any) =>
                x.status === "Published" &&
                belongs(x, "exam", u.exam) &&
                (x.preview || active(u, u.exam)),
            );
            check(
              q.ids.every((id: string) => items.some((x: any) => x.id === id)),
              "Question access expired.",
            );
            if (q.done) {
              let score = 0,
                xp = 0;
              for (const id of new Set<string>(q.ids)) {
                const x = items.find((x: any) => x.id === id),
                  choice = q.choices[id];
                if (!x || !Number.isInteger(choice) || choice < 0 || choice > 4)
                  continue;
                const right = choice === x.correct;
                score += +right;
                const points = right ? 10 : 2;
                xp += points;
                u.log.push({ q: id, time: now, xp: points, right });
                const interval = right
                  ? Math.min(60, (u.answers[id]?.interval || 1) * 2)
                  : 0;
                u.answers[id] = { right, interval, due: now + interval * day };
              }
              u.history.unshift({
                ...q,
                score,
                xp,
                time: now,
                missed: q.ids.filter(
                  (id: string) =>
                    q.choices[id] !==
                    items.find((v: any) => v.id === id)?.correct,
                ),
              });
              u.history = u.history.slice(0, 500);
              u.current = null;
            }
          }
        }
      }
      if (
        u &&
        ["login", "register", "load"].includes(a) &&
        !u.log.some((l: any) => !l.q && date(l.time) === date())
      ) {
        u.log.push({ time: now, xp: 5 });
        await write();
      }
      if (u && a !== "load") await write();
      if (root && a !== "load") {
        const allUsers = await users(),
          reports = await all("r:"),
          inbox = (await all("inbox:")).reverse(),
          resets = (await all("reset:")).filter((x: any) => x.until > now);
        return {
          panel: {
            Imports: (await all("import:")).reverse(),
            Students: allUsers.map(safe),
            Reports: reports.map((r: any) => {
              const q = cat.Questions.find((x: any) => x.id === r.item);
              return { ...r, question: q ? {
                stem: q.stem, subject: q.subject, chapter: q.chapter,
                options: q.options, correct: q.correct, status: q.status,
              } : null };
            }),
            Vouchers: await all("v:"),
            Audit: (await all("audit:")).reverse(),
            Inbox: inbox,
            Resets: resets,
            Health: {
              time: now, database: true,
              students: allUsers.filter((v: any) => !v.test && v.status === "Active").length,
              published: cat.Questions.filter((x: any) => x.status === "Published").length,
              drafts: cat.Questions.filter((x: any) => x.status === "Draft").length,
              flashcards: cat.Flashcards.length, lessons: cat.Lessons.length,
              papers: cat.Papers.length,
              pendingReports: reports.filter((r: any) => r.status === "Pending").length,
              newInbox: inbox.filter((x: any) => x.status === "New").length,
              resets: resets.length,
              activeSubs: allUsers.filter((v: any) => !v.test)
                .flatMap((v: any) => v.access || [])
                .filter((g: any) => g.end > now).length,
              smsProvider: !!process.env.HTTPSMS_KEY,
              otpProvider: !!process.env.OTP_KEY,
              attemptsToday: allUsers.reduce((n: number, v: any) =>
                n + (v.log || []).filter((l: any) => l.q && date(l.time) === date()).length, 0),
            },
          },
          cat,
        };
      }
      const output: any = {
        user: safe(u),
        root: !!root || (admin && !!newToken),
      };
      if (
        ["load", "login", "register", "profile", "redeem", "verify"].includes(a)
      ) {
        if (!admin && u && s.chat) Object.assign(output, await badges());
        if (!output.root) {
          const exam = u?.exam || b.exam;
          for (const k of Object.keys(cat)) {
            if (k === "Settings") continue;
            if (k === "Announcements")
              cat[k] = cat[k].filter((x: any) => belongs(x, "exam", exam));
            cat[k] = cat[k]
              .filter((x: any) => x.status === "Published")
              .map((x: any) => {
                if (
                  !["Questions", "Papers", "Flashcards", "Lessons"].includes(
                    k,
                  ) ||
                  (x.preview && k === "Questions")
                )
                  return x;
                const {
                    id,
                    title,
                    subject,
                    chapter,
                    topic,
                    exam: e,
                    ids,
                    parent,
                  } = x,
                  locked = !(active(u, exam) && belongs(x, "exam", exam));
                if (!locked && k === "Papers") return x;
                return {
                  id,
                  parent,
                  title,
                  subject,
                  chapter,
                  topic,
                  exam: e,
                  count: ids?.length,
                  locked,
                  stem: !locked && u?.marks?.includes(id) ? x.stem : undefined,
                };
              });
          }
        }
        output.cat = cat;
        output.count = await repo(tx).countStudents();
      }
      return output;
    });
    if (a === "catalog") cacheUntil = 0;
    if (newToken || a === "logout") csrf = uid();
    const res = NextResponse.json(
      { ...result, csrf, ok: !result.error },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
    const opts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure:
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https",
      path: "/",
    };
    if (!req.cookies.has("mqcsrf") || newToken || a === "logout")
      res.cookies.set("mqcsrf", csrf, opts);
    if (newToken || a === "logout")
      res.cookies.set(key, newToken, { ...opts, maxAge: ttl });
    return res;
  } catch (e: any) {
    if (!e.message?.startsWith("!"))
      console.error("MedQ request failed", e.code || e.name);
    return NextResponse.json(
      {
        ok: false,
        error: e.message?.startsWith("!")
          ? e.message.slice(1)
          : "Could not complete request. Please try again.",
      },
      {
        status: 400,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }
}
