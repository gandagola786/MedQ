import { useState } from "react";
import { belongs, unique, questionIssues } from "./data";
const gold = "#b8860b",
  ink = "#111111",
  head: any = {
    margin: "4px 0 0",
    paddingBottom: 6,
    borderBottom: `2px solid ${gold}`,
    color: ink,
    fontSize: 15,
    letterSpacing: ".04em",
    textTransform: "uppercase",
  },
  changedTag: any = { color: "#8a2b12", fontWeight: 800, fontSize: 12 };
export function Tree({ cat, run, notify, paths }: any) {
  const [exam, X] = useState(paths[0]),
    [pick, S] = useState<string[]>([]),
    [preview, V] = useState<string[]>([]),
    [basePick, BP] = useState<string[]>([]),
    [basePreview, BV] = useState<string[]>([]),
    [open, O] = useState(false),
    [saving, SV] = useState(false),
    [rows, R] = useState<any[]>([]);
  // Assignment + free preview are tracked per topic; subject and chapter
  // checkboxes toggle all their topics at once.
  const tKey = (subject: string, chapter: string, topic: string) =>
      `${subject} / ${chapter} / ${topic}`,
    qKey = (q: any) => tKey(q.subject, q.chapter, q.topic || ""),
    structure = unique([
      ...cat.Curriculum.map((x: any) => x.subject),
      ...cat.Questions.map((q: any) => q.subject),
    ])
      .filter(Boolean)
      .map((subject: string) => {
        const chapters = unique([
          ...cat.Curriculum.filter((x: any) => x.subject === subject).map(
            (x: any) => x.chapter,
          ),
          ...cat.Questions.filter((q: any) => q.subject === subject).map(
            (q: any) => q.chapter,
          ),
        ])
          .filter(Boolean)
          .map((chapter: string) => {
            const topics = unique([
              ...cat.Curriculum.filter(
                (x: any) => x.subject === subject && x.chapter === chapter,
              ).map((x: any) => x.topic || ""),
              ...cat.Questions.filter(
                (q: any) => q.subject === subject && q.chapter === chapter,
              ).map((q: any) => q.topic || ""),
            ]);
            return {
              chapter,
              topics: topics.map((topic: string) => ({
                topic,
                key: tKey(subject, chapter, topic),
                qs: cat.Questions.filter(
                  (q: any) => qKey(q) === tKey(subject, chapter, topic),
                ),
              })),
              qs: cat.Questions.filter(
                (q: any) => q.subject === subject && q.chapter === chapter,
              ),
            };
          });
        return {
          subject,
          chapters,
          qs: cat.Questions.filter((q: any) => q.subject === subject),
          keys: chapters.flatMap((c: any) => c.topics.map((t: any) => t.key)),
        };
      }),
    allKeys = structure.flatMap((x: any) => x.keys),
    changed = (a: string[], b: string[]) => [
      ...a.filter((k) => !b.includes(k)),
      ...b.filter((k) => !a.includes(k)),
    ],
    changedPick = changed(pick, basePick),
    changedPreview = changed(preview, basePreview),
    dirtyChapters = unique(
      [...changedPick, ...changedPreview].map((k) =>
        k.split(" / ").slice(0, 2).join(" / "),
      ),
    ),
    dirty = open && dirtyChapters.length > 0;
  function init(nextExam: string) {
    X(nextExam);
    const assigned: string[] = [],
      free: string[] = [];
    for (const subj of structure)
      for (const ch of subj.chapters)
        for (const t of ch.topics) {
          const row = cat.Curriculum.find(
            (x: any) =>
              x.subject === subj.subject &&
              x.chapter === ch.chapter &&
              (x.topic || "") === t.topic,
          );
          if (
            t.qs.length
              ? t.qs.every((q: any) => belongs(q, "exam", nextExam))
              : row && belongs(row, "exam", nextExam)
          )
            assigned.push(t.key);
          if (t.qs.length && t.qs.every((q: any) => q.preview))
            free.push(t.key);
        }
    S(assigned);
    BP(assigned);
    V(free);
    BV(free);
    R([]);
  }
  const toggleGroup = (
    keys: string[],
    list: string[],
    set: (v: string[]) => void,
  ) =>
    set(
      keys.length && keys.every((k) => list.includes(k))
        ? list.filter((k) => !keys.includes(k))
        : unique([...list, ...keys]),
    );
  function triBox(
    keys: string[],
    list: string[],
    set: (v: string[]) => void,
    label: string,
  ) {
    const some = keys.some((k) => list.includes(k)),
      all = keys.length > 0 && keys.every((k) => list.includes(k));
    return (
      <label>
        <input
          type="checkbox"
          checked={all}
          ref={(el) => {
            if (el) el.indeterminate = some && !all;
          }}
          onChange={() => toggleGroup(keys, list, set)}
        />{" "}
        {label}
      </label>
    );
  }
  async function save() {
    SV(true);
    try {
      const qs = cat.Questions.map((q: any) => {
        const k = qKey(q);
        if (!allKeys.includes(k)) return q;
        const next = { ...q };
        // Only topics the admin actually toggled are rewritten, so mixed
        // topics keep their existing per-question state untouched.
        if (changedPick.includes(k)) {
          const assigned = pick.includes(k),
            allowed = belongs(q, "exam", exam),
            old =
              q.exam === "All" || !q.exam
                ? paths
                : q.exam.split(",").map((e: string) => e.trim());
          if (allowed !== assigned)
            next.exam =
              (assigned
                ? unique([...old, exam])
                : old.filter((e: string) => e !== exam)
              ).join(",") || "Unassigned";
        }
        if (changedPreview.includes(k)) next.preview = preview.includes(k);
        return next;
      });
      if (await run("catalog", { collection: "Questions", rows: qs })) {
        notify("Question mappings updated");
        BP(pick);
        BV(preview);
        O(false);
      }
    } finally {
      SV(false);
    }
  }
  const count = (qs: any[]) =>
    `${qs.length} MCQs · ${qs.filter((q: any) => q.status === "Published").length} published · ${qs.filter((q: any) => q.status === "Draft").length} draft`;
  return (
    <div className="card stack">
      <button
        onClick={() => {
          if (!open && !dirtyChapters.length) init(exam);
          O(!open);
        }}
      >
        Curriculum tree · Subject → Chapter → Topic · Content mappings &amp;
        free preview {open ? "−" : "+"}
        {dirtyChapters.length ? ` · ● ${dirtyChapters.length} unsaved` : ""}
      </button>
      {open && (
        <>
          <h3 style={head}>Subject → Chapter → Topic</h3>
          <p>
            Tick a subject, chapter or single topic to assign it to FCPS
            Part 1, and use the free-preview toggle at any level. Counts show
            total / published / draft MCQs at every level.
          </p>
          <label>
            Pathway
            <select value={exam} onChange={(e) => init(e.target.value)}>
              {paths.map((p: string) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          {dirty ? (
            <div className="notice" role="alert">
              <span>
                ● Unsaved changes in {dirtyChapters.length} chapter(s):{" "}
                {dirtyChapters.join("; ")}. Nothing is saved until you press
                Save mappings.
              </span>
              <button type="button" onClick={() => init(exam)}>
                Discard changes
              </button>
            </div>
          ) : (
            <p>✓ All mapping changes saved.</p>
          )}
          {structure.map((subj: any) => (
            <details key={subj.subject} open>
              <summary>
                <strong style={{ color: ink }}>{subj.subject}</strong> ·{" "}
                {subj.chapters.length} chapters · {subj.keys.length} topics ·{" "}
                {count(subj.qs)}
              </summary>
              <div className="row treeGroupToggles">
                {triBox(subj.keys, pick, S, `Assign ${subj.subject} to ${exam}`)}
                {triBox(subj.keys, preview, V, "Free preview (whole subject)")}
              </div>
              <div className="tree">
                {subj.chapters.map((ch: any) => {
                  const keys = ch.topics.map((t: any) => t.key),
                    isDirty = dirtyChapters.includes(
                      `${subj.subject} / ${ch.chapter}`,
                    );
                  return (
                    <div className="card stack" key={ch.chapter}>
                      <div className="line">
                        <b>
                          {ch.chapter}
                          {isDirty && (
                            <span style={changedTag}> ● Unsaved</span>
                          )}
                        </b>
                        {triBox(keys, pick, S, `Assigned to ${exam}`)}
                        {triBox(keys, preview, V, "Free preview")}
                        <button onClick={() => R(ch.qs)}>
                          View {ch.qs.length} MCQs
                        </button>
                      </div>
                      <small>
                        {ch.topics.length} topics · {count(ch.qs)}
                      </small>
                      <ul className="treeTopics">
                        {ch.topics.map((t: any) => (
                          <li key={t.key} className="treeTopic">
                            <span>
                              {t.topic || "(no topic)"} — {count(t.qs)}
                              {t.qs.length === 0 ? " ⚠ no MCQs yet" : ""}
                            </span>
                            {triBox([t.key], pick, S, "Assigned")}
                            {triBox([t.key], preview, V, "Free preview")}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </details>
          ))}
          {rows.map((x) => (
            <p key={x.id}>
              {x.id} · {x.stem}
            </p>
          ))}
          <div className="row">
            <button
              className="primary"
              onClick={save}
              disabled={!dirty || saving}
              aria-busy={saving}
              style={
                dirty
                  ? { background: ink, color: "#ffffff", outline: `2px solid ${gold}` }
                  : undefined
              }
            >
              {saving
                ? "Saving mappings…"
                : dirty
                  ? `Save mappings (${dirtyChapters.length} chapter(s) changed)`
                  : "Save mappings — no changes"}
            </button>
            {dirty && (
              <button type="button" disabled={saving} onClick={() => init(exam)}>
                Discard unsaved changes
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
export function Bulk({ rows, sel, commit, data, run }: any) {
  const [batch, B] = useState<any[]>([]),
    [dupes, D] = useState<any[]>([]);
  const changedInBatch = batch.filter((x) => {
      const old = data.find((v: any) => v.id === x.id);
      return old && JSON.stringify(old) !== JSON.stringify(x);
    }),
    saveBatch = async () => {
      if (
        await commit(
          data.map((x: any) => batch.find((v) => v.id === x.id) || x),
        )
      )
        B([]);
    };
  function duplicates() {
    const seen = new Map<string, any>(),
      results = [];
    for (const x of rows) {
      const key = x.stem
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 72);
      if (seen.has(key)) results.push([seen.get(key), x]);
      else seen.set(key, x);
    }
    D(results.length ? results : [[null, null]]);
  }
  return (
    <div className="card stack">
      <h3 style={head}>Bulk actions</h3>
      <p>
        {sel.length
          ? `${sel.length} question(s) selected below — bulk edit applies to that selection.`
          : `No selection — bulk edit loads the first 20 of ${rows.length} matching question(s). Tick questions below to choose exactly which ones.`}
      </p>
      <div className="row">
        <button
          className="primary"
          style={{ background: ink, color: "#ffffff" }}
          onClick={() =>
            B(
              sel.length
                ? data.filter((x: any) => sel.includes(x.id))
                : rows.slice(0, 20),
            )
          }
        >
          ✎ Bulk edit{" "}
          {sel.length
            ? `${sel.length} selected question(s)`
            : "first 20 matches"}
        </button>
        <button onClick={duplicates}>
          ⚠ Check for duplicate / similar stems ({rows.length} matching)
        </button>
      </div>
      {dupes.map(([a, b], i) => (
        <p key={i} className={a ? "notice" : undefined}>
          {a
            ? `⚠ Possible duplicates ${a.id} / ${b.id} · ${a.stem}`
            : "No matching prefixes found."}
        </p>
      ))}
      {!!batch.length && (
        <>
          <div className="notice" role="alert">
            <span>
              Bulk editing {batch.length} question(s).
              {changedInBatch.length
                ? ` ● Unsaved changes in ${changedInBatch.length} of them — nothing is saved until you press Save batch.`
                : " No changes yet."}
            </span>
          </div>
          <div className="row">
            <button
              className="primary"
              style={{ background: ink, color: "#ffffff", outline: `2px solid ${gold}` }}
              onClick={saveBatch}
            >
              Save batch ({batch.length} questions
              {changedInBatch.length
                ? `, ${changedInBatch.length} changed`
                : ""}
              )
            </button>
            <button
              onClick={() =>
                B(
                  batch.map((x) =>
                    questionIssues(x).length
                      ? x
                      : { ...x, status: "Published" },
                  ),
                )
              }
            >
              Publish ready in batch (
              {batch.filter((x) => !questionIssues(x).length).length} of{" "}
              {batch.length}
              {batch.some((x) => questionIssues(x).length)
                ? ` · ${batch.filter((x) => questionIssues(x).length).length} flagged: missing stem/options/correct/explanation`
                : ""}
              )
            </button>
            <button onClick={() => B([])}>
              Cancel / discard bulk edit
            </button>
          </div>
          {batch.map((x, i) => (
            <div key={x.id} className="card stack">
              <strong>
                {i + 1} of {batch.length} · {x.id} · {x.status}
                {changedInBatch.some((v) => v.id === x.id) && (
                  <span style={changedTag}> ● Unsaved changes</span>
                )}
              </strong>
              {[
                "stem",
                "why",
                "pearl",
                "subject",
                "chapter",
                "topic",
                "exam",
              ].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    value={x[k] || ""}
                    onChange={(e) =>
                      B(
                        batch.map((v, j) =>
                          i === j ? { ...v, [k]: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
          ))}
          <div className="row">
            <button
              className="primary"
              style={{ background: ink, color: "#ffffff", outline: `2px solid ${gold}` }}
              onClick={saveBatch}
            >
              Save batch ({batch.length} questions
              {changedInBatch.length
                ? `, ${changedInBatch.length} changed`
                : ""}
              )
            </button>
            <button onClick={() => B([])}>Cancel / discard bulk edit</button>
          </div>
        </>
      )}
    </div>
  );
}
