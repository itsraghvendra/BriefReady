import { expect, it } from "vitest";
import { review, validate, examples } from "../src/review";
const cases: [string, string[]][] = [
  ["Build a modern website quickly.", ["website"]],
  ["Build a logo for my shop.", ["logo"]],
  [
    "Make a mobile app with login and search.",
    ["mobile app", "login", "search"],
  ],
  ["Build a website without checkout.", ["website"]],
  [
    "Design a landing page with a contact form.",
    ["landing page", "contact form"],
  ],
  ["No checkout. Maybe add a blog.", []],
  ["Create a dashboard. We will provide images by 4 May 2027.", ["dashboard"]],
  ["Include checkout. No checkout.", []],
  ["We need a three-page website.", ["website", "three-page"]],
  ["Build a site. Add a gallery and a blog.", ["site", "gallery", "blog"]],
  ["Our existing website has login.", []],
  ["Can you include payments?", []],
  ["Add a blog. Add a blog.", ["blog"]],
  ["Build a portal with authentication.", ["portal", "authentication"]],
  [
    "Build three pages with a contact form. No checkout. Maybe add a blog. We will supply photos by 3 May 2027.",
    ["three pages", "contact form"],
  ],
  ["Launch ASAP.", []],
  ["Need a poster. Budget is ₹8,000.", ["poster"]],
  [
    "Build a five-page site, no checkout, but add a blog.",
    ["site", "five-page", "blog"],
  ],
  ["Maybe build an online store or a website.", []],
  ["Build an API. No login.", ["API"]],
];
it.each(cases)("checks scope for %s", (s, expected) => {
  const result = review(s);
  expect(result.tasks.map((i) => i.quote)).toEqual(expected);
  expect(result.tasks.every((i) => i.status === "Confirmed")).toBe(true);
  expect(result.questions.length).toBeLessThanOrEqual(5);
  for (const i of result.items)
    expect(
      i.status === "Missing"
        ? i.quote
        : s.slice(i.start, i.start + i.quote.length),
    ).toBe(i.quote);
  expect(review(s)).toEqual(result);
});
it.each(["", "   ", "??", "123 456", "x".repeat(8001), "hello ".repeat(1300)])(
  "rejects invalid input %#",
  (s) => expect(validate(s)).toBeTruthy(),
);
it("keeps asset dates separate", () =>
  expect(review(examples[3][1]).brief).toContain("Deadline: To be confirmed"));
it("finds five distinct questions for the original prompt", () =>
  expect(new Set(review(examples[1][1]).questions).size).toBe(5));
it("checks page count conflicts", () =>
  expect(review("Build three pages. Build five pages.").tasks).toEqual([]));
it("keeps conflicts open", () =>
  expect(review("Launch by 5 May 2027. Launch by 1 May 2027.").brief).toContain(
    "Deadline: To be confirmed",
  ));
it("recognises dated store launch", () =>
  expect(review(examples[2][1]).brief).toContain(
    "Deadline: Launch by 12 March 2027",
  ));
it.each([
  "Launch by 2027-02-30",
  "Deadline 03/04/27",
  "Launch on Friday",
  "No deadline yet",
])("flags %s", (s) =>
  expect(review(s).brief).toContain("Deadline: To be confirmed"),
);
it("keeps source alignment after punctuation", () => {
  const s = "💬  Build a website, maybe a blog.\nWe will provide photos.";
  for (const f of review(s).items.filter((i) => i.quote))
    expect(s.slice(f.start, f.start + f.quote.length)).toBe(f.quote);
});
it("does not mix style with confirmed work", () =>
  expect(review(examples[0][1]).brief).not.toMatch(/modern|ASAP|Maybe/));
it("checks clear exclusions", () =>
  expect(review("No checkout.").brief).toContain("Exclusion: No checkout"));
it("keeps unknown intent available for review", () =>
  expect(review("unusual unsupported words").items[0].status).toBe("Unclear"));
it("recognises several deliverables", () =>
  expect(
    review("We need a logo, website and mobile app.").tasks.map((t) => t.quote),
  ).toEqual(["logo", "website", "mobile app"]));
it("recognises a page list and count together", () =>
  expect(review("4 pages: Home, About, Services and Contact.").brief).toContain(
    "Pages: 4 pages",
  ));
it("avoids promoting a target site to a new task", () =>
  expect(
    review("Add a contact form to our website.").tasks.map((t) => t.quote),
  ).toEqual(["contact form"]));
it("flags budget without amount", () =>
  expect(review("Build three pages. Budget pending.").brief).toContain(
    "Budget: To be confirmed",
  ));
