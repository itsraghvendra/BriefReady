import { assemble, type Finding, review } from "./review";
export type Result = ReturnType<typeof review> & {
  answers?: { resolved: Finding[]; next: Finding }[];
};
export type Step = { f: Finding; value: string; done: boolean };
export type Snapshot = {
  source: string;
  data: Result;
  brief: string;
  steps: Step[];
  qs: string[];
};
export function initial(source: string, data: Result): Snapshot {
  return {
    source,
    data,
    brief: data.brief,
    steps: data.tasks.map((f) => ({ f, value: f.value, done: false })),
    qs: data.questions,
  };
}
export function changes(old: Result, next: Result) {
  const lines = (r: Result) => [
    ...new Set(
      r.items.map(
        (i) =>
          i.status + " · " + i.field + (i.quote ? " — “" + i.quote + "”" : ""),
      ),
    ),
  ];
  const a = lines(old),
    b = lines(next);
  return {
    added: b.filter((l) => !a.includes(l)),
    removed: a.filter((l) => !b.includes(l)),
  };
}
// Carry a checkbox or proposed edit only when both the task and its full supporting clause survive.
function taskKey(source: string, f: Finding) {
  const before = source
    .slice(0, f.start)
    .split(/[.!?;\n]/)
    .pop();
  const after = source.slice(f.start).split(/[.!?;\n]/)[0];
  return JSON.stringify([f.field, f.value, (before + after).trim()]);
}
export function reconcile(
  old: Snapshot,
  source: string,
  data: Result,
): Snapshot {
  const next = initial(source, data);
  const same = old.data.brief === data.brief;
  next.brief = same ? old.brief : data.brief;
  if (JSON.stringify(old.data.questions) === JSON.stringify(data.questions))
    next.qs = old.qs;
  const previous = new Map(old.steps.map((t) => [taskKey(old.source, t.f), t]));
  next.steps = next.steps.map((t) => {
    const prev = previous.get(taskKey(source, t.f));
    return prev ? { ...prev, f: t.f } : t;
  });
  return next;
}
export function challenge(result: Result, f: Finding) {
  return {
    ...result,
    ...assemble(
      result.items.map((i) =>
        i.field === f.field && i.value === f.value && i.status === "Confirmed"
          ? {
              ...i,
              status: "Unclear" as const,
              task: false,
              flagged: true,
              question:
                "Can you confirm this " +
                i.field.toLowerCase() +
                " detail: “" +
                i.quote.slice(0, 100) +
                "”?",
            }
          : i,
      ),
    ),
  };
}
export function message(questions: string) {
  return questions
    ? "Hi, thanks for sharing the project request. Before I confirm the scope and timeline, could you clarify the following?\n\n" +
        questions +
        "\n\nOnce I have your answers, I can update the brief for your review. Thank you!"
    : "";
}
export function documentText(
  title: string,
  brief: string,
  edited: boolean,
  tasks: string,
  questions: string,
) {
  return [
    title.trim() || "Project brief",
    edited ? "Edited draft — verify with client" : "Draft for review",
    brief.trim() || "To be confirmed",
    "DELIVERABLES",
    tasks || "No checklist items included.",
    "CLIENT QUESTIONS",
    questions || "No questions included.",
    "Prepared with BriefReady",
  ].join("\n\n");
}

export function preserveFlags(previous: Snapshot, text: string, next: Result) {
  const answers = previous.data.answers?.filter(
    (a) =>
      text.slice(a.next.start, a.next.start + a.next.quote.length) ===
        a.next.quote &&
      text.slice(0, a.next.start) === previous.source.slice(0, a.next.start) &&
      (!text[a.next.start + a.next.quote.length] ||
        text[a.next.start + a.next.quote.length] === "\n"),
  );
  if (answers?.length) {
    let masked = text;
    for (const { next: f } of answers)
      masked =
        masked.slice(0, f.start) +
        " ".repeat(f.quote.length) +
        masked.slice(f.start + f.quote.length);
    let items = review(masked).items;
    for (const { next: f, resolved } of answers) {
      items = items.filter(
        (i) =>
          !resolved.some(
            (r) =>
              r.field === i.field &&
              r.start === i.start &&
              r.quote === i.quote &&
              i.status !== "Confirmed",
          ),
      );
      if (
        f.task &&
        f.field === "Clarification" &&
        review(f.quote).tasks.some((t) => t.field === "Features")
      )
        items = items.filter(
          (i) => i.field !== "Features" || i.status !== "Missing",
        );
      const clash = items.filter(
        (i) =>
          ["Pages", "Deadline", "Budget", "Content"].includes(f.field) &&
          i.field === f.field &&
          i.status === "Confirmed" &&
          i.value !== f.value &&
          i.start > f.start,
      );
      items.push({ ...f });
      if (clash.length)
        for (const i of [...clash, items.at(-1)!])
          Object.assign(i, {
            conflict: true,
            status: "Unclear",
            task: false,
            question: "Which " + f.field.toLowerCase() + " should we use?",
          });
    }
    next = { ...assemble(items), answers };
  }
  const keys = new Set(
    previous.data.items
      .filter((f) => f.flagged)
      .map((f) => taskKey(previous.source, f)),
  );
  if (!keys.size) return next;
  let result = next;
  for (const item of next.items)
    if (item.status === "Confirmed" && keys.has(taskKey(text, item)))
      result = challenge(result, item);
  return result;
}
