import { askConfirm, askPrompt } from "./dialog";
import { useEffect, useRef, useState } from "react";
import { Send, Paperclip, ChartNoAxesColumn, Users } from "lucide-react";
import { image } from "./member";
export default function Chat({
  api,
  user,
  admin,
  cat,
  notify,
  students,
  clearChat,
  counts,
}: any) {
  const rooms = [
      ...cat.Rooms.filter((r: any) => r.status === "Published"),
      ...(admin
        ? students.map((u: any) => ({
            id: "dm-" + u.id,
            title: "Support · " + u.name,
          }))
        : [{ id: "dm-" + user.id, title: "Private support" }]),
    ],
    [room, R] = useState(rooms[0]?.id),
    [messages, M] = useState<any[]>([]),
    [members, L] = useState<any[]>([]),
    [text, T] = useState(""),
    [search, S] = useState(""),
    [file, F] = useState<any>(null),
    [reply, Y] = useState(""),
    [poll, P] = useState(""),
    [n, N] = useState(30),
    [busy, B] = useState(false),
    [loading, LD] = useState(true),
    box = useRef<HTMLDivElement>(null),
    current = rooms.find((r) => r.id === room),
    me = admin ? "admin" : user.id,
    latest = useRef(room),
    cursor = useRef<any>({}),
    muted = user?.silenced?.includes(room),
    pinned = messages.filter((m) => m.pinned),
    shown = messages.filter((m) =>
      m.text?.toLowerCase().includes(search.trim().toLowerCase()),
    );
  latest.current = room;
  async function load(action = "chat", data: any = {}) {
    const r = await api(action, { room, ...data, ...cursor.current });
    if (!r || room !== latest.current) {
      if (room === latest.current) LD(false);
      return false;
    }
    if (action === "delete") return load();
    if (r.messages) {
      cursor.current = { stamp: r.stamp, since: r.since };
      const el = box.current,
        scroll =
          !el ||
          el.scrollHeight - el.clientHeight - el.scrollTop < 80 ||
          action === "send";
      M(r.messages);
      L(r.members);
      LD(false);
      if (scroll)
        setTimeout(
          () => box.current?.scrollTo(0, box.current.scrollHeight),
          30,
        );
      if (!admin) clearChat(room);
    }
    return true;
  }
  useEffect(() => {
    cursor.current = {};
    M([]);
    Y("");
    T("");
    F(null);
    P("");
    S("");
    LD(true);
    if (!room) return;
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 4000);
    return () => clearInterval(t);
  }, [room]);
  if (!current || (!cat.Settings[0].chat && !admin))
    return <p>Community unavailable.</p>;
  const closeMenu = (e: any) =>
    e.currentTarget.closest("details")?.removeAttribute("open");
  return (
    <div className="card chat stack">
      <h2>Community</h2>
      <select
        aria-label="Chat room"
        value={room}
        onChange={(e) => R(e.target.value)}
      >
        {rooms.map((r) => (
          <option value={r.id} key={r.id}>
            {r.title}
            {counts?.[r.id] ? " · " + counts[r.id] + " new" : ""}
          </option>
        ))}
      </select>
      <details>
        <summary>
          <Users size={17} /> Room info & members
          {room.startsWith("dm-")
            ? " · private"
            : members.length
              ? ` · ${members.length}`
              : ""}
        </summary>
        <p>{current.body}</p>
        {!admin && (
          <button
            onClick={() =>
              api("silence", {
                ids: muted
                  ? user.silenced.filter((x: string) => x !== room)
                  : [...(user.silenced || []), room],
              })
            }
          >
            {muted ? "Unmute room" : "Mute room notifications"}
          </button>
        )}
        <br />
        {room.startsWith("dm-")
          ? "Private conversation with MedQ support"
          : members.map((x) => x.name).join(", ")}
      </details>
      <details>
        <summary>
          Search messages
          {search.trim() ? ` · ${shown.length} match${shown.length === 1 ? "" : "es"}` : ""}
        </summary>
        <div className="row">
          <input
            placeholder="Search in this room"
            aria-label="Search messages in this room"
            value={search}
            onChange={(e) => S(e.target.value)}
          />
          {search && <button onClick={() => S("")}>Clear search</button>}
        </div>
      </details>
      {!!pinned.length && (
        <details className="notice">
          <summary
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            📌 Pinned ({pinned.length}) · {pinned[0].text}
          </summary>
          {pinned.map((m) => (
            <p key={m.id}>
              <strong>{m.name}:</strong> {m.text}
            </p>
          ))}
        </details>
      )}
      <div ref={box} className="chatlog" role="log" aria-label={`${current.title} messages`} aria-live="polite" aria-relevant="additions" aria-busy={loading} tabIndex={0}>
        {messages.length > n && (
          <button onClick={() => N(n + 30)}>Load older messages</button>
        )}
        {loading && !messages.length ? (
          <p>Loading messages…</p>
        ) : !messages.length ? (
          <p role="status">
            {search.trim()
              ? "No messages yet to search in this room."
              : "No messages yet. Start the conversation."}
          </p>
        ) : search.trim() && !shown.length ? (
          <p>
            No messages match “{search.trim()}”.{" "}
            <button onClick={() => S("")}>Clear search</button>
          </p>
        ) : null}
        {shown.slice(-n).map((m) => (
          <div key={m.id} className={"bubble " + (m.by === me ? "mine" : "")}>
            <small title={new Date(m.time).toLocaleString()}>
              {m.name} · {new Date(m.time).toLocaleTimeString()}
            </small>
            {m.reply && <blockquote>↪ {m.reply}</blockquote>}
            <div className="pre">{m.text}</div>
            {m.file?.url?.startsWith("data:image/webp;") ? (
              <img loading="lazy" decoding="async" src={m.file.url} alt="Attachment" />
            ) : m.file?.url?.startsWith("data:application/pdf;") ? (
              <a download="attachment.pdf" href={m.file.url}>
                Download PDF
              </a>
            ) : null}
            {m.choices?.map((x: string, i: number) => (
              <button
                className={"chip " + (m.votes[me] === i ? "selected" : "")}
                aria-pressed={m.votes[me] === i}
                key={i}
                onClick={() => load("vote", { id: m.id, choice: i })}
              >
                {x} · {Object.values(m.votes).filter((v) => v === i).length}
              </button>
            ))}
            <div
              className="row"
              style={{ alignItems: "flex-start", gap: 6 }}
            >
              {["👍", "❤️"].map((emoji) => (
                <button
                  key={emoji}
                  aria-label={`React ${emoji}`}
                  onClick={() => load("react", { id: m.id, emoji })}
                >
                  {emoji}{" "}
                  {Object.values(m.reactions).filter((v) => v === emoji)
                    .length || ""}
                </button>
              ))}
              <details>
                <summary aria-label="Message actions">•••</summary>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 4,
                    paddingTop: 4,
                  }}
                >
                  <button
                    onClick={(e) => {
                      closeMenu(e);
                      Y(m.name + ": " + m.text.slice(0, 100));
                    }}
                  >
                    Reply
                  </button>
                  {m.by === me && (
                    <button
                      onClick={async (e) => {
                        closeMenu(e);
                        const t = await askPrompt("Edit your message", m.text, "Edit message");
                        if (t) load("edit", { id: m.id, text: t });
                      }}
                    >
                      Edit
                    </button>
                  )}
                  {admin || m.by === me ? (
                    <button
                      onClick={async (e) => {
                        closeMenu(e);
                        if (await askConfirm("This message will be deleted for everyone.", "Delete message?", "Delete")) load("delete", { id: m.id });
                      }}
                    >
                      Delete
                    </button>
                  ) : (
                    <button
                      onClick={async (e) => {
                        closeMenu(e);
                        const reason = await askPrompt("Why are you reporting this message?", "", "Report message");
                        if (
                          reason &&
                          (await api("report", {
                            item: room + ":" + m.id,
                            reason: reason + " · " + m.text,
                          }))
                        )
                          notify("Reported");
                      }}
                    >
                      Report
                    </button>
                  )}
                  {admin && (
                    <button
                      onClick={(e) => {
                        closeMenu(e);
                        load("pin", { id: m.id });
                      }}
                    >
                      {m.pinned ? "Unpin" : "Pin"}
                    </button>
                  )}
                </div>
              </details>
            </div>
          </div>
        ))}
      </div>
      {(reply || file) && (
        <div className="row">
          {reply && (
            <button aria-label="Cancel reply" onClick={() => Y("")}>
              ↪ {reply} ×
            </button>
          )}
          {file && (
            <button aria-label="Remove attachment" onClick={() => F(null)}>
              {file.name} ×
            </button>
          )}
        </div>
      )}
      {poll && (
        <label>
          Poll options
          <input
            value={poll}
            onChange={(e) => P(e.target.value)}
            placeholder="Poll options separated by commas"
          />
          <small>Options separated by commas.</small>
        </label>
      )}
      <form
        className="row chatComposer"
        aria-busy={busy}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const choices = poll
            ? poll
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
            : undefined;
          if (!text.trim() && !file)
            return notify("Write a message or attach a file first.");
          if (poll && (!text.trim() || (choices?.length || 0) < 2))
            return notify("Add a poll question and at least two options.");
          B(true);
          try {
            if (
              await load("send", { text, file, reply, choices })
            ) {
              T("");
              Y("");
              F(null);
              P("");
            }
          } finally {
            B(false);
          }
        }}
      >
        <label
          title="Attach image or PDF"
          aria-label="Attach image or PDF"
          role="button"
          aria-disabled={busy}
          tabIndex={busy ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.currentTarget.querySelector<HTMLInputElement>('input[type="file"]')?.click();
            }
          }}
          style={{ cursor: busy ? "default" : "pointer" }}
        >
          <Paperclip aria-hidden="true" />
          <input
            type="file"
            aria-label="Attach image or PDF"
            accept="image/*,application/pdf"
            style={{ display: "none" }}
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > 1000000) return notify("Choose a file under 1 MB.");
              const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name),
                isImage = f.type.startsWith("image/") || /\.(?:jpe?g|png|gif|webp|avif|heic)$/i.test(f.name);
              if (!isPdf && !isImage) return notify("Choose an image or PDF file.");
              if (isPdf) {
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string") F({ url: reader.result, name: f.name });
                  else notify("That PDF could not be read. Try another file.");
                };
                reader.onerror = () => notify("That PDF could not be read. Try another file.");
                reader.readAsDataURL(f);
              } else {
                try {
                  F({ url: await image(f), name: f.name });
                } catch {
                  notify("That image could not be prepared. Try a different image.");
                }
              }
            }}
          />
        </label>
        <button
          title="Create poll"
          aria-label="Create poll"
          aria-pressed={!!poll}
          type="button"
          disabled={busy}
          onClick={() => P(poll ? "" : "Yes, No")}
        >
          <ChartNoAxesColumn aria-hidden="true" />
        </button>
        <input
          placeholder={poll ? "Ask a question" : "Write a message…"}
          aria-label={poll ? "Poll question" : "Write a message"}
          value={text}
          onChange={(e) => T(e.target.value)}
          maxLength={2000}
          disabled={busy}
        />
        <button
          className="primary"
          aria-label="Send"
          title="Send"
          disabled={busy || (!text.trim() && !file)}
          aria-busy={busy}
        >
          {busy ? "…" : <Send size={19} aria-hidden="true" />}
        </button>
      </form>
    </div>
  );
}
