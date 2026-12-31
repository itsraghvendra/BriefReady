// @vitest-environment jsdom
import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { App } from "../src/main";
const copy = vi.fn();
const get = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(get(name));
const field = (name: string) =>
  screen.getByRole("textbox", { name }) as HTMLTextAreaElement;
const fill = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const run = (s = "Build a website quickly.") => {
  fill("Client request", s);
  click("Generate brief");
};
beforeEach(() => {
  copy.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: copy },
    configurable: true,
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLElement.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  render(<App />);
  click("Continue as demo user");
});
afterEach(cleanup);
it("recovers after bad input and starts over twice", () => {
  for (let i = 0; i < 2; i++) {
    run("!!!!");
    expect(screen.getByRole("alert")).toBeTruthy();
    run();
    expect(field("Draft brief").value).toContain("website");
    click("Start over");
    click("Continue");
    expect(field("Client request").value).toEqual("");
  }
});
it("labels a user edit and supports undo", async () => {
  run();
  fill("Draft brief", "Extra pages");
  click("Copy brief");
  expect(copy).toHaveBeenCalledWith(
    "Edited draft — verify with client\nExtra pages",
  );
  await screen.findByText("Copied");
  click("Undo edits");
  expect(field("Draft brief").value).not.toContain("Extra");
});
it("checks completion, flags proposals and locates the original", async () => {
  run();
  click("Checklist");
  click("Show source");
  expect(document.querySelector("mark")?.textContent).toBe("website");
  fireEvent.click(screen.getByRole("checkbox"));
  click("Copy checklist");
  expect(copy).toHaveBeenCalledWith("[x] Deliver website");
  await screen.findByText("Copied");
  fill("Task 1", "Add a blog");
  click("Copy checklist");
  expect(copy).toHaveBeenCalledWith("[ ] [Proposed edit] Add a blog");
  await screen.findByText("Copied");
});
it("reorders, edits, removes and copies questions", async () => {
  run();
  click("Questions");
  fill("Question 1", "Which screens?");
  fireEvent.click(screen.getAllByRole("button", { name: "Move down" })[0]);
  expect(field("Question 2").value).toBe("Which screens?");
  fireEvent.click(
    screen.getAllByRole("button", { name: "Remove question" })[0],
  );
  click("Copy questions");
  expect(copy.mock.calls[0][0]).toMatch(/^1. Which screens\?/);
  await screen.findByText("Copied");
});
it("offers manual copy when blocked", async () => {
  copy.mockRejectedValue(new Error("denied"));
  run();
  click("Copy brief");
  expect(
    ((await screen.findByLabelText("Text to copy")) as HTMLTextAreaElement)
      .value,
  ).toContain("website");
});
it("handles no tasks and recovers on a new client answer", () => {
  run("Maybe a blog.");
  click("Checklist");
  expect(get("Copy checklist").hasAttribute("disabled")).toBe(true);
  click("Edit request");
  fill("Client request", "Build a website.");
  click("Review changes");
  click("Continue");
  expect(field("Draft brief").value).toContain("website");
});
it("keeps edits when cancelling a source change", () => {
  run();
  fill("Draft brief", "Hold this thought");
  click("Edit request");
  click("Cancel");
  expect(field("Draft brief").value).toBe("Hold this thought");
});
it("renders markup as plain text", () => {
  run("Build a website. <img src=x onerror=alert(1)>");
  expect(document.querySelector("img")).toBeNull();
});
it("disables blank brief and empty question copies", () => {
  run();
  fill("Draft brief", "  ");
  expect(get("Copy brief").hasAttribute("disabled")).toBe(true);
  click("Questions");
  for (const el of screen
    .getAllByRole("button", { name: "Remove question" })
    .reverse())
    fireEvent.click(el);
  expect(get("Copy questions").hasAttribute("disabled")).toBe(true);
  click("Reset list");
  expect(field("Question 1").value).toBeTruthy();
});
it("previews a reply and restores the earlier edited draft", () => {
  run();
  fill("Draft brief", "Save my wording");
  click("Add client reply");
  fill("Client reply", "Launch by 22 May 2027.");
  click("Preview changes");
  expect(screen.getByText(/Added \(/)).toBeTruthy();
  click("Continue");
  expect(field("Draft brief").value).toContain("22 May 2027");
  click("Restore previous");
  click("Continue");
  expect(field("Draft brief").value).toBe("Save my wording");
});
it("allows a human to remove a suspected false positive", () => {
  run();
  click("Flag Deliverable for clarification");
  click("Continue");
  click("Checklist");
  expect(get("Copy checklist").hasAttribute("disabled")).toBe(true);
});
it("composes an editable message without sending it", () => {
  run();
  click("Questions");
  click("Prepare client message");
  expect(field("Client message text").value).toContain("Which pages");
});
it("exports the edited brief without attaching the original", () => {
  run("Build a website. PRIVATE NOTE.");
  fill("Draft brief", "My draft");
  click("Export brief");
  expect(document.querySelector(".preview")?.textContent).toContain("My draft");
  expect(document.querySelector(".preview")?.textContent).not.toContain(
    "Original request",
  );
});
it("filters findings and clears a failed search", () => {
  run();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "unmatchedxyz" },
  });
  expect(screen.getByText(/No matching/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^All / }));
  expect(screen.getByText("“website”")).toBeTruthy();
});
it("masks a private request before review", () => {
  fill("Client request", "Build a website. Contact joe@example.org.");
  click("Mask details");
  expect(field("Client request").value).not.toContain("joe@example.org");
});
it("records a field answer only after review and restores it", () => {
  run("Build a modern website quickly.");
  fireEvent.click(screen.getByRole("button", { name: /Decisions/ }));
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "Deadline" },
  });
  fill("Client’s exact answer", "12 March 2027");
  expect(get("Preview decision").hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("checkbox"));
  click("Preview decision");
  click("Continue");
  expect(field("Draft brief").value).toContain("12 March 2027");
  expect(screen.getByText("29%")).toBeTruthy();
  click("Restore previous");
  click("Continue");
  expect(field("Draft brief").value).not.toContain("12 March 2027");
});
it("keeps proposed checks separate from the draft, then exports approved ones", () => {
  run("Include a contact form.");
  fireEvent.click(screen.getByRole("button", { name: /Definition of done/ }));
  fireEvent.click(screen.getByRole("checkbox"));
  expect(field("Draft brief").value).not.toContain("valid submission");
  click("Export brief");
  expect(document.querySelector(".preview")?.textContent).toContain(
    "valid submission",
  );
  expect(get("Download client PDF")).toBeTruthy();
});
it("copies a proposed change without rewriting the original brief", () => {
  run("Build a website with a blog.");
  click("Scope changes");
  fill("Later client message", "Remove the blog.");
  click("Copy scope reply");
  expect(copy.mock.calls[0][0]).toContain("Possible removal");
  expect(field("Draft brief").value).toContain("blog");
});
import { price, projection } from "../src/Plans";
it("separates recurring revenue, extra briefs, costs and annual discounts", () => {
  expect(projection(500, 50, 0, 65000, "Monthly")).toEqual({
    recurring: 199450,
    extra: 0,
    surplus: 134450,
  });
  expect(price("Pro", "Annual")).toBe(2990);
  expect(price("Agency", "Annual")).toBe(9990);
  expect(projection(12, 0, 1, 4000, "Annual")).toEqual({
    recurring: 2990,
    extra: 29,
    surplus: -981,
  });
});
it("rejects invalid projection amounts and recalculates after correction", () => {
  click("Plans and pricing");
  fireEvent.click(screen.getByText("Explore the revenue model"));
  expect(screen.getByText("₹1,99,450")).toBeTruthy();
  fill("Pro accounts", "-2");
  expect(screen.getByRole("alert")).toBeTruthy();
  fill("Pro accounts", "0");
  expect(screen.getByText("₹49,950")).toBeTruthy();
});
it("makes an upgrade reversible and preserves edits on downgrade", () => {
  run();
  fill("Draft brief", "Keep this note");
  click("Plans and pricing");
  click("Try Pro");
  click("Compare plans");
  fireEvent.click(screen.getByRole("button", { name: /Annual/ }));
  click("Try Pro");
  expect(screen.getByText(/₹2,990/)).toBeTruthy();
  click("Activate Pro demo");
  click("Plans and pricing");
  expect(screen.getByText(/Annual · Unlimited/)).toBeTruthy();
  click("Switch to Free");
  click("Confirm Free plan");
  expect(field("Draft brief").value).toBe("Keep this note");
  expect(screen.getByText("Free · 4 left")).toBeTruthy();
});
it("blocks only new briefs after five and offers one extra without losing the input", () => {
  run("!!!");
  for (let i = 0; i < 5; i++) {
    run();
    click("Start over");
    click("Continue");
  }
  run("Build a restaurant website.");
  expect(screen.getByText(/used your Free allowance/)).toBeTruthy();
  click("Add one for ₹29");
  click("Add demo brief");
  expect(field("Client request").value).toContain("restaurant");
  click("Generate brief");
  expect(field("Draft brief").value).toContain("website");
  expect(screen.getByText("Free · 0 left")).toBeTruthy();
}, 20000);
it("saves and removes a reusable Pro PDF theme", () => {
  click("Plans and pricing");
  click("Try Pro");
  click("Activate Pro demo");
  run();
  click("Export brief");
  fill("Studio or freelancer", "Studio Delta");
  click("Ocean");
  click("Save studio profile");
  click("Close");
  click("Export brief");
  click("Use Studio Delta");
  expect(field("Studio or freelancer").value).toBe("Studio Delta");
  expect(get("Ocean").getAttribute("aria-pressed")).toBe("true");
  click("Remove Studio Delta");
  expect(screen.queryByText("Use Studio Delta")).toBeNull();
});
it("separates internal agency notes from client content", () => {
  click("Plans and pricing");
  click("Try Agency");
  click("Activate Agency demo");
  run();
  fireEvent.click(screen.getByText("Team handoff"));
  fill("Reviewer", "Sam");
  fill("Internal notes", "Internal note only");
  fireEvent.click(screen.getByLabelText("Source quotes checked"));
  click("Copy handoff");
  expect(copy.mock.calls[0][0]).toContain("Internal note only");
  fill("Draft brief", "Updated wording");
  expect(screen.getByText(/0 of 3 checks/)).toBeTruthy();
  click("Export brief");
  expect(document.querySelector(".preview")?.textContent).not.toContain(
    "Internal note only",
  );
});
