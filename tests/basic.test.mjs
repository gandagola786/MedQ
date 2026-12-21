// Basic tests. Run: npm test  (node --test tests/*.test.mjs)
//
// The header tests import the real next.config.ts. The access/scoring
// helpers below MIRROR the app rules because that logic is inline in
// components/route handlers with no exported pure function, and extracting
// it was judged too risky for this pass. Keep them in sync with:
//   access  -> src/app/member.tsx (active/currentAccess/upcoming)
//   scoring -> src/app/api/mediq/route.ts (quiz save: score/xp loop)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import config from "../next.config.ts";

test("security headers incl. conservative CSP on all paths", async () => {
  const rules = await config.headers();
  const all = rules.find((r) => r.source === "/:path*");
  assert.ok(all, "catch-all header rule exists");
  const h = Object.fromEntries(all.headers.map((x) => [x.key, x.value]));
  assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.equal(h["X-Frame-Options"], "DENY");
  assert.equal(h["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.match(h["Permissions-Policy"], /camera=\(\)/);
  assert.match(h["Strict-Transport-Security"], /max-age=31536000/);
  const csp = h["Content-Security-Policy"];
  assert.ok(csp, "CSP present");
  for (const part of [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'", // Next hydration
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ])
    assert.ok(csp.includes(part), `CSP missing: ${part}`);
  assert.ok(!/https?:/.test(csp), "CSP allows no external origin");
  if (process.env.NODE_ENV !== "development")
    assert.ok(!csp.includes("unsafe-eval"), "no unsafe-eval outside dev");
  const sw = rules.find((r) => r.source === "/sw.js");
  assert.equal(sw.headers[0].value, "no-cache");
});

// Mirrors member.tsx: active = end > now && exam matches;
// current = start <= now; upcoming = start > now.
const accessState = (access, exam, now) => {
  const active = access.filter((a) => a.end > now && a.exam === exam);
  if (active.some((a) => a.start <= now)) return "current";
  if (active.some((a) => a.start > now)) return "upcoming";
  return access.length ? "expired" : "none";
};

test("access expiry boundaries", () => {
  const now = 1_000_000;
  const grant = (start, end, exam = "FCPS") => ({ start, end, exam });
  assert.equal(accessState([], "FCPS", now), "none");
  assert.equal(accessState([grant(now - 10, now + 10)], "FCPS", now), "current");
  assert.equal(accessState([grant(now, now + 10)], "FCPS", now), "current", "starts exactly now");
  assert.equal(accessState([grant(now + 10, now + 20)], "FCPS", now), "upcoming");
  assert.equal(accessState([grant(now - 20, now)], "FCPS", now), "expired", "end == now is expired (end > now required)");
  assert.equal(accessState([grant(now - 20, now - 1)], "FCPS", now), "expired");
  assert.equal(accessState([grant(now - 10, now + 10, "OTHER")], "FCPS", now), "expired", "wrong exam does not count");
  assert.equal(
    accessState([grant(now - 20, now - 1), grant(now + 5, now + 50)], "FCPS", now),
    "upcoming",
    "renewal starting later beats an expired grant",
  );
});

// Mirrors route.ts quiz save: dedupe ids, skip missing/invalid choices
// (non-integer or outside 0..4), score = correct count, xp = 10 right / 2 wrong.
const scoreQuiz = (ids, choices, correctById) => {
  let score = 0,
    xp = 0,
    attempted = 0;
  for (const id of new Set(ids)) {
    const correct = correctById[id],
      choice = choices[id];
    if (correct == null || !Number.isInteger(choice) || choice < 0 || choice > 4)
      continue;
    attempted++;
    const right = choice === correct;
    score += +right;
    xp += right ? 10 : 2;
  }
  return { score, xp, attempted };
};

test("quiz scoring", () => {
  const correct = { a: 0, b: 2, c: 4, d: 1 };
  assert.deepEqual(scoreQuiz(["a", "b", "c", "d"], { a: 0, b: 1, c: 4 }, correct),
    { score: 2, xp: 22, attempted: 3 }, "skipped d earns nothing");
  assert.deepEqual(scoreQuiz(["a", "a", "b"], { a: 0, b: 2 }, correct),
    { score: 2, xp: 20, attempted: 2 }, "duplicate ids counted once");
  assert.deepEqual(scoreQuiz(["a", "b", "c", "x"], { a: 5, b: -1, c: 1.5, x: 0 }, correct),
    { score: 0, xp: 0, attempted: 0 }, "invalid choices and unknown ids skipped");
  assert.deepEqual(scoreQuiz([], {}, correct), { score: 0, xp: 0, attempted: 0 });
});

test("study/chat images are lazy-loaded", () => {
  for (const f of ["src/app/study.tsx", "src/app/chat.tsx"]) {
    const src = readFileSync(new URL("../" + f, import.meta.url), "utf8");
    for (const tag of src.match(/<img\b[^>]*>/g) || [])
      assert.ok(tag.includes('loading="lazy"'), `${f}: img without lazy: ${tag}`);
  }
});
