"use client";
import { useEffect, useRef, useState } from "react";

type Req = {
  title: string;
  message: string;
  confirmLabel: string;
  input: boolean;
  initial: string;
  resolve: (v: any) => void;
};
let openDialog: ((r: Req) => void) | null = null;

export function askConfirm(
  message: string,
  title = "Are you sure?",
  confirmLabel = "Confirm",
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!openDialog) return resolve(false);
    openDialog({ title, message, confirmLabel, input: false, initial: "", resolve });
  });
}
export function askPrompt(
  message: string,
  initial = "",
  title = "MedQ",
): Promise<string | null> {
  return new Promise((resolve) => {
    if (!openDialog) return resolve(null);
    openDialog({ title, message, confirmLabel: "Save", input: true, initial, resolve });
  });
}

export function DialogHost() {
  const [req, setReq] = useState<Req | null>(null);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    openDialog = (r) => {
      setValue(r.initial);
      setReq(r);
    };
    return () => {
      openDialog = null;
    };
  }, []);
  const cardRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);
  useEffect(() => {
    if (req) {
      lastFocus.current = document.activeElement;
      setTimeout(() => (req.input ? inputRef.current : cardRef.current?.querySelector<HTMLElement>(".primary"))?.focus(), 50);
    } else if (lastFocus.current instanceof HTMLElement) lastFocus.current.focus();
  }, [req]);
  if (!req) return null;
  const close = (v: any) => {
    req.resolve(v);
    setReq(null);
  };
  return (
    <div
      className="dialogOverlay"
      role="presentation"
      onClick={() => close(req.input ? null : false)}
    >
      <div
        ref={cardRef}
        className="dialogCard"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-description"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") close(req.input ? null : false);
          if (e.key === "Enter" && req.input) close(value);
          if (e.key === "Tab") {
            const els = Array.from(cardRef.current?.querySelectorAll<HTMLElement>("button,input") || []).filter((x) => !x.hasAttribute("disabled"));
            if (!els.length) return;
            const first = els[0], last = els[els.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        }}
      >
        <div className="dialogMark" aria-hidden="true"><span className="logoMed">Med</span><span className="logoQ">Q</span></div>
        <h2 id="dialog-title">{req.title}</h2>
        <p id="dialog-description">{req.message}</p>
        {req.input && (
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={req.message}
          />
        )}
        <div className="dialogActions">
          <button className="outline" onClick={() => close(req.input ? null : false)}>
            Cancel
          </button>
          <button
            className="primary"
            autoFocus={!req.input}
            onClick={() => close(req.input ? value : true)}
          >
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* Global button busy state: spinner inside clicked button + disabled
   while processing (fetch in flight, min 450ms), prevents double clicks. */
export function BusyButtons() {
  useEffect(() => {
    let inflight = 0;
    const origFetch = window.fetch;
    window.fetch = async (...args: any[]) => {
      inflight++;
      try {
        return await (origFetch as any)(...args);
      } finally {
        inflight--;
      }
    };
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest?.(
        "button",
      ) as HTMLButtonElement | null;
      if (!btn || btn.disabled || btn.classList.contains("busy")) return;
      const group: HTMLButtonElement[] = [btn];
      if (btn.classList.contains("option")) {
        btn.parentElement
          ?.querySelectorAll<HTMLButtonElement>("button.option")
          .forEach((b) => {
            if (b !== btn && !b.disabled) group.push(b);
          });
      }
      btn.classList.add("busy");
      btn.setAttribute("aria-busy", "true");
      // Delay disabling submit buttons so the form submission is not cancelled.
      if (btn.type === "submit")
        setTimeout(() => group.forEach((b) => (b.disabled = true)), 80);
      else group.forEach((b) => (b.disabled = true));
      const started = Date.now();
      const restore = () => {
        btn.classList.remove("busy");
        btn.removeAttribute("aria-busy");
        group.forEach((b) => {
          if (b.isConnected) b.disabled = false;
        });
      };
      const isOption = btn.classList.contains("option");
      const check = () => {
        const waited = Date.now() - started;
        if (isOption ? waited >= 350 : (inflight <= 0 && waited >= 450) || waited > 10000) restore();
        else setTimeout(check, 80);
      };
      setTimeout(check, isOption ? 350 : 450);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      window.fetch = origFetch;
    };
  }, []);
  return null;
}
