import { Plans, Handoff, useSubscription, type Subscription } from "./Plans";
import { DemoLogin } from "./DemoLogin";
import { Layers3, LogOut } from "lucide-react";
import { ReviewTools, Privacy, Warnings, PDFButton } from "./ReviewTools";
import { assumptions, readiness, criteria, risks, mask } from "./insights";
import {
  preserveFlags,
  initial,
  reconcile,
  challenge,
  changes,
  message,
  documentText,
  type Snapshot,
  type Result,
} from "./revisions";
import {
  FileDown,
  Printer,
  Mail,
  Search,
  AlertTriangle,
  Flag,
  History,
  Plus,
  ClipboardCheck,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  CheckCircle2,
  CircleHelp,
  CircleDashed,
  FileText,
  MessageSquareText,
  ChevronDown,
  LockKeyhole,
  Sparkles,
  Copy,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  SquarePen,
  Trash2,
  BookOpen,
  ClipboardList,
  ListChecks,
  MessagesSquare,
  Sun,
  Moon,
  Undo2,
} from "lucide-react";
import {
  review,
  validate,
  examples,
  type Finding,
  type Status,
} from "./review";
import "@fontsource-variable/inter";
import "./styles.css";
import "./plans.css";
import "./login.css";
const types: Status[] = ["Confirmed", "Unclear", "Missing"];
const icons = [CheckCircle2, CircleHelp, CircleDashed];
const hints = [
  "Explicitly requested",
  "Needs clarification",
  "Not yet specified",
];
function Badge({ i }: { i: number }) {
  const Icon = icons[i];
  return (
    <span className={"badge s" + i}>
      <Icon size={19} />
      {types[i]}
    </span>
  );
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="bar">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, set] = useState(""),
    [manual, show] = useState(false);
  const ok = !!copied && copied === value;
  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => set(""), 2000);
      return () => clearTimeout(t);
    }
  }, [copied]);
  return (
    <>
      <button
        className="primary"
        disabled={!value.trim()}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set(value);
          } catch {
            show(true);
          }
        }}
      >
        {ok ? <Check /> : <Copy />}
        <span aria-live="polite">{ok ? "Copied" : "Copy " + label}</span>
      </button>
      {manual && (
        <Dialog title="Copy manually" close={() => show(false)}>
          <p>
            Clipboard access is unavailable. Select the text and use your
            device’s Copy command.
          </p>
          <textarea
            aria-label="Text to copy"
            readOnly
            autoFocus
            onFocus={(e) => e.target.select()}
            value={value}
          />
        </Dialog>
      )}
    </>
  );
}
function Download({ text }: { text: string }) {
  function download() {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "BriefReady.txt";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <button onClick={download}>
      <FileDown />
      Save text
    </button>
  );
}
function Plane() {
  return (
    <svg className="plane" viewBox="0 0 210 144" fill="none" aria-hidden="true">
      <path
        d="M2 119C58 154 111 109 89 90C69 74 52 125 104 114Q137 106 151 67"
        stroke="#997afa"
        strokeWidth="2.4"
        strokeDasharray="6 7"
        strokeLinecap="round"
      />
      <g stroke="#6843e5" strokeWidth="2.7" strokeLinejoin="round">
        <path d="M103 41L199 9L165 91L143 62L127 74L130 53Z" fill="#ece6ff" />
        <path d="M130 53L199 9L138 57L127 74Z" fill="#b19aff" />
        <path d="M138 57L199 9L165 91Z" fill="#d0c1ff" />
      </g>
    </svg>
  );
}
export function App() {
  const [session, nextSession] = useState(0);
  const [dark, toggle] = useState(false);
  return (
    <DemoSession
      key={session}
      dark={dark}
      toggle={toggle}
      signOut={() => nextSession((n) => n + 1)}
    />
  );
}
// Remount the entire tab-local workspace on sign-out, including all plan and revision state.
function DemoSession({
  dark,
  toggle,
  signOut,
}: {
  dark: boolean;
  toggle: (v: boolean) => void;
  signOut: () => void;
}) {
  const sub = useSubscription();
  const [signedIn, enter] = useState(false);
  const [leaving, leave] = useState(false);
  const [help, show] = useState(false),
    [source, write] = useState(""),
    [menu, open] = useState(false),
    [error, warn] = useState("");
  const [data, save] = useState<Result | null>(null);
  const [baseline, setBaseline] = useState<Result | null>(null);
  const [approved, approve] = useState<string[]>([]);
  const [editing, edit] = useState(false),
    [draft, change] = useState(""),
    [confirm, ask] = useState<null | (() => void)>(null);
  const [reply, respond] = useState<string | null>(null);
  const [project, rename] = useState("Project brief");
  const [pending, preview] = useState<{ text: string; result: Result } | null>(
    null,
  );
  const [past, history] = useState<Snapshot[]>([]);
  const [version, bump] = useState(0);
  const current = useRef<Snapshot | null>(null);
  const delta = pending && data ? changes(data, pending.result) : null;
  function replace(text: string, result: Result) {
    const last = current.current;
    if (last) history((xs) => [...xs.slice(-4), last]);
    current.current = last
      ? reconcile(last, text, result)
      : initial(text, result);
    if (!last) setBaseline(result);
    approve((xs) => xs.filter((k) => result.tasks.some((t) => t.value === k)));
    save(result);
    write(text);
    change("");
    respond(null);
    edit(false);
    preview(null);
    bump((v) => v + 1);
    setTimeout(() => {
      top.current?.focus();
      window.scrollTo(0, 0);
    }, 10);
  }
  function restore() {
    const last = past.at(-1);
    if (!last) return;
    current.current = last;
    write(last.source);
    approve((xs) =>
      xs.filter((k) => last.data.tasks.some((t) => t.value === k)),
    );
    save(last.data);
    history((xs) => xs.slice(0, -1));
    bump((v) => v + 1);
  }
  const input = useRef<HTMLTextAreaElement>(null),
    top = useRef<HTMLHeadingElement>(null);
  function reset() {
    current.current = null;
    rename("Project brief");
    respond(null);
    history([]);
    preview(null);
    change("");
    save(null);
    setBaseline(null);
    approve([]);
    write("");
    warn("");
    edit(false);
    open(false);
    setTimeout(() => input.current?.focus(), 0);
  }
  function run() {
    const raw = editing ? draft : source;
    const e = validate(raw);
    warn(e);
    if (e) {
      input.current?.focus();
      return;
    }
    if (editing && raw === source) {
      edit(false);
      return;
    }
    if (!editing && !sub.consume()) return;
    const result = review(raw);
    if (editing)
      preview({
        text: raw,
        result: current.current
          ? preserveFlags(current.current, raw, result)
          : result,
      });
    else replace(raw, result);
  }
  const raw = editing ? draft : source;
  const delayed = React.useDeferredValue(raw);
  useEffect(() => {
    if (signedIn) {
      window.scrollTo(0, 0);
      input.current?.focus({ preventScroll: true });
    }
  }, [signedIn]);
  const live = React.useMemo(
    () =>
      !validate(delayed) && !mask(delayed).found.length && (!data || editing)
        ? review(delayed)
        : null,
    [delayed, data, editing],
  );
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <div className="nav">
          <div className="logo">
            <span>
              <FileText size={24} strokeWidth={2.3} />
              <Check className="tick" size={14} />
            </span>
            Brief<b>Ready</b>
          </div>
          <div className="bar">
            <button
              className="pricingLink"
              aria-label="Plans and pricing"
              onClick={() => sub.show(true)}
            >
              <Layers3 />
              <span>Plans</span>
              <strong>
                {sub.plan === "Free"
                  ? "Free · " + (sub.limit - sub.used) + " left"
                  : sub.plan + " demo"}
              </strong>
            </button>
            <button aria-label="How it works" onClick={() => show(true)}>
              <CircleHelp />
              <span className="aboutText">How it works</span>
            </button>
            <i />
            <button
              title={dark ? "Light mode" : "Dark mode"}
              aria-label="Toggle theme"
              onClick={() => toggle(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {signedIn && (
              <button
                aria-label="Sign out"
                title="Sign out of demo"
                className="accountExit"
                onClick={() => leave(true)}
              >
                <span>Demo user</span>
                <b>Sign out</b>
                <LogOut />
              </button>
            )}
          </div>
        </div>
      </header>
      {sub.notice && (
        <div className="planNotice" role="status">
          <span>{sub.notice} No charge.</span>
          <button
            aria-label="Dismiss plan update"
            onClick={() => sub.announce("")}
          >
            <X />
          </button>
        </div>
      )}
      {sub.open && (
        <Dialog title="Plans and pricing" close={() => sub.show(false)}>
          <Plans sub={sub} />
        </Dialog>
      )}
      {leaving && (
        <Dialog title="Sign out of the demo?" close={() => leave(false)}>
          <p>
            This clears the current request, drafts, review history, studio
            profiles and demo plan. Copy or download any work you want to keep
            first.
          </p>
          <div className="bar">
            <button onClick={() => leave(false)}>Stay signed in</button>
            <button
              className="primary"
              onClick={() => {
                window.scrollTo(0, 0);
                signOut();
              }}
            >
              Sign out and clear
            </button>
          </div>
        </Dialog>
      )}
      {!signedIn && <DemoLogin onEnter={() => enter(true)} />}
      {signedIn && (!data || editing) && (
        <main className="home">
          <div className="intro">
            <Plane />
            <h1>
              {editing ? (
                "Update the request"
              ) : (
                <>
                  Turn a request into
                  <br />a <em>clear project brief.</em>
                </>
              )}
            </h1>
            <p>
              {editing
                ? "Append the client’s reply or correct the original text."
                : "Check what’s confirmed, resolve open questions and export a client PDF."}
            </p>
          </div>
          <section className="card editor">
            <div className="bar field">
              <label htmlFor="request">
                <MessageSquareText />
                Client request
              </label>
              {!editing && (
                <div
                  className="picker"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) open(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") open(false);
                  }}
                >
                  <button
                    className="link"
                    aria-expanded={menu}
                    onClick={() => open(!menu)}
                  >
                    <BookOpen />
                    Try an example
                    <ChevronDown size={16} />
                  </button>
                  {menu && (
                    <div className="menu">
                      {examples.map(([name, s]) => (
                        <button
                          key={name}
                          onClick={() => {
                            open(false);
                            const use = () => {
                              write(s);
                              warn("");
                              input.current?.focus();
                            };
                            if (raw.trim()) ask(() => use);
                            else use();
                          }}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <textarea
              ref={input}
              id="request"
              value={raw}
              aria-invalid={!!error}
              onChange={(e) => {
                (editing ? change : write)(e.target.value);
                warn("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
              }}
              placeholder={
                "Paste a message or email from your client here…\n\nFor example, “We need a modern website for our bakery with a contact form. Can you get it done ASAP?”"
              }
            />
            <Privacy value={raw} set={editing ? change : write} />
            {error && <div role="alert">{error}</div>}
            <div className="bar actions">
              <span className={raw.length > 8000 ? "bad" : ""}>
                {raw.length.toLocaleString("en-US")} / 8,000
              </span>
              {live && (
                <div className="live">
                  <ClipboardCheck size={16} />
                  {live.tasks.length} checklist{" "}
                  {live.tasks.length === 1 ? "item" : "items"}
                </div>
              )}
              <div className="bar">
                {editing ? (
                  <button
                    onClick={() => {
                      edit(false);
                      warn("");
                    }}
                  >
                    Cancel
                  </button>
                ) : (
                  raw && <button onClick={() => ask(() => reset)}>Clear</button>
                )}
                <button className="primary" onClick={run}>
                  <Sparkles />
                  {editing ? "Review changes" : "Generate brief"}
                </button>
              </div>
            </div>
          </section>
          <div className="safety">
            <LockKeyhole />
            Processed in this tab only. Remove sensitive details before pasting.
          </div>
          <div className="legend">
            {types.map((k, i) => (
              <div key={k}>
                <Badge i={i} />
                <span>
                  {live && (
                    <strong>
                      {live.items.filter((f) => f.status === k).length}
                    </strong>
                  )}
                  {hints[i]}
                </span>
              </div>
            ))}
          </div>
        </main>
      )}
      {signedIn && data && (
        <div hidden={editing}>
          <main className="results">
            <div className="bar heading">
              <h1 tabIndex={-1} ref={top}>
                Project brief
              </h1>
              <div className="bar">
                <button className="link" onClick={() => respond("")}>
                  <MessagesSquare />
                  Add client reply
                </button>
                {past.length > 0 && (
                  <button onClick={() => ask(() => restore)}>
                    <History />
                    Restore previous
                  </button>
                )}
                <button
                  onClick={() => {
                    change(source);
                    edit(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <SquarePen />
                  Edit request
                </button>
                <button onClick={() => ask(() => reset)}>
                  <RotateCcw />
                  Start over
                </button>
              </div>
            </div>
            <Workspace
              sub={sub}
              key={version}
              title={project}
              name={rename}
              source={source}
              data={data}
              current={current}
              tools={{
                apply: preview,
                baseline: baseline || data,
                setBaseline,
                approved,
                approve,
                CopyButton,
              }}
              flag={(f) =>
                preview({ text: source, result: challenge(data, f) })
              }
            />
          </main>
        </div>
      )}
      <footer>
        BriefReady <span>by NullAssumption</span>{" "}
        {import.meta.env.PROD && (
          <a
            target="_blank"
            rel="noreferrer"
            href="https://briefready-nullassumption.contentturaco128.chatgpt.site/source/"
          >
            Source code
          </a>
        )}
      </footer>
      {help && (
        <Dialog title="How it works" close={() => show(false)}>
          <h3>Open the demo</h3>
          <p>
            Use the prefilled sample email and code. Select Continue as demo
            user to open the editor. The sign-in is a local simulation. Sign out
            to clear this tab before handing the device to someone else.
          </p>
          <h3>Try the plans</h3>
          <p>
            Open Plans to compare prices and test paid tools for free. Only new
            requests count toward your Free allowance. Edits, replies, restores
            and downloads stay available. Start over clears your brief. Refresh
            clears the demo and saved studio profiles too.
          </p>
          <h3>1. Paste a single request</h3>
          <p>
            Use an English project message or try an example. Press Ctrl or Cmd
            + Enter to review.
          </p>
          <h3>2. Check the evidence</h3>
          <p>
            Select a quote to locate it in the request. The rules can miss
            details or misread context. Check every item against the original.
          </p>
          <h3>3. Edit and copy</h3>
          <p>
            Edit the brief, checklist or questions separately. User edits stay
            labelled. Append client answers with Edit request to regenerate the
            outputs.
          </p>
          <p>
            Use Flag to move a questionable fact out of confirmed scope. Restore
            previous returns to an earlier review.
          </p>
          <h3>4. Resolve and share</h3>
          <p>
            Use Decisions to record a verified answer. Open Risks for
            dependencies or Scope changes to compare a later request. Under
            Definition of done, tick only checks the client approved. Export
            brief offers a branded PDF with quotes and review notes.
          </p>
          <p>
            Mask details before review when prompted. Always check exported
            content for private information. Refreshing clears this session.
            Copy anything you need first. Clearing this page does not erase
            clipboard history.
          </p>
        </Dialog>
      )}
      {reply !== null && !pending && (
        <Dialog title="Add client reply" close={() => respond(null)}>
          <p>
            Paste the client’s exact response. It will be appended to the
            original request. Review any conflicting details before copying.
          </p>
          <textarea
            aria-label="Client reply"
            placeholder="For example, Launch by 12 May 2027."
            value={reply}
            onChange={(e) => respond(e.target.value)}
          />
          <Privacy value={reply} set={respond} />
          {reply.trim() && validate(source + "\n" + reply) && (
            <p role="alert">{validate(source + "\n" + reply)}</p>
          )}
          <button
            className="primary"
            disabled={!reply.trim() || !!validate(source + "\n" + reply)}
            onClick={() => {
              const text = source + "\n" + reply;
              const result = review(text);
              preview({
                text,
                result: current.current
                  ? preserveFlags(current.current, text, result)
                  : result,
              });
            }}
          >
            Preview changes
          </button>
        </Dialog>
      )}
      {pending && delta && (
        <Dialog title="Review changes" close={() => preview(null)}>
          <p>
            Check what will change before applying. You can restore up to five
            previous versions in this tab.
          </p>
          {delta.removed.length + delta.added.length === 0 && (
            <p>No change to detected requirements.</p>
          )}
          {(
            [
              ["Removed", delta.removed],
              ["Added", delta.added],
            ] as const
          ).map(
            ([label, lines]) =>
              lines.length > 0 && (
                <div className="diff" key={label}>
                  <h3>
                    {label} ({lines.length})
                  </h3>
                  {lines.map((l) => (
                    <div key={l}>{l}</div>
                  ))}
                </div>
              ),
          )}
          <p className="notice">
            Changed brief or question sets will regenerate. Tasks keep their
            edits and checkmarks when the supporting sentence stays the same.
          </p>
          <div className="bar">
            <button onClick={() => preview(null)}>Cancel</button>
            <button
              className="primary"
              onClick={() => replace(pending.text, pending.result)}
            >
              Continue
            </button>
          </div>
        </Dialog>
      )}
      {confirm && (
        <Dialog title="Replace current work?" close={() => ask(null)}>
          <p>
            This will discard your current edits. Copy anything you want to keep
            first.
          </p>
          <div className="bar">
            <button onClick={() => ask(null)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                confirm();
                ask(null);
              }}
            >
              Continue
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
function Workspace({
  sub,
  tools,
  source,
  data,
  current,
  flag,
  title,
  name,
}: {
  sub: Subscription;
  tools: Omit<React.ComponentProps<typeof ReviewTools>, "source" | "data">;
  title: string;
  name: (s: string) => void;
  source: string;
  data: Result;
  current: React.RefObject<Snapshot | null>;
  flag: (f: Finding) => void;
}) {
  const saved = current.current || initial(source, data);
  const [focus, select] = useState<Finding | null>(null),
    [tab, set] = useState(0),
    [brief, update] = useState(saved.brief),
    [steps, revise] = useState(saved.steps),
    [qs, sort] = useState(saved.qs);
  const [filter, filterBy] = useState("All"),
    [search, find] = useState(""),
    [exporting, offer] = useState(false),
    [compose, composeNow] = useState(false);

  const [email, setEmail] = useState("");
  useEffect(() => {
    current.current = { source, data, brief, steps, qs };
  }, [source, data, brief, steps, qs, current]);
  const conflicts = data.items.filter((f) => f.conflict);
  const visible = data.items.filter(
    (i) =>
      (filter === "All" ||
        i.status === filter ||
        (filter === "Conflicts" && i.conflict)) &&
      [i.field, i.quote, i.question]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const marker = useRef<HTMLElement>(null);
  function locate(f: Finding) {
    select(f);
    setTimeout(() => marker.current?.scrollIntoView({ block: "nearest" }), 20);
  }
  const tasks = steps
    .filter((t) => t.value.trim())
    .map(
      (t) =>
        (t.done ? "[x] " : "[ ] ") +
        (t.f.value !== t.value ? "[Proposed edit] " : "") +
        t.value,
    )
    .join("\n");
  const questions = qs
    .filter((q) => q.trim())
    .map((q, i) => i + 1 + ". " + q)
    .join("\n");
  const edited = brief !== data.brief;
  const alerts = assumptions(brief, data, steps);
  const accepted = criteria(data)
    .filter((t) => tools.approved.includes(t.key))
    .map((t) => t.key + " — " + t.check)
    .join("\n");
  const report =
    documentText(title, brief, edited, tasks, questions) +
    (accepted
      ? "\n\nCLIENT-APPROVED CHECKS · RECORDED BY REVIEWER\n" + accepted
      : "") +
    (alerts.length ? "\n\nPROPOSED EDITS TO VERIFY\n" + alerts.join("\n") : "");
  const readinessInfo = readiness(data);
  const verified = data.items
    .filter((i) => i.status === "Confirmed")
    .map(
      (f) =>
        f.field +
        (f.verified ? " (reply verified by reviewer)" : "") +
        " — “" +
        f.quote +
        "”",
    )
    .join("\n");
  const unresolved = data.items
    .filter((i) => i.status !== "Confirmed")
    .map(
      (f) =>
        f.field +
        " · " +
        f.status +
        (f.quote ? " — “" + f.quote + "”" : "") +
        " · " +
        f.question,
    )
    .join("\n");
  const active = steps.filter((t) => t.value.trim()),
    completed = active.filter((t) => t.done).length;

  return (
    <>
      <div className="tools card">
        <div className="filters" role="group" aria-label="Filter findings">
          <button
            aria-pressed={filter === "All"}
            onClick={() => {
              filterBy("All");
              find("");
            }}
          >
            All {data.items.length}
          </button>
          {types.map((t, i) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => filterBy(t)}
            >
              <Badge i={i} />
              {data.items.filter((f) => f.status === t).length}
            </button>
          ))}
        </div>
        <button
          className="jump"
          onClick={() =>
            document
              .getElementById("outputs")
              ?.scrollIntoView({ block: "start" })
          }
        >
          <ClipboardList />
          View outputs
        </button>
        <button className="primary" onClick={() => offer(true)}>
          <FileDown />
          Export brief
        </button>
      </div>
      {sub.plan === "Agency" && (
        <Handoff body={report} CopyButton={CopyButton} />
      )}
      <ReviewTools data={data} source={source} {...tools} />
      {conflicts.length > 0 && (
        <div className="bar warning">
          <span>
            <AlertTriangle size={18} /> Conflicting statements need a client
            decision. Affected tasks are on hold.
          </span>
          <button
            onClick={() => {
              find("");
              filterBy("Conflicts");
            }}
          >
            Show conflicts
          </button>
        </div>
      )}
      <div className="layout">
        <aside>
          <section className="card source">
            <h2>Original request</h2>
            <div className="quote">
              {focus ? (
                <>
                  {source.slice(0, focus.start)}
                  <mark ref={marker}>{focus.quote}</mark>
                  {source.slice(focus.start + focus.quote.length)}
                </>
              ) : (
                source
              )}
            </div>
          </section>
          <section className="card findings">
            <h2>Requirement review</h2>
            <p>
              Select a quote to highlight it. Flag any fact that needs another
              look.
            </p>
            <label className="lookup">
              <Search size={17} />
              <input
                type="search"
                aria-label="Search findings"
                placeholder="Search findings…"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            </label>
            {filter !== "All" && (
              <button className="link" onClick={() => filterBy("All")}>
                {filter} only · Clear filter
              </button>
            )}
            {!visible.length && (
              <p>No matching findings. Try a different word or select All.</p>
            )}
            {types.map((k, i) => {
              const group = visible.filter((f) => f.status === k);
              if (!group.length) return null;
              return (
                <details key={k} open={group.length > 0}>
                  <summary>
                    <Badge i={i} /> ({group.length})
                  </summary>
                  {group.length === 0 && (
                    <p>No {k.toLowerCase()} items detected.</p>
                  )}
                  {group.map((f, j) => (
                    <div className="finding" key={j}>
                      <div className="bar">
                        <strong>
                          {f.field}
                          {f.verified ? " · Verified reply" : ""}
                          {f.conflict
                            ? " · Conflict"
                            : f.flagged
                              ? " · Flagged"
                              : ""}
                        </strong>
                        {i === 0 && (
                          <button
                            className="flag"
                            aria-label={
                              "Flag " + f.field + " for clarification"
                            }
                            onClick={() => flag(f)}
                          >
                            <Flag />
                            Flag
                          </button>
                        )}
                      </div>
                      {f.quote ? (
                        <button
                          className={focus === f ? "selected" : ""}
                          onClick={() => locate(f)}
                        >
                          “{f.quote}”
                        </button>
                      ) : (
                        <span>To be confirmed</span>
                      )}
                      {f.question && i !== 0 && <small>{f.question}</small>}
                    </div>
                  ))}
                </details>
              );
            })}
          </section>
        </aside>
        <section id="outputs" className="card outputs">
          <div className="tabs">
            {["Brief", "Checklist", "Questions"].map((label, i) => {
              const Icon = [ClipboardList, ListChecks, MessagesSquare][i];
              return (
                <button aria-pressed={i === tab} key={i} onClick={() => set(i)}>
                  <Icon />
                  {label}
                </button>
              );
            })}
          </div>
          <Warnings lines={alerts} />
          {tab === 0 && (
            <>
              <h2>Draft brief</h2>
              <p>
                Check the wording before sharing. Edits here affect only the
                brief.
              </p>
              <textarea
                aria-label="Draft brief"
                value={brief}
                onChange={(e) => update(e.target.value)}
                maxLength={64000}
              />
              {edited && (
                <div className="bar notice">
                  Edited draft · Verify with client
                  <button onClick={() => update(data.brief)}>
                    <Undo2 />
                    Undo edits
                  </button>
                </div>
              )}
              <CopyButton
                label="brief"
                value={
                  brief.trim()
                    ? (edited ? "Edited draft — verify with client\n" : "") +
                      brief
                    : ""
                }
              />
            </>
          )}
          {tab === 1 && (
            <>
              <h2>Deliverables checklist</h2>
              {active.length > 0 && (
                <div className="completion">
                  <span>
                    <ClipboardCheck size={17} />
                    {completed} of {active.length} complete
                  </span>
                  <progress max={active.length} value={completed} />
                </div>
              )}
              <p>
                Only confirmed work starts here. Edits are proposals until the
                client confirms them.
              </p>
              {!steps.length && (
                <p className="notice">
                  No clear deliverables found. Ask the client what to build,
                  then update the request.
                </p>
              )}
              {steps.map((t, i) => {
                const patch = (o: Partial<typeof t>) =>
                  revise(steps.map((v, j) => (i === j ? { ...v, ...o } : v)));
                return (
                  <div className="step" key={i}>
                    <div className="bar">
                      <input
                        aria-label={"Complete item " + (i + 1)}
                        type="checkbox"
                        checked={t.done}
                        onChange={() => patch({ done: !t.done })}
                      />
                      <input
                        aria-label={"Task " + (i + 1)}
                        maxLength={8000}
                        value={t.value}
                        onChange={(e) =>
                          patch({ value: e.target.value, done: false })
                        }
                      />
                    </div>
                    <div className="bar">
                      <button className="link" onClick={() => locate(t.f)}>
                        Show source
                      </button>
                      {t.value !== t.f.value && (
                        <button
                          onClick={() =>
                            patch({ value: t.f.value, done: false })
                          }
                        >
                          <Undo2 />
                          {t.value.trim() ? "Proposed edit" : "Omitted"} · Reset
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              <CopyButton label="checklist" value={tasks} />
            </>
          )}
          {tab === 2 && (
            <>
              <h2>Questions for the client</h2>
              <p>
                Up to five priorities. Edit or reorder before copying. Check the
                review for other open decisions.
              </p>
              {!qs.length && (
                <p>
                  No questions left. Check the original before agreeing to
                  scope.
                </p>
              )}
              {qs.map((q, i) => {
                function move(j: number) {
                  const x = qs.slice();
                  [x[i], x[j]] = [x[j], x[i]];
                  sort(x);
                }
                return (
                  <div className="question" key={i}>
                    <strong>{i + 1}</strong>
                    <textarea
                      aria-label={"Question " + (i + 1)}
                      value={q}
                      maxLength={2000}
                      onChange={(e) =>
                        sort(qs.map((v, j) => (i === j ? e.target.value : v)))
                      }
                    />
                    <div>
                      <button
                        aria-label="Move up"
                        disabled={!i}
                        onClick={() => move(i - 1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        aria-label="Move down"
                        disabled={i === qs.length - 1}
                        onClick={() => move(i + 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        aria-label="Remove question"
                        onClick={() => sort(qs.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                );
              })}
              <div className="bar">
                <button onClick={() => sort(data.questions)}>Reset list</button>
                {qs.length < 5 && (
                  <button onClick={() => sort([...qs, ""])}>
                    <Plus />
                    Add question
                  </button>
                )}
                <CopyButton label="questions" value={questions} />
              </div>
              <div className="mail">
                <button
                  className="link"
                  disabled={!questions}
                  onClick={() => {
                    setEmail(message(questions));
                    composeNow(true);
                  }}
                >
                  <Mail />
                  Prepare client message
                </button>
              </div>
            </>
          )}
        </section>
      </div>
      {compose && (
        <Dialog title="Client message" close={() => composeNow(false)}>
          <p>Edit before copying. Nothing is sent automatically.</p>
          <textarea
            aria-label="Client message text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <CopyButton label="message" value={email} />
        </Dialog>
      )}
      {exporting &&
        createPortal(
          <article className="paper">
            <h1>{title.trim() || "Project brief"}</h1>
            {report.slice(report.indexOf("\n") + 1)}
          </article>,
          document.body,
        )}
      {exporting && (
        <Dialog title="Export brief" close={() => offer(false)}>
          <p>
            Includes your current draft, checklist and questions. Check for
            personal details before sharing.
          </p>
          <label>
            Project title
            <input
              maxLength={100}
              value={title}
              onChange={(e) => name(e.target.value)}
            />
          </label>
          <Warnings lines={alerts} />
          <PDFButton
            sub={sub}
            report={{
              title,
              score:
                readinessInfo.score +
                "% readiness   /   " +
                readinessInfo.count +
                " of " +
                readinessInfo.total +
                " detected fields confirmed",
              sections: [
                [
                  edited ? "Edited draft · verify with client" : "Draft brief",
                  brief || "To be confirmed",
                ],
                ["Proposed edits to verify", alerts.join("\n")],
                ["Deliverables", tasks || "No items included."],
                ["Client-approved checks · recorded by reviewer", accepted],
                ["Client questions", questions],
                ["Confirmed evidence", verified],
                ["Open decisions", unresolved],
                ["Risks and dependencies for review", risks(data).join("\n")],
              ],
            }}
          />
          <h3>Standard export</h3>
          <pre className="preview">{report}</pre>
          <div className="bar export">
            <Download text={report} />
            <button onClick={() => window.print()}>
              <Printer />
              Print / PDF
            </button>
            <CopyButton label="all" value={report} />
          </div>
        </Dialog>
      )}
    </>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
