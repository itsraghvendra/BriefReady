import { useEffect, useState, type ComponentType } from "react";
import {
  Check,
  Zap,
  UserRound,
  UsersRound,
  ChevronRight,
  ArrowLeft,
  Calculator,
  ArrowRight,
  BriefcaseBusiness,
} from "lucide-react";
export const prices = { Free: 0, Pro: 299, Agency: 999, Extra: 29 };
type Choice = keyof typeof prices;
type Plan = Exclude<Choice, "Extra">;
type Cycle = "Monthly" | "Annual";
const rupees = (n: number) =>
  n.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
export const price = (key: Choice, cycle: Cycle) =>
  prices[key] * (cycle === "Annual" && key !== "Extra" ? 10 : 1);
export function projection(
  pro: number,
  agency: number,
  extras: number,
  cost: number,
  cycle: Cycle,
) {
  const recurring =
    (pro * price("Pro", cycle) + agency * price("Agency", cycle)) /
    (cycle === "Annual" ? 12 : 1);
  return {
    recurring,
    extra: extras * prices.Extra,
    surplus: recurring + extras * prices.Extra - cost,
  };
}
export const themes = {
  Violet: "#6044da",
  Ocean: "#03647c",
  Forest: "#13704d",
  Plum: "#983751",
};
export type Tone = keyof typeof themes;
export function useSubscription() {
  const [plan, setPlan] = useState<Plan>("Free"),
    [period, setPeriod] = useState<Cycle>("Monthly");
  const [used, setUsed] = useState(0),
    [limit, setLimit] = useState(5);
  const [open, show] = useState(() => window.location.hash === "#plans");
  useEffect(() => {
    function openLink() {
      if (window.location.hash === "#plans") {
        show(true);
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
    }
    openLink();
    window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, []);
  const [profiles, save] = useState<{ name: string; tone: Tone }[]>([]);
  const [notice, announce] = useState("");
  const blocked = plan === "Free" && used >= limit;
  function activate(choice: Choice, cycle: Cycle) {
    if (choice === "Extra") {
      if (plan !== "Free") return;
      setLimit((n) => n + 1);
      announce("One extra brief added. Generate your brief when ready.");
    } else {
      setPlan(choice);
      setPeriod(choice === "Free" ? "Monthly" : cycle);
      announce(
        choice === "Free"
          ? "Free plan restored. Your allowance is unchanged."
          : choice === "Pro"
            ? "Pro demo active. Try studio profiles in Export brief."
            : "Agency demo active. Open Team handoff after generating a brief.",
      );
    }
    show(false);
  }
  function consume() {
    if (blocked) {
      show(true);
      return false;
    }
    if (plan === "Free") setUsed((n) => n + 1);
    announce("");
    return true;
  }
  return {
    plan,
    period,
    used,
    limit,
    blocked,
    open,
    show,
    profiles,
    save,
    notice,
    announce,
    activate,
    consume,
  };
}
export type Subscription = ReturnType<typeof useSubscription>;
const plans = [
  [
    "Free",
    UserRound,
    "For occasional projects",
    [
      "5 new briefs per month",
      "Evidence and scope checks",
      "Client PDF and copy tools",
    ],
  ],
  [
    "Pro",
    Zap,
    "For busy freelancers",
    [
      "Unlimited new briefs",
      "Reusable studio profiles",
      "Custom PDF colour themes",
    ],
  ],
  [
    "Agency",
    UsersRound,
    "For small studios",
    [
      "Everything in Pro",
      "Internal review checklist",
      "Copy-ready team handoff",
    ],
  ],
] as const;
function Model({ cycle }: { cycle: Cycle }) {
  const [values, update] = useState(["500", "50", "0", "65000"]);
  const invalid = values.some((v) => !/^\d{1,8}$/.test(v));
  const [pro, agency, extras, cost] = values.map(Number);
  const r = projection(pro, agency, extras, cost, cycle);
  return (
    <details className="model">
      <summary>
        <Calculator size={18} />
        Explore the revenue model
        <ChevronRight size={16} />
      </summary>
      <p>
        Illustrative estimates only. Adjust the paying accounts, one-off
        purchases and costs.{" "}
        {cycle === "Annual"
          ? "Annual fees are divided by 12."
          : "Each account pays the monthly price shown above."}
      </p>
      <div className="modelFields">
        {[
          "Pro accounts",
          "Agency accounts",
          "Extra briefs / month",
          "Monthly costs (₹)",
        ].map((name, j) => (
          <label key={name}>
            {name}
            <input
              inputMode="numeric"
              maxLength={8}
              value={values[j]}
              onChange={(e) =>
                update(values.map((v, i) => (i === j ? e.target.value : v)))
              }
            />
          </label>
        ))}
      </div>
      {invalid ? (
        <p role="alert">
          Enter whole numbers from 0 to 99,999,999 in all four fields.
        </p>
      ) : (
        <div className="totals" aria-live="polite">
          <div>
            Monthly recurring revenue<strong>{rupees(r.recurring)}</strong>
          </div>
          <div>
            One-off revenue<strong>{rupees(r.extra)}</strong>
          </div>
          <div>
            Monthly {r.surplus < 0 ? "shortfall" : "surplus"}
            <strong>{rupees(Math.abs(r.surplus))}</strong>
          </div>
        </div>
      )}
      <p>
        Surplus includes one-off revenue and subtracts the costs entered. The
        example excludes taxes and founder pay. Values round to the nearest
        rupee.
      </p>
    </details>
  );
}
export function Plans({ sub }: { sub: Subscription }) {
  const [cycle, bill] = useState<Cycle>(sub.period);
  const [choice, pick] = useState<Choice | null>(null);
  if (choice) {
    const one = choice === "Extra",
      free = choice === "Free";
    return (
      <div className="planBody confirmation">
        <button className="link" onClick={() => pick(null)}>
          <ArrowLeft />
          Compare plans
        </button>
        <h3>
          {one
            ? "One extra brief"
            : free
              ? "Return to Free"
              : choice + " · " + cycle.toLowerCase() + " plan"}
        </h3>
        <p>
          {one
            ? "Add one new brief to your Free allowance. This purchase would not renew."
            : free
              ? "Your current brief and remaining Free allowance stay available. Paid tools turn off immediately."
              : choice === "Pro"
                ? "Generate unlimited briefs and reuse studio profiles in client exports."
                : "Use Pro tools and prepare internal handoffs with a named reviewer."}
        </p>
        <div className="orderline">
          <span>
            {one ? "One-time price" : free ? "Free plan" : "Proposed fee"}
          </span>
          <strong>
            {rupees(price(choice, cycle))}
            {!one && !free && (cycle === "Annual" ? " / year" : " / month")}
          </strong>
        </div>
        <div className="orderline">
          <span>Due today in this demo</span>
          <strong>₹0</strong>
        </div>
        <p>
          Changes apply to this tab only. No payment details, charges or
          automatic renewals. Refreshing clears this demo and all drafts.
        </p>
        <button className="primary" onClick={() => sub.activate(choice, cycle)}>
          {one
            ? "Add demo brief"
            : free
              ? "Confirm Free plan"
              : "Activate " + choice + " demo"}
          <ArrowRight />
        </button>
      </div>
    );
  }
  return (
    <div className="planBody">
      <p>
        Interactive demo · No payment required. A tab simulates one billing
        period. Refreshing clears all drafts and plan settings.
      </p>
      <div className="planHead">
        <div>
          <strong>{sub.plan} plan</strong>
          <small>
            {sub.plan === "Free"
              ? sub.used + " of " + sub.limit + " briefs used"
              : sub.period + " · Unlimited briefs"}
          </small>
        </div>
        <div role="group" aria-label="Billing frequency" className="cycles">
          {(["Monthly", "Annual"] as const).map((v) => (
            <button key={v} aria-pressed={cycle === v} onClick={() => bill(v)}>
              {v}
              {v === "Annual" && <span>2 months free</span>}
            </button>
          ))}
        </div>
      </div>
      {sub.blocked && (
        <p className="limit">
          You’ve used your Free allowance. Try a plan or one extra brief. Your
          request will stay in the editor.
        </p>
      )}
      <div className="tiers">
        {plans.map(([name, Icon, audience, perks]) => {
          const current =
            sub.plan === name && (name === "Free" || sub.period === cycle);
          return (
            <article key={name} className={name === "Pro" ? "pro" : ""}>
              <h3>
                <Icon size={20} />
                {name}
              </h3>
              <small>{audience}</small>
              <div className="priceTag">
                {rupees(price(name, cycle))}
                <small>
                  {name === "Free"
                    ? " forever"
                    : cycle === "Monthly"
                      ? " / month"
                      : " / year"}
                </small>
              </div>
              <small>
                {name === "Free"
                  ? "No card required"
                  : cycle === "Annual"
                    ? "Save " + rupees(2 * prices[name]) + " per year"
                    : "Paid monthly"}
              </small>
              <ul>
                {perks.map((perk) => (
                  <li key={perk}>
                    <Check size={16} />
                    {perk}
                  </li>
                ))}
              </ul>
              <button
                disabled={current}
                className={name === "Pro" ? "primary" : "chooseplan"}
                onClick={() => pick(name)}
              >
                {current
                  ? "Current plan"
                  : name === "Free"
                    ? "Switch to Free"
                    : name === sub.plan
                      ? "Switch to " + cycle.toLowerCase()
                      : "Try " + name}
              </button>
            </article>
          );
        })}
      </div>
      {sub.plan === "Free" && (
        <div className="single">
          <span>Only need one more brief?</span>
          <button onClick={() => pick("Extra")}>
            Add one for ₹29
            <ChevronRight />
          </button>
        </div>
      )}
      <Model cycle={cycle} />
    </div>
  );
}
export function BrandTools({
  sub,
  studio,
  setStudio,
  tone,
  setTone,
}: {
  sub: Subscription;
  studio: string;
  setStudio: (v: string) => void;
  tone: Tone;
  setTone: (s: Tone) => void;
}) {
  const name = studio.trim(),
    existing = sub.profiles.find((p) => p.name === name);
  return (
    <div className="brandTools">
      <div
        className="sampleBrand"
        style={{ borderLeftColor: themes[tone], color: themes[tone] }}
      >
        {name || "BriefReady"}
        <small>PDF theme</small>
      </div>
      <div className="swatches">
        {(Object.keys(themes) as Tone[]).map((c) => (
          <button aria-pressed={tone === c} key={c} onClick={() => setTone(c)}>
            <span style={{ background: themes[c] }} />
            {c}
          </button>
        ))}
      </div>
      <button
        className="link"
        disabled={!name || existing?.tone === tone}
        onClick={() =>
          sub.save([
            { name, tone },
            ...sub.profiles.filter((p) => p.name !== name),
          ])
        }
      >
        {existing?.tone === tone
          ? "Profile saved"
          : existing
            ? "Update studio profile"
            : "Save studio profile"}
      </button>
      <small>Profiles stay in this tab until removed or refreshed.</small>
      {sub.profiles.map((p) => (
        <div className="profile" key={p.name}>
          <button
            onClick={() => {
              setStudio(p.name);
              setTone(p.tone);
            }}
          >
            Use {p.name}
          </button>
          <button
            aria-label={"Remove " + p.name}
            onClick={() => sub.save(sub.profiles.filter((t) => t !== p))}
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
export function Handoff({
  body,
  CopyButton,
}: {
  body: string;
  CopyButton: ComponentType<{ label: string; value: string }>;
}) {
  const [reviewer, assign] = useState(""),
    [note, edit] = useState(""),
    [review, setReview] = useState({ body, done: [] as string[] });
  const done = review.body === body ? review.done : [],
    mark = (done: string[]) => setReview({ body, done });
  const checks = [
    "Source quotes checked",
    "Open decisions reviewed",
    "Sensitive details checked",
  ];
  const handoff = [
    "INTERNAL REVIEW",
    "Reviewer: " + reviewer.trim(),
    done.length === checks.length
      ? "Internal review complete"
      : "Internal review pending",
    ...checks.map((s) => (done.includes(s) ? "[x] " : "[ ] ") + s),
    note.trim(),
    body,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <details className="handoff card">
      <summary>
        <BriefcaseBusiness size={18} />
        Team handoff
        <ChevronRight size={17} />
      </summary>
      <p>
        Copy a private note to a teammate. These checks stay separate from
        client approval and the client PDF. Copy before changing the source or
        leaving Agency.
      </p>
      <div className="decisionGrid">
        <div>
          <label>
            Reviewer
            <input
              maxLength={70}
              placeholder="Reviewer name"
              value={reviewer}
              onChange={(e) => {
                assign(e.target.value);
                mark([]);
              }}
            />
          </label>
          {checks.map((c) => (
            <label className="reviewCheck" key={c}>
              <input
                type="checkbox"
                checked={done.includes(c)}
                onChange={(e) =>
                  mark(
                    e.target.checked
                      ? [...done, c]
                      : done.filter((s) => s !== c),
                  )
                }
              />
              {c}
            </label>
          ))}
        </div>
        <div>
          <label>
            Internal notes
            <textarea
              rows={3}
              maxLength={1200}
              value={note}
              onChange={(e) => edit(e.target.value)}
              placeholder="What should the next reviewer check?"
            />
          </label>
          <small>
            {done.length} of 3 checks complete · Includes the current brief and
            checklist
          </small>
          <CopyButton label="handoff" value={reviewer.trim() ? handoff : ""} />
        </div>
      </div>
    </details>
  );
}
