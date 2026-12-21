import { askConfirm } from "./dialog";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Flag,
  Lightbulb,
  Lock,
  CheckCircle2,
  XCircle,
  Shuffle,
  RotateCcw,
  Layers as LayersIcon,
  BookOpen as BookIcon,
  LibraryBig,
  ClipboardList,
  Search,
  Eye,
  Flame,
  Sparkles,
  Trophy,
  ChevronRight,
} from "lucide-react";
import { belongs, unique, subjectColor, stats as statsStreakFn } from "./data";
const statsStreak = (u: any) => { try { return statsStreakFn(u).streak; } catch { return 0; } };
export const shuffle = (arr: any[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export function make(items: any[], title: string, timed = false, duration?: number) {
  return {
    id: Math.random().toString(36).slice(2),
    ids: items.map((x) => x.id),
    pos: 0,
    title,
    started: Date.now(),
    choices: {},
    timed,
    ...(duration ? { duration } : {}),
  };
}
export function LockBox({ go }: any) {
  return (
    <div className="card center stack">
      <Lock />
      <h3>Premium only</h3>
      <button className="primary" onClick={() => go("pricing")}>
        Get Premium
      </button>
    </div>
  );
}

export function QuestionSearch(c: any) {
  const { qs = [], start, go } = c;
  const [query, setQuery] = useState(""),
    [subject, setSubject] = useState(""),
    [chapter, setChapter] = useState(""),
    [topic, setTopic] = useState("");
  const exam = c.user?.exam || c.exam,
    bank = qs.filter((q: any) => belongs(q, "exam", exam)),
    split = (a: any[], k: string) =>
      unique(
        a.flatMap((x: any) =>
          String(x[k] || "")
            .split(",")
            .map((y: string) => y.trim()),
        ),
      ),
    inSubject = bank.filter(
      (q: any) => !subject || belongs(q, "subject", subject),
    ),
    inChapter = inSubject.filter(
      (q: any) => !chapter || belongs(q, "chapter", chapter),
    ),
    terms = query.toLowerCase().split(/\s+/).filter(Boolean),
    searching = !!(terms.length || subject || chapter || topic),
    results = !searching
      ? []
      : inChapter.filter((q: any) => {
          if (topic && !belongs(q, "topic", topic)) return false;
          const hay = [q.stem, q.subject, q.chapter, q.topic]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return terms.every((t) => hay.includes(t));
        }),
    openable = results.filter((q: any) => !q.locked),
    lockedCount = results.length - openable.length,
    begin = (items: any[], pos = 0) => {
      if (items.length)
        start({ ...make(items.slice(0, 100), "Search results"), pos });
    };
  return (
    <div className="stack" style={{ maxWidth: 790, margin: "0 auto", width: "100%" }}>
      <div className="card stack" style={{ gap: 14 }}>
        <label>
          Search questions
          <span className="row" style={{ alignItems: "center", marginTop: 6 }}>
            <Search size={18} />
            <input
              style={{ flex: 1 }}
              placeholder="Keyword, e.g. heart failure"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </span>
        </label>
        <div className="row">
          <label>
            Subject
            <select
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setChapter("");
                setTopic("");
              }}
            >
              <option value="">All subjects</option>
              {split(bank, "subject").map((x: string) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Chapter
            <select
              value={chapter}
              disabled={!subject}
              onChange={(e) => {
                setChapter(e.target.value);
                setTopic("");
              }}
            >
              <option value="">{subject ? "All chapters" : "Pick a subject first"}</option>
              {split(inSubject, "chapter").map((x: string) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Topic
            <select
              value={topic}
              disabled={!chapter}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option value="">{chapter ? "All topics" : "Pick a chapter first"}</option>
              {split(inChapter, "topic").map((x: string) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        {searching && (
          <div className="row between" style={{ alignItems: "center" }}>
            <strong>
              {results.length} matching question{results.length === 1 ? "" : "s"}{results.length>30?" · showing 30":""}{lockedCount?` · ${lockedCount} premium`:""}
              
            </strong>
            <button
              className="primary"
              disabled={!openable.length}
              onClick={() => begin(openable)}
            >
              Start quiz ({Math.min(100, openable.length)}) <ArrowRight />
            </button>
          </div>
        )}
        {searching && !results.length && (
          <p style={{ margin: 0 }}>No questions match. Try a shorter keyword or clear a filter.</p>
        )}
      </div>
      {results.slice(0, 30).map((q: any) => (
        <div className="card line" key={q.id} style={{ alignItems: "flex-start" }}>
          <span style={{ flex: 1, textAlign: "left" }}>
            <small>
              {q.subject}
              {q.chapter ? " / " + q.chapter : ""}
              {q.topic ? " / " + q.topic : ""}
              {q.locked ? " · Premium" : ""}
            </small>
            <p style={{ margin: "6px 0 0", lineHeight: 1.55 }}>
              {q.locked ? "Premium question" : q.stem || "Question"}
            </p>
          </span>
          {q.locked ? (
            <button onClick={() => go("pricing")}>
              <Lock /> Unlock
            </button>
          ) : (
            <button onClick={() => begin(openable, openable.indexOf(q))}>
              Start <ArrowRight />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
export function Study(c: any) {
  const {
      page,
      cat,
      user: u,
      go,
      start,
      qs,
      marks,
      toggle,
      settings,
      preset,
    } = c,
    mock = page === "mock",
    book = page === "bookmarks",
    rev = page === "revision",
    flash = page === "flashcards",
    learn = page === "learn";
  const [subject, S] = useState(preset?.subject || ""),
    [chapters, C] = useState<string[]>(preset?.chapter ? [preset.chapter] : []),
    [topics, T] = useState<string[]>([]),
    [filter, F] = useState("All"),
    [count, N] = useState(10),
    [mode, M] = useState(mock ? "Balanced" : "Practice"),
    [search, Q] = useState(""),
    [cards, D] = useState<any[]>([]),
    [pos, P] = useState(0),
    [flip, H] = useState(false),
    [verdicts, V] = useState<Record<string, "know" | "review">>({}),
    [busyKey, setBusyKey] = useState(""),
    [nbOpen, setNbOpen] = useState<string | null>(null),
    [nbLoaded, setNbLoaded] = useState<Record<string, any>>({}),
    [nbBusy, setNbBusy] = useState(false),
    [readPct, setReadPct] = useState(0), [pickQ, setPickQ] = useState("");
  const learnRef = useRef<any>(null);
  // Wrong questions: latest answer per question lives in user.answers
  // ({ right, interval, due }); full stems/explanations are stripped from qs,
  // so they are loaded on demand via quiz-batch (max 7 ids per call).
  const wrongIds: string[] = (qs || [])
    .filter((q: any) => u?.answers?.[q.id]?.right === false)
    .map((q: any) => q.id);
  const loadNotebook = async (more = false) => {
    if (nbBusy) return;
    const pending = wrongIds.filter((id) => !nbLoaded[id]);
    const slice = pending.slice(0, more ? 21 : 21);
    if (!slice.length) return;
    setNbBusy(true);
    try {
      for (let i = 0; i < slice.length; i += 7) {
        const ids = slice.slice(i, i + 7),
          r = await c.api("quiz-batch", { ids, exam: c.exam }),
          got = Object.fromEntries((r?.items || []).map((v: any) => [v.id, v]));
        setNbLoaded((prev) => ({
          ...prev,
          ...Object.fromEntries(ids.map((id) => [id, got[id] || { id, locked: true }])),
        }));
      }
    } finally {
      setNbBusy(false);
    }
  };
  useEffect(() => {
    if (rev && wrongIds.length && !Object.keys(nbLoaded).length) loadNotebook();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);
  useEffect(() => {
    if (!learn) return;
    const onScroll = () => {
      const el = learnRef.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight * 0.55,
        donePx = Math.min(Math.max(-el.getBoundingClientRect().top + 90, 0), Math.max(total, 1));
      setReadPct(total <= 0 ? 100 : Math.round((donePx / total) * 100));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [learn, pos, subject]);
  const reset = () => {
    S("");
    C([]);
    T([]);
    D([]);
    H(false);
    P(0);
    V({});
  };
  const scope = (a: any[]) =>
      a.filter((x) => belongs(x, "exam", u?.exam || c.exam)),
    uniq = (a: any[], k: string) =>
      unique(
        a.flatMap((x) =>
          String(x[k] || "")
            .split(",")
            .map((y) => y.trim()),
        ),
      );
  if (page === "search") {
    return (
      <>
        <div className="crumbs">
          <button onClick={() => go("home")}>Home</button> › <strong>Search questions</strong>
        </div>
        <h2>Search questions</h2>
        
        <QuestionSearch {...c} />
      </>
    );
  }
  if (flash || learn) {
    const rows = scope(flash ? cat.Flashcards : cat.Lessons),
      card = cards[pos],
      managed = flash
        ? (cat.FlashSubjects || []).filter(
            (x: any) => x.status === "Published" && belongs(x, "exam", u?.exam || c.exam),
          )
        : [],
      subjectNames = unique([
        ...managed.map((x: any) => x.title),
        ...uniq(rows, "subject"),
      ]);
    const openSubject = async (x: string) => {
      if (busyKey) return;
      setBusyKey("subj:" + x);
      try {
      const a = rows.filter((r) => belongs(r, "subject", x));
      if (!a.length) return c.notify("No cards in this subject yet.");
      const accessible = a.filter((r) => !r.locked);
      if (!accessible.length) { S(x); D(a); P(0); H(false); return; }
      const r = await c.api(flash ? "flashcards-load" : "lesson", {
        ids: accessible.map((v) => v.id),
      });
      if (r) { S(x); D(Array.isArray(r.items) ? r.items : []); P(0); H(false); V({}); }
      } finally { setBusyKey(""); }
    };
    return (
      <>
        <div className="crumbs">
          <button onClick={() => go("home")}>Home</button> ›
          <button onClick={reset}>{flash ? "Flashcards" : "Learn"}</button>
          {subject && <> › <strong>{subject}</strong></>}
          {learn && card && !card.locked && <> › <span>{card.title}</span></>}
        </div>
        <h2>{flash ? "Flashcards" : "Learn"}{subject && " · " + subject}</h2>
        {!subject ? (
          <>
            <input
              placeholder="Search subjects" aria-label="Search subjects"
              value={search}
              onChange={(e) => Q(e.target.value)}
            />
            <div className="subjectGrid" style={{ marginTop: 18 }}>
              {subjectNames
                .filter((x) => x.toLowerCase().includes(search.toLowerCase()))
                .map((x) => {
                  const a = rows.filter((r) => belongs(r, "subject", x)),
                    meta = managed.find((m: any) => m.title === x),
                    [fg, bg] = subjectColor(x);
                  return (
                    <button className={"subjectCard" + (busyKey === "subj:" + x ? " busy" : "")} key={x} disabled={!!busyKey} onClick={() => openSubject(x)}>
                      <span className="icon" style={{ color: meta?.color || fg, background: bg }}>
                        {flash ? <LayersIcon /> : <BookIcon />}
                      </span>
                      <h3>{x}</h3>
                      <small>
                        {meta?.description || `${a.length} ${flash ? "cards" : "lessons"}`}
                        {a[0]?.locked ? " · Premium" : ""}
                      </small>
                    </button>
                  );
                })}
            </div>
            {!subjectNames.length && (
              <div className="emptyState" role="status">
                <LibraryBig size={40} aria-hidden="true" />
                <h2>Nothing published yet</h2>
                <p>Lessons and flashcards will appear here once they are available for this exam.</p>
              </div>
            )}
          </>
        ) : !card ? (
          <div className="emptyState" role="status">
            <LibraryBig size={40} aria-hidden="true" />
            <h2>{flash ? "No flashcards available" : "No lessons available"}</h2>
            <p>Nothing is ready in this subject yet. Choose another subject or try again later.</p>
            <button className="outline" onClick={reset}>Back to subjects</button>
          </div>
        ) : card.locked ? (
          <LockBox go={go} />
        ) : flash ? (
          <div className="stack" style={{ maxWidth: 720, margin: "0 auto", width: "100%" }}>
            <div className="row between" style={{ alignItems: "center" }}>
              <strong>Card {pos + 1} of {cards.length}</strong>
              <small>
                {cards.filter((x: any) => verdicts[x.id] === "know").length} known ·{" "}
                {cards.filter((x: any) => verdicts[x.id] === "review").length} to review again
              </small>
            </div>
            <progress aria-label={`Flashcard ${pos + 1} of ${cards.length}`} value={pos + 1} max={cards.length} />
            {(() => {
              const due = cards.filter((x: any) => verdicts[x.id] === "review" || (((x.due || x.nextReview) ?? Infinity) <= Date.now() && verdicts[x.id] !== "know"));
              return (
                <div className="row between sv9-dueRow" style={{ alignItems: "center" }}>
                  
                  <button disabled={!due.length} onClick={() => { const rest = cards.filter((x: any) => !due.includes(x)); D([...due, ...rest]); P(0); H(false); }}>
                    <RotateCcw size={15} /> Study due queue first
                  </button>
                </div>
              );
            })()}
            <button
              className="card center flash"
              style={{ width: "100%", cursor: "pointer" }}
              onClick={() => H(!flip)}
              aria-label={flip ? "Show question" : "Show answer"}
            >
              <small>{flip ? "ANSWER" : "QUESTION"}{card.chapter ? " · " + card.chapter : ""}</small>
              {(() => {
                const img = flip
                  ? card.backImage || card.imageBack || card.image || card.imageUrl || card.img || card.picture || card.images?.[0]?.url || card.images?.[0]
                  : card.image || card.imageUrl || card.img || card.picture || card.images?.[0]?.url || card.images?.[0];
                return img ? <img loading="lazy" decoding="async" className="sv9-cardImg" src={img} alt={card.imageCaption || card.caption || "Flashcard image"} /> : null;
              })()}
              <h3 style={{ lineHeight: 1.6, maxWidth: 600 }}>{flip ? card.back : card.front}</h3>
              
            </button>
            {!flip ? (
              <button className="primary" style={{ width: "100%", padding: 14 }} onClick={() => H(true)}>
                <Eye /> Flip card — show answer
              </button>
            ) : (
              <div className="row" style={{ gap: 12 }}>
                <button
                  className="primary"
                  style={{ flex: 1, padding: 14 }}
                  onClick={() => {
                    V({ ...verdicts, [card.id]: "know" });
                    H(false);
                    P(Math.min(pos + 1, cards.length - 1));
                  }}
                >
                  <CheckCircle2 /> Know it
                </button>
                <button
                  style={{ flex: 1, padding: 14 }}
                  onClick={() => {
                    V({ ...verdicts, [card.id]: "review" });
                    // Requeue at the end of the deck so it comes round again.
                    const rest = cards.filter((_: any, i: number) => i !== pos);
                    D([...rest, card]);
                    H(false);
                    P(Math.min(pos, rest.length - 1));
                  }}
                >
                  <RotateCcw /> Review again
                </button>
              </div>
            )}
            <div className="row between">
              <button disabled={!pos} onClick={() => { P(pos - 1); H(false); }}>
                <ArrowLeft /> Previous
              </button>
              <button onClick={() => { P(0); D(shuffle(cards)); H(false); }}>
                <Shuffle /> Shuffle
              </button>
              <button
                disabled={pos >= cards.length - 1}
                onClick={() => { P(pos + 1); H(false); }}
              >
                Next <ArrowRight />
              </button>
            </div>
            {cards.length > 0 &&
              cards.every((x: any) => verdicts[x.id]) && (
                <div className="card stack center">
                  <strong>
                    Deck finished — {cards.filter((x: any) => verdicts[x.id] === "know").length} known,{" "}
                    {cards.filter((x: any) => verdicts[x.id] === "review").length} to review again.
                  </strong>
                  <div className="row center">
                    {!!cards.some((x: any) => verdicts[x.id] === "review") && (
                      <button
                        className="primary"
                        onClick={() => {
                          D(cards.filter((x: any) => verdicts[x.id] === "review"));
                          V({});
                          P(0);
                          H(false);
                        }}
                      >
                        Review the hard cards
                      </button>
                    )}
                    <button
                      onClick={() => {
                        D(shuffle(cards));
                        V({});
                        P(0);
                        H(false);
                      }}
                    >
                      <RotateCcw /> Restart deck
                    </button>
                  </div>
                </div>
              )}
          </div>
        ) : (
          <div className="stack" style={{ maxWidth: 760, margin: "0 auto", width: "100%" }}>
            <details className="card tree" open>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>
                Contents · {subject} · {cards.length} lesson{cards.length === 1 ? "" : "s"} — lesson {pos + 1} of {cards.length}
              </summary>
              {unique(cards.map((x: any) => x.parent || x.chapter || "Lessons")).map((g: string) => (
                <div key={g}>
                  <h4>{g}</h4>
                  {cards.map((x: any, i: number) =>
                    (x.parent || x.chapter || "Lessons") === g ? (
                      <button
                        key={x.id}
                        className={"chip " + (i === pos ? "selected" : "")}
                        style={{ margin: "0 6px 6px 0" }}
                        onClick={() => P(i)}
                      >
                        {x.title}
                      </button>
                    ) : null,
                  )}
                </div>
              ))}
            </details>
            <div className="sv9-readWrap" role="group" aria-label={`Reading progress ${readPct}%`}>
              <div className="row between" style={{ alignItems: "center" }}>
                <small><strong>Lesson {pos + 1} of {cards.length}</strong></small>
                <small className="sv9-readPct">{readPct}% read</small>
              </div>
              <div className="sv9-readBar" role="progressbar" aria-label="Lesson reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readPct} aria-valuetext={`${readPct}% read`}><div className="sv9-readFill" aria-hidden="true" style={{ width: readPct + "%" }} /></div>
            </div>
            <article ref={learnRef} className="card stack" style={{ lineHeight: 1.75, padding: "clamp(18px, 4vw, 36px)" }}>
              <small>{subject} / {card.parent || card.chapter || "Lessons"} / {card.title}</small>
              <h3 style={{ lineHeight: 1.35 }}>{card.title}</h3>
              {card.html ? (
                <iframe
                  sandbox=""
                  srcDoc={
                    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data:; style-src 'unsafe-inline'\">" +
                    card.html
                  }
                />
              ) : (
                <p className="pre" style={{ lineHeight: 1.8, fontSize: 16.5 }}>{card.body || "No lesson text yet."}</p>
              )}
              <div className="row between">
                <button disabled={!pos} onClick={() => P(pos - 1)}>Previous lesson</button>
                <button disabled={pos >= cards.length - 1} onClick={() => P(pos + 1)}>
                  Next lesson <ArrowRight />
                </button>
              </div>
            </article>
            {(() => {
              const chapName = card.chapter || card.parent || "",
                inChapter = (qs || []).filter((q: any) => !q.locked && belongs(q, "subject", subject) && (!chapName || belongs(q, "chapter", chapName))),
                poolQ = inChapter.length ? inChapter : (qs || []).filter((q: any) => !q.locked && belongs(q, "subject", subject));
              return (
                <div className="card stack sv9-practiceCard">
                  <strong>Finished reading?</strong>
                  <small>{poolQ.length ? `${poolQ.length} MCQs available${inChapter.length && chapName ? " in " + chapName : " in " + subject}.` : "No MCQs available for this chapter yet."}</small>
                  <button
                    className={"primary" + (busyKey === "learn-practice" ? " busy" : "")}
                    disabled={!poolQ.length || !!busyKey}
                    onClick={async () => { setBusyKey("learn-practice"); try { await start(make(shuffle(poolQ).slice(0, 20), (chapName || subject) + " practice")); } finally { setBusyKey(""); } }}
                  >
                    Practice this chapter <ArrowRight />
                  </button>
                </div>
              );
            })()}
          </div>
        )}
      </>
    );
  }
  if (page === "past-papers") {
    const all = cat.Papers.filter((x: any) => !x.exam || x.exam === "All" || x.exam === "FCPS Part 1"),
      years = unique(all.map((x: any) => String(x.year || "Undated"))).sort(
        (a: string, b: string) => (parseInt(b) || 0) - (parseInt(a) || 0),
      );
    return (
      <>
        <div className="crumbs">
          <button onClick={() => go("home")}>Home</button> › <strong>Past papers</strong>
        </div>
        <h2>Past papers</h2>
        <p>
          
        </p>
        {!all.length && (
          <div className="emptyState" role="status">
            <ClipboardList size={40} aria-hidden="true" />
            <h2>No published papers yet</h2>
            <p>Past papers will appear here when they are added for this exam.</p>
          </div>
        )}
        {years.map((year: string) => (
          <div key={year} className="stack" style={{ marginTop: 24 }}>
            <h3 style={{ margin: 0 }}>{year}</h3>
            {unique(
              all
                .filter((x: any) => String(x.year || "Undated") === year)
                .map((x: any) => x.subject || "FCPS Part 1"),
            ).map((g: string) => (
              <div key={g} className="stack" style={{ gap: 10 }}>
                <h4 style={{ margin: "8px 0 0" }}>{g}</h4>
                {all
                  .filter(
                    (x: any) =>
                      String(x.year || "Undated") === year &&
                      (x.subject || "FCPS Part 1") === g,
                  )
                  .map((x: any) => {
                    const [fg, bg] = subjectColor(x.subject || g),
                      n = x.count || x.ids?.length || 0;
                    return (
                      <div className="card line" key={x.id} style={{ alignItems: "center" }}>
                        <span className="icon" style={{ color: fg, background: bg, width: 46, height: 46 }}>
                          <BookIcon />
                        </span>
                        <span style={{ flex: 1, textAlign: "left" }}>
                          <strong>{x.title}</strong>
                          <small style={{ display: "block", marginTop: 3 }}>
                            {x.subject || g} · {year} · {n} question{n === 1 ? "" : "s"} ·{" "}
                            {x.locked ? "Premium" : "Included"}
                          </small>
                        </span>
                        {x.locked ? (
                          <button onClick={() => go("pricing")}>
                            <Lock /> Unlock
                          </button>
                        ) : (
                          <button
                            className="primary"
                            disabled={!n}
                            onClick={() =>
                              start(
                                make(
                                  (x.ids || [])
                                    .map((id: string) => qs.find((q: any) => q.id === id))
                                    .filter(Boolean),
                                  x.title,
                                  true,
                                ),
                              )
                            }
                          >
                            Start paper <ArrowRight />
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        ))}
      </>
    );
  }
  const previous = u?.answers || {},
    bank = qs.filter((q: any) =>
      book
        ? marks.includes(q.id)
        : rev
          ? previous[q.id]?.due <= Date.now()
          : true,
    ),
    sub = bank.filter((x: any) => belongs(x, "subject", subject)),
    chap = uniq(sub, "chapter"),
    chapterItems = sub.filter(
      (x: any) =>
        !chapters.length || chapters.some((s) => belongs(x, "chapter", s)),
    ),
    available = chapterItems.filter(
      (x: any) =>
        !x.locked &&
        (!topics.length || topics.some((s) => belongs(x, "topic", s))),
    );
  function pool(f: string) {
    return available.filter(
      (x: any) =>
        f === "All" ||
        (f === "Wrong"
          ? previous[x.id]?.right === false
          : f === "Bookmarked"
            ? marks.includes(x.id)
            : !previous[x.id]),
    );
  }
  const picked = pool(filter),
    size = Math.min(count, picked.length),
    lockedInSelection = chapterItems.filter(
      (x: any) =>
        x.locked &&
        (!topics.length || topics.some((t) => belongs(x, "topic", t))),
    ).length;
  function begin() {
    let a = shuffle(picked);
    if (mock && mode === "Balanced") {
      const groups = unique(a.map((x) => x.subject)).map((s) =>
        a.filter((x) => x.subject === s),
      );
      a = [];
      while (groups.some((g) => g.length))
        groups.forEach((g) => {
          if (g.length) a.push(g.pop());
        });
    }
    return start(
      make(
        a.slice(0, size),
        mock
          ? mode + " mock"
          : book
            ? "Bookmarks"
            : rev
              ? "Review mistakes"
              : subject || "Mixed practice",
        mock || mode === "Timed",
      ),
    );
  }
  function chip(x: string, on: boolean, click: () => void, n?: number | string) {
    return (
      <button
        type="button"
        key={x}
        className={"chip " + (on ? "selected" : "")}
        aria-pressed={on}
        onClick={click}
      >
        {x} {n != null && <small>{n}</small>}
      </button>
    );
  }
  const mult = (xs: string[], x: string) =>
    xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x];
  // FCPS mock: approx. paper weightage, mapped by subject name;
  // any shortfall is filled balanced (round-robin) from the remaining pool.
  const mockWeights: [string, RegExp, number][] = [
      ["Anatomy", /anatomy/i, 20],
      ["Physiology", /physiolog/i, 19],
      ["Pathology", /patholog/i, 13],
      ["Pharmacology", /pharm/i, 13],
      ["Biochemistry", /biochem/i, 11],
      ["Microbiology", /micro/i, 7],
      ["Community Medicine", /community/i, 12],
      ["Behavioural Sciences", /behaviou?r/i, 5],
    ],
    mockPool = (qs || []).filter((q: any) => !q.locked),
    mockPlan = mockWeights.map(([label, re, n]) => ({
      label,
      want: n,
      have: mockPool.filter((q: any) => re.test(String(q.subject || ""))).length,
    })),
    mockTotal = Math.min(100, mockPool.length);
  async function startMockPreset() {
    if (busyKey || !mockTotal) return;
    setBusyKey("mock-preset");
    try {
      const used = new Set<string>(),
        pickedMock: any[] = [];
      for (const [, re, n] of mockWeights) {
        const matched = shuffle(mockPool.filter((q: any) => !used.has(q.id) && re.test(String(q.subject || ""))));
        matched.slice(0, n).forEach((q: any) => { used.add(q.id); pickedMock.push(q); });
      }
      if (pickedMock.length < mockTotal) {
        const groups = unique(mockPool.filter((q: any) => !used.has(q.id)).map((q: any) => q.subject)).map((sub: string) =>
          shuffle(mockPool.filter((q: any) => !used.has(q.id) && q.subject === sub)),
        );
        while (pickedMock.length < mockTotal && groups.some((g: any[]) => g.length))
          groups.forEach((g: any[]) => {
            if (g.length && pickedMock.length < mockTotal) pickedMock.push(g.pop());
          });
      }
      // Timed = no feedback until submission; 100 MCQs in 2 hours.
      await start(make(shuffle(pickedMock), "FCPS mock · " + pickedMock.length + " MCQs", true, 7200));
    } finally {
      setBusyKey("");
    }
  }
  const wrongQs = (qs || []).filter((q: any) => wrongIds.includes(q.id)),
    wrongRetry = wrongQs.filter((q: any) => !q.locked);
  const weakSubject = (() => { const m: Record<string,{a:number,w:number}> = {}; (qs||[]).forEach((q:any)=>{ const a=previous[q.id]; if(!a||!q.subject) return; m[q.subject]=m[q.subject]||{a:0,w:0}; m[q.subject].a++; if(a.right===false)m[q.subject].w++; }); const r=Object.entries(m).filter(([,v])=>v.a>=3&&v.w>0).sort((x,y)=>y[1].w/y[1].a-x[1].w/x[1].a)[0]; return r?{name:r[0],pct:Math.round(r[1].w/r[1].a*100)}:null; })();
  const pickMatch = (x: string) =>
      x.toLowerCase().includes(pickQ.trim().toLowerCase()),
    subjectNames = unique(bank.map((q: any) => q.subject)),
    searchableSubjects = subjectNames.filter(
      (x: string) =>
        pickMatch(x) ||
        unique(
          bank
            .filter((q: any) => belongs(q, "subject", x))
            .map((q: any) => q.chapter),
        ).some(pickMatch),
    );
  return (
    <>
      <h2>
        {mock
          ? "Mock exams"
          : book
            ? "Bookmarks"
            : rev
              ? "Review mistakes"
              : "Practice MCQs"}
      </h2>
      <p>
        {mock
          ? ""
          : rev
            ? ""
            : book
              ? "Your saved questions."
              : (u?.exam || c.exam) +
                " · Pick a subject first, then chapters."}
      </p>
      {u?.current && !u.current.done && !!u.current.ids?.length && (
        <button className="card line" onClick={() => start(u.current)}>
          <span style={{ flex: 1, textAlign: "left" }}>
            <strong>Resume unfinished quiz</strong>
            <small style={{ display: "block", marginTop: 3 }}>
              {u.current.title} · question {Math.min(u.current.pos + 1, u.current.ids.length)} of{" "}
              {u.current.ids.length} · {Object.keys(u.current.choices || {}).length} answered
            </small>
          </span>
          <ArrowRight />
        </button>
      )}
      {mock && (
        <div className="card stack sv9-mockCard">
          <div className="row between" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <h3 style={{ margin: 0 }}>FCPS mock</h3>
            
          </div>
          
          
          <button
            className={"primary" + (busyKey === "mock-preset" ? " busy" : "")}
            style={{ width: "100%", padding: 16, fontSize: 17 }}
            disabled={!mockTotal || !!busyKey}
            onClick={startMockPreset}
          >
            Start FCPS mock · {mockTotal} MCQs <ArrowRight />
          </button>
        </div>
      )}
      {rev && (
        <div className="card stack sv9-notebook">
          <div className="row between" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <h3 style={{ margin: 0 }}>Wrong questions</h3>
            
          </div>
          {!wrongQs.length ? (
            <p style={{ margin: 0 }}>No wrong questions yet.</p>
          ) : (
            <>
              <p style={{ margin: 0 }}>Tap a question, or retry all.</p>
              <button
                className={"primary" + (busyKey === "nb-retry" ? " busy" : "")}
                disabled={!wrongRetry.length || !!busyKey}
                onClick={async () => { setBusyKey("nb-retry"); try { await start(make(shuffle(wrongRetry).slice(0, 100), "Wrong questions")); } finally { setBusyKey(""); } }}
              >
                <RotateCcw size={16} /> Retry wrong set ({Math.min(100, wrongRetry.length)})
              </button>
              <div className="stack" style={{ gap: 10 }}>
                {wrongQs.map((q: any) => {
                  const full = nbLoaded[q.id],
                    open = nbOpen === q.id;
                  return (
                    <div className="sv9-nbItem" key={q.id}>
                      <button className="sv9-nbHead" aria-expanded={open} onClick={() => setNbOpen(open ? null : q.id)}>
                        <span style={{ flex: 1, textAlign: "left" }}>
                          <small>{q.subject}{q.chapter ? " / " + q.chapter : ""}{q.topic ? " / " + q.topic : ""}</small>
                          <span className="sv9-nbStem">{full?.stem || q.stem || (full?.locked ? "Premium question" : "Loading question…")}</span>
                        </span>
                        <ChevronRight size={17} className={open ? "sv9-chevOpen" : ""} />
                      </button>
                      {open && (
                        <div className="sv9-nbBody">
                          {!full ? (
                            <small>Loading explanation…</small>
                          ) : full.locked ? (
                            <button onClick={() => go("pricing")}><Lock size={15} /> Unlock to read this explanation</button>
                          ) : (
                            <>
                              {!!full.options?.length && (
                                <div className="stack" style={{ gap: 7 }}>
                                  {full.options.map((o: string, i: number) => (
                                    <div key={i} className={"sv9-nbOpt" + (i === full.correct ? " sv9-nbRight" : "")}>
                                      <b>{"ABCDE"[i]}</b><span>{o}</span>
                                      {i === full.correct && <CheckCircle2 size={16} />}
                                    </div>
                                  ))}
                                </div>
                              )}
                              {full.why && <p className="sv9-nbWhy">{full.why}</p>}
                              {!!full.notes?.some(Boolean) && (
                                <div className="stack" style={{ gap: 6 }}>
                                  {full.options?.map((o: string, i: number) => full.notes?.[i] ? (
                                    <small key={i}><strong>{"ABCDE"[i]} · {o}:</strong> {full.notes[i]}</small>
                                  ) : null)}
                                </div>
                              )}
                              {full.pearl && <div className="pearl"><Lightbulb /> <span><strong>Pearl: </strong>{full.pearl}</span></div>}
                              <button
                                className={busyKey === "nb-one-" + q.id ? "busy" : ""}
                                disabled={!!busyKey}
                                onClick={async () => { setBusyKey("nb-one-" + q.id); try { await start(make([q], "Retry · " + (q.chapter || q.subject || "Question"))); } finally { setBusyKey(""); } }}
                              >
                                <RotateCcw size={15} /> Retry this question
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {wrongIds.some((id) => !nbLoaded[id]) && (
                <button className={nbBusy ? "busy" : ""} disabled={nbBusy} onClick={() => loadNotebook(true)}>
                  Load more explanations ({Object.keys(nbLoaded).length} of {wrongIds.length} loaded)
                </button>
              )}
            </>
          )}
        </div>
      )}
      {!mock && !book && !rev && (
        <details>
          <summary style={{ cursor: "pointer", fontWeight: 700, padding: "10px 2px" }}>
            <Search size={16} /> Search questions by keyword, subject, chapter or topic
          </summary>
          <div style={{ marginTop: 10 }}>
            <QuestionSearch {...c} />
          </div>
        </details>
      )}
      {book && !!bank.length && (
        <div className="card stack">
          <h3>Saved by chapter</h3>
          <div className="row">
            {unique(bank.map((x: any) => `${x.subject} / ${x.chapter}`)).map((g: string) => (
              <span className="chip" key={g}>
                {g} · {bank.filter((x: any) => `${x.subject} / ${x.chapter}` === g).length}
              </span>
            ))}
          </div>
        </div>
      )}
      {!bank.length ? (
        <div className="card stack">
          <h3>
            {book
              ? "No saved questions"
              : rev
                ? "All caught up"
                : "No questions available"}
          </h3>
          <button onClick={() => go(book || rev ? "practice" : "home")}>
            {book || rev ? "Start practicing" : "Home"}
          </button>
        </div>
      ) : (
        <div className="card stack setup picker">
          {!mock && !book && !rev && weakSubject && (
            <div className="pickerQuick" aria-label="Quick picks">
              <button type="button" onClick={()=>{reset();S(weakSubject.name);F("Wrong");}}>Weak: {weakSubject.name} <small>{weakSubject.pct}% wrong</small></button>
            </div>
          )}
          {(!mock || mode === "By subject") && <input className="pickerSearch" type="search" placeholder="Search subject or chapter…" aria-label="Search subject or chapter" value={pickQ} onChange={(e)=>setPickQ(e.target.value)} />}
          {mock && (
            <div className="row">
              {["Balanced", "Random", "By subject"].map((x) =>
                chip(x, mode === x, () => {
                  M(x);
                  reset();
                }),
              )}
            </div>
          )}
          {(!mock || mode === "By subject") && (
            <>
              <h3>Subject</h3>
              <div className="subjCards">
                <button type="button" className={"subjCard"+(!subject?" on":"")} aria-pressed={!subject} onClick={reset}><span className="subjIcon">All</span><span className="subjMain"><strong>All subjects</strong><small>{bank.filter((r:any)=>!r.locked).length} free · {bank.length} total</small></span></button>
                {searchableSubjects.map((x:string)=>{const all=bank.filter((r:any)=>belongs(r,"subject",x));const done=all.filter((r:any)=>previous[r.id]);const ok=done.filter((r:any)=>previous[r.id]?.right).length;const acc=done.length?Math.round(ok/done.length*100):null;const free=all.filter((r:any)=>!r.locked).length;return (
                  <button type="button" key={x} className={"subjCard"+(x===subject?" on":"")} aria-pressed={x===subject} onClick={()=>{reset();S(x);}}>
                    <span className="subjIcon">{x.slice(0,2)}</span>
                    <span className="subjMain"><strong>{x}</strong>
                      <span className="subjBar"><span className="ok" style={{width:(all.length?ok/all.length*100:0)+"%"}}/><span className="bad" style={{width:(all.length?(done.length-ok)/all.length*100:0)+"%"}}/></span>
                      <small><b>{done.length}</b> / {all.length} done{free<all.length?` · ${free} free`:""}</small></span>
                    {acc!==null?<span className="accRing" style={{background:`conic-gradient(${acc>=70?"#4c7a57":"#c8a45d"} ${acc*3.6}deg,#e7e2d4 0)`}}><span>{acc}%<small>ACC</small></span></span>:<span className="accRing empty"><span>—<small>ACC</small></span></span>}
                  </button>)})}
              </div>
              {pickQ.trim() && !searchableSubjects.length && (
                <div className="notice" role="status">
                  <span>No subjects or chapters match “{pickQ.trim()}”.</span>
                  <button type="button" onClick={() => setPickQ("")}>Clear search</button>
                </div>
              )}
            </>
          )}
          {subject && (
            <>
              <details className="collapseBox"><summary>Chapters <small>optional · all included</small></summary>
              <div className="row between sv9-chapterBar" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <span className="sv9-selectedCount" aria-live="polite">
                  {chapters.length
                    ? `${chapters.length} of ${chap.length} chapter${chap.length === 1 ? "" : "s"} selected`
                    : `All ${chap.length} chapter${chap.length === 1 ? "" : "s"} included`}
                </span>
                {settings.multiChapter !== false && chap.length > 1 && (
                  <span className="row" style={{ gap: 8 }}>
                    <button type="button" disabled={chapters.length === chap.length} onClick={() => { C([...chap]); T([]); }}>Select all</button>
                    <button type="button" disabled={!chapters.length} onClick={() => { C([]); T([]); }}>Clear</button>
                  </span>
                )}
              </div>
              <div className="row">
                {chip("All chapters", !chapters.length, () => {
                  C([]);
                  T([]);
                })}
                {chap.filter((x) => !pickQ.trim() || pickMatch(subject) || pickMatch(x)).map((x) =>
                  chip(
                    x,
                    chapters.includes(x),
                    () => {
                      C(settings.multiChapter === false ? (chapters.includes(x) ? [] : [x]) : mult(chapters, x));
                      T([]);
                    },
                    (()=>{const all=sub.filter((r:any)=>belongs(r,"chapter",x));const free=all.filter((r:any)=>!r.locked).length;return free<all.length?`${free} free · ${all.length} total`:all.length})(),
                  ),
                )}
              </div>
            </details>
          </>)}
          {settings.topics && !!chapters.length && (
            <>
              <h3>Topics <small>optional</small></h3>
              <div className="row">
                {chip("All topics", !topics.length, () => T([]))}
                {uniq(chapterItems, "topic").map((x) =>
                  chip(x, topics.includes(x), () => T(mult(topics, x))),
                )}
              </div>
            </>
          )}
          {!book && !rev && settings.poolFilters !== false && (<><h3>Questions</h3><div className="seg" role="group" aria-label="Question pool">{["All","Unattempted","Wrong","Bookmarked"].map((x)=>(<button type="button" key={x} className={filter===x?"on":""} aria-pressed={filter===x} onClick={()=>F(x)}>{x==="Unattempted"?"New":x==="Bookmarked"?"Saved":x}<small>{pool(x).length}</small></button>))}</div></>)}
          {!mock && settings.timedMode !== false && (<><h3>Mode</h3><div className="seg" role="group" aria-label="Mode"><button type="button" className={mode!=="Timed"?"on":""} aria-pressed={mode!=="Timed"} onClick={()=>M("Practice")}>Instant feedback</button><button type="button" className={mode==="Timed"?"on":""} aria-pressed={mode==="Timed"} onClick={()=>M("Timed")}>Timed exam</button></div></>)}
          <div
            className="notice"
            style={{ justifyContent: "space-between", flexWrap: "wrap" }}
            aria-live="polite"
          >
            <strong>
              {picked.length} question{picked.length === 1 ? "" : "s"} available
              {subject ? ` in ${subject}` : ""}
              {chapters.length ? ` · ${chapters.length} chapter${chapters.length === 1 ? "" : "s"}` : ""}
              {topics.length ? ` · ${topics.length} topic${topics.length === 1 ? "" : "s"}` : ""}
              {!book && !rev && filter !== "All" ? ` · ${filter.toLowerCase()} only` : ""}
            </strong>
          </div>
          <div className="row" style={{ alignItems: "end" }}>
            <label className="pickerCount">
              <span>How many? <strong>{size}</strong> of {picked.length}</span>
            </label>
            <div className="row">
              {[5, 10, 20, 40, 100].filter((n) => n < picked.length).map((n) =>
                chip(String(n), count === n, () => N(n)),
              )}
              {picked.length > 0 &&
                chip("All " + Math.min(500, picked.length), size === Math.min(500, picked.length), () =>
                  N(Math.min(500, picked.length)),
                )}
            </div>
          </div>
          {!picked.length && (
            <p style={{ margin: 0 }}>
              No questions match. Change filters.
            </p>
          )}
          <button
            className={"primary startSticky" + (busyKey === "begin" ? " busy" : "")}
            style={{
              width: "100%",
              padding: 16,
              fontSize: 17,
              position: "sticky",
              bottom: 86,
              zIndex: 2,
            }}
            disabled={size < 1 || !!busyKey}
            onClick={async () => { if (busyKey) return; setBusyKey("begin"); try { await begin(); } finally { setBusyKey(""); } }}
          >
            {size>0?`${size} Q · ${subject||"Mixed"}${chapters.length?` · ${chapters.length} ch.`:""} · ${mode==="Timed"?"Timed":"Instant"} — Start`:"Pick questions"} <ArrowRight />
          </button>
          {book && (
            <>
              <button
                onClick={async () => { if (await askConfirm("All your saved bookmarks will be removed.", "Clear all bookmarks?", "Clear all")) toggle(""); }}
              >
                Clear all bookmarks
              </button>
              {chapterItems.map((x: any) => (
                <div key={x.id} className="line">
                  <div>
                    <small>{x.chapter}</small>
                    <p>{x.stem || "Locked"}</p>
                  </div>
                  <button onClick={() => toggle(x.id)} aria-label="Remove bookmark" title="Remove bookmark">
                    <Bookmark fill="currentColor" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </>
  );
}
export function Quiz(c: any) {
  const { quiz: q, save, go, marks, toggle, qs, notify, user, start, api } = c,
    [review, R] = useState(false),
    [wrong, W] = useState(false),
    [time, Tick] = useState(Date.now()),
    [report, F] = useState(false),
    [reason, B] = useState(""),
    [reportBusy, ReportBusy] = useState(false);
  const [shownPct, SetPct] = useState(0),
    [loaded, Load] = useState<Record<string, any>>({}),
    [error, ErrorState] = useState(false), [loadSlow, SetLoadSlow] = useState(false), [retryNonce, SetRetryNonce] = useState(0),
    loading = useRef(new Set<string>()),
    questionHeadingRef = useRef<HTMLHeadingElement>(null),
    resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const list = q.ids.map(
      (id: string) =>
        loaded[id] || qs.find((x: any) => x.id === id) || { id, locked: true },
    ),
    history = user?.history.find((x: any) => x.id === q.id),
    missed = list.filter((x: any) =>
      history
        ? (history.missed?.includes(x.id) ?? q.choices[x.id] !== x.correct)
        : q.choices[x.id] !== x.correct,
    ),
    score = history?.score ?? list.length - missed.length,
    attempted = Object.keys(q.choices).length,
    seconds = Math.max(0, Math.floor((time - q.started) / 1000)),
    limit = q.duration || (/^FCPS mock/.test(q.title || "") ? 7200 : 60 * q.ids.length),
    left = q.timed ? Math.max(0, limit - seconds) : seconds,
    done = q.done;
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => Tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [done]);
  useEffect(() => {
    if (!done && q.timed && !left) save({ ...q, done: true });
  }, [left, done]);
  useEffect(() => {
    if (!done) return;
    const target = list.length ? Math.round((100 * score) / list.length) : 0;
    let n = 0; SetPct(0);
    const t = setInterval(() => { n += Math.max(1, Math.ceil(target / 28)); if (n >= target) { SetPct(target); clearInterval(t); } else SetPct(n); }, 32);
    return () => clearInterval(t);
  }, [done, score, list.length]);
  const rows = wrong ? missed : list,
    pos = Math.min(q.pos, rows.length - 1),
    item = rows[pos];
  useEffect(() => {
    if (done && !review) {
      resultHeadingRef.current?.focus({ preventScroll: true });
      return;
    }
    if (item?.options) questionHeadingRef.current?.focus({ preventScroll: true });
  }, [item?.id, item?.options, done, review, wrong]);
  useEffect(() => {
    if (!item || item.locked || error) return;
    const offset = item.options ? pos + 1 : pos;
    if (item.options && rows.slice(pos, pos + 3).every((v: any) => v.options))
      return;
    const ids = rows
      .slice(offset, offset + 6)
      .filter((x: any) => !x.options && !loading.current.has(x.id))
      .map((x: any) => x.id);
    if (!ids.length) return;
    ids.forEach((id: string) => loading.current.add(id));
    SetLoadSlow(false);
    const slowTimer = setTimeout(() => SetLoadSlow(true), 8000);
    c.api("quiz-batch", { ids, exam: c.exam }).then((r: any) => {
      clearTimeout(slowTimer);
      ids.forEach((id: string) => loading.current.delete(id));
      if (!r || !Array.isArray(r.items) || r.items.length !== ids.length) return ErrorState(true);
      Load((x) => ({
        ...x,
        ...Object.fromEntries(r.items.map((v: any) => [v.id, v])),
      }));
    }).catch(() => { clearTimeout(slowTimer); ids.forEach((id: string) => loading.current.delete(id)); ErrorState(true); });
  }, [pos, wrong, error, q.id, loaded, retryNonce]);
  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (!t || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable) return;
      if (document.querySelector('[role="alertdialog"]')) return;
      const it = rows[pos];
      if (!it?.options) return;
      const idx = "12345".indexOf(e.key) >= 0 ? "12345".indexOf(e.key) : "abcde".indexOf(e.key.toLowerCase());
      if (idx >= 0 && idx < it.options.length && !done && q.choices[it.id] == null)
        save({ ...q, choices: { ...q.choices, [it.id]: idx } });
      if (e.key === "ArrowRight" && pos < rows.length - 1) move(pos + 1);
      if (e.key === "ArrowLeft" && pos > 0) move(pos - 1);
      if (e.key === "Enter" && !(done && !review)) {
        // Let Enter activate a focused control natively, except an answer
        // option (already chosen/locked), where Enter means "next".
        const btn = t.closest?.("button");
        if (t.closest?.("a, summary") || (btn && !btn.classList.contains("option"))) return;
        e.preventDefault();
        if (pos < rows.length - 1) move(pos + 1);
        else if (done) R(false);
        else if (attempted === list.length || (await askConfirm(`${list.length - attempted} question(s) are still skipped.`, "Submit anyway?", "Submit")))
          save({ ...q, done: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (error)
    return (
      <div className="card quizLoading" role="alert"><strong>Questions could not load.</strong><span>Check your connection and try again.</span><button className="primary" onClick={() => { loading.current.clear(); ErrorState(false); SetRetryNonce((n:number)=>n+1); }}>Retry</button></div>
    );
  if (!q.ids.length) return <div className="card stack center"><h3>No questions here yet.</h3><button className="primary" onClick={() => go("practice")}>Practice</button></div>;
  if (item?.locked) return <LockBox go={go} />;
  if (done && user && q.title !== "Demo quiz" && !history)
    return (
      <div className="card stack">
        Saving results… <button onClick={() => save(q)}>Retry save</button>
      </div>
    );
  if (!item.options && (!done || review))
    return <div className="card quizLoading" role="status" aria-busy="true"><strong>Loading questions…</strong>{loadSlow && <><span>This is taking longer than usual.</span><button className="primary" onClick={() => { loading.current.clear(); SetLoadSlow(false); SetRetryNonce((n:number)=>n+1); }}>Retry now</button></>}</div>;
  const picked = q.choices[item.id],
    answered = picked != null,
    show = done || (!q.timed && answered),
    right = picked === item.correct,
    last = pos === rows.length - 1;
  function move(n: number) {
    save({ ...q, pos: n }, done);
    F(false);
    B("");
    window.scrollTo(0, 0);
  }
  if (done && !review) {
    const percent = Math.round((100 * score) / list.length);
    const weakMap: Record<string, number> = {};
    missed.forEach((x: any) => { const k = [x.subject, x.chapter].filter(Boolean).join(" · ") || "Mixed"; weakMap[k] = (weakMap[k] || 0) + 1; });
    const weakTopics = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const xpGain = 10 * score + 2 * (attempted - score);
    return (
      <div className="resultWrap">
        <p role="status" aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
          Quiz complete. You scored {score} of {list.length}, {percent} percent. {attempted} attempted.
        </p>
        <div className="card stack center resultCard">
          <span className="pill">{q.title} · Results</span>
          <div className="resultRing" style={{ ["--p" as any]: shownPct }}>
            <div><span>{shownPct}%</span><small>score</small></div>
          </div>
          <h2 ref={resultHeadingRef} tabIndex={-1} className="resultTitle">{percent >= 75 ? "Excellent, Doctor." : percent >= 60 ? "Passed — well done." : percent >= 40 ? "Getting closer." : "Every mistake is a lesson."}</h2>
          <p className="muted" style={{margin:0}}>{score} of {list.length} correct · {attempted} attempted</p>
          <div className="resultStats">
            <div><b>{score}</b><span>Correct</span></div>
            <div><b>{attempted - score}</b><span>Wrong</span></div>
            <div><b>{list.length - attempted}</b><span>Skipped</span></div>
          </div>
          {!!weakTopics.length && (
            <div className="weakBox">
              <h4><Trophy size={16}/> Focus next on</h4>
              {weakTopics.map(([k, n]) => (
                <button key={k} className="weakRow" onClick={() => start(make(missed.filter((x:any)=>[x.subject,x.chapter].filter(Boolean).join(" · ")===k), "Retry · " + k))}>
                  <span>{k}</span><small>{n} missed · practise <ChevronRight size={14}/></small>
                </button>
              ))}
            </div>
          )}
          <div className="row center resultActions">
            {!!(list.length - score) && <button className="primary big" onClick={() => { R(true); W(true); move(0); }}>Review mistakes <ArrowRight /></button>}
            <button className={list.length - score ? "outline big" : "primary big"} onClick={() => { R(true); W(false); move(0); }}>Review all answers</button>
          </div>
          <button className="outline" onClick={() => go(user ? "practice" : "register")}>{user ? "New practice" : "Start for free"}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="stack quiz quizFocus">
      <div className="quizTop">
        <button className="quizExit" onClick={() => (done ? R(false) : go(user ? "practice" : "home"))}>
          <ArrowLeft size={17}/> {done ? "Results" : user ? "Save & exit" : "Exit"}
        </button>
        <strong className="quizTitle">{q.title}</strong>
        <span
          className={"timerPill" + (q.timed && left < 60 ? " urgent" : "")}
          role="timer"
          aria-label={`${q.timed ? "Time remaining" : "Elapsed time"}: ${Math.floor(left / 60)} minutes ${left % 60} seconds`}
        >
          <Clock size={16} aria-hidden="true" /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}{q.timed ? " left" : ""}
        </span>
      </div>
      <div className="quizProgress" role="progressbar" aria-label="Quiz progress" aria-valuemin={1} aria-valuemax={rows.length} aria-valuenow={pos + 1} aria-valuetext={`Question ${pos + 1} of ${rows.length}`}>
        <div className="quizProgressFill" style={{ width: `${rows.length ? ((pos + 1) / rows.length) * 100 : 0}%` }} />
      </div>
      <div className="quizMeta">
        <span><strong>Question {pos + 1}</strong> of {rows.length} · {attempted} answered</span>
        <span className="quizKeys">Keys A–E choose · Enter next · ← →</span>
      </div>
      <details className="paletteBox">
        <summary>Question palette · {attempted}/{list.length} answered</summary>
        <div className="palette" role="group" aria-label="Question palette">
          {rows.map((x: any, i: number) => (
            <button key={x.id} className={"palBtn" + (i === pos ? " current" : "") + (q.choices[x.id] != null ? " answered" : "") + (marks.includes(x.id) ? " flagged" : "")} onClick={() => move(i)} aria-current={i === pos ? "step" : undefined} aria-label={"Question " + (i + 1)}>{i + 1}</button>
          ))}
        </div>
      </details>
      <div className="card stack quizCard" key={item.id} role="region" aria-labelledby="quiz-question-title">
        <div className="quizCardHead">
          <nav className="quizCrumb" aria-label="Breadcrumb">
            <span className="crumbShort">{item.topic || item.chapter || item.subject || "FCPS Part 1"}</span>
            <span className="crumbFull">{item.subject || "FCPS Part 1"}</span>
            {item.chapter && <><ChevronRight size={13} className="crumbFull"/><span className="crumbFull">{item.chapter}</span></>}
            {item.topic && <><ChevronRight size={13} className="crumbFull"/><span className="crumbFull">{item.topic}</span></>}
            {item.highYield && <span className="hyChip">High yield</span>}
          </nav>
          <div className="row quizTools">
            <button className={"toolBtn" + (marks.includes(item.id) ? " active" : "")} title="Bookmark" aria-label={marks.includes(item.id) ? "Remove bookmark" : "Bookmark"} aria-pressed={marks.includes(item.id)} onClick={() => toggle(item.id)}>
              <Bookmark aria-hidden="true" fill={marks.includes(item.id) ? "currentColor" : "none"} />
            </button>
            <button className={"toolBtn" + (report ? " active" : "")} title="Report" aria-label="Report question" aria-pressed={report} onClick={() => F(!report)}><Flag aria-hidden="true" /></button>
          </div>
        </div>
        {report && (
          <form
            className="row quizReportForm"
            aria-busy={reportBusy}
            onSubmit={async (e) => {
              e.preventDefault();
              if (reportBusy || !reason.trim()) return;
              if (!user) return go("login");
              ReportBusy(true);
              try {
                if (await api("report", { item: item.id, reason: reason.trim() })) {
                  notify("Report submitted");
                  F(false);
                  B("");
                }
              } finally {
                ReportBusy(false);
              }
            }}
          >
            <input
              placeholder="Describe the issue"
              aria-label="Describe the issue"
              value={reason}
              maxLength={1000}
              required
              disabled={reportBusy}
              onChange={(e) => B(e.target.value)}
            />
            <button className="outline" type="submit" disabled={reportBusy || !reason.trim()}>
              {reportBusy ? "Sending…" : "Send report"}
            </button>
          </form>
        )}
        <h2 id="quiz-question-title" ref={questionHeadingRef} tabIndex={-1} className="vignette">{item.stem}</h2>
        {item.images?.map((i: any) => (
          <figure key={i.caption}><img loading="lazy" decoding="async" src={i.url} alt={i.caption} /><figcaption>{i.caption}</figcaption></figure>
        ))}
        <div className="options" role="group" aria-label="Answer options">
        {item.options.map((x: string, i: number) => (
          <button key={i}
            className={"option " + (show && i === item.correct ? "good" : picked === i ? (show ? "bad" : "selected") : "") + (show && picked !== i && i !== item.correct ? " dim" : "")}
            aria-pressed={picked === i}
            aria-keyshortcuts={`${"ABCDE"[i]} ${i + 1}`}
            onClick={() => { if (show) return; save({ ...q, choices: { ...q.choices, [item.id]: i } }); if (!q.timed) setTimeout(() => document.querySelector(".explanation")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 160); }}>
            <b className="letterBadge">{"ABCDE"[i]}</b>
            <span className="optionText">{x}{item.pictures?.[i] && <img loading="lazy" decoding="async" src={item.pictures[i]} alt={x} />}</span>
            {show && i === item.correct ? <span className="verdictIcon goodIcon"><CheckCircle2 /></span> : show && picked === i ? <span className="verdictIcon badIcon"><XCircle /></span> : null}
          </button>
        ))}
        </div>
        {show && c.settings?.explanations !== false && (
          <div className={"explanation reveal " + (right ? "isRight" : "isWrong")}>
            <div className="verdictBanner" role="status" aria-live="polite">
              {right ? <CheckCircle2/> : <XCircle/>}
              <div>
                <strong>{right ? "Correct." : !answered ? "Skipped." : "Not quite."}</strong>
                <small>Answer {"ABCDE"[item.correct]} · {item.options[item.correct]}</small>
              </div>
            </div>
            {item.why && <p className="whyText">{item.why}</p>}
            {!!item.notes?.some(Boolean) && (
              <div className="optionNotes">
                <h4>Option by option</h4>
                {item.options.map((x: string, i: number) => item.notes?.[i] ? (
                  <div key={i} className={"noteRow" + (i === item.correct ? " noteRight" : picked === i ? " noteWrong" : "")}>
                    <b>{"ABCDE"[i]}</b><span><strong>{x}</strong><small>{item.notes[i]}</small></span>
                  </div>
                ) : null)}
              </div>
            )}
            {item.pearl && (
              <div className="pearl"><Lightbulb /> <span><strong>Pearl: </strong>{item.pearl}</span></div>
            )}
          </div>
        )}
        <div className="row between quizNav">
          <button className="outline big" disabled={!pos} onClick={() => move(pos - 1)}><ArrowLeft size={17}/> Previous</button>
          <button className="primary big" onClick={async () => {
              if (!last) return move(pos + 1);
              if (done) return R(false);
              if (attempted === list.length || (await askConfirm(`${list.length - attempted} question(s) are still skipped.`, "Submit anyway?", "Submit"))) save({ ...q, done: true });
            }}>
            {last ? (done ? "Results" : "Finish quiz") : answered || done ? "Next question" : "Skip question"} <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
