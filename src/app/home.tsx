import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesCombined,
  Check,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  XCircle,
  RotateCcw,
  BadgeCheck,
  Clock3,
  GraduationCap,
  Layers,
  MessageCircle,
  Play,
  Stethoscope,
  Timer,
  NotebookPen,
  Target,
  Flame,
  Phone,
  ClipboardList,
  LibraryBig,
  Globe2,
} from "lucide-react";
import { exams, stats, belongs, unique, subjectColor } from "./data";
import { useState } from "react";
export function Logo() {
  return (
    <span className="logo" aria-label="MedQ">
      <span className="logoMed">Med</span>
      <span className="logoQ">Q</span>
    </span>
  );
}
export const tools = [
  [
    "Practice",
    "practice",
    NotebookPen,
    "Build a quiz by subject, chapter or topic.",
  ],
  ["Mock exams", "mock", Timer, "Practice under timed exam conditions."],
  [
    "Past papers",
    "past-papers",
    ClipboardList,
    "Work through exam papers in order.",
  ],
  [
    "Flashcards",
    "flashcards",
    Layers,
    "Recall key facts in short study sessions.",
  ],
  [
    "Review mistakes",
    "revision",
    Target,
    "Revisit mistakes with spaced repetition.",
  ],
  ["Learn", "learn", LibraryBig, "Review concise notes by subject."],
] as const;
export function Landing({ go, start, user: u, cat, count, choose, settings }: any) {
  const [demoPick, setDemoPick] = useState<number | null>(null);
  const [openSubject, setOpenSubject] = useState("");
  const [showAllPerf, setShowAllPerf] = useState(false);
  const { today } = stats(u);
  const hour = new Date().getHours(),
    greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening",
    attempts = u ? (u.log || []).filter((l: any) => l.q) : [],
    accuracy = attempts.length ? Math.round((100 * attempts.filter((l: any) => l.right).length) / attempts.length) : 0,
    subjects = u ? unique(cat.Questions.filter((q: any) => belongs(q, "exam", u.exam)).map((q: any) => q.subject)) : [],
    weak = subjects.map((x: string) => {
      const rows = cat.Questions.filter((q: any) => belongs(q, "exam", u.exam) && belongs(q, "subject", x));
      const done = rows.filter((q: any) => u.answers?.[q.id]);
      const acc = done.length ? Math.round((100 * done.filter((q: any) => u.answers[q.id]?.right).length) / done.length) : null;
      return { x, rows, done, acc };
    }).filter((r: any) => r.acc !== null && r.done.length >= 3).sort((a: any, b: any) => a.acc - b.acc).slice(0, 3),
    examDays = u?.examDate ? Math.ceil((new Date(u.examDate).getTime() - Date.now()) / 86400000) : null,
    verifiedMcqs = cat.Questions.filter((q: any) => belongs(q, "exam", exams[0])).length,
    subjectCount = unique(cat.Questions.filter((q: any) => belongs(q, "exam", exams[0])).map((q: any) => q.subject)).length,
    plan = (cat.Pricing || []).find((p: any) => p.exam === exams[0]) || { price: 3000, days: 90 },
    trialDays = settings?.days || 7;
  if (!u) return (
    <>
      <section className="hero simpleHero"><div className="wrap heroGrid">
        <div className="heroCopy">
        <p className="kicker"><span className="kickerRule"/>FCPS Part 1 · CPSP Pakistan</p>
        <h1 tabIndex={-1}>Prepare <em>smarter</em> for FCPS Part 1.</h1>
        <p className="lead">Subject-wise FCPS Part 1 MCQs with explanations and exam pearls.</p>
        <div className="row heroCtas">
          <button className="primary big" onClick={() => go("register")}>Start practising <ArrowRight size={18}/></button>
          
        </div>
        <p className="muted heroNote"><Check size={15}/> {trialDays}-day free trial · No credit card</p>
        
        </div>
        <div className="heroPreview">
          <div className="previewCard hm-demo">
            <div className="previewHead"><span>Try one now · Anatomy · Cardiovascular</span><span className="previewTimer"><Timer size={14}/> Demo</span></div>
            <p className="previewQ">A patient with an inferior wall myocardial infarction develops complete heart block. In a right-dominant heart, which artery most commonly supplies the AV node?</p>
            <div className="hm-demoOpts" role="group" aria-label="Demo question options">
              {["Left anterior descending","Right coronary","Left circumflex","Left marginal","First diagonal"].map((opt,i)=>{
                const answered = demoPick !== null, isRight = i === 1;
                return (
                  <button key={opt} type="button" disabled={answered}
                    className={"previewOpt hm-demoOpt" + (answered && isRight ? " hm-correct" : answered && demoPick === i ? " hm-wrong" : answered ? " hm-dim" : "")}
                    onClick={() => setDemoPick(i)} aria-pressed={demoPick === i}>
                    <b>{"ABCDE"[i]}</b><span>{opt}</span>
                    {answered && isRight && <CheckCircle2 size={18}/>}
                    {answered && demoPick === i && !isRight && <XCircle size={18}/>}
                  </button>
                );
              })}
            </div>
            {demoPick !== null && (
              <div className="hm-demoReveal" role="status">
                <p className={"hm-verdict " + (demoPick === 1 ? "hm-verdictRight" : "hm-verdictWrong")}>
                  {demoPick === 1 ? "Correct." : "Not quite — the answer is B, Right coronary."}
                </p>
                <p className="hm-explain">The AV nodal artery usually comes from the right coronary artery. Inferior MI can therefore cause complete heart block.</p>
                <div className="previewPearl hm-pearl"><strong>Exam pearl</strong><span>Inferior MI + heart block → think RCA.</span></div>
                <div className="row hm-demoCtas">
                  <button className="primary" onClick={() => go("register")}>Create free account <ArrowRight size={17}/></button><button className="outline" onClick={() => setDemoPick(null)}><RotateCcw size={15}/> Try again</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div></section>
    </>
  );
  return (
    <section className="wrap dashTop">
      <div className="dashHero simpleDash">
        <p className="kicker">{u.exam}{examDays !== null && examDays >= 0 ? ` · Exam in ${examDays} day${examDays===1?"":"s"}` : ""}</p>
        <h2>{greeting}, Dr. {u.name.replace(/^Dr\.?\s+/i, "")}</h2>
        <p>{u.current ? `Unfinished: ${u.current.title} (${u.current.pos + 1}/${u.current.ids.length})` : ""}</p>
        <div className="row">
          <button className="primary" onClick={() => (u.current ? start(u.current) : go("practice"))}>{u.current ? "Resume practice" : "Start practice"} <ArrowRight size={18}/></button>{weak[0] && <button className="outline" onClick={() => go("practice",{subject:weak[0].x})}>Next best 10 · {weak[0].x}</button>}
          
          
        </div>
      </div>
      <div className="statRow">
        <div className="statCard"><span className="statIcon"><Target size={18}/></span><b>{attempts.length ? accuracy + "%" : "—"}</b><span>Overall accuracy</span></div>
        <div className="statCard"><span className="statIcon"><ClipboardList size={18}/></span><b>{attempts.length}</b><span>Questions attempted</span></div>
        <div className="statCard"><span className="statIcon"><Clock3 size={18}/></span><b>{today}</b><span>Attempted today</span></div>
        
      </div>
      {(()=>{const all=cat.Questions.filter((q:any)=>belongs(q,"exam",u.exam));const done=all.filter((q:any)=>u.answers?.[q.id]);const ok=done.filter((q:any)=>u.answers[q.id]?.right).length;const wrong=done.length-ok;const left=all.length-done.length;const cov=all.length?done.length/all.length*100:0;const ready=attempts.length>=100?Math.round(accuracy*.7+cov*.3):null;return all.length?<>
        {!!weak.length&&<div className="card dashCard"><h3>Performance · weakest first</h3>{(showAllPerf?subjects:subjects.slice(0,3)).map((x:string)=>{const rows=all.filter((q:any)=>belongs(q,"subject",x));const d=rows.filter((q:any)=>u.answers?.[q.id]);if(d.length<3)return null;const a=Math.round(d.filter((q:any)=>u.answers[q.id]?.right).length/d.length*100);return <button key={x} className="perfRow" onClick={()=>go("practice",{subject:x})}><span>{x}<small>{d.length}/{rows.length} done</small></span><span className="perfBar"><span style={{width:a+"%",background:a>=70?"#4c7a57":"#c8a45d"}}/></span><b>{a}%</b></button>}).filter(Boolean).sort(()=>0)}{subjects.length>3&&<button className="viewMore" onClick={()=>setShowAllPerf(!showAllPerf)}>{showAllPerf?"Show less":`View more (${subjects.length-3})`}</button>}</div>}
      </>:null})()}
      {!!subjects.length && (<><h2 className="compactH">Subjects</h2><div className="subjectGrid">{subjects.map((x: string) => {
        const rows = cat.Questions.filter((q: any) => belongs(q, "exam", u.exam) && belongs(q, "subject", x));
        const done = rows.filter((q: any) => u.answers?.[q.id]).length;
        const chapters = unique(rows.map((q: any) => q.chapter)).map((ch: string) => {
          const cr = rows.filter((q: any) => q.chapter === ch);
          const cd = cr.filter((q: any) => u.answers?.[q.id]);
          const acc = cd.length ? Math.round((100 * cd.filter((q: any) => u.answers[q.id]?.right).length) / cd.length) : null;
          return { ch, total: cr.length, done: cd.length, pct: cr.length ? Math.round((100 * cd.length) / cr.length) : 0, acc };
        });
        const open = openSubject === x;
        return (
          <div key={x} className={"subjectCard hm-subject" + (open ? " hm-open" : "")}>
            <button className="hm-subjectMain" onClick={() => go("practice", { subject: x })}>
              <span className="subjectMono">{x.slice(0,2)}</span><h3>{x}</h3>
              <small>{done}/{rows.length} attempted · {rows.length ? Math.round((100*done)/rows.length) : 0}%</small>
              <progress aria-label={`${x} question progress`} value={done} max={Math.max(1, rows.length)} />
            </button>
            {!!chapters.length && (
              <button className="hm-chapterToggle" aria-expanded={open} aria-controls={open ? `chapters-${x.replace(/[^a-zA-Z0-9_-]/g, "-")}` : undefined} onClick={() => setOpenSubject(open ? "" : x)}>
                {open ? "Hide chapters" : `${chapters.length} chapter${chapters.length===1?"":"s"}`} <ChevronDown size={15} className={open ? "hm-chevUp" : ""}/>
              </button>
            )}
            {open && (
              <div id={`chapters-${x.replace(/[^a-zA-Z0-9_-]/g, "-")}`} className="hm-chapters" role="region" aria-label={`${x} chapters`}>
                {chapters.map((c: any) => (
                  <button key={c.ch} className="hm-chapterRow" onClick={() => go("practice", { subject: x, chapter: c.ch })}>
                    <span className="hm-chapterName">{c.ch}<small>{c.done}/{c.total} attempted{c.acc !== null ? ` · ${c.acc}% correct` : ""}</small></span>
                    <span className="hm-chapterPct">{c.pct}%</span>
                    <span className="hm-chapterBar"><span style={{width: c.pct + "%"}}/></span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}</div></>)}
          </section>
  );
}
export function Public({
  page,
  settings: s,
  go,
  cat,
  user,
  exam,
  setExam,
  notify,
  api,
}: any) {
  const [message, set] = useState(""),
    [email, E] = useState(user?.email || ""),
    [sent, Sent] = useState(false),
    [name, N] = useState(user?.name || ""),
    [contactBusy, ContactBusy] = useState(false),
    [contactError, ContactError] = useState("");
  function wa(t: string) {
    if (!s.whatsapp)
      return notify(
        "WhatsApp is not configured. Please use Community → Support after signing in.",
      );
    window.open(
      "https://wa.me/" +
        s.whatsapp.replace(/\D/g, "") +
        "?text=" +
        encodeURIComponent(t),
      "_blank",
      "noopener",
    );
  }
  if (page === "contact")
    return sent ? (
      <div className="card stack narrow center" role="status">
        <CheckCircle2 size={44} aria-hidden="true" />
        <h2>Message sent</h2>
        <p>We will reply by email.</p>
        <button className="primary" onClick={() => go("home")}>Back home</button>
      </div>
    ) : (
      <form
        className="card stack narrow"
        aria-busy={contactBusy}
        onSubmit={async (e) => {
          e.preventDefault();
          if (contactBusy) return;
          if (!name.trim() || !email.trim() || !message.trim()) {
            ContactError("Enter your name, email address and message.");
            return;
          }
          ContactError("");
          ContactBusy(true);
          try {
            if (await api("contact", { name: name.trim(), email: email.trim(), message: message.trim() })) {
              Sent(true);
            } else {
              ContactError("We couldn’t send your message. Your text is still here—please try again.");
            }
          } finally {
            ContactBusy(false);
          }
        }}
      >
        <h2>Contact us</h2>
        <label>
          Name
          <input autoComplete="name" maxLength={150} required value={name} onChange={(e) => { N(e.target.value); ContactError(""); }} />
        </label>
        <label>
          Email
          <input autoComplete="email" type="email" maxLength={254} required value={email} onChange={(e) => { E(e.target.value); ContactError(""); }} />
        </label>
        <label>
          Message
          <textarea maxLength={2000} required value={message} onChange={(e) => { set(e.target.value); ContactError(""); }} />
        </label>
        {contactError && <p className="notice" role="alert">{contactError}</p>}
        <button className="primary" disabled={contactBusy} aria-busy={contactBusy}>
          {contactBusy ? "Sending…" : <><MessageCircle aria-hidden="true" /> Send message</>}
        </button>
        {!!s.whatsapp && (
          <button type="button" disabled={contactBusy} onClick={() => message.trim() ? wa(name + ": " + message) : notify("Write your message first.")}>
            Or message on WhatsApp
          </button>
        )}
      </form>
    );
  if (page === "privacy" || page === "terms")
    return (
      <article className="card stack">
        {page === "privacy" ? (
          <>
            <h2>Privacy policy</h2>
            <p>
              MedQ stores account details, mobile verification status,
              subscription records, responses, saved questions and study
              activity to operate your account. Session cookies keep you signed
              in and help protect forms.
            </p>
            <p>
              Community posts are visible to room members. Messages are hidden
              after seven days. Your display name and XP appear in rankings
              unless you opt out in Account. Verification providers receive your
              number when you request a code. WhatsApp links open an external
              service.
            </p>
            <p>
              Contact support for corrections or account deletion. Never post
              identifiable patient data.
            </p>
          </>
        ) : (
          <>
            <h2>Terms of use</h2>
            <p>
              MedQ is for individual exam preparation, not medical advice or
              clinical decision making. Questions may contain errors. Check
              current official sources. No exam outcome or affiliation with an
              examining body is implied.
            </p>
            <p>
              Use your own account, protect your login, and do not redistribute
              materials or post confidential information. Abuse may lead to
              suspension. Trials are limited to one per mobile number. Premium
              access ends at the date shown in your account. Confirm payment and
              refund terms with support before purchasing.
            </p>
          </>
        )}
        <button onClick={() => go("contact")}>Contact us</button>
      </article>
    );
  return (
    <>
      <h2>Plans & pricing</h2>
      <p>All FCPS Part 1 subjects.</p>
      <div className="tiles">
        <div className="card stack">
          <h3>Free trial</h3>
          <h2>{s.days} days</h2>
          <p>
            Preview questions, flashcards and mocks.
          </p>
          <button
            className="outline"
            onClick={() => go(user ? "subscription" : "register")}
          >
            {user ? "Your subscription" : "Start for free"}
          </button>
        </div>
        {cat.Pricing.filter((p: any) => p.exam === exams[0]).map(
          (p: any, i: number) => (
            <div key={p.id} className="card stack accent">
              <h3>
                Premium 
              </h3>
              <h2>
                {s.currency} {Number(p.price).toLocaleString()}
              </h2>
              <strong>
                {exam} · {p.days} days
              </strong>
              
              {user?.access?.some((a:any)=>a.end>Date.now()) ? <p>Premium is active on your account.</p> : <><button
                className="primary"
                onClick={() =>
                  wa(
                    `${s.cta} — ${exam}, ${p.days} days, ${s.currency} ${p.price}. ID: ${user?.id || "new student"}`,
                  )
                }
              >
                Activate via WhatsApp
              </button></>}
              {s.whatsapp && (
                <a href={"tel:" + s.whatsapp}>
                  <Phone /> Call support
                </a>
              )}
            </div>
          ),
        )}
      </div>
    </>
  );
}
