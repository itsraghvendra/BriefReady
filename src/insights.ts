import { assemble, review, type Finding } from "./review";
import type { Result, Step } from "./revisions";

export function readiness(data: Result) {
  const fields = [...new Set(data.items.map((f) => f.field))];
  const open = fields.filter((k) =>
    data.items.some((i) => i.field === k && i.status !== "Confirmed"),
  );
  const count = fields.length - open.length;
  return {
    fields,
    open,
    count,
    total: fields.length,
    score: Math.round((100 * count) / Math.max(1, fields.length)),
  };
}
const sensitive = [
  [
    "secret",
    /\b(?:password|passcode|api[ _-]?key|access[ _-]?token|secret)\s*(?:is\s+|[:=]\s*)[^\s,;]+|\b(?:sk-|ghp_|AKIA)[\w-]{10,}/gi,
  ],
  ["email", /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g],
  ["card", /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g],
  [
    "phone",
    /(?<![\d\w])(?:\+?\d{1,3}[ .-]?)?\(?\d{3,5}\)?[ .-]?\d{3,5}[ .-]?\d{3,5}(?![\w\d])/g,
  ],
] as const;
export function mask(text: string) {
  const found: string[] = [];
  for (const [label, pattern] of sensitive) {
    if (label === "email" && !text.includes("@")) continue;
    text = text.replace(pattern, () => {
      found.push(label);
      return "[" + label + " hidden]";
    });
  }
  return { text, found };
}
export function assumptions(brief: string, data: Result, steps: Step[]) {
  const originals = new Set(data.brief.split("\n").map((s) => s.trim()));
  const edits = [
    ...brief.split("\n").filter((s) => !originals.has(s.trim())),
    ...steps.filter((t) => t.value !== t.f.value).map((t) => t.value),
  ];
  return [...new Set(edits.map((s) => s.trim()).filter(Boolean))].map(
    (line) => {
      const tags = [
        [/[$₹€£]|\b(?:USD|INR|budget|price|cost)\b/i, "price"],
        [/\b(pages?|screens?|revisions?)\b/i, "quantity"],
        [
          /\b(by|deadline|launch|days?|weeks?|months?|Monday|Friday|20\d\d)\b/i,
          "timing",
        ],
        [
          /\b(react|next\.?js|wordpress|shopify|python|vue|angular|node|flutter|firebase|aws)\b/i,
          "technology",
        ],
      ] as const;
      return (
        (tags
          .filter(([r]) => r.test(line))
          .map((t) => t[1])
          .join(", ") || "changed wording") +
        " — " +
        line
      );
    },
  );
}

