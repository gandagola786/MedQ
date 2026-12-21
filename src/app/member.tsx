import { useState, useEffect } from "react";
import { ArrowRight, Download, Trophy } from "lucide-react";
import { stats, date, day, unique, exams } from "./data";
import { Logo } from "./home";
import { LockBox } from "./study";
export async function image(file: File, max = 800) {
  const bitmap = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(max / Math.max(bitmap.width, bitmap.height), 1);
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.83);
}
const errStyle = { color: "#b3261e", display: "block", marginTop: 4 } as const;
const phoneNorm = (n: unknown) =>
  String(n || "")
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^0/, "92");
export default function Member(c: any) {
  const {
      user: u,
      settings: s,
      api,
      go,
      page,
      admin,
      cat,
      next,
      notify,
      exam,
      setExam,
      qs,
      start,
    } = c,
    signup = page === "register",
    login = page === "login",
    verify = page === "verify-signup";
  const [busy, B] = useState(false),
    [scores, L] = useState<any[]>([]),
    [boardBusy, BB] = useState(false),
    [range, R] = useState("This week"),
    [avatar, A] = useState(u?.avatar || ""),
    [now, N] = useState(Date.now()),
    [ref, T] = useState(""),
    [showPw, SP] = useState(false),
    [errs, setErrs] = useState<Record<string, string>>({}),
    [readBusy, RB] = useState(""),
    [examDate, setExamDate] = useState(""),
    [plannerBusy, setPlannerBusy] = useState(""),
    [plannerErr, setPlannerErr] = useState(""),
    [deleteReason, setDeleteReason] = useState(""),
    [deleteConfirm, setDeleteConfirm] = useState(false),
    [deleteSent, setDeleteSent] = useState(false),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    if (page === "leaderboard") {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      if (range === "This week")
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      if (range === "This month") d.setDate(1);
      BB(true);
      api("board", { from: range === "All time" ? 0 : d.getTime() })
        .then((r: any) => L(r?.scores || []))
        .finally(() => BB(false));
    }
    if (verify) {
      const t = setInterval(() => N(Date.now()), 1000);
      return () => clearInterval(t);
    }
    if (page === "refer" && u) T(location.origin + "/register?ref=" + u.id);
  }, [range, page]);
  useEffect(() => {
    if (!u?.id) return;
    const local = localStorage.getItem("medq-exam-date-" + u.id) || "";
    setExamDate(u.examDate || local);
    // Migrate a date saved on this device before exam dates lived on the
    // account, so the dashboard countdown picks it up everywhere.
    if (!u.examDate && /^\d{4}-\d{2}-\d{2}$/.test(local))
      api("profile", { examDate: local });
  }, [u?.id]);
  const pathways = exams,
    select = pathways.length > 1 ? (
      <label>
        Exam
        <select
          aria-label="Exam"
          value={exam}
          onChange={(e) => setExam(e.target.value)}
        >
          {pathways.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    ) : null;
  function fieldError(name: string) {
    return errs[name] ? (
      <small id={"err-" + name} role="alert" style={errStyle}>
        {errs[name]}
      </small>
    ) : null;
  }
  function field(
    name: string,
    label: string,
    type = "text",
    optional = false,
    value?: string,
  ) {
    const inputId = "member-field-" + name;
    return (
      <div className="memberField">
        <label htmlFor={inputId}>{label}</label>
        <input
          id={inputId}
          required={!optional}
          name={name}
          type={type === "password" && showPw ? "text" : type}
          defaultValue={value}
          maxLength={150}
          autoComplete={
            name === "email"
              ? "email"
              : name === "name"
                ? "name"
                : name === "mobile"
                  ? "tel"
                  : name === "code"
                    ? "one-time-code"
                    : type === "password"
                      ? login || name === "current"
                        ? "current-password"
                        : "new-password"
                      : "off"
          }
          inputMode={type === "tel" ? "tel" : name === "code" ? "numeric" : undefined}
          aria-invalid={!!errs[name]}
          aria-describedby={errs[name] ? "err-" + name : undefined}
          onChange={() =>
            errs[name] && setErrs((old) => ({ ...old, [name]: "" }))
          }
          onBlur={
            name === "mobile" && signup
              ? async (e) => {
                  const v = e.target.value.trim();
                  if (!v) return;
                  if (!/^\d{9,15}$/.test(phoneNorm(v)))
                    return setErrs((old) => ({
                      ...old,
                      mobile:
                        "Enter your WhatsApp number with country code, e.g. +92 3xx xxxxxxx.",
                    }));
                  const r = await api("mobile", { mobile: v });
                  setErrs((old) => ({
                    ...old,
                    mobile: r?.taken ? "This number is already registered. Log in instead." : "",
                  }));
                }
              : undefined
          }
        />
        {type === "password" && (
          <button
            type="button"
            className="pwToggle"
            aria-pressed={showPw}
            aria-controls={inputId}
            onClick={() => SP(!showPw)}
          >
            {showPw ? "Hide password" : "Show password"}
          </button>
        )}
        {fieldError(name)}
      </div>
    );
  }
  function validate(action: string, f: any) {
    const e: Record<string, string> = {},
      has = (k: string) => k in f,
      val = (k: string) => String(f[k] ?? "").trim();
    if (has("name") && !val("name")) e.name = "Enter your full name.";
    if (has("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email")))
      e.email = "Enter a valid email address.";
    if (has("mobile") && !/^\d{9,15}$/.test(phoneNorm(f.mobile)))
      e.mobile = "Enter your WhatsApp number with country code, e.g. +92 3xx xxxxxxx.";
    if (has("current") && !val("current"))
      e.current = "Enter your current password.";
    if (has("password")) {
      if (!val("password")) e.password = "Enter your password.";
      else if (
        action !== "login" &&
        !/^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(String(f.password))
      )
        e.password = "Use 8+ characters, including a letter and a number.";
    }
    if (has("confirm") && f.password !== f.confirm)
      e.confirm = "Passwords do not match.";
    if (has("code")) {
      if (!val("code")) e.code = "Enter the code.";
      else if (action === "reset" && !/^\d{6}$/.test(val("code")))
        e.code = "Enter the 6-digit code.";
      else if (!/^\d+$/.test(val("code"))) e.code = "The code is numbers only.";
    }
    if (action === "redeem" && !val("voucher"))
      e.voucher = "Enter your voucher code.";
    return e;
  }
  function form(action: string, body: any, title: string) {
    return (
      <form
        className="card stack narrow"
        noValidate
        aria-busy={busy}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const fields = Object.fromEntries(new FormData(e.currentTarget)),
            problems = validate(action, fields);
          if (Object.keys(problems).length) {
            setErrs(problems);
            (
              e.currentTarget.querySelector(
                `[name="${Object.keys(problems)[0]}"]`,
              ) as HTMLElement | null
            )?.focus();
            return;
          }
          setErrs({});
          B(true);
          try {
            const r = await api(action, {
              ...fields,
              exam,
              avatar,
              hidden: !!fields.hidden,
              ref: localStorage.getItem("ref"),
            });
            if (!r) {
              const near: Record<string, [string, string]> = {
                login: ["password", "Check your email and password, then try again."],
                password: ["current", "Check your current password and the new password rules."],
                verify: ["code", "That code did not work. Check it, or request a new one."],
                reset: ["code", "Check the code and your email, then try again."],
                redeem: ["voucher", "Check this voucher code — it may be used or expired."],
              };
              setErrs({
                _form:
                  "That did not go through. Nothing was cleared — check the details and try again.",
                ...(near[action] ? { [near[action][0]]: near[action][1] } : {}),
              });
              return;
            }
            if (action === "forgot") {
              notify("If this email is registered, a 6-digit reset code has been created. Check your email or ask support/admin for the code.");
              go("reset-password");
              return;
            }
            if (action === "reset") {
              notify("Password reset. Please log in.");
              go("login");
              return;
            }
            if (action === "login" || action === "register") {
              if (admin) return;
              if (signup) {
                if (s.otp) {
                  go("verify-signup");
                  await api("otp");
                  return;
                }
                notify(s.days ? `Your ${s.days}-day trial has started.` : "Your account is ready.");
              }
              go(next || "practice");
            } else {
              notify(
                action === "verify"
                  ? "Mobile verified."
                  : action === "redeem"
                    ? "Voucher redeemed — access updated below."
                    : "Saved successfully.",
              );
              if (action === "password" || action === "verify") go("account");
            }
          } finally {
            B(false);
          }
        }}
      >
        {body}
        {errs._form && (
          <p className="notice" role="alert">
            {errs._form}
          </p>
        )}
        <button className="primary" disabled={busy} aria-busy={busy}>
          {busy ? "Please wait…" : title} {!busy && <ArrowRight />}
        </button>
      </form>
    );
  }
  function planner() {
    const target = examDate ? new Date(examDate + "T00:00:00") : null,
      today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysLeft =
      target && !isNaN(target.getTime())
        ? Math.round((target.getTime() - today.getTime()) / day)
        : null;
    return (
      <div className="card stack">
        <h3>Study planner</h3>
        <label>
          Your FCPS Part 1 exam date
          <input
            type="date"
            value={examDate}
            min={date()}
            aria-invalid={!!plannerErr}
            aria-describedby={plannerErr ? "err-examDate" : undefined}
            onChange={(e) => {
              setExamDate(e.target.value);
              setPlannerErr("");
            }}
          />
          {plannerErr && (
            <small id="err-examDate" role="alert" style={errStyle}>
              {plannerErr}
            </small>
          )}
        </label>
        {daysLeft !== null && !plannerErr && (
          <p>
            {daysLeft > 0
              ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} to go — about ${Math.floor(daysLeft / 7)} week${Math.floor(daysLeft / 7) === 1 ? "" : "s"}${daysLeft % 7 ? ` and ${daysLeft % 7} day${daysLeft % 7 === 1 ? "" : "s"}` : ""}.`
              : daysLeft === 0
                ? "Your exam is today. Best of luck."
                : "That date has passed — set your next exam date."}
          </p>
        )}
        <div className="row">
          <button
            className="primary"
            disabled={busy || !!plannerBusy}
            aria-busy={plannerBusy === "save"}
            onClick={async () => {
              if (!examDate || daysLeft === null)
                return setPlannerErr("Choose your exam date.");
              if (daysLeft < 0)
                return setPlannerErr("Choose a date in the future.");
              setPlannerBusy("save");
              try {
                // Saved on the account (dashboard reads u.examDate);
                // localStorage stays only as an offline backup.
                if (await api("profile", { examDate })) {
                  localStorage.setItem("medq-exam-date-" + u.id, examDate);
                  setPlannerErr("");
                  notify("Exam date saved to your account.");
                } else
                  setPlannerErr(
                    "Could not save the exam date. Check your connection and try again.",
                  );
              } finally {
                setPlannerBusy("");
              }
            }}
          >
            {plannerBusy === "save" ? "Saving…" : "Save exam date"}
          </button>
          {examDate && (
            <button
              disabled={busy || !!plannerBusy}
              aria-busy={plannerBusy === "clear"}
              onClick={async () => {
                setPlannerBusy("clear");
                try {
                  if (await api("profile", { examDate: "" })) {
                    localStorage.removeItem("medq-exam-date-" + u.id);
                    setExamDate("");
                    setPlannerErr("");
                    notify("Exam date cleared.");
                  } else
                    setPlannerErr(
                      "Could not clear the exam date. Try again.",
                    );
                } finally {
                  setPlannerBusy("");
                }
              }}
            >
              {plannerBusy === "clear" ? "Clearing…" : "Clear date"}
            </button>
          )}
        </div>
      </div>
    );
  }
  function deletion() {
    return (
      <details className="card stack">
        <summary>Delete my account</summary>
        {deleteSent ? (
          <p className="notice" role="status">
            Your account deletion request has been sent to MedQ support. They
            will verify it is you before deleting anything — watch for a reply
            on your registered email / WhatsApp number.
          </p>
        ) : (
          <>
            <p>
              Send a deletion request to MedQ support through our contact
              inbox. Support verifies your identity first, then permanently
              deletes your account, progress and subscription records. This
              cannot be undone.
            </p>
            <label>
              Reason (optional)
              <textarea
                value={deleteReason}
                maxLength={1000}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Anything support should know?"
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={deleteConfirm}
                aria-invalid={!!errs.deleteConfirm}
                onChange={(e) => {
                  setDeleteConfirm(e.target.checked);
                  setErrs((old) => ({ ...old, deleteConfirm: "" }));
                }}
              />{" "}
              I understand my account and progress will be permanently deleted.
            </label>
            {fieldError("deleteConfirm")}
            {errs._delete && (
              <p className="notice" role="alert">
                {errs._delete}
              </p>
            )}
            <div className="row">
              <button
                className="primary"
                disabled={busy}
                aria-busy={busy}
                onClick={async () => {
                  if (!deleteConfirm)
                    return setErrs((old) => ({
                      ...old,
                      deleteConfirm:
                        "Tick the box to confirm you want your account deleted.",
                    }));
                  B(true);
                  try {
                    const r = await api("contact", {
                      name: u.name,
                      email: u.email,
                      message:
                        `Account deletion request\nAccount ID: ${u.id}\nEmail: ${u.email}\nMobile: ${u.mobile}\nExam: FCPS Part 1` +
                        (deleteReason.trim()
                          ? `\nReason: ${deleteReason.trim()}`
                          : ""),
                    });
                    if (r) {
                      setDeleteSent(true);
                      notify("Deletion request sent to support.");
                    } else
                      setErrs((old) => ({
                        ...old,
                        _delete:
                          "The request did not go through. Your text is still here — try again, or use Contact / private support below.",
                      }));
                  } finally {
                    B(false);
                  }
                }}
              >
                {busy ? "Sending…" : "Send deletion request"}
              </button>
              <button disabled={busy} onClick={() => go("contact")}>
                Contact support
              </button>
              <button disabled={busy} onClick={() => go("chat")}>
                Private support chat
              </button>
            </div>
          </>
        )}
      </details>
    );
  }
  if (page === "forgot-password" || page === "reset-password")
    return (
      <div className="stack center">
        {page === "forgot-password"
          ? form(
              "forgot",
              <>
                <h2>Forgot password?</h2>
                <p>Enter your email for a 6-digit code.</p>
                {field("email", "Email", "email")}
              </>,
              "Send reset code",
            )
          : form(
              "reset",
              <>
                <h2>Reset password</h2>
                <p>Enter code + new password.</p>
                {field("email", "Email", "email")}
                {field("code", "6-digit code")}
                {field("password", "New password · 8+ characters, letter and number", "password")}
                {field("confirm", "Confirm password", "password")}
              </>,
              "Reset password",
            )}
        <button onClick={() => go("login")}>Back to log in</button>
      </div>
    );
  if ((signup || login) && u && !admin)
    return (<div className="card stack center"><h2>You are already logged in.</h2><button className="primary" onClick={() => go("account")}>My account</button></div>);
  if (signup || login)
    return (
      <div className="stack center">
        {admin && <Logo />}
        {form(
          signup ? "register" : "login",
          <>
            <h2>
              {admin
                ? "Admin sign in"
                : signup
                  ? "Create your account"
                  : "Welcome back"}
            </h2>
            {next && <p>Log in to open {next.replaceAll("-"," ")}.</p>}
            {signup && field("name", "Full name")}
            {field("email", "Email", "email")}
            {signup && (
              <>
                {field("mobile", "WhatsApp number with country code", "tel")}
                {select}
              </>
            )}
            {field(
              "password",
              signup
                ? "Password · 8+ characters, letter and number"
                : "Password",
              "password",
            )}
            {signup
              ? field("voucher", "Voucher code (optional)", "text", true)
              : !admin && (
                  <label>
                    <input type="checkbox" name="remember" /> Remember me for 30
                    days
                  </label>
                )}
          </>,
          signup ? "Create account" : "Log in",
        )}
        {!admin && login && (
          <button onClick={() => go("forgot-password")}>Forgot password?</button>
        )}
        {!admin && (
          <button onClick={() => go(signup ? "login" : "register")}>
            {signup
              ? "Already registered? Log in"
              : "New to MedQ? Create an account"}
          </button>
        )}
      </div>
    );
  if (page === "leaderboard") {
    const rank = u ? scores.findIndex((r) => r.id === u.id) + 1 : 0;
    return (
      <div className="stack">
        <h2>
          <Trophy /> Leaderboard
        </h2>
        <div className="row">
          {["This week", "This month", "All time"].map((x) => (
            <button
              className={"chip " + (range === x ? "selected" : "")}
              aria-pressed={range === x}
              key={x}
              onClick={() => R(x)}
            >
              {x}
            </button>
          ))}
        </div>
        {u && (
          <div className="notice">
            {u.hidden
              ? "You are hidden from rankings."
              : rank
                ? "Your rank: #" + rank + " (" + range.toLowerCase() + ")"
                : "You are not ranked yet in this period — answer questions to earn XP."}
          </div>
        )}
        <div className="card stack" aria-busy={boardBusy}>
          {boardBusy
            ? "Loading rankings…"
            : scores.length
              ? scores.map((x, i) => (
                  <div className="line" key={x.id}>
                    <strong>
                      #{i + 1} · {x.name}
                    </strong>
                    {x.xp} XP
                  </div>
                ))
              : "No ranked students yet."}
        </div>
      </div>
    );
  }
  if (!u) return <button onClick={() => go("home")}>Return home</button>;
  const { xp, streak } = stats(u),
    active = u.access.filter((a: any) => a.end > now && a.exam === u.exam),
    currentAccess = active.filter((a: any) => a.start <= now),
    upcoming = active.filter((a: any) => a.start > now),
    latestEnd = active.length
      ? Math.max(...active.map((a: any) => a.end))
      : 0,
    lastEnd = u.access.length
      ? Math.max(...u.access.map((a: any) => a.end))
      : 0,
    daysLeft = latestEnd ? Math.ceil((latestEnd - now) / day) : 0,
    since = Math.floor((now - (u.sent || 0)) / 1000),
    accessLine = currentAccess.length
      ? `Premium access active until ${date(latestEnd)} · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`
      : upcoming.length
        ? `Premium access starts ${date(Math.min(...upcoming.map((a: any) => a.start)))} and runs until ${date(latestEnd)}`
        : lastEnd
          ? `Access expired on ${date(lastEnd)} — you are on preview`
          : "Preview access — no active subscription";
  if (verify)
    return (
      <div className="stack center">
        {form(
          "verify",
          <>
            <h2>Verify mobile</h2>
            <p>Enter the code sent to ••••{u.mobile.slice(-4)}</p>
            {field("code", "Verification code")}
          </>,
          "Verify",
        )}
        <button
          disabled={busy || since < 60}
          aria-busy={busy}
          onClick={async () => {
            B(true);
            try {
              if (await api("otp")) notify("Code requested");
            } finally {
              B(false);
            }
          }}
        >
          {busy ? "Please wait…" : "Resend code"}
          {since < 60 && ` (${60 - since}s)`}
        </button>
        {s.fallback && (
          <button
            disabled={busy || since < s.delay}
            onClick={async () => {
              B(true);
              try {
                await api("fallback");
              } finally {
                B(false);
              }
            }}
          >
            Send on WhatsApp
          </button>
        )}
        <button onClick={() => go("account")}>Verify later</button>
      </div>
    );
  if (page === "password")
    return form(
      "password",
      <>
        <h2>Change password</h2>
        {field("current", "Current password", "password")}
        {field(
          "password",
          "New password · 8+ characters, letter and number",
          "password",
        )}
        {field("confirm", "Confirm password", "password")}
      </>,
      "Save password",
    );
  if (page === "account")
    return (
      <div className="stack">
        <h2>My account</h2>
        <div className="card stack">
          <h3>
            {u.name}
          </h3>
          <p>
            {u.email} · Member since {date(u.created)} ·{" "}
            {u.verified ? "Verified" : "Not verified"}
          </p>
          {s.otp && !u.verified && (
            <button onClick={() => go("verify-signup")}>Verify mobile</button>
          )}
          <p>
            FCPS Part 1 · {accessLine}
          </p>
          <div className="row">
            {[
              ["subscription", "Subscription"],
              ["password", "Change password"],
              ["refer", "Refer & earn"],
              ["analytics", "Progress"],
            ].map(([x, label]) => (
              <button className="chip" key={x} onClick={() => go(x)}>
                {label}
              </button>
            ))}
            <button
              disabled={busy}
              aria-busy={busy}
              onClick={async () => {
                B(true);
                try {
                  await c.logout();
                } finally {
                  B(false);
                }
              }}
            >
              {busy ? "Please wait…" : "Log out"}
            </button>
          </div>
        </div>
        {form(
          "profile",
          <>
            <h3>Edit profile</h3>
            {field("name", "Name", "text", false, u.name)}
            {field("mobile", "Mobile", "tel", false, u.mobile)}
            {select}
            <label>
              Avatar
              <input
                type="file"
                accept="image/*"
                aria-invalid={!!errs.avatar}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    A(await image(f, 180));
                    setErrs((old) => ({ ...old, avatar: "" }));
                  } catch {
                    setErrs((old) => ({
                      ...old,
                      avatar: "That image could not be read. Try another photo.",
                    }));
                  }
                }}
              />
              {fieldError("avatar")}
            </label>
            {avatar && <img width={64} src={avatar} alt="Profile" />}
            <label>
              <input type="checkbox" name="hidden" defaultChecked={u.hidden} />{" "}
              Hide me from leaderboard
            </label>
          </>,
          "Save profile",
        )}
        {planner()}
        <details className="card">
          <summary>XP log</summary>
          {u.log.length ? (
            [...u.log].reverse().map((l: any, i) => (
              <p key={i}>
                {date(l.time)} · {l.q || "Daily login"} · +{l.xp} XP
              </p>
            ))
          ) : (
            <p>No XP yet.</p>
          )}
        </details>
        {deletion()}
      </div>
    );
  if (page === "subscription")
    return (
      <div className="stack">
        <h2>Subscription</h2>
        <div className="card stack">
          <h3>FCPS Part 1 · {currentAccess.length ? "Premium active" : upcoming.length ? "Premium upcoming" : "Preview"}</h3>
          <p className="notice" role="status">
            {accessLine}.
            {currentAccess.length
              ? " Full bank open."
              : upcoming.length
                ? " Until then you can use the preview questions."
                : " Preview only. Premium opens full bank."}
          </p>
          {u.access.length ? (
            [...u.access]
              .sort((a: any, b: any) => b.end - a.end)
              .map((x: any) => (
                <p key={x.id} className="line">
                  <span>
                    FCPS Part 1 · {x.type} · {date(x.start)} – {date(x.end)}
                  </span>
                  <strong>
                    {x.start > now
                      ? "Upcoming — starts " + date(x.start)
                      : x.end > now
                        ? "Active — " +
                          Math.ceil((x.end - now) / day) +
                          " days left, expires " +
                          date(x.end)
                        : "Expired " + date(x.end)}
                  </strong>
                </p>
              ))
          ) : (
            <p>No subscription or trial on this account yet.</p>
          )}
          <button className="primary" onClick={() => go("pricing")}>
            {active.length ? "Renew or extend access" : "View pricing & activate"}
          </button>
        </div>
        {form(
          "redeem",
          <>
            <h3>Redeem a voucher</h3>
            <p>Enter voucher code.</p>
            {select}
            {field("voucher", "Voucher code")}
          </>,
          "Redeem voucher",
        )}
      </div>
    );
  if (page === "refer") {
    const earned = u.friends.reduce((n: number, f: any) => n + f.days, 0);
    return (
      <div className="card stack">
        <h2>Refer & earn</h2>
        <div className="notice stack">
          <strong>Your referral link & reward</strong>
          <input
            readOnly
            value={ref}
            aria-label="Your referral link"
            onFocus={(e) => e.target.select()}
          />
          <p>
            You earn <strong>{s.referral} Premium days</strong> for every
            friend who registers with this link and verifies their mobile
            number. Days are added to your FCPS Part 1 access automatically.
          </p>
          <div className="row">
            <button
              disabled={!ref}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(ref);
                  setCopied(true);
                  notify("Referral link copied");
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  notify("Copy failed — tap the link and copy it manually.");
                }
              }}
            >
              {copied ? "Copied ✓" : "Copy link"}
            </button>
            <a href={"https://wa.me/?text=" + encodeURIComponent(ref)}>
              WhatsApp
            </a>
            <a href={"sms:?body=" + encodeURIComponent(ref)}>SMS</a>
          </div>
        </div>
        <strong>
          {u.friends.length} verified friend{u.friends.length === 1 ? "" : "s"} ·{" "}
          {earned} Premium days earned
        </strong>
        {u.friends.length ? (
          u.friends.map((x: any, i: number) => (
            <p key={i} className="line">
              <span>
                {x.name} · {date(x.time)}
              </span>
              <span>+{x.days} days</span>
            </p>
          ))
        ) : (
          <p>No referrals yet.</p>
        )}
      </div>
    );
  }
  if (page === "notifications") {
    const list = [...cat.Announcements].sort(
        (a: any, b: any) => (b.sentAt || 0) - (a.sentAt || 0),
      ),
      unread = list.filter((x: any) => !u.read.includes(x.id)).length;
    return (
      <div className="stack">
        <h2>Notifications</h2>
        <div className="row">
          <span>
            Newest first{unread ? ` · ${unread} unread` : " · all read"}
          </span>
          <button
            disabled={!unread || !!readBusy}
            aria-busy={readBusy === "all"}
            onClick={async () => {
              RB("all");
              try {
                if (await api("read", { ids: list.map((x: any) => x.id) }))
                  notify("All notifications marked as read.");
              } finally {
                RB("");
              }
            }}
          >
            {readBusy === "all" ? "Please wait…" : "Mark all as read"}
          </button>
        </div>
        {list.length ? (
          list.map((x: any) => {
            const isUnread = !u.read.includes(x.id);
            return (
              <button
                className="card stack"
                style={{ textAlign: "left", width: "100%" }}
                key={x.id}
                disabled={readBusy === x.id}
                aria-busy={readBusy === x.id}
                aria-label={`${isUnread ? "Unread: " : ""}${x.title}`}
                onClick={async () => {
                  if (!isUnread) return;
                  RB(x.id);
                  try {
                    await api("read", { ids: unique([...u.read, x.id]) });
                  } finally {
                    RB("");
                  }
                }}
              >
                <h3>
                  {isUnread && "● "}
                  {x.title}
                </h3>
                <p>{x.body}</p>
                <small>
                  {isUnread ? "Unread · " : ""}
                  {x.sentAt ? new Date(x.sentAt).toLocaleString() : ""}
                  {x.exam && x.exam !== "All" ? ` · ${x.exam}` : ""}
                </small>
              </button>
            );
          })
        ) : (
          <div className="card">No notifications yet.</div>
        )}
      </div>
    );
  }
  const attempts = u.log.filter((l: any) => l.q),
    correct = attempts.filter((l: any) => l.right).length,
    acc = (logs: any[]) =>
      logs.length
        ? Math.round((100 * logs.filter((l) => l.right).length) / logs.length)
        : 0,
    covered = qs.filter((q: any) => u.answers[q.id]),
    coverage = Math.round((100 * covered.length) / (qs.length || 1)),
    readiness = Math.round(0.7 * acc(attempts.slice(-100)) + 0.3 * coverage),
    level = Math.floor(xp / 100) + 1,
    qById = new Map<string, any>(qs.map((q: any) => [q.id, q])),
    weak = unique(qs.map((q: any) => q.chapter))
      .map((chapter) => {
        const rows = qs.filter(
          (q: any) => q.chapter === chapter && u.answers[q.id],
        );
        return {
          subject: rows[0]?.subject,
          chapter,
          n: rows.length,
          score: acc(rows.map((x: any) => u.answers[x.id])),
        };
      })
      .filter((r) => r.subject && r.n)
      .sort((a, b) => a.score - b.score || b.n - a.n),
    subjects = unique(qs.map((q: any) => q.subject))
      .map((subject) => {
        const rows = qs.filter(
          (q: any) => q.subject === subject && u.answers[q.id],
        );
        return {
          subject,
          n: rows.length,
          score: acc(rows.map((x: any) => u.answers[x.id])),
        };
      })
      .filter((r) => r.n)
      .sort((a, b) => a.score - b.score || b.n - a.n),
    quizPct = (q: any) =>
      q.ids?.length ? Math.round((100 * q.score) / q.ids.length) : 0,
    avgQuiz = u.history.length
      ? Math.round(
          u.history.reduce((n: number, q: any) => n + quizPct(q), 0) /
            u.history.length,
        )
      : 0,
    bestQuiz = u.history.length ? Math.max(...u.history.map(quizPct)) : 0,
    last7 = attempts.filter((l: any) => l.time >= now - 7 * day),
    questionRows = [...attempts].reverse().map((l: any) => {
      const q = qById.get(l.q);
      return {
        time: l.time,
        subject: q?.subject || "",
        chapter: q?.chapter || "",
        result: l.right ? "Correct" : "Incorrect",
        xp: l.xp,
      };
    });
  function download(kind: "csv" | "txt") {
    const summary: [string, string | number][] = [
        ["Name", u.name],
        ["Exam", "FCPS Part 1"],
        ["Report date", date()],
        ["Access", accessLine],
        ["Level", level],
        ["Questions attempted", attempts.length],
        ["Correct", correct],
        ["Incorrect", attempts.length - correct],
        ["Accuracy %", acc(attempts)],
        ["Recent 100 accuracy %", acc(attempts.slice(-100))],
        ["Coverage %", coverage],
        ["Questions covered", `${covered.length} of ${qs.length}`],
        ["Exam readiness %", readiness],
        ["Quizzes completed", u.history.length],
        ["Average quiz score %", avgQuiz],
        ["Best quiz score %", bestQuiz],
        ["Last 7 days attempted", last7.length],
        ["Last 7 days accuracy %", acc(last7)],
        ...(examDate ? [["Exam date", examDate] as [string, string]] : []),
      ],
      esc = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    let content: string;
    if (kind === "csv") {
      const rows: unknown[][] = [
        ["MedQ progress report"],
        ...summary,
        [],
        ["Weak topics", "Subject", "Attempted", "Score %"],
        ...weak.map((r) => [r.chapter, r.subject, r.n, r.score]),
        [],
        ["Subjects", "Attempted", "Score %"],
        ...subjects.map((r) => [r.subject, r.n, r.score]),
        [],
        ["Question history", "Date", "Subject", "Chapter", "Result", "XP"],
        ...questionRows.map((r) => [
          "",
          new Date(r.time).toISOString(),
          r.subject,
          r.chapter,
          r.result,
          r.xp,
        ]),
        [],
        ["Quiz history", "Date", "Title", "Score", "Questions", "Score %"],
        ...u.history.map((q: any) => [
          "",
          date(q.time),
          q.title,
          q.score,
          q.ids.length,
          quizPct(q),
        ]),
      ];
      content = rows.map((r) => r.map(esc).join(",")).join("\n");
    } else {
      content = [
        "MedQ — Progress report",
        ...summary.map(([k, v]) => `${k}: ${v}`),
        "",
        "Weak topics (weakest first)",
        ...(weak.length
          ? weak.map(
              (r) => `- ${r.subject} / ${r.chapter}: ${r.score}% (${r.n} attempted)`,
            )
          : ["- No attempts yet"]),
        "",
        "Subjects (weakest first)",
        ...(subjects.length
          ? subjects.map((r) => `- ${r.subject}: ${r.score}% (${r.n} attempted)`)
          : ["- No attempts yet"]),
        "",
        "Question history (newest first)",
        ...(questionRows.length
          ? questionRows.map(
              (r) =>
                `- ${new Date(r.time).toLocaleString()} · ${[r.subject, r.chapter].filter(Boolean).join(" / ") || "Question"} · ${r.result} · +${r.xp} XP`,
            )
          : ["- No attempts yet"]),
        "",
        "Quiz history",
        ...(u.history.length
          ? u.history.map(
              (q: any) =>
                `- ${date(q.time)} · ${q.title} · ${q.score}/${q.ids.length} (${quizPct(q)}%)`,
            )
          : ["- No quizzes completed yet"]),
      ].join("\n");
    }
    const url = URL.createObjectURL(
        new Blob([content], {
          type: kind === "csv" ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8",
        }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = `medq-progress-${date()}.${kind}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Progress report downloaded.");
  }
  return (
    <div className="stack">
      <h2>Progress</h2>
      <p>FCPS Part 1 · {accessLine}</p>
      <div className="tiles">
        {[
          ["Attempts", attempts.length],
          ["Accuracy", acc(attempts) + "%"],
          ["Coverage", coverage + "%"],
        ].map(([x, v]) => (
          <div className="card" key={x}>
            {x}
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="card stack">
        <div className="line"><span></span><button className="chip" onClick={() => go("leaderboard")}><Trophy size={16} /> Leaderboard</button></div>
        <h3>Detailed stats</h3>
        {[
          ["Correct / incorrect", `${correct} / ${attempts.length - correct}`],
          ["Recent 100 questions accuracy", acc(attempts.slice(-100)) + "%"],
          ["Questions covered", `${covered.length} of ${qs.length}`],
          ["Quizzes completed", u.history.length],
          ["Average quiz score", u.history.length ? avgQuiz + "%" : "—"],
          ["Best quiz score", u.history.length ? bestQuiz + "%" : "—"],
          [
            "Last 7 days",
            `${last7.length} attempted · ${acc(last7)}% correct`,
          ],
        ].map(([k, v]) => (
          <p className="line" key={k}>
            <span>{k}</span>
            <strong>{v}</strong>
          </p>
        ))}
        <div className="row">
          <button onClick={() => download("csv")}>
            <Download size={16} /> Download progress report (CSV)
          </button>
          <button onClick={() => download("txt")}>
            <Download size={16} /> Download progress report (text)
          </button>
        </div>
      </div>
      {planner()}
      {active.length ? (
        <div className="card stack">
          <h3>Exam readiness · {readiness}%</h3>
          <progress max={100} value={readiness} />
          <p>
            {attempts.length < 20
              ? "Preliminary"
              : attempts.length < 100
                ? "Limited"
                : "Reliable"}{" "}
            estimate · 70% recent accuracy + 30% coverage. Not a pass
            prediction.
          </p>
          <h3>Weak topics — focus next</h3>
          {!weak.length && "Complete your first session for recommendations."}
          {weak.slice(0, 5).map((r) => (
            <button
              className="line"
              key={r.subject + r.chapter}
              onClick={() => go("practice", r)}
            >
              <span>
                {r.subject} / {r.chapter} · {r.n} attempted
              </span>
              <span>
                {r.score}% <ArrowRight size={16} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <LockBox go={go} />
      )}
      <div className="card stack">
        <h3>Last 14 days</h3>
        <div className="bars">
          {Array.from({ length: 14 }, (_, j) => {
            const d = date(Date.now() - (13 - j) * day),
              rows = attempts.filter((l: any) => date(l.time) === d);
            return (
              <i
                key={j}
                title={`${d}: ${rows.length} attempted, ${rows.length ? acc(rows) : 0}% correct`}
                style={{ height: Math.max(3, (rows.length * 100) / Math.max(1, ...Array.from({ length: 14 }, (_, k) => attempts.filter((l: any) => date(l.time) === date(Date.now() - (13 - k) * day)).length))) + "%" }}
              />
            );
          })}
        </div>
        <small>Questions per day.</small>
        <h3>Weakest subjects</h3>
        {subjects.slice(0, 5).map((r) => (
          <button
            className="line"
            key={r.subject}
            onClick={() => go("practice", { subject: r.subject })}
          >
            <span>
              {r.subject} · {r.n} attempted
            </span>
            <span>
              {r.score}% <ArrowRight size={16} />
            </span>
          </button>
        ))}
        {!attempts.length && (
          <p>Answer questions to see progress.</p>
        )}
      </div>
      <details className="card stack">
        <summary>Question history ({attempts.length})</summary>
        {questionRows.length ? (
          <>
            {questionRows.slice(0, 50).map((r, i) => (
              <p className="line" key={i}>
                <span>
                  {new Date(r.time).toLocaleString()} ·{" "}
                  {[r.subject, r.chapter].filter(Boolean).join(" / ") ||
                    "Question"}
                </span>
                <span>
                  {r.result} · +{r.xp} XP
                </span>
              </p>
            ))}
            {questionRows.length > 50 && (
              <small>
                Showing the latest 50 of {questionRows.length}. The full
                history is in the downloadable report above.
              </small>
            )}
          </>
        ) : (
          <p>No questions attempted yet.</p>
        )}
      </details>
      <h3>Quiz history</h3>
      {u.history.length ? (
        u.history.map((q: any) => (
          <button
            key={q.id}
            className="card stack"
            onClick={() => start({ ...q, pos: 0 })}
          >
            {date(q.time)} · {q.title} · {q.score}/{q.ids.length} · Review
            <progress value={q.score} max={q.ids.length} />
          </button>
        ))
      ) : (
        <div className="card">No quizzes completed yet.</div>
      )}
    </div>
  );
}
