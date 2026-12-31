import { expect, it } from "vitest";
import { review, examples } from "../src/review";
import {
  challenge,
  changes,
  documentText,
  initial,
  message,
  preserveFlags,
  reconcile,
} from "../src/revisions";
const source = "Build a website quickly.";
const r = review(source);
const start = () => initial(source, r);
it("detects both conflicts and prioritises them", () => {
  const result = review(examples[4][1]);
  expect(result.items.filter((f) => f.conflict)).toHaveLength(4);
  expect(result.questions[0]).toContain("12 March");
  expect(result.questions[1]).toContain("checkout");
  expect(result.tasks.map((t) => t.quote)).toEqual(["website", "booking form"]);
});
it("does not create a fake conjunction requirement", () =>
  expect(
    review("Build a website and maybe a blog.").items.map((i) => i.quote),
  ).not.toContain("and"));
it("distinguishes photo urgency from a delivery commitment", () =>
  expect(
    review("We will send images tomorrow.").items.find(
      (i) => i.field === "Deadline",
    )?.status,
  ).toBe("Missing"));
it("recognises ordinal dates", () =>
  expect(review("Launch by 3rd May 2027.").brief).toContain("3rd May 2027"));
it("separates a date from vague design language", () =>
  expect(review("Build a modern website by 3 May 2027.").brief).toContain(
    "Deadline: 3 May 2027",
  ));
it("removes an earlier urgency question after receiving a dated reply", () =>
  expect(
    review(source + " Launch by 20 May 2027.").questions.join(),
  ).not.toContain("target delivery"));
it("does not resolve conflicting dates automatically", () =>
  expect(review("Launch by 3 May 2027. Launch by 5 May 2027.").brief).toContain(
    "Deadline: To be confirmed",
  ));
it("tracks the quote removed and the one added", () => {
  const delta = changes(r, review("Build a logo."));
  expect(delta.added.join()).toContain("logo");
  expect(delta.removed.join()).toContain("website");
});
it("keeps unchanged task edits when the deadline changes", () => {
  const old = start();
  old.steps[0].value = "Proposed storefront";
  old.steps[0].done = true;
  const text = source + " Launch by 3 May 2027.";
  const result = reconcile(old, text, review(text));
  expect(result.steps[0]).toMatchObject({
    done: true,
    value: "Proposed storefront",
  });
  expect(result.brief).toContain("3 May");
});
it("drops stale completion on changed source", () => {
  const old = start();
  old.steps[0].done = true;
  const text = "Build a website with a form.";
  expect(reconcile(old, text, review(text)).steps[0].done).toBe(false);
});
it("keeps flags during a follow-up", () => {
  const old = initial(source, challenge(r, r.items[0]));
  const text = source + " Launch by 3 May 2027.";
  expect(preserveFlags(old, text, review(text)).tasks).toHaveLength(0);
});
it("does not imply all work is confirmed in an edited handoff", () =>
  expect(documentText("Title", "Custom brief", true, "", "")).toContain(
    "Edited draft",
  ));
it("protects against empty message creation", () =>
  expect(message("")).toBe(""));
