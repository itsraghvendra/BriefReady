// @vitest-environment jsdom
import React from "react";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { App } from "../src/main";

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
const enter = () => click("Continue as demo user");
const launch = () => {
  render(<App />);
};
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  window.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});
it("offers sample details and opens the editor in a single action", () => {
  launch();
  expect(screen.queryByLabelText("Client request")).toBeNull();
  expect(screen.getByDisplayValue("demo@briefready.example")).toBeTruthy();
  expect(screen.getByDisplayValue("BR2027")).toBeTruthy();
  enter();
  expect(document.activeElement).toBe(screen.getByLabelText("Client request"));
  expect(screen.queryByLabelText("Demo email")).toBeNull();
});
it("rejects incorrect demo details, recovers with one click and accepts form submit", () => {
  launch();
  fill("Demo code", "");
  enter();
  expect(screen.getByRole("alert")).toBeTruthy();
  fill("Demo email", "invalid");
  fill("Demo code", "BR2027");
  enter();
  expect(screen.queryByLabelText("Client request")).toBeNull();
  click("Restore demo details");
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.submit(screen.getByLabelText("Demo email").closest("form")!);
  expect(screen.getByLabelText("Client request")).toBeTruthy();
});
it("keeps a plan selected before login and drops it with saved profiles on logout", () => {
  window.history.replaceState(null, "", "/#plans");
  launch();
  click("Try Pro");
  click("Activate Pro demo");
  expect(screen.queryByLabelText("Client request")).toBeNull();
  enter();
  expect(screen.getByText("Pro demo")).toBeTruthy();
  fill("Client request", "Build a private website.");
  click("Generate brief");
  click("Export brief");
  fill("Studio or freelancer", "Example Studio");
  click("Save studio profile");
  click("Close");
  click("Sign out");
  click("Sign out and clear");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("Free · 5 left")).toBeTruthy();
  enter();
  expect(screen.getByDisplayValue("")).toBe(
    screen.getByLabelText("Client request"),
  );
  click("Plans and pricing");
  click("Try Pro");
  click("Activate Pro demo");
  fill("Client request", "Build a brochure.");
  click("Generate brief");
  click("Export brief");
  expect(screen.queryByText("Use Example Studio")).toBeNull();
});
it("cancels sign-out without losing work and clears the draft and usage on confirmation", () => {
  launch();
  enter();
  fill("Client request", "Build a new website.");
  click("Generate brief");
  fill("Draft brief", "Do not carry this to another session.");
  click("Sign out");
  click("Stay signed in");
  expect(
    screen.getByDisplayValue("Do not carry this to another session."),
  ).toBeTruthy();
  expect(screen.getByText("Free · 4 left")).toBeTruthy();
  click("Sign out");
  click("Sign out and clear");
  expect(screen.queryByLabelText("Draft brief")).toBeNull();
  enter();
  expect(
    (screen.getByLabelText("Client request") as HTMLTextAreaElement).value,
  ).toBe("");
  expect(screen.getByText("Free · 5 left")).toBeTruthy();
});