function dateOf(str: string) {
  const m = str.match(
    /\b(?:\d{4}-\d\d-\d\d|\d{1,2} [a-z]{3,9} \d{4}|[a-z]{3,9} \d{1,2},? \d{4})\b/i,
  );
  return m ? Date.parse(m[0] + " 00:00 UTC") : NaN;
}
export function risks(data: Result) {
  const { open } = readiness(data);
  const facts = (field: string) =>
    data.items
      .filter((f) => f.field === field && f.status === "Confirmed")
      .map((f) => f.value)
      .join(" ");
  const lines: string[] = [];
  if (data.items.some((f) => f.conflict))
    lines.push(
      "Conflict → scope on hold. Resolve contradictory statements before estimating.",
    );
  const content = dateOf(facts("Content")),
    launch = dateOf(facts("Deadline"));
  if (content > launch)
    lines.push(
      "Content → launch blocked. The stated content date falls after launch. Confirm earlier assets or a revised launch date.",
    );
  else if (!Number.isFinite(content) || open.includes("Content"))
    lines.push(
      "Content → final review. Agree on an owner and a handoff date before scheduling the review.",
    );
  if (open.includes("Deadline"))
    lines.push(
      "Delivery date → scheduling. Ask for a fixed date or an agreed delivery window.",
    );
  if (open.includes("Payment setup"))
    lines.push(
      "Payment provider → checkout testing. Agree on a provider and arrange test access securely.",
    );
  if (open.includes("Approval"))
    lines.push(
      "Sign-off → delivery. Identify the final reviewer and what they will verify.",
    );
  if (!facts("Revisions"))
    lines.push(
      "Revision limit → estimate. Agree on the number of feedback rounds before quoting.",
    );
  if (open.includes("Patient data"))
    lines.push(
      "Patient information → forms. Confirm what may be collected before designing any form.",
    );
  return lines;
}
export function criteria(data: Result) {
  return data.tasks.map((t) => {
    const key = t.value;
    const check = /form/i.test(key)
      ? "A valid submission reaches the agreed recipient. Invalid entries show a clear error."
      : /checkout|payment/i.test(key)
        ? "A test purchase succeeds and a declined payment creates no paid order."
        : /login|sign.in/i.test(key)
          ? "A valid user can sign in and sign out. Invalid credentials show an error."
          : /booking|reservation/i.test(key)
            ? "A test reservation is recorded once and the visitor receives confirmation."
            : /pages?|website|site/i.test(key)
              ? "Each agreed page opens on the target devices and its navigation works."
              : "The reviewer can verify “" +
                key +
                "” against the agreed reference and record acceptance.";
    return { key, check };
  });
}
export function compare(base: Result, raw: string) {
  const existing = base.items.filter(
    (i) => i.status === "Confirmed" && i.field !== "Exclusion",
  );
  const terms = existing.map((i) => i.value.toLowerCase());
  const changes = new Set<string>();
  for (const clause of raw
    .split(
      /[.!?;\n]|(?:,|\band\b|\bbut\b)\s*(?=(?:please )?(?:remove|drop|add|include|delete|skip|exclude|cancel)\b)/i,
    )
    .map((s) => s.trim())
    .filter(Boolean)) {
    const drop =
      /\b(remove|drop|delete|exclude|without|skip|no|cancel|take out|don['’]t)\b/i.test(
        clause,
      );
    const removed = terms.filter((s) => clause.toLowerCase().includes(s));
    if (drop) {
      if (removed.length) changes.add("Possible removal · " + clause);
      else changes.add("Check exclusion · " + clause);
      continue;
    }
    const possibilities = review(clause).items.filter(
      (f) =>
        f.status === "Confirmed" &&
        (f.task || ["Budget", "Deadline", "Platform"].includes(f.field)),
    );
    for (const f of possibilities) {
      if (terms.includes(f.value.toLowerCase())) continue;
      const prev = existing.find(
        (i) =>
          i.field === f.field &&
          ["Pages", "Deadline", "Budget", "Platform"].includes(i.field),
      );
      changes.add(
        prev
          ? "Possible change · " + prev.value + " → " + f.value
          : "Possible addition · " + f.value,
      );
    }
    if (!possibilities.length) changes.add("Review manually · " + clause);
  }
  const lines = [...changes];
  return {
    lines,
    message: lines.length
      ? "Thanks for the update. Could you confirm the following changes to our working brief?\n\n" +
        lines.map((l) => "• " + l).join("\n") +
        "\n\nI’ll review any impact on timing and cost with you before we proceed."
      : "",
  };
}

export function answerError(value: string) {
  if (
    !/[a-z\d]/i.test(value) ||
    /\b(asap|soon|tbd|maybe|possibly|unsure|unclear|unknown|something|undecided|later|quickly|modern|simple|not sure|to be confirmed|probably|optional)\b|\?/i.test(
      value,
    )
  )
    return "Please enter a specific client decision. Leave tentative answers open.";
  return "";
}
export function record(
  source: string,
  data: Result,
  field: string,
  answer: string,
  deliverable: boolean,
) {
  const quote = answer.trim();
  const text = source + "\n" + quote;
  const next: Finding = {
    field: ["Scope", "Review"].includes(field) ? "Clarification" : field,
    status: "Confirmed",
    value: quote,
    start: source.length + 1,
    quote,
    question: "",
    task:
      deliverable &&
      !/\b(no|not|omit|skip|without|exclude|cancel|remove|never|don['’]t)\b/i.test(
        quote,
      ),
    verified: true,
  };
  const resolved = data.items.filter(
    (i) => i.field === field && i.status !== "Confirmed",
  );
  const items = data.items.filter((i) => !resolved.includes(i));
  if (next.task && ["Scope", "Review"].includes(field)) {
    const feature = review(quote).tasks.find((t) => t.field === "Features");
    if (feature)
      for (const i of items.slice())
        if (i.field === "Features" && i.status === "Missing")
          items.splice(items.indexOf(i), 1);
  }
  items.push(next);
  const result: Result = {
    ...assemble(items),
    answers: [...(data.answers || []), { resolved, next }],
  };
  return { text, result };
}
