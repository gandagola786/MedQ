"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Menu,
  X,
  MessageCircle,
  Bookmark,
  ChartNoAxesCombined,
  Trophy,
  UserRound,
  Home,
  NotebookPen,
  ChartNoAxesCombined as ChartIcon,
  Search,
  Tag,
} from "lucide-react";
import { Landing, Logo, Public, tools } from "./home";
import { DialogHost, BusyButtons, askConfirm } from "./dialog";
import { Study, Quiz, make } from "./study";
import { exams, belongs, defaults } from "./data";
import dynamic from "next/dynamic";
const Member = dynamic<any>(() => import("./member")),
  Admin = dynamic<any>(() => import("./admin")),
  Chat = dynamic<any>(() => import("./chat"));
const extras = [
  ["Bookmarks", "bookmarks", Bookmark],
  ["Progress", "analytics", ChartNoAxesCombined],
  ["Leaderboard", "leaderboard", Trophy],
] as const;
const profile = [
  ["Account", "account"],
  ["Subscription", "subscription"],
  ["Refer & earn", "refer"],
  ["Notifications", "notifications"],
  ["Community", "chat"],
];
const protectedPages = [
  "account",
  "password",
  "subscription",
  "notifications",
  "refer",
  "analytics",
  "readiness",
  "revision",
  "bookmarks",
  "chat",
  "verify-signup",
];
export default function App({ first }: any) {
  const admin = first === "manage",
    [page, setPage] = useState(first),
    [menu, M] = useState(""),
    [drawer, D] = useState(false),
    [user, U] = useState<any>(null),
    [root, A] = useState(false),
    [cat, K] = useState<any>(defaults),
    [exam, E] = useState(exams[0]),
    [quiz, V] = useState<any>(null),
    [loaded, L] = useState(false),
    [toast, Z] = useState(""),
    [marks, J] = useState<string[]>([]),
    [count, B] = useState(0),
    [unread, I] = useState(0),
    [counts, Counts] = useState<any>({}),
    [preset, P] = useState<any>(null),
    [serial, G] = useState(0),
    [modal, H] = useState(""),
    [navigating, Nav] = useState(false),
    token = useRef(""),
    timer = useRef<any>(null),
    pending = useRef(Promise.resolve<any>(null)),
    after = useRef(""),
    goRef = useRef<any>(null),
    navTimer = useRef<any>(null);
  function notify(msg: string) {
    Z(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => Z(""), 4400);
  }
  async function api(action: string, data: any = {}) {
    try {
      const response = await fetch("/api/mediq", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-mediq": "1" },
        body: JSON.stringify({ ...data, action, csrf: token.current, admin }),
        signal: AbortSignal.timeout(12000),
      });
      const r = await response.json();
      if (!r.ok) {
        notify(r.error);
        return null;
      }
      token.current = r.csrf;
      if (r.cat) K(r.cat);
      if ("count" in r) B(r.count);
      if ("unread" in r) {
        I(r.unread);
        Counts(r.counts || {});
      }
      if (r.announcements)
        K((old: any) => ({ ...old, Announcements: r.announcements }));
      if ("root" in r) A(r.root);
      if ("user" in r) {
        if (r.user) r.user = { ...r.user, exam: exams[0] };
        U(r.user);
        if (
          r.user &&
          ["login", "register", "load", "profile"].includes(action)
        ) {
          E(exams[0]);
          J(r.user.marks);
        }
      }
      return r;
    } catch {
      notify("Connection lost. Please check your network and try again.");
      return null;
    }
  }
  function go(path: string, p: any = null, push = true) {
    M("");
    D(false);
    P(p);
    if (path === "demo" && !loaded) {
      location.href = "/demo";
      return;
    }
    if (path === "demo") {
      const a = cat.Questions.filter((q: any) => q.preview && !q.locked);
      if (!a.length) return notify("No preview questions published yet.");
      V(make(a.slice(0, 5), "Demo quiz"));
      path = "quiz";
    }
    if (path === "quiz" && !quiz && first === "quiz" && !push)
      path = "practice";
    if (push)
      window.history.pushState(
        {},
        "",
        path === "home" ? "/" : path === "manage" ? "/admin" : "/" + path,
      );
    setPage(path);
    G((x) => x + 1);
    window.scrollTo(0, 0);
    Nav(true);
    clearTimeout(navTimer.current);
    navTimer.current = setTimeout(() => Nav(false), 650);
  }
  goRef.current = go;
  useEffect(() => {
    const params = new URLSearchParams(location.search),
      ref = params.get("ref");
    if (ref) localStorage.setItem("ref", ref);
    api("load").then((r) => {
      L(true);
      if (first === "demo") {
        const list = r?.cat.Questions.filter(
          (q: any) => q.preview && !q.locked,
        );
        if (list?.length) {
          V(make(list.slice(0, 5), "Demo quiz"));
          setPage("quiz");
        } else go("practice");
      }
      if (first === "quiz") {
        if (r?.user?.current) V(r.user.current);
        else go("practice");
      }
    });
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const pop = () => {
      setPage(location.pathname.slice(1).replace(".php", "") || "home");
      M("");
      D(false);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (!typing && e.key === "/")) {
        e.preventDefault();
        goRef.current?.("search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        M("");
        D(false);
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    document.title =
      page === "home"
        ? "MedQ — FCPS Part 1 MCQs"
        : page
            .replaceAll("-", " ")
            .replace(/\b\w/g, (c: string) => c.toUpperCase()) + " | MedQ";
  }, [page]);
  useEffect(() => {
    if (!user) return;
    const t = setInterval(() => {
      if (!document.hidden) api("badges");
    }, 25000);
    return () => clearInterval(t);
  }, [user?.id]);
  const settings = cat.Settings[0],
    qs = cat.Questions.filter((q: any) =>
      belongs(q, "exam", user?.exam || exam),
    ),
    alerts = user
      ? cat.Announcements.filter((x: any) => !user.read.includes(x.id)).length
      : 0,
    accessEnd = user?.access?.length
      ? Math.max(...user.access.map((a: any) => a.end || 0))
      : 0,
    daysLeft = accessEnd > Date.now()
      ? Math.ceil((accessEnd - Date.now()) / 86400000)
      : 0,
    initials = user
      ? user.name.replace(/^Dr\.?\s+/i, "").split(" ").filter(Boolean).slice(0, 2).map((x: string) => x[0]).join("").toUpperCase()
      : "";
  function queue(action: string, data: any) {
    pending.current = pending.current
      .then(() => api(action, data))
      .then((r) => {
        if (!r) notify("Changes not saved. Check your connection.");
      });
  }
  function save(q: any, local = false) {
    V(q);
    if (user && !local && q.title !== "Demo quiz") queue("save", { quiz: q });
  }
  async function start(q: any) {
    if (!q.ids.length) return notify("No accessible questions.");
    if (
      user?.current &&
      q.id !== user.current.id &&
      !q.done &&
      !(await askConfirm(
        "You have an unfinished session. Starting this will replace it.",
        "Replace your unfinished session?",
        "Replace session",
      ))
    )
      return;
    save(q, q.done);
    go("quiz");
  }
  function toggle(id: string) {
    const ids = id
      ? marks.includes(id)
        ? marks.filter((x) => x !== id)
        : [...marks, id]
      : [];
    J(ids);
    if (user) queue("marks", { ids });
    else notify("Sign in to keep bookmarks across devices.");
  }
  async function choose(x: string) {
    E(x);
    if (user) {
      if (!(await api("profile", { exam: x }))) return;
      go("practice");
    } else go("register");
  }
  async function logout() {
    await pending.current;
    if (await api("logout")) location.href = admin ? "/admin/login" : "/";
  }
  const props = {
    go,
    start,
    save,
    quiz,
    page,
    user,
    cat,
    exam,
    setExam: E,
    qs,
    marks,
    toggle,
    settings,
    notify,
    api,
    preset,
    count,
    choose,
    admin,
    root,
    logout,
    after,
    modal: H,
    counts,
    clearChat: (room: string) => {
      I((n: number) => Math.max(0, n - (counts[room] || 0)));
      Counts({ ...counts, [room]: 0 });
    },
  };
  const tab = (label: string, path: string) => (
    <button
      key={path}
      className={(page === path ? "active " : "") + (label === "Log in" ? "hm-loginTab" : "")}
      aria-current={page === path ? "page" : undefined}
      onClick={() => go(path)}
    >
      {label}
      {path === "chat" && unread > 0 && <b className="dot">{unread}</b>}
      {path === "notifications" && alerts > 0 && <b className="dot">{alerts}</b>}
    </button>
  );
  function menuGroup(label: string, list: readonly any[]) {
    const menuId = "nav-menu-" + label.toLowerCase();
    return (
      <div className="dropdown">
        <button
          className={
            menu === label || list.some((a) => a[1] === page) ? "active" : ""
          }
          aria-haspopup="true"
          aria-expanded={drawer || menu === label}
          aria-controls={menuId}
          onClick={() => M(menu === label ? "" : label)}
        >
          {label}
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        {(drawer || menu === label) && (
          <div className="pop" id={menuId} role="group" aria-label={label + " menu"}>
            {list.map(([l, p, Icon]) => (
              <button key={p} onClick={() => go(p)}>
                {Icon && <Icon size={19} />}
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  const focus = !admin && page === "quiz" && !!quiz,
    pageTitle = page === "home" ? "MedQ" : page.replaceAll("-", " ").replace(/\b\w/g, (c: string) => c.toUpperCase()),
    gate = !user && protectedPages.includes(page),
    view = admin ? (
      root ? (
        <Admin {...props} />
      ) : (
        <Member {...props} page="login" />
      )
    ) : page === "home" ? (
      <Landing {...props} />
    ) : ["pricing", "terms", "privacy", "contact"].includes(page) ? (
      <Public {...props} />
    ) : page === "quiz" && quiz ? (
      <Quiz key={quiz.id} {...props} />
    ) : (!gate && tools.some((x) => x[1] === page)) ||
      (!gate && ["bookmarks", "revision", "search"].includes(page)) ? (
      <Study {...props} />
    ) : page === "chat" && user ? (
      <Chat {...props} />
    ) : (
      <Member {...props} page={gate ? "login" : page} next={gate ? page : ""} />
    );
  return (
    <>
      <a className="skipLink" href="#main-content">Skip to main content</a>
      {!admin && !focus && navigating && <div className="hm-topProgress" role="progressbar" aria-label="Loading page"><span/></div>}
      {!admin && !focus && (
        <header>
          <div className="wrap bar">
            <button aria-label="MedQ home" onClick={() => go("home")}>
              <Logo />
            </button>
            {menu && <div className="cover" onClick={() => M("")} />}
            <nav id="primary-nav" aria-label="Primary" className={drawer ? "open" : ""}>
              {menuGroup("Practice", tools.slice(0, 3))}
              {menuGroup("Study", user ? [...tools.slice(3), ["Bookmarks","bookmarks",Bookmark]] : tools.slice(3).filter((t:any)=>t[1]!=="revision"))}
              {tab("Pricing", "pricing")}
              {user && tab("Progress", "analytics")}
              {drawer && user && profile.map(([l, p]) => tab(l, p))}
              {drawer && !user && <>{tab("Log in", "login")}{tab("Register", "register")}</>}
            </nav>
            <div className="actions">
              <button className="hm-searchBtn" onClick={() => go("search")} aria-label="Search questions" title="Search questions ( / or Ctrl+K )">
                <Search size={17}/><span className="hm-searchLabel">Search</span><kbd className="hm-kbd">Ctrl K</kbd>
              </button>
              {user ? (
                <>
                  <button
                    title="Notifications"
                    aria-label={alerts ? `Notifications, ${alerts} unread` : "Notifications"}
                    onClick={() => go("notifications")}
                  >
                    <Bell />
                    {!!alerts && <b className="dot">{alerts}</b>}
                  </button>
                  <div className="dropdown">
                    <button
                      aria-label="My account"
                      aria-haspopup="true"
                      aria-expanded={menu === "account"}
                      aria-controls="account-menu"
                      className="avatar hm-avatar"
                      onClick={() => M(menu === "account" ? "" : "account")}
                    >
                      {user.avatar ? <img src={user.avatar} alt="" /> : initials}
                    </button>
                    {menu === "account" && (
                      <div className="pop right" id="account-menu" aria-label="Account menu">
                        <div className="hm-accountHead">
                          <span className="hm-accountAvatar">{user.avatar ? <img src={user.avatar} alt="" /> : initials}</span>
                          <span><strong>Dr. {user.name.replace(/^Dr\.?\s+/i, "")}</strong>
                          <small>{daysLeft > 0 ? `Premium · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : "Preview access"}</small></span>
                        </div>
                        {profile.map(([l, p]) => tab(l, p))}
                        <button onClick={logout}>Log out</button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
{tab("Log in", "login")}
                </>
              )}
              <button
                className="hamb"
                aria-label={drawer ? "Close menu" : "Open menu"}
                aria-expanded={drawer}
                aria-controls="primary-nav"
                onClick={() => {
                  D(!drawer);
                  M("");
                }}
              >
                {drawer ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </header>
      )}
      <main id="main-content" tabIndex={-1} key={serial + page} className={(page === "home" ? "" : "workspace") + (focus ? " quizMode" : "")}>
        {(page !== "home" || user || admin) && <h1 className="srOnly">{pageTitle}</h1>}
        {page === "home" || loaded ? (
          <div className={page === "home" ? "" : admin ? "wrap" : "content"}>
            {view}
          </div>
        ) : (
          <div className="hm-skeleton" role="status" aria-busy="true" aria-label="Loading MedQ">
            <span className="hm-skel hm-skelTitle"/><span className="hm-skel hm-skelLine"/>
            <div className="hm-skelGrid"><span className="hm-skel hm-skelCard"/><span className="hm-skel hm-skelCard"/><span className="hm-skel hm-skelCard"/></div>
          </div>
        )}
      </main>
      {!admin && !focus && (
        <footer>
          <div className="wrap row between">
            <Logo />
            <nav className="row hm-footerNav" aria-label="Footer">
              {[
                ["Contact", "contact"],
                ["Privacy policy", "privacy"],
                ["Terms of use", "terms"],
              ].map(([l, p]) => tab(l, p))}
            </nav>
            <small>© MedQ</small>
          </div>
        </footer>
      )}
      {!admin && !focus && (
        <nav className="bottomNav" aria-label="Quick navigation">
          {(user ? [
            ["Home", "home", Home],
            ["Practice", "practice", NotebookPen],
            ["Progress", "analytics", ChartIcon],
            ["Account", "account", UserRound],
          ] : [
            ["Home", "home", Home],
            ["Practice", "practice", NotebookPen],
            ["Pricing", "pricing", Tag],
            ["Register", "register", UserRound],
          ]).map(([label, path, Icon]: any) => (
            <button
              key={label}
              className={page === path && !(page === "login" && label !== "Account") ? "active" : ""}
              aria-current={page === path && !(page === "login" && label !== "Account") ? "page" : undefined}
              onClick={() => go(path)}
            >
              <span className="hm-navIcon"><Icon size={21} />{label === "Account" && alerts + unread > 0 && <b className="dot hm-navDot">{alerts + unread}</b>}</span>
              {label}
            </button>
          ))}
        </nav>
      )}
      <DialogHost />
      <BusyButtons />
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {modal && (
        <div className="overlay">
          <div className="card stack center">
            <h2>Welcome to MedQ</h2>
            <p>{modal}</p>
            <button className="primary" onClick={() => H("")}>
              Continue
            </button>
          </div>
        </div>
      )}
    </>
  );
}
