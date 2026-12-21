import { askConfirm, askPrompt } from "./dialog";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./home";
import { unique, date, day, exams, belongs, stats, normText, questionIssues, validWhatsApp } from "./data";
import { image } from "./member";
import { Tree, Bulk } from "./curator";
import Chat from "./chat";
import Papa from "papaparse";
const fields: any = {
  Curriculum: "exam subject chapter topic description",
  Questions:
    "exam subject chapter topic stem why pearl highYield preview reviewed",
  Flashcards: "exam subject chapter front back",
  FlashSubjects: "exam title description color",
  Lessons: "exam subject parent title body",
  Papers: "exam subject title year ids",
  Rooms: "title body",
  Announcements: "exam title body",
  Pricing: "exam price days",
  Settings:
    "days referral currency whatsapp cta chat topics multiChapter poolFilters timedMode explanations otp sms sender template fallback delay expiry limit",
  Students: "name email mobile password test muted removed hidden",
};
const labels: any = {
  days: "Duration in days",
  referral: "Referral reward (days)",
  ids: "Question IDs in order, separated by commas",
  why: "Explanation",
  stem: "Question",
  preview: "Free preview",
  highYield: "High yield",
  whatsapp: "WhatsApp number including country code",
  cta: "Activation message",
  topics: "Enable topic selection (topic level on/off)",
  multiChapter: "Allow selecting multiple chapters",
  poolFilters: "Show question-pool filters (All / Wrong / Bookmarked)",
  timedMode: "Allow timed-exam mode in practice",
  explanations: "Show explanations & pearls after answering",
  color: "Subject colour (hex, optional)",
  description: "Description shown to students",
  otp: "Require verification before trial",
  sms: "Use httpSMS",
  sender: "SMS sender number",
  template: "SMS template · include {code}",
  fallback: "Enable OTP.com",
  delay: "Fallback delay (seconds)",
  expiry: "Code expiry (minutes)",
  limit: "Send limit per hour",
  password: "Reset password (optional)",
  test: "Test student",
  exam: "Exam",
  parent: "Parent topic",
};
const statuses = ["Draft", "Published", "Archived", "Deleted"],
  studentStates = ["Active", "Disabled", "Deleted"],
  flags =
    "test muted removed hidden highYield preview reviewed chat topics multiChapter poolFilters timedMode explanations otp sms fallback".split(
      " ",
    );
const gold = "#b8860b",
  ink = "#111111",
  sectionHead: any = {
    margin: "4px 0 0",
    paddingBottom: 6,
    borderBottom: `2px solid ${gold}`,
    color: ink,
    fontSize: 15,
    letterSpacing: ".04em",
    textTransform: "uppercase",
  },
  navHead: any = {
    margin: "14px 8px 4px",
    color: gold,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: ".12em",
    textTransform: "uppercase",
  },
  missingTag: any = {
    color: "#8a2b12",
    fontWeight: 800,
    fontSize: 12,
    marginLeft: 8,
  },
  tabLabels: any = {
    FlashSubjects: "Flashcard subjects",
    Reports: "Question reports",
    Inbox: "Contact inbox",
    Resets: "Password resets",
    Imports: "Import / export",
    Audit: "Audit log",
  },
  navSections: [string, string[]][] = [
    ["Dashboard", ["Dashboard"]],
    ["Questions", ["Questions", "Reports"]],
    ["Curriculum", ["Curriculum"]],
    ["Learning", ["Lessons", "Flashcards", "FlashSubjects"]],
    ["Papers", ["Papers"]],
    ["Students", ["Students"]],
    ["Subscriptions", ["Subscriptions"]],
    ["Payments", ["Pricing", "Vouchers"]],
    ["Community", ["Community", "Rooms"]],
    ["Communications", ["Announcements", "Inbox", "Resets"]],
    ["Settings", ["Settings"]],
    ["Data", ["Imports", "Audit"]],
  ];
const id = () => Math.random().toString(36).slice(2),
  name = (x: any) =>
    x.stem ||
    x.front ||
    x.title ||
    x.name ||
    x.reason ||
    x.action ||
    x.exam ||
    x.id;
