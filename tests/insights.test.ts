import { expect, it } from "vitest";
import { review } from "../src/review";
import { initial, preserveFlags } from "../src/revisions";
import {
  risks,
  compare,
  assumptions,
  criteria,
  mask,
  readiness,
  answerError,
  record,
} from "../src/insights";
import { clientPDF } from "../src/report";
const source = "Build a modern website quickly.";
const original = review(source);
it("counts each detected field once", () => {
  expect(readiness(original)).toMatchObject({ count: 1, total: 7, score: 14 });
  expect(
    readiness(review("Build a website with a blog and a contact form.")).count,
  ).toBe(2);
});
it("keeps answers and quote offsets through appends", () => {
  const a = record(source, original, "Deadline", "12 March 2027", false);
  const b = record(a.text, a.result, "Features", "Contact form", true);
  const text = b.text + "\nWe will supply all photos.";
  const next = preserveFlags(initial(b.text, b.result), text, review(text));
  for (const f of next.items.filter((f) => f.verified))
    expect(text.slice(f.start, f.start + f.quote.length)).toBe(f.quote);
  expect(next.items.filter((f) => f.verified)).toHaveLength(2);
  expect(next.tasks.map((f) => f.value)).toContain("Include Contact form");
  expect(next.questions.join(" ")).not.toMatch(/target delivery date/);
  expect(readiness(a.result).score).toBe(29);
  expect(readiness(b.result).score).toBe(43);
});
it("never turns an exclusion into a task", () => {
  const a = record(source, original, "Features", "No checkout", true);
  expect(a.result.tasks).toEqual(original.tasks);
});
it("blocks tentative replies", () => {
  for (const v of ["Maybe later", "ASAP", "Quickly", "TBD", "   ", "Friday?"])
    expect(answerError(v)).toBeTruthy();
});
it("reopens a decision on a later conflicting deadline", () => {
  const a = record(source, original, "Deadline", "12 March 2027", false);
  const text = a.text + "\nLaunch by 14 March 2027.";
  const next = preserveFlags(initial(a.text, a.result), text, review(text));
  expect(next.items.filter((f) => f.conflict)).toHaveLength(2);
});
it("masks common identifiers and keeps ordinary dates", () => {
  const result = mask(
    "joe@example.org +91 9876543210 password: secret123. Launch 2027-05-15.",
  );
  expect(result.text).toContain("2027-05-15");
  expect(result.text).not.toMatch(/example|9876543210|secret123/);
  expect(result.found.length).toBe(3);
  expect(mask("4111 1111 1111 1111").found).toContain("card");
});
it("spots a late content delivery and missing approval", () => {
  const r = review(
    "Build a website. We will supply photos by 18 March 2027. Launch by 12 March 2027.",
  );
  expect(risks(r).join(" ")).toMatch(/after launch/);
  expect(risks(r).join(" ")).toMatch(/Sign-off/);
});
it("flags checkout dependencies without inventing a provider", () => {
  const r = review("Build an online store with checkout.");
  expect(risks(r).join(" ")).toContain("Payment provider");
  expect(r.tasks.join(" ")).not.toMatch(/stripe/i);
  expect(risks(review("Include checkout and Stripe.")).join(" ")).not.toContain(
    "Payment provider",
  );
});
it("recognises explicit revision limits", () => {
  expect(
    risks(review("Build a website. Two revisions.")).join(" "),
  ).not.toContain("Revision limit");
  expect(
    risks(review("Build a website. Maybe two revisions.")).join(" "),
  ).toContain("Revision limit");
});
it.each([
  ["online store", "Order fulfilment"],
  ["restaurant", "Dining"],
  ["hospital", "Patient data"],
  ["school", "Enrolment"],
  ["portfolio", "Work samples"],
  ["mobile app", "App release"],
])("asks a relevant question for a %s", (term, k) => {
  expect(
    review("Build a " + term + " website.").items.find((i) => i.field === k),
  ).toMatchObject({ status: "Missing", quote: "", task: false });
});
it("does not ask about fulfilment on the basis of excluded checkout", () => {
  expect(review("Build a website. No checkout.").brief).not.toContain(
    "Order fulfilment",
  );
});
it("compares additions and removals without mutating the baseline", () => {
  const r = review("Build a website with a blog.");
  const d = compare(r, "Add checkout and remove the blog.");
  expect(d.lines.join(" ")).toMatch(/addition.*checkout.*removal/i);
  expect(d.message).not.toMatch(/₹|\$/);
  expect(r.brief).not.toContain("checkout");
  expect(compare(r, "Add a blog.").message).toBe("");
});
it("shows changed quantities next to their earlier values", () => {
  const r = review("Build three pages.");
  expect(compare(r, "Build five pages.").lines.join(" ")).toContain(
    "three pages → five pages",
  );
});
it("labels arbitrary changed lines as proposals including checklist changes", () => {
  const s = initial(source, original);
  expect(assumptions(s.brief, original, s.steps)).toHaveLength(0);
  s.steps[0].value = "Build in React";
  expect(
    assumptions(
      s.brief + "\n5 pages by June 2027 for ₹3000",
      original,
      s.steps,
    ).join(" "),
  ).toMatch(/price, quantity, timing.*technology/);
});
it("keeps suggested checks out of scope", () => {
  const r = review("Include a contact form.");
  expect(criteria(r)[0].check).toMatch(/valid submission/);
  expect(r.brief).not.toMatch(/submission/);
});
it("renders a multi-page PDF with a local embedded font", () => {
  const doc = clientPDF({
    title: "My site",
    client: "Client",
    studio: "Studio",
    score: "40%",
    sections: [["Draft brief", "₹30,000 and other terms\n".repeat(80)]],
  });
  expect(doc.getNumberOfPages()).toBeGreaterThan(1);
  expect(doc.output().slice(0, 4)).toBe("%PDF");
});
