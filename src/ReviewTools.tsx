import { BrandTools, type Subscription, type Tone, themes } from "./Plans";
import { useState, type ComponentType } from "react";
import {
  ClipboardCheck,
  ScanEye,
  GitCompareArrows,
  FileDown,
  ListChecks,
  ShieldAlert,
} from "lucide-react";
import {
  mask,
  compare,
  criteria,
  readiness,
  risks,
  record,
  answerError,
} from "./insights";
import { validate } from "./review";
import type { Result } from "./revisions";
import type { Report } from "./report";

export function Privacy({
  value,
  set,
}: {
  value: string;
  set: (s: string) => void;
}) {
  const result = mask(value);
  return result.found.length ? (
    <div className="bar warning private">
      <span>
        <ShieldAlert size={18} />
        Possible sensitive data · {[...new Set(result.found)].join(", ")}. Check
        before continuing.
      </span>
      <button onClick={() => set(result.text)}>Mask details</button>
    </div>
  ) : null;
}
export function ReviewTools({
  data,
  source,
  apply,
  baseline,
  setBaseline,
  approved,
  approve,
  CopyButton,
}: {
  data: Result;
  source: string;
  apply: (v: { text: string; result: Result }) => void;
  baseline: Result;
  setBaseline: (v: Result) => void;
  approved: string[];
  approve: (x: string[]) => void;
  CopyButton: ComponentType<{ label: string; value: string }>;
}) {
  const [panel, select] = useState(""),
    [target, pick] = useState(""),
    [answer, write] = useState(""),
    [verified, verify] = useState(false),
    [task, setTask] = useState(false),
    [later, change] = useState(""),
    [reset, ask] = useState(false);
  const score = readiness(data),
    alerts = risks(data),
    checks = criteria(data);
  const field = target || score.open[0];
  const group = data.items.filter(
    (f) => f.field === field && f.status !== "Confirmed",
  );
  const error = answerError(answer) || validate(source + "\n" + answer.trim());
  const diff = compare(baseline, later);
  const tabs = [
    ["Decisions", ClipboardCheck, score.open.length],
    ["Risks", ScanEye, alerts.length],
    ["Scope changes", GitCompareArrows, null],
    ["Definition of done", ListChecks, checks.length],
  ] as const;
  return (
    <section className="card insights" aria-label="Review tools">
      <div className="insightTop">
        <div className="meter">
          <strong>{score.score}%</strong>
          <div>
            Brief readiness
            <progress max={score.total} value={score.count} />
            <small>
              {score.count} of {score.total} fields confirmed
            </small>
          </div>
        </div>
        <div className="paneltabs">
          {tabs.map(([name, Icon, n]) => (
            <button
              key={name}
              aria-expanded={name === panel}
              onClick={() => select(name === panel ? "" : name)}
            >
              <Icon size={17} />
              {name}
              {n !== null && <span>{n}</span>}
            </button>
          ))}
        </div>
      </div>
      {panel && (
        <div className="insightBody">
          {panel === "Decisions" && (
            <>
              <h2>Resolve a decision</h2>
              <p>
                A field counts once when all its findings are confirmed.
                Readiness measures field coverage. Review the evidence before
                signing off.
              </p>
              {score.open.length ? (
                <div className="decisionGrid">
                  <div>
                    <label>
                      Open field
                      <select
                        value={field}
                        onChange={(e) => {
                          pick(e.target.value);
                          write("");
                          verify(false);
                          setTask(false);
                        }}
                      >
                        {score.open.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                    {group.map((f, i) => (
                      <p key={i}>
                        {f.quote && <strong>“{f.quote}” · </strong>}
                        {f.question}
                      </p>
                    ))}
                  </div>
                  <div>
                    <label htmlFor="evidence">Client’s exact answer</label>
                    <textarea
                      id="evidence"
                      value={answer}
                      maxLength={600}
                      placeholder="Paste a specific reply for this field."
                      onChange={(e) => {
                        write(e.target.value);
                        verify(false);
                      }}
                    />
                    <Privacy
                      value={answer}
                      set={(x) => {
                        write(x);
                        verify(false);
                      }}
                    />
                    {answer && error && <p className="bad">{error}</p>}
                    <label className="tick">
                      <input
                        type="checkbox"
                        checked={verified}
                        onChange={(e) => verify(e.target.checked)}
                      />
                      I verified this reply resolves all open points for {field}
                      .
                    </label>
                    {[
                      "Deliverable",
                      "Features",
                      "Pages",
                      "Scope",
                      "Review",
                      "Page list",
                    ].includes(field) && (
                      <label className="tick">
                        <input
                          type="checkbox"
                          checked={task}
                          onChange={(e) => setTask(e.target.checked)}
                        />
                        The client requested this work. Add it to the checklist.
                      </label>
                    )}
                    <button
                      className="primary"
                      disabled={!verified || !!error}
                      onClick={() =>
                        apply(record(source, data, field, answer, task))
                      }
                    >
                      Preview decision
                    </button>
                  </div>
                </div>
              ) : (
                <p>
                  All detected fields are covered. Check for anything the rules
                  missed.
                </p>
              )}
            </>
          )}
          {panel === "Risks" && (
            <>
              <h2>Risks and dependencies</h2>
              <p>
                Review prompts based on current evidence. Check each with the
                client.
              </p>
              {alerts.length ? (
                alerts.map((r) => (
                  <div className="risk" key={r}>
                    {r}
                  </div>
                ))
              ) : (
                <p>No dependencies flagged by these rules.</p>
              )}
            </>
          )}
          {panel === "Scope changes" && (
            <>
              <h2>Compare a follow-up</h2>
              <p>
                Compare a new message against a snapshot of confirmed scope.
                This check leaves the brief unchanged. Use Add client reply to
                review an agreed update.
              </p>
              <div className="decisionGrid">
                <div>
                  <strong>Baseline · confirmed work</strong>
                  <p>
                    {baseline.items
                      .filter((f) => f.status === "Confirmed")
                      .map((f) => f.value)
                      .join(" · ") || "No confirmed details yet."}
                  </p>
                  {reset ? (
                    <div className="bar">
                      <button
                        onClick={() => {
                          setBaseline(data);
                          ask(false);
                        }}
                      >
                        Replace baseline
                      </button>
                      <button onClick={() => ask(false)}>Keep original</button>
                    </div>
                  ) : (
                    <button className="link" onClick={() => ask(true)}>
                      Set current review as baseline
                    </button>
                  )}
                </div>
                <div>
                  <label htmlFor="compare">Later client message</label>
                  <textarea
                    id="compare"
                    maxLength={2000}
                    placeholder="Please add checkout and remove the blog."
                    value={later}
                    onChange={(e) => change(e.target.value)}
                  />
                  <Privacy value={later} set={change} />
                  {later.trim() &&
                    (diff.lines.length ? (
                      <>
                        <p className="replyText">{diff.message}</p>
                        <CopyButton label="scope reply" value={diff.message} />
                      </>
                    ) : (
                      <p>No changes detected. Check the original wording.</p>
                    ))}
                </div>
              </div>
            </>
          )}
          {panel === "Definition of done" && (
            <>
              <h2>Suggested acceptance checks</h2>
              <p>
                Tick only after the client approves a check. Approved checks
                appear separately in exports. They never create tasks or raise
                the score.
              </p>
              {checks.length ? (
                checks.map(({ key, check }) => (
                  <div className="risk" key={key}>
                    <strong>{key}</strong>
                    <p>{check}</p>
                    <label className="tick">
                      <input
                        type="checkbox"
                        checked={approved.includes(key)}
                        onChange={(e) =>
                          approve(
                            e.target.checked
                              ? [...approved, key]
                              : approved.filter((x) => x !== key),
                          )
                        }
                      />
                      Client approved this check
                    </label>
                  </div>
                ))
              ) : (
                <p>Confirm a deliverable to see suggested checks.</p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

export function Warnings({ lines }: { lines: string[] }) {
  return lines.length ? (
    <details className="assumptions" open>
      <summary>
        {lines.length} proposed {lines.length === 1 ? "edit" : "edits"} to
        verify
      </summary>
      <p>
        These lines differ from the evidence-based draft. Check them with the
        client. Even a rewording can trigger this warning.
      </p>
      {lines.slice(0, 8).map((l) => (
        <div key={l}>{l}</div>
      ))}
      {lines.length > 8 && (
        <p>Plus {lines.length - 8} more changes. Review the entire draft.</p>
      )}
    </details>
  ) : null;
}
export function PDFButton({
  sub,
  report,
}: {
  sub: Subscription;
  report: Omit<Report, "studio" | "client">;
}) {
  const [tone, setTone] = useState<Tone>("Violet");
  const [studio, brand] = useState(""),
    [client, forClient] = useState(""),
    [state, set] = useState("");
  const [hidden, hide] = useState(true);
  const sensitive = mask(
    [studio, client, report.title, ...report.sections.flat()].join("\n"),
  ).found.length;
  const clean = (s: string) => (hidden ? mask(s).text : s);
  return (
    <div className="pdfOptions">
      <h3>Client PDF</h3>
      <div className="decisionGrid">
        <label>
          Studio or freelancer
          <input
            value={studio}
            maxLength={36}
            placeholder="BriefReady"
            onChange={(e) => brand(e.target.value)}
          />
        </label>
        <label>
          Prepared for
          <input
            value={client}
            maxLength={80}
            placeholder="Client name"
            onChange={(e) => forClient(e.target.value)}
          />
        </label>
      </div>
      {sub.plan !== "Free" && (
        <BrandTools
          sub={sub}
          studio={studio}
          setStudio={brand}
          tone={tone}
          setTone={setTone}
        />
      )}
      <p>
        Includes readiness, evidence, open decisions and review notes. Check all
        details before sharing.
      </p>
      {!!sensitive && (
        <label className="tick">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(e) => hide(e.target.checked)}
          />
          Mask detected sensitive details in the client PDF
        </label>
      )}
      <button
        className="primary"
        disabled={state === "Preparing…"}
        onClick={async () => {
          set("Preparing…");
          try {
            const { clientPDF } = await import("./report");
            const pdf = clientPDF({
              ...report,
              accent: themes[tone],
              title: clean(report.title),
              studio: clean(studio),
              client: clean(client),
              sections: report.sections.map(([label, t]) => [label, clean(t)]),
            });
            pdf.save("BriefReady-client.pdf");
            set("PDF prepared. Check your downloads.");
          } catch {
            set("PDF could not be prepared. Use Print / PDF below.");
          }
        }}
      >
        <FileDown size={18} />
        Download client PDF
      </button>
      <small role="status">{state}</small>
    </div>
  );
}