function download(data: any, file: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = "MedQ-" + file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function csv(rows: any[]) {
  return Papa.unparse(
    rows.map((x) =>
      Object.fromEntries(
        Object.entries(x).map(([k, v]) => [
          k,
          typeof v === "object" ? JSON.stringify(v) : v,
        ]),
      ),
    ),
    { escapeFormulae: true },
  );
}
export default function Admin(props: any) {
  const { cat, api, logout, notify } = props,
    [panel, P] = useState<any>({
      Students: [],
      Reports: [],
      Vouchers: [],
      Audit: [],
      Inbox: [],
      Resets: [],
      Health: null,
    }),
    [ann, Ann] = useState<any>({ title: "", body: "", exam: "All" }),
    [tab, T] = useState("Dashboard"),
    [edit, E] = useState<any>(null),
    [search, Q] = useState(""),
    [filter, F] = useState(""),
    [subject, S] = useState(""),
    [exam, X] = useState(""),
    [sel, J] = useState<string[]>([]),
    [page, N] = useState(0),
    [preview, V] = useState<any[]>([]),
    [mode, M] = useState("Skip duplicates"),
    [loading, L] = useState(""),
    [sub, B] = useState<any>({ exam: exams[0], days: 90, type: "Premium" }),
    [look, H] = useState<any>(null),
    [queue, QQ] = useState(""),
    [publishBusy, PB] = useState(""),
    [pendingDraft, PD] = useState<any>(null),
    [autosavedAt, AA] = useState(""),
    openedEdit = useRef("");
  async function run(a: string, b: any = {}) {
    const r = await api(a, b);
    if (r?.panel) P(r.panel);
    return !!r;
  }
  useEffect(() => {
    run("dashboard");
    const slug = location.pathname.split("/").pop()?.replace(".php", "") || "";
    const links: any = {
      mcqs: "Questions",
      students: "Students",
      subjects: "Curriculum",
      specialties: "Curriculum",
      topics: "Curriculum",
      subtopics: "Curriculum",
      "past-papers": "Papers",
      learn: "Lessons",
      notifications: "Announcements",
      "quality-queue": "Reports",
      "mcq-drafts": "Questions",
    };
    const section =
      links[slug] ||
      [
        ...Object.keys(cat),
        "Subscriptions",
        "Vouchers",
        "Reports",
        "Community",
        "Audit",
        "Imports",
      ].find((x) => x.toLowerCase() === slug);
    if (section) tabTo(section);
    if (slug === "mcq-drafts") F("Draft");
  }, []);
  // Editor autosave: draft MCQ kept on this device until saved.
  useEffect(() => {
    if (!edit?.id || tab !== "Questions") {
      if (!edit) openedEdit.current = "";
      return;
    }
    const key =
      "medq-admin-draft-" +
      (cat.Questions.some((x: any) => x.id === edit.id)
        ? edit.id
        : "new-question");
    if (openedEdit.current !== edit.id) {
      openedEdit.current = edit.id;
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const d = JSON.parse(raw);
          if (d.edit && JSON.stringify(d.edit) !== JSON.stringify(edit))
            queueMicrotask(() => PD({ ...d, key, forId: edit.id }));
        }
      } catch {}
      return;
    }
    if (pendingDraft?.forId === edit.id) return;
    const t = setTimeout(() => {
      try {
        let payload = JSON.stringify({ edit, at: Date.now() });
        if (payload.length > 1500000) {
          const { pictures, images, ...rest } = edit;
          payload = JSON.stringify({
            edit: rest,
            at: Date.now(),
            imagesOmitted: true,
          });
        }
        localStorage.setItem(key, payload);
        AA(edit.id + " " + new Date().toLocaleTimeString());
      } catch {}
    }, 600);
    return () => clearTimeout(t);
  }, [edit, tab, pendingDraft]);
  const students = panel.Students,
    people = students.filter((x: any) => !x.test),
    subscribers = people.flatMap((x: any) =>
      x.access.map((a: any) => ({
        ...a,
        userId: x.id,
        name: x.name,
        email: x.email,
        status: a.end > Date.now() ? "Active" : "Expired",
      })),
    ),
    isQ = tab === "Questions",
    student = tab === "Students",
    settings = tab === "Settings",
    columns = fields[tab]?.split(" ") || [],
    data: any[] =
      cat[tab] || panel[tab] || (tab === "Subscriptions" ? subscribers : []),
    states = student
      ? studentStates
      : tab === "Inbox"
        ? ["New", "Read", "Done"]
        : tab === "Reports"
        ? ["Pending", "Reviewed", "Resolved", "Dismissed"]
        : tab === "Subscriptions"
          ? ["Active", "Expired"]
          : statuses,
    paths = exams,
    subjects = unique(
      cat.Curriculum.filter((x: any) => belongs(x, "exam", exam)).map(
        (x: any) => x.subject,
      ),
    ),
    needsReview = (x: any) =>
      x.status !== "Published" || !x.reviewed || questionIssues(x).length > 0,
    queueCounts = {
      all: cat.Questions.length,
      Draft: cat.Questions.filter((x: any) => x.status === "Draft").length,
      "Needs review": cat.Questions.filter(needsReview).length,
      Published: cat.Questions.filter((x: any) => x.status === "Published")
        .length,
    },
    rows = data.filter(
      (x) =>
        (!search ||
          JSON.stringify(x).toLowerCase().includes(search.toLowerCase())) &&
        (!filter || x.status === filter) &&
        (!isQ ||
          !queue ||
          (queue === "Needs review" ? needsReview(x) : x.status === queue)) &&
        belongs(x, "subject", subject) &&
        belongs(x, "exam", exam),
    ),
    base: any = Object.fromEntries(
      columns.map((k: string) => [
        k,
        flags.includes(k) ? false : k === "exam" ? "All" : "",
      ]),
    );
  if (isQ)
    Object.assign(base, {
      options: ["", "", "", "", ""],
      notes: ["", "", "", "", ""],
      correct: 0,
    });
  function tabTo(x: string) {
    T(x);
    N(0);
    Q("");
    F("");
    QQ("");
    S("");
    X("");
    J([]);
    V([]);
    E(null);
  }
  async function commit(next: any[], report?: any) {
    if (await run("catalog", { collection: tab, rows: next, report })) {
      if (edit?.id) {
        localStorage.removeItem("medq-admin-draft-" + edit.id);
        localStorage.removeItem("medq-admin-draft-new-question");
      }
      PD(null);
      AA("");
      notify("Changes saved");
      E(null);
      J([]);
      V([]);
      return true;
    }
  }
  async function bulk(status: string) {
    if (student) {
      await run("student", { ids: sel, status });
      J([]);
    } else if (status === "Published" && isQ) {
      const targets = data.filter((x) => sel.includes(x.id));
      await bulkPublish(targets, "selected");
      J([]);
    } else
      await commit(
        data.map((x) =>
          sel.includes(x.id)
            ? {
                ...x,
                ...(status === "Reviewed" ? { reviewed: true } : { status }),
              }
            : x,
        ),
      );
  }
  async function bulkPublish(targets: any[], label: string) {
    const ready = targets.filter((x) => !questionIssues(x).length),
      flagged = targets.filter((x) => questionIssues(x).length);
    if (!targets.length) return notify("No questions to publish.");
    if (!ready.length)
      return notify(
        `Nothing published — all ${flagged.length} flagged: ${flagged
          .slice(0, 3)
          .map((x) => `${x.id} (${questionIssues(x).join(", ")})`)
          .join("; ")}`,
      );
    if (
      !(await askConfirm(
        `Publish ${ready.length} question(s)${flagged.length ? `? ${flagged.length} flagged will stay unpublished (${flagged
          .slice(0, 3)
          .map((x) => `${x.id}: ${questionIssues(x).join(", ")}`)
          .join("; ")}${flagged.length > 3 ? "; …" : ""})` : "?"}`,
        label,
        "Publish",
      ))
    )
      return;
    PB(label);
    try {
      const ids = new Set(ready.map((x) => x.id));
      if (
        await commit(
          data.map((x) => (ids.has(x.id) ? { ...x, status: "Published" } : x)),
        )
      )
        notify(
          `${ready.length} published${flagged.length ? ` · ${flagged.length} flagged, left unpublished` : ""}`,
        );
    } finally {
      PB("");
    }
  }
  function change(k: string, v: any) {
    E({ ...edit, [k]: v });
  }
  function field(k: string, missing = false, tagText = "⚠ Missing") {
    const title =
        settings && k === "days"
          ? "Free trial days"
          : labels[k] || k[0].toUpperCase() + k.slice(1),
      value = edit[k] ?? "",
      update = (e: any) => change(k, e.target.value),
      tag = missing ? <span style={missingTag}>{tagText}</span> : null,
      warnStyle = missing
        ? { borderColor: "#8a2b12", outline: "1px solid #8a2b12" }
        : undefined;
    if (flags.includes(k))
      return (
        <label key={k}>
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => change(k, e.target.checked)}
          />{" "}
          {title}
          {tag}
        </label>
      );
    if (k === "ids" || ["body", "stem", "why", "back", "front"].includes(k))
      return (
        <label key={k}>
          {title}
          {tag}
          <textarea
            value={value}
            onChange={update}
            aria-invalid={missing || undefined}
            style={warnStyle}
          />
        </label>
      );
    const values =
      k === "exam"
        ? ["All", ...paths]
        : k === "subject"
          ? subjects
          : k === "chapter"
            ? unique(
                cat.Curriculum.filter((r: any) =>
                  belongs(r, "subject", edit.subject),
                ).map((r: any) => r.chapter),
              )
            : k === "topic"
              ? unique(
                  cat.Curriculum.filter((r: any) =>
                    belongs(r, "chapter", edit.chapter),
                  ).map((r: any) => r.topic),
                )
              : [];
    return (
      <label key={k}>
        {title}
        {tag}
        <input
          aria-invalid={missing || undefined}
          style={warnStyle}
          list={"list-" + k}
          type={
            k === "password"
              ? "password"
              : [
                    "price",
                    "days",
                    "referral",
                    "expiry",
                    "delay",
                    "limit",
                  ].includes(k)
                ? "number"
                : "text"
          }
          min={0}
          value={value}
          onChange={update}
        />
        <datalist id={"list-" + k}>
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </datalist>
      </label>
    );
  }
  async function submit(e: any) {
    e.preventDefault();
    if (student) {
      if (
        await run("student", {
          ids: [edit.id],
          ...Object.fromEntries(
            [...columns, "status"].map((k: string) => [k, edit[k]]),
          ),
        })
      )
        E(null);
      return;
    }
    const x = { ...edit };
    if (tab === "Curriculum" && !x.subject)
      return notify("Enter the subject name.");
    if (isQ && (!x.stem || x.options.some((o: string) => !o)))
      return notify("Enter a question and five answer choices.");
    if (tab === "Papers") {
      x.ids = String(x.ids)
        .split(",")
        .map((v: string) => v.trim())
        .filter(Boolean);
      if (
        !x.ids.length ||
        x.ids.some((v: string) => !cat.Questions.some((r: any) => r.id === v))
      )
        return notify("Check question IDs.");
    }
    if (tab === "Pricing") {
      x.price = Number(x.price);
      x.days = Number(x.days);
      if (!paths.includes(x.exam))
        return notify("Pricing is for FCPS Part 1 only.");
      if (!(x.price > 0) || x.price > 1000000)
        return notify("Enter a price above 0 (e.g. 3000).");
      if (!Number.isInteger(x.days) || x.days < 1 || x.days > 3650)
        return notify("Enter a duration of 1-3650 days (e.g. 90).");
    }
    if (settings) {
      for (const k of ["days", "referral", "delay", "expiry", "limit"])
        x[k] = Number(x[k]);
      if (!validWhatsApp(x.whatsapp))
        return notify(
          "WhatsApp number must include the country code, e.g. +92 3xx xxxxxxx.",
        );
      if (!String(x.currency || "").trim())
        return notify("Enter the currency label (e.g. Rs).");
      if (
        [x.days, x.referral].some((n) => !Number.isInteger(n) || n < 0 || n > 3650)
      )
        return notify("Trial and referral days must be whole numbers, 0-3650.");
      if (x.otp && !x.sms && !x.fallback)
        return notify(
          "Enable an SMS or WhatsApp OTP channel before requiring verification.",
        );
      if (x.sms && !String(x.template || "").includes("{code}"))
        return notify("SMS template must include {code}.");
      if (x.sms && !String(x.sender || "").trim())
        return notify("Enter the SMS sender number, or turn httpSMS off.");
      if (
        !Number.isInteger(x.delay) || x.delay < 0 || x.delay > 3600 ||
        !Number.isInteger(x.expiry) || x.expiry < 1 || x.expiry > 60 ||
        !Number.isInteger(x.limit) || x.limit < 1 || x.limit > 20
      )
        return notify("Check OTP delay (0-3600s), expiry (1-60 min) and limit (1-20/hour).");
    }
    await commit(
      data.some((v) => v.id === x.id)
        ? data.map((v) => (v.id === x.id ? x : v))
        : [...data, x],
    );
  }
  async function file(f: File) {
    try {
      let a: any[];
      if (f.name.endsWith(".json")) a = JSON.parse(await f.text());
      else if (f.name.endsWith(".xlsx")) {
        const [h, ...r] = await (
          await import("read-excel-file/browser")
        ).readSheet(f);
        a = r.map((x) =>
          Object.fromEntries(h.map((k, i) => [String(k), x[i] ?? ""])),
        );
      } else
        a = Papa.parse(await f.text(), {
          header: true,
          skipEmptyLines: true,
        }).data;
      // Per-row validation: bad rows are flagged in the preview table
      // instead of rejecting the whole file; only valid rows import.
      const existing = new Set(
          data.map((x: any) => normText(x.stem || x.front || x.title || "")),
        ),
        seenInFile = new Set<string>();
      const parsed = a.map((r: any, rowIndex: number) => {
        const errors: string[] = [],
          warnings: string[] = [];
        const x: any = {
          ...base,
          ...r,
          id: r.id || id(),
          status: statuses.includes(r.status) ? r.status : "Draft",
        };
        for (const k of ["options", "notes", "ids", "pictures", "images"])
          if (typeof x[k] === "string" && x[k])
            try {
              x[k] = x[k].startsWith("[") ? JSON.parse(x[k]) : x[k].split("|");
            } catch {
              errors.push(`${k} is not a valid list`);
              x[k] = [];
            }
        for (const k of flags) if (k in x) x[k] = String(x[k]) === "true";
        if (isQ) {
          if (!Array.isArray(x.options) || !x.options.some((o: any) => o))
            x.options = ["A", "B", "C", "D", "E"].map(
              (L, i) => r["option" + L] ?? r[L] ?? r["option" + (i + 1)] ?? "",
            );
          x.options = (Array.isArray(x.options) ? x.options : []).map(
            (o: any) => String(o ?? "").trim(),
          );
          const rawCorrect = String(r.correct ?? "").trim();
          x.correct = /^[A-Ea-e]$/.test(rawCorrect)
            ? "ABCDE".indexOf(rawCorrect.toUpperCase())
            : rawCorrect === ""
              ? NaN
              : +rawCorrect;
          if (!String(x.stem || "").trim()) errors.push("missing stem");
          if (x.options.length !== 5 || x.options.some((o: string) => !o))
            errors.push("missing options (need 5 filled A-E)");
          if (!Number.isInteger(x.correct) || x.correct < 0 || x.correct > 4)
            errors.push("missing correct answer (A-E)");
          if (!String(x.why || "").trim())
            warnings.push("no explanation — cannot publish until added");
          if (!String(x.subject || "").trim() || !String(x.chapter || "").trim())
            warnings.push("no subject/chapter");
          const key = normText(x.stem || "");
          if (key && seenInFile.has(key))
            errors.push("duplicate stem within this file");
          else if (key) seenInFile.add(key);
          if (key && existing.has(key))
            warnings.push("duplicate of an existing question");
          x._dup = warnings.some((w) => w.startsWith("duplicate"));
        } else if (!String(x.stem || x.front || x.title || x.subject || "").trim())
          errors.push("missing title/stem");
        x._row = rowIndex + 1;
        x._errors = errors;
        x._warnings = warnings;
        return x;
      });
      V(parsed);
    } catch {
      notify(
        "Could not read that file. Check it against the CSV template and try again.",
      );
    }
  }
  async function apply() {
    const validRows = preview
      .filter((x) => !x._errors?.length)
      .map(({ _row, _errors, _warnings, _dup, ...x }: any) => x);
    if (!validRows.length)
      return notify("No valid rows to import — fix the flagged rows first.");
    const map = new Map<string, any>();
    function key(x: any) {
      return normText(x.stem || x.front || x.id);
    }
    if (mode !== "Replace all") for (const x of data) map.set(key(x), x);
    let skipped = 0;
    for (let i = 0; i < validRows.length; i += 100) {
      L(`${i} / ${validRows.length}`);
      for (const x of validRows.slice(i, i + 100)) {
        const old = map.get(key(x));
        if (old && mode === "Skip duplicates") {
          skipped++;
          continue;
        }
        map.set(key(x), { ...x, id: old?.id || x.id });
      }
      await new Promise((r) => setTimeout(r, 1));
    }
    if (
      await commit(Array.from(map.values()), {
        mode,
        processed: validRows.length - skipped,
        skipped: skipped + (preview.length - validRows.length),
      })
    )
      notify(
        `${validRows.length - skipped} imported · ${skipped} duplicates skipped · ${preview.length - validRows.length} invalid rows excluded`,
      );
    L("");
  }
  async function backup(zip: boolean) {
    const r = await api("backup");
    if (!r) return;
    const json = JSON.stringify(r.backup);
    if (zip) {
      const { zipSync, strToU8 } = await import("fflate");
      download(zipSync({ "backup.json": strToU8(json) }), "backup.zip");
    } else download(json, "backup.json");
  }
  const dash = tab === "Dashboard",
    allowImport = !!cat[tab] && !settings,
    values = unique(data.map((x) => x.subject)),
    duplicate = (() => {
      if (!isQ || !edit?.stem) return null;
      const norm = normText(edit.stem),
        words = new Set(norm.split(" ").filter((w: string) => w.length > 3));
      let best: any = null;
      for (const x of data) {
        if (x.id === edit.id || !x.stem) continue;
        const other = normText(x.stem);
        if (other === norm) return { ...x, score: 100 };
        const ow = new Set(other.split(" ").filter((w: string) => w.length > 3)),
          hit = [...words].filter((w) => ow.has(w)).length,
          score = Math.round((100 * hit) / Math.max(1, Math.min(words.size, ow.size)));
        if (score >= 65 && (!best || score > best.score)) best = { ...x, score };
      }
      return best;
    })();
  const knownTabs = new Set(navSections.flatMap(([, items]) => items)),
    extraTabs = Object.keys(cat).filter((k) => !knownTabs.has(k)),
    sections = navSections.map(([title, items]): [string, string[]] => [
      title,
      title === "Data" ? [...items, ...extraTabs] : items,
    ]),
    badge = (k: string) =>
      k === "Reports" && panel.Health?.pendingReports
        ? ` (${panel.Health.pendingReports})`
        : k === "Inbox" && panel.Health?.newInbox
          ? ` (${panel.Health.newInbox})`
          : k === "Resets" && panel.Health?.resets
            ? ` (${panel.Health.resets})`
            : "",
    warnings: [string, string][] = [
      ...(panel.Health && !panel.Health.database
        ? [["Database is not connected.", "Dashboard"] as [string, string]]
        : []),
      ...(panel.Health?.pendingReports
        ? [
            [
              `${panel.Health.pendingReports} question report(s) awaiting review.`,
              "Reports",
            ] as [string, string],
          ]
        : []),
      ...(panel.Health?.newInbox
        ? [
            [
              `${panel.Health.newInbox} new contact message(s).`,
              "Inbox",
            ] as [string, string],
          ]
        : []),
      ...(panel.Health?.resets
        ? [
            [
              `${panel.Health.resets} active password-reset code(s).`,
              "Resets",
            ] as [string, string],
          ]
        : []),
      ...((panel.Health?.drafts ??
        cat.Questions.filter((x: any) => x.status === "Draft").length)
        ? [
            [
              `${panel.Health?.drafts ?? cat.Questions.filter((x: any) => x.status === "Draft").length} draft MCQ(s) not yet published.`,
              "Questions",
            ] as [string, string],
          ]
        : []),
      ...unique(cat.Curriculum.map((x: any) => x.subject))
        .filter(
          (s: string) =>
            !cat.Questions.some(
              (q: any) => q.subject === s && q.status === "Published",
            ),
        )
        .map(
          (s: string): [string, string] => [
            `No published MCQs yet for ${s}.`,
            "Questions",
          ],
        ),
    ],
    coverage = unique(cat.Curriculum.map((x: any) => x.subject)).map(
      (s: string) => {
        const qs = cat.Questions.filter((q: any) => q.subject === s);
        return {
          subject: s,
          total: qs.length,
          published: qs.filter((q: any) => q.status === "Published").length,
        };
      },
    ),
    editErrors: Record<string, string> = !edit
      ? {}
      : settings
        ? {
            ...(!validWhatsApp(edit.whatsapp)
              ? { whatsapp: "Include country code, e.g. +92 3xx xxxxxxx" }
              : {}),
            ...(!String(edit.currency || "").trim()
              ? { currency: "Enter currency label, e.g. Rs" }
              : {}),
            ...(edit.otp && !edit.sms && !edit.fallback
              ? { otp: "Enable SMS or WhatsApp OTP first" }
              : {}),
            ...(edit.sms && !String(edit.template || "").includes("{code}")
              ? { template: "Template must include {code}" }
              : {}),
            ...(edit.sms && !String(edit.sender || "").trim()
              ? { sender: "Enter SMS sender number" }
              : {}),
          }
        : tab === "Pricing"
          ? {
              ...(!paths.includes(edit.exam)
                ? { exam: "FCPS Part 1 only" }
                : {}),
              ...(!(Number(edit.price) > 0)
                ? { price: "Price must be above 0" }
                : {}),
              ...(
                !Number.isInteger(Number(edit.days)) ||
                Number(edit.days) < 1 ||
                Number(edit.days) > 3650
                  ? { days: "1-3650 days" }
                  : {}
              ),
            }
          : {},
    settingsWarns: string[] =
      edit && settings
        ? [
            edit.sms && panel.Health && !panel.Health.smsProvider
              ? "httpSMS is on but HTTPSMS_KEY is missing on the server — SMS codes will not send until it is set."
              : "",
            edit.fallback && panel.Health && !panel.Health.otpProvider
              ? "OTP.com (WhatsApp) is on but OTP_KEY is missing on the server — WhatsApp codes will not send until it is set."
              : "",
          ].filter(Boolean)
        : [],
    qMissing: string[] =
      isQ && edit
        ? [
            ...(!String(edit.stem || "").trim() ? ["Question text"] : []),
            ...[0, 1, 2, 3, 4]
              .filter((i) => !String(edit.options?.[i] || "").trim())
              .map((i) => `Option ${"ABCDE"[i]}`),
          ]
        : [],
    qRecommended: string[] =
      isQ && edit
        ? [
            ...(!String(edit.why || "").trim() ? ["Explanation"] : []),
            ...(!String(edit.pearl || "").trim() ? ["Pearl"] : []),
            ...(!String(edit.subject || "").trim() ? ["Subject"] : []),
            ...(!String(edit.chapter || "").trim() ? ["Chapter"] : []),
            ...(!String(edit.topic || "").trim() ? ["Topic"] : []),
          ]
        : [];
  return (
    <div className="admin adminShell">
      <aside className="adminSide">
        <Logo />
        <p style={{ color: "#6e6a64", padding: "4px 8px" }}>Administration</p>
        <nav aria-label="Admin sections">
          {sections.map(([title, items]) => (
            <div key={title}>
              <p style={navHead}>{title}</p>
              {items.map((k) => (
                <button
                  className={tab === k ? "selected" : ""}
                  aria-current={tab === k ? "page" : undefined}
                  onClick={() => tabTo(k)}
                  key={k}
                >
                  {tabLabels[k] || k}
                  {badge(k)}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sideFoot">
          <a href="/" target="_blank" rel="noreferrer">👁 Preview as student</a>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="adminMain stack">
      <h2>{tab}</h2>
      {dash ? (
        <>
          <div className="adminAlerts" aria-label="Alerts">
            {[
              [
                "Subscriptions expiring in 7 days",
                subscribers.filter(
                  (x: any) =>
                    x.end > Date.now() && x.end <= Date.now() + 7 * day,
                ).length,
                "Subscriptions",
              ],
              [
                "Pending question reports",
                panel.Reports.filter((x: any) => x.status === "Pending").length,
                "Reports",
              ],
              [
                "New signups (7 days)",
                people.filter((x: any) => x.created >= Date.now() - 7 * day)
                  .length,
                "Students",
              ],
              [
                "MCQs needing review",
                queueCounts["Needs review"],
                "Questions",
              ],
            ].map(([label, n, to]: any) => (
              <button
                key={label}
                className={"alertCard" + (n ? " alertOn" : "")}
                onClick={() => {
                  tabTo(to);
                  if (to === "Questions") QQ("Needs review");
                  if (to === "Reports") F("Pending");
                }}
              >
                <b>{n}</b>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="statRow">
            {[
              ["Students", people.length, "Students"],
              ["Published MCQs", panel.Health?.published ?? cat.Questions.filter((x:any)=>x.status==="Published").length, "Questions"],
              ["Active subscriptions", subscribers.filter((s: any) => s.status === "Active").length, "Subscriptions"],
              ["Attempts today", panel.Health?.attemptsToday ?? 0, "Students"],
            ].map(([k, n, to]: any, i: number) => (
              <button
                key={k}
                className="statCard"
                style={{
                  textAlign: "left",
                  background: i % 2 ? gold : ink,
                  color: i % 2 ? ink : "#ffffff",
                }}
                onClick={() => tabTo(to)}
              >
                <b>{n}</b>
                <span>{k}</span>
              </button>
            ))}
          </div>
          <div className="card stack" aria-label="Warnings">
            <h3 style={sectionHead}>⚠ Needs attention</h3>
            {warnings.length ? (
              warnings.map(([text, to], i) => (
                <div className="line" key={i}>
                  <span>{text}</span>
                  <button onClick={() => tabTo(to)}>Open</button>
                </div>
              ))
            ) : (
              <p>No warnings right now.</p>
            )}
          </div>
          <div className="card stack" aria-label="Coverage">
            <h3 style={sectionHead}>Coverage · published / total MCQs</h3>
            {paths.map((p) => {
              const n = cat.Questions.filter(
                (x: any) => belongs(x, "exam", p) && x.status === "Published",
              ).length;
              return (
                <div className="line" key={p}>
                  <span>
                    <strong style={{ color: ink }}>Med</strong>
                    <strong style={{ color: gold }}>Q</strong> · {p}
                  </span>
                  <strong>
                    {n} / {cat.Questions.filter((x:any)=>belongs(x,"exam",p)).length} published
                  </strong>
                </div>
              );
            })}
            <div className="row">
              {coverage.length ? (
                coverage.map((c: any) => (
                  <span className="chip" key={c.subject}>
                    {c.subject}: {c.published}/{c.total}
                    {c.published === 0 ? " ⚠" : ""}
                  </span>
                ))
              ) : (
                <span>No curriculum subjects yet.</span>
              )}
            </div>
          </div>
          <h3 style={sectionHead}>Analytics</h3>
          <div className="card stack">
            <h3>Site health {panel.Health ? "· live counts" : ""}</h3>
            <div className="healthGrid">
              {[
                ["Database", panel.Health?.database ? "Connected" : "—"],
                ["Draft MCQs", panel.Health?.drafts ?? "—"],
                ["Flashcards", panel.Health?.flashcards ?? cat.Flashcards.length],
                ["Lessons", panel.Health?.lessons ?? cat.Lessons.length],
                ["Past papers", panel.Health?.papers ?? cat.Papers.length],
                ["Pending reports", panel.Health?.pendingReports ?? 0],
                ["New inbox", panel.Health?.newInbox ?? 0],
                ["Reset codes", panel.Health?.resets ?? 0],
              ].map(([k, n]: any) => (
                <div className="card" key={k}><b>{n}</b>{k}</div>
              ))}
            </div>
            <p>Attachments (MCQ/option pictures) are stored inline with each question.</p>
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  tabTo("Questions");
                  F("Draft");
                }}
              >
                Review drafts
              </button>
              <button
                onClick={async () =>
                  (await run("cleanup")) && notify("Maintenance finished")
                }
              >
                Run cleanup
              </button>
              <button onClick={() => backup(false)}>JSON backup</button>
              <button onClick={() => backup(true)}>ZIP backup</button>
            </div>
          </div>
          {["Registrations", "Attempts"].map((t, i) => {
            const a = Array.from({ length: 30 }, (_, j) =>
              people.reduce((n: number, u: any) => {
                const d = date(Date.now() - (29 - j) * day);
                return (
                  n +
                  (i
                    ? u.log.filter((l: any) => l.q && date(l.time) === d).length
                    : Number(date(u.created) === d))
                );
              }, 0),
            );
            return (
              <div key={t} className="card">
                <h3>{t} · Last 30 days</h3>
                <div className="bars">
                  {a.map((n, j) => (
                    <i
                      title={date(Date.now() - (29 - j) * day) + ": " + n}
                      key={j}
                      style={{
                        height:
                          Math.max(2, (n * 100) / Math.max(...a, 1)) + "%",
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          <div className="card stack">
            <h3>First five free previews</h3>
            {cat.Questions.filter(
              (x: any) => x.status === "Published" && x.preview,
            )
              .slice(0, 5)
              .map((x: any) => (
                <button key={x.id} onClick={() => H(x)}>
                  {x.stem}
                </button>
              ))}
          </div>
        </>
      ) : tab === "Community" ? (
        <Chat {...props} students={students} />
      ) : settings ? (
        <div className="card stack">
          <p>
            Provider keys are configured on the server using HTTPSMS_KEY and
            OTP_KEY. Enable a working channel before requiring verification.
          </p>
          {(() => {
            const st = cat.Settings[0] || {};
            const warns = [
              st.otp && !st.sms && !st.fallback &&
                "Verification is required but no OTP channel is enabled — students cannot verify.",
              st.sms && panel.Health && !panel.Health.smsProvider &&
                "httpSMS is on but HTTPSMS_KEY is missing on the server — SMS codes will not send.",
              st.fallback && panel.Health && !panel.Health.otpProvider &&
                "OTP.com (WhatsApp) is on but OTP_KEY is missing on the server — WhatsApp codes will not send.",
              st.whatsapp && !validWhatsApp(st.whatsapp) &&
                "Saved WhatsApp number looks invalid — include the country code, e.g. +92 3xx xxxxxxx.",
            ].filter(Boolean);
            return warns.length ? (
              <div className="settingsWarn" role="alert">
                {warns.map((w: any) => (
                  <p key={w}>⚠ {w}</p>
                ))}
              </div>
            ) : (
              <p className="importOk">✓ Settings look wired up.</p>
            );
          })()}
          <button className="primary" onClick={() => E(cat.Settings[0])}>
            Edit practice, pricing, chat, OTP & trial settings
          </button>
        </div>
      ) : (
        <>
          {tab === "Curriculum" && <Tree {...{ cat, run, notify, paths }} />}
          {isQ && (
            <div className="card stack queueCard">
              <div className="row queueChips" role="group" aria-label="Question queues">
                {[
                  ["", `All (${queueCounts.all})`],
                  ["Draft", `Drafts (${queueCounts.Draft})`],
                  ["Needs review", `Needs review (${queueCounts["Needs review"]})`],
                  ["Published", `Published (${queueCounts.Published})`],
                ].map(([v, label]) => (
                  <button
                    key={label}
                    className={"chip " + (queue === v ? "selected" : "")}
                    aria-pressed={queue === v}
                    onClick={() => {
                      QQ(v);
                      N(0);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="row">
                <button
                  className="primary"
                  disabled={!sel.length || !!publishBusy}
                  aria-busy={publishBusy === "Publish selected"}
                  onClick={() =>
                    bulkPublish(
                      data.filter((x) => sel.includes(x.id)),
                      "Publish selected",
                    )
                  }
                >
                  {publishBusy === "Publish selected"
                    ? "Publishing…"
                    : `Publish selected (${sel.length})`}
                </button>
                <button
                  disabled={!!publishBusy || !rows.some((x) => x.status === "Draft")}
                  aria-busy={publishBusy === "Publish all drafts"}
                  onClick={() =>
                    bulkPublish(
                      rows.filter((x) => x.status === "Draft"),
                      "Publish all drafts",
                    )
                  }
                >
                  {publishBusy === "Publish all drafts"
                    ? "Publishing…"
                    : `Publish all drafts in view (${rows.filter((x) => x.status === "Draft").length})`}
                </button>
                <small>
                  Checks first: missing stem, options, correct answer or
                  explanation stays unpublished and is flagged.
                </small>
              </div>
            </div>
          )}
          {isQ && <Bulk {...{ run, data, rows, sel, commit }} />}
          {tab === "Vouchers" && (
            <form
              className="card row"
              onSubmit={async (e) => {
                e.preventDefault();
                await run(
                  "vouchers",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              {["label", "count", "days", "expiry"].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    required
                    type={k === "label" ? "text" : "number"}
                    min={1}
                    name={k}
                    defaultValue={
                      k === "label" ? "Premium" : k === "count" ? 1 : 30
                    }
                  />
                </label>
              ))}
              <button className="primary">Generate</button>
            </form>
          )}
          {tab === "Announcements" && (
            <form
              className="card stack"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run("announce", ann)) {
                  notify("Announcement sent to students");
                  Ann({ title: "", body: "", exam: "All" });
                }
              }}
            >
              <h3>📣 Send announcement</h3>
              <p>Appears instantly in students&apos; Notifications with an unread badge.</p>
              <div className="row">
                <label>Title<input required value={ann.title} onChange={(e) => Ann({ ...ann, title: e.target.value })} /></label>
                <label>
                  Send to
                  <select value={ann.exam} onChange={(e) => Ann({ ...ann, exam: e.target.value })}>
                    <option>All</option>
                    {paths.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </label>
              </div>
              <label>Message<textarea required value={ann.body} onChange={(e) => Ann({ ...ann, body: e.target.value })} /></label>
              <button className="primary">Send to students</button>
            </form>
          )}
          {tab === "Inbox" && <p>Messages from the public Contact form. Nothing is lost.</p>}
          {tab === "Resets" && (
            <p>Active password-reset codes (30 minutes). Share the code with the student if email delivery is not configured.</p>
          )}
          {tab === "FlashSubjects" && (
            <p>Manage flashcard subjects shown to students. Title must match the subject name on flashcards.</p>
          )}
          <div className="row">
            <input
              placeholder="Search records"
              value={search}
              onChange={(e) => {
                Q(e.target.value);
                N(0);
              }}
            />
            <select
              value={filter}
              onChange={(e) => {
                F(e.target.value);
                N(0);
              }}
            >
              <option value="">All statuses</option>
              {states.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {!!values.length && (
              <select
                value={subject}
                onChange={(e) => {
                  S(e.target.value);
                  N(0);
                }}
              >
                <option value="">All subjects</option>
                {values.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            )}
            <select
              value={exam}
              onChange={(e) => {
                X(e.target.value);
                N(0);
              }}
            >
              <option value="">FCPS Part 1 (all)</option>
              {paths.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {allowImport && (
              <button
                className="primary"
                onClick={() => E({ ...base, id: id(), status: "Draft" })}
              >
                + Add record
              </button>
            )}
          </div>
          <div className="row">
            <button onClick={() => download(csv(rows), tab + ".csv")}>
              Export CSV
            </button>
            <button
              onClick={() => download(JSON.stringify(rows), tab + ".json")}
            >
              Export JSON
            </button>
            {allowImport && (
              <>
                <button onClick={() => download(csv([base]), "template.csv")}>
                  CSV template
                </button>
                <label>
                  Import CSV, JSON, XLSX
                  <input
                    type="file"
                    accept=".csv,.xlsx,.json"
                    onChange={(e) => {
                      if (e.target.files?.[0]) file(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
          </div>
          {!!preview.length && (
            <div className="card stack importPreview">
              <strong>
                Import preview · {preview.length} rows ·{" "}
                {preview.filter((x) => !x._errors?.length).length} valid ·{" "}
                {preview.filter((x) => x._errors?.length).length} with errors
                (excluded) · {preview.filter((x) => x._dup).length} duplicates
                flagged
              </strong>
              <div className="importTableWrap">
                <table className="importTable">
                  <thead>
                    <tr>
                      <th>#</th><th>{isQ ? "Question" : "Record"}</th>
                      <th>Subject / chapter</th><th>Status</th><th>Checks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 10).map((x) => (
                      <tr key={x._row} className={x._errors?.length ? "importBad" : ""}>
                        <td>{x._row}</td>
                        <td>{String(name(x) || "").slice(0, 110) || "—"}</td>
                        <td>{[x.subject, x.chapter].filter(Boolean).join(" / ") || "—"}</td>
                        <td>{x.status}</td>
                        <td>
                          {x._errors?.map((e: string) => (
                            <span key={e} className="importErr">✕ {e}</span>
                          ))}
                          {x._warnings?.map((w: string) => (
                            <span key={w} className={x._dup && w.startsWith("duplicate") ? "dupBadge" : "importWarn"}>
                              ⚠ {w}
                            </span>
                          ))}
                          {!x._errors?.length && !x._warnings?.length && (
                            <span className="importOk">✓ Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 10 && (
                <small>
                  Showing first 10 of {preview.length} rows. Every row was
                  checked; only valid rows import.
                </small>
              )}
              <select value={mode} onChange={(e) => M(e.target.value)} aria-label="Duplicate handling">
                <option>Skip duplicates</option>
                <option>Update duplicates</option>
                <option>Replace all</option>
              </select>
              {mode === "Replace all" && (
                <p className="notice" role="alert">
                  Replace all removes every existing {tab} record and imports
                  only the valid rows above.
                </p>
              )}
              <div className="row">
                <button
                  className="primary"
                  disabled={!!loading || !preview.some((x) => !x._errors?.length)}
                  aria-busy={!!loading}
                  onClick={async () => {
                    const valid = preview.filter((x) => !x._errors?.length).length;
                    if (await askConfirm(`Import ${valid} valid row(s)? ${preview.length - valid} invalid row(s) will be excluded.`, "Apply import?", "Import valid rows")) apply();
                  }}
                >
                  {loading || `Import ${preview.filter((x) => !x._errors?.length).length} valid rows`}
                </button>
                <button onClick={() => V([])}>Cancel</button>
              </div>
            </div>
          )}
          {(allowImport || student) && (
            <div className="row">
              <button
                onClick={() => J(sel.length ? [] : rows.map((x) => x.id))}
              >
                {sel.length ? "Clear selection" : "Select all"}
              </button>
              {!!sel.length &&
                [...states, ...(isQ ? ["Reviewed"] : [])].map((x) => (
                  <button
                    className="chip"
                    key={x}
                    onClick={async () => {
                      if (await askConfirm(`Set ${sel.length} selected record(s) to ${x}?`, "Update records?", "Update")) bulk(x);
                    }}
                  >
                    {x}
                  </button>
                ))}
            </div>
          )}
          {rows.slice(page * 20, page * 20 + 20).map((x: any, i) => (
            <div key={x.id} className="card line">
              <div style={{ flex: 1 }}>
                {(allowImport || student) && (
                  <input
                    type="checkbox"
                    checked={sel.includes(x.id)}
                    onChange={() =>
                      J(
                        sel.includes(x.id)
                          ? sel.filter((y) => y !== x.id)
                          : [...sel, x.id],
                      )
                    }
                  />
                )}{" "}
                <b>{name(x)}</b>{" "}
                {tab === "Vouchers" && (x.used ? "Used" : "Available")}
                {x.status && " · " + x.status}
                {isQ && questionIssues(x).length > 0 && (
                  <span className="qIssueTag">
                    {" "}⚠ {questionIssues(x).join(", ")}
                  </span>
                )}
                {isQ && !x.reviewed && x.status === "Published" && (
                  <span className="qIssueTag"> · not reviewed</span>
                )}
                <p>
                  {[
                    x.id,
                    x.email,
                    x.subject,
                    x.chapter,
                    x.topic,
                    x.item,
                    x.target,
                    x.mode,
                    x.processed != null &&
                      `${x.processed} processed, ${x.skipped} skipped`,
                    x.time && date(x.time),
                    x.days && x.days + " days",
                    x.end && date(x.end),
                    x.expires && date(x.expires),
                    x.reviewed && "Reviewed",
                    x.sentAt && "Sent " + date(x.sentAt),
                    x.recipients != null && x.recipients + " recipients",
                    x.code && "Code: " + x.code,
                    x.until && "Expires " + new Date(x.until).toLocaleTimeString(),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {tab === "Reports" && x.question && (
                <div className="explanation" style={{ marginTop: 10 }}>
                  <small>{x.question.subject} / {x.question.chapter} · {x.question.status}</small>
                  <p><strong>{x.question.stem}</strong></p>
                  {x.question.options?.map((o: string, i: number) => (
                    <p key={i}>{x.question.correct === i ? "✓ " : ""}{"ABCDE"[i]}. {o}</p>
                  ))}
                  <p>Student report: {x.reason}</p>
                </div>
              )}
              {tab === "Inbox" && <p style={{ marginTop: 8 }}>{x.message}</p>}
              <div className="row">
                {tab === "Inbox" &&
                  ["Read", "Done"].map((status) => (
                    <button key={status} onClick={() => run("inbox-status", { id: x.id, status })}>
                      Mark {status.toLowerCase()}
                    </button>
                  ))}
                {tab === "Reports" &&
                  states.slice(1).map((status) => (
                    <button
                      key={status}
                      onClick={() => run("resolve", { id: x.id, status })}
                    >
                      {status}
                    </button>
                  ))}
                {tab === "Vouchers" && (
                  <button
                    onClick={async () => {
                      if (await askConfirm("This voucher will be removed.", "Remove voucher?", "Remove")) run("disable", { id: x.id });
                    }}
                  >
                    Delete
                  </button>
                )}
                {(student || allowImport) && (
                  <button onClick={() => E(x)}>Edit</button>
                )}
                {allowImport && (
                  <>
                    <button onClick={() => H(x)}>View</button>
                    {[-1, 1].map((d) => (
                      <button
                        key={d}
                        onClick={() => {
                          const a = [...data],
                            idx = a.indexOf(x);
                          if (a[idx + d]) {
                            a.splice(idx, 1);
                            a.splice(idx + d, 0, x);
                            commit(a);
                          }
                        }}
                      >
                        {d === 1 ? "↓" : "↑"}
                      </button>
                    ))}
                  </>
                )}
                {tab === "Subscriptions" && (
                  <>
                    <button
                      onClick={async () => {
                        const days = await askPrompt("Add days (negative to shorten)", "", "Adjust subscription");
                        if (days && Number(days))
                          run("student", {
                            ids: [x.userId],
                            accessId: x.id,
                            days,
                          });
                      }}
                    >
                      Adjust
                    </button>
                    <button
                      onClick={async () => {
                        if (await askConfirm("This student will lose access immediately.", "Revoke access?", "Revoke"))
                          run("student", {
                            ids: [x.userId],
                            accessId: x.id,
                            revoke: true,
                          });
                      }}
                    >
                      Revoke
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          <div className="row between">
            <button disabled={page === 0} onClick={() => N(page - 1)}>
              Previous
            </button>
            {rows.length} records · Page {page + 1}
            <button
              disabled={page * 20 + 20 >= rows.length}
              onClick={() => N(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
      {edit && (
        <div className="overlay">
          <form className="card stack" onSubmit={submit}>
            <div className="line">
              <h3>
                {tab} · {edit.id}
              </h3>
              <button type="button" onClick={() => E(null)}>
                Close
              </button>
            </div>
            {isQ && pendingDraft?.forId === edit.id && (
              <div className="notice" role="alert">
                <span>
                  Unsaved draft from{" "}
                  {new Date(pendingDraft.at).toLocaleString()} found on this
                  device
                  {pendingDraft.imagesOmitted
                    ? " (images were too large to autosave)"
                    : ""}
                  .
                </span>
                <button
                  type="button"
                  onClick={() => {
                    E(pendingDraft.edit);
                    PD(null);
                  }}
                >
                  Restore draft
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(pendingDraft.key);
                    PD(null);
                  }}
                >
                  Discard draft
                </button>
              </div>
            )}
            {student && (
              <>
                <p>
                  {edit.email} · {edit.mobile} · {stats(edit).xp} XP ·{" "}
                  {edit.history.length} sessions · {edit.access.length}{" "}
                  subscriptions
                </p>
                <div className="row">
                  <select
                    value={sub.exam}
                    onChange={(e) => B({ ...sub, exam: e.target.value })}
                  >
                    {paths.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <label>
                    Days
                    <input
                      type="number"
                      min={1}
                      value={sub.days}
                      onChange={(e) => B({ ...sub, days: e.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        sub.days > 0 &&
                        (await run("student", {
                          ids: [edit.id],
                          grant: true,
                          ...sub,
                        }))
                      )
                        E(null);
                    }}
                  >
                    Grant access
                  </button>
                </div>
              </>
            )}
            {!settings && !isQ && (
              <label>
                Status
                <select
                  value={edit.status}
                  onChange={(e) => change("status", e.target.value)}
                >
                  {states.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
            {isQ ? (
              <>
                {!!qMissing.length && (
                  <p className="notice" role="alert">
                    ⚠ Missing required field(s): {qMissing.join(", ")}. Fill
                    these in before saving.
                  </p>
                )}
                {!!qRecommended.length && (
                  <p className="notice">
                    Still empty (recommended): {qRecommended.join(", ")}.
                  </p>
                )}
                {duplicate && (
                  <div className="notice" role="alert">
                    <span>
                      ⚠ Possible duplicate — {duplicate.score}% similar to an
                      existing question ({duplicate.id}): {duplicate.stem}{" "}
                      Check it before saving so students do not see the same
                      question twice.
                    </span>
                    <button type="button" onClick={() => H(duplicate)}>
                      View existing question
                    </button>
                  </div>
                )}
            {isQ && (
              <section className="studentPreviewPane" aria-label="Live student preview">
                <div className="line">
                  <strong>Live student preview</strong>
                  <small>
                    {autosavedAt.startsWith(edit.id + " ")
                      ? `Draft autosaved ${autosavedAt.slice(edit.id.length + 1)} on this device`
                      : "Updates as you type"}
                  </small>
                </div>
                <div className="card stack" style={{ marginTop: 10 }}>
                  <small>
                    {[edit.subject, edit.chapter, edit.topic]
                      .filter(Boolean)
                      .join(" / ") || "Not categorised yet"}
                    {" · "}
                    {edit.status}
                    {edit.preview ? " · Free preview" : ""}
                    {edit.highYield ? " · High yield" : ""}
                  </small>
                  <h3>{edit.stem || "⚠ Question text missing"}</h3>
                  {edit.images?.map((im: any, i: number) => (
                    <figure key={i}>
                      <img
                        src={im.url}
                        alt={im.caption || ""}
                        style={{ maxWidth: "100%" }}
                      />
                      <figcaption>{im.caption}</figcaption>
                    </figure>
                  ))}
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={
                        "option " + (edit.correct === i ? "good" : "")
                      }
                      style={
                        edit.correct === i
                          ? { borderColor: gold, background: "#fdf6e0" }
                          : undefined
                      }
                    >
                      <b>{"ABCDE"[i]}</b>
                      <div>
                        {edit.options?.[i] || (
                          <span style={missingTag}>⚠ Missing</span>
                        )}
                        {edit.pictures?.[i] && (
                          <img
                            src={edit.pictures[i]}
                            alt={edit.options?.[i] || ""}
                            style={{ maxHeight: 180, display: "block" }}
                          />
                        )}
                        {edit.notes?.[i] && (
                          <small style={{ display: "block" }}>
                            {edit.notes[i]}
                          </small>
                        )}
                      </div>
                      {edit.correct === i && <span>✓ Correct</span>}
                    </div>
                  ))}
                  <div className="explanation">
                    <p>{edit.why || "⚠ Explanation missing"}</p>
                    {edit.pearl && (
                      <div className="pearl" style={{ marginTop: 10 }}>
                        💡 Pearl: {edit.pearl}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
                <h4 style={sectionHead}>1 · Question information</h4>
                {field("stem", qMissing.includes("Question text"))}
                <h4 style={sectionHead}>
                  2 · Answer options — mark the correct one
                </h4>
              </>
            ) : (
              <>
                {!!settingsWarns.length && (
                  <div className="settingsWarn" role="alert">
                    {settingsWarns.map((w) => (
                      <p key={w}>⚠ {w}</p>
                    ))}
                  </div>
                )}
                {!!Object.keys(editErrors).length && (
                  <p className="notice" role="alert">
                    ⚠ Check:{" "}
                    {Object.entries(editErrors)
                      .map(([k, v]) => `${labels[k] || k} — ${v}`)
                      .join("; ")}
                  </p>
                )}
                {columns.map((k: string) =>
                  field(k, !!editErrors[k], "⚠ Check"),
                )}
              </>
            )}
            {isQ && (
              <>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div className="card stack" key={i}>
                    <label>
                      <input
                        type="radio"
                        name="correct"
                        checked={i === edit.correct}
                        onChange={() => change("correct", i)}
                      />{" "}
                      Correct · {"ABCDE"[i]}
                      {!String(edit.options?.[i] || "").trim() && (
                        <span style={missingTag}>⚠ Missing option text</span>
                      )}
                    </label>
                    {["options", "notes"].map((k) => (
                      <input
                        key={k}
                        aria-invalid={
                          (k === "options" &&
                            !String(edit.options?.[i] || "").trim()) ||
                          undefined
                        }
                        style={
                          k === "options" &&
                          !String(edit.options?.[i] || "").trim()
                            ? {
                                borderColor: "#8a2b12",
                                outline: "1px solid #8a2b12",
                              }
                            : undefined
                        }
                        placeholder={
                          k === "options"
                            ? `Option ${"ABCDE"[i]} text`
                            : `Why option ${"ABCDE"[i]} is right / wrong`
                        }
                        value={edit[k]?.[i] || ""}
                        onChange={(e) => {
                          const a = [...(edit[k] || [])];
                          a[i] = e.target.value;
                          change(k, a);
                        }}
                      />
                    ))}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          change("pictures", {
                            ...edit.pictures,
                            [i]: await image(f),
                          });
                      }}
                    />
                    {edit.pictures?.[i] && (
                      <button
                        type="button"
                        onClick={() =>
                          change("pictures", { ...edit.pictures, [i]: "" })
                        }
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                ))}
                <h4 style={sectionHead}>3 · Explanation &amp; pearl</h4>
                {field("why", qRecommended.includes("Explanation"))}
                {field("pearl", qRecommended.includes("Pearl"))}
                <h4 style={sectionHead}>
                  4 · Categorisation, images &amp; status
                </h4>
                <small>
                  Use commas for multiple categories. Near-duplicates are
                  checked by normalised wording (65%+ word overlap warns).
                </small>
                {field("exam")}
                {field("subject", qRecommended.includes("Subject"))}
                {field("chapter", qRecommended.includes("Chapter"))}
                {field("topic", qRecommended.includes("Topic"))}
                {field("highYield")}
                {field("preview")}
                {field("reviewed")}
                <label>
                  Status
                  <select
                    value={edit.status}
                    onChange={(e) => change("status", e.target.value)}
                  >
                    {states.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Question image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        change("images", [
                          ...(edit.images || []),
                          { url: await image(f), caption: "" },
                        ]);
                    }}
                  />
                </label>
                {edit.images?.map((x: any, i: number) => (
                  <div className="row" key={i}>
                    <img src={x.url} width="90" alt="" />
                    <input
                      placeholder="Caption"
                      value={x.caption}
                      onChange={(e) =>
                        change(
                          "images",
                          edit.images.map((v: any, j: number) =>
                            i === j ? { ...v, caption: e.target.value } : v,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        change("images", [
                          x,
                          ...edit.images.filter((v: any) => v !== x),
                        ])
                      }
                    >
                      Move first
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        change(
                          "images",
                          edit.images.filter((v: any) => v !== x),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </>
            )}
            {tab === "Lessons" && (
              <>
                <label>
                  HTML lesson
                  <input
                    type="file"
                    accept=".html"
                    onChange={async (e) =>
                      change("html", await e.target.files?.[0]?.text())
                    }
                  />
                </label>
                <button type="button" onClick={() => change("html", "")}>
                  Clear HTML
                </button>
              </>
            )}
            <button
              className="primary"
              disabled={
                (isQ && !!qMissing.length) || !!Object.keys(editErrors).length
              }
              title={
                isQ && qMissing.length
                  ? `Missing: ${qMissing.join(", ")}`
                  : undefined
              }
            >
              {isQ && qMissing.length
                ? `Save changes — ${qMissing.length} required field(s) missing`
                : Object.keys(editErrors).length
                  ? "Save changes — fix the flagged settings first"
                  : "Save changes"}
            </button>
          </form>
        </div>
      )}
      {look && (
        <div className="overlay">
          <div className="card stack">
            <button onClick={() => H(null)}>Close</button>
            <small>Student preview {look.subject ? "· " + look.subject + " / " + look.chapter : ""}</small>
            <h3>{name(look)}</h3>
            {look.images?.map((im: any, i: number) => (
              <figure key={i}><img src={im.url} alt={im.caption || ""} style={{ maxWidth: "100%" }} /><figcaption>{im.caption}</figcaption></figure>
            ))}
            {look.options?.map((o: string, i: number) => (
              <div key={i} className="option" style={look.correct === i ? { borderColor: gold, background: "#fdf6e0" } : undefined}>
                <b>{"ABCDE"[i]}</b>
                <div>
                  {o}
                  {look.pictures?.[i] && <img src={look.pictures[i]} alt={o} style={{ maxHeight: 180, display: "block" }} />}
                  {look.notes?.[i] && <small style={{ display: "block" }}>{look.notes[i]}</small>}
                </div>
                {look.correct === i && <span>✓ Correct</span>}
              </div>
            ))}
            <div className="explanation">
              <p>{look.why || look.body || look.back || look.description}</p>
              {look.pearl && <div className="pearl" style={{ marginTop: 10 }}>💡 Pearl: {look.pearl}</div>}
            </div>
            {look.html && <iframe sandbox="" srcDoc={look.html} />}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
