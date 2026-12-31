# BriefReady
NullAssumption · Solo hackathon entry · Round 2

Turn one English client request into a brief, a checklist and a short reply.

**[Open BriefReady on Vercel](https://brief-ready-7sn5.vercel.app/)** · [GitHub repository](https://github.com/itsraghvendra/BriefReady) · [Plans and pricing](https://brief-ready-7sn5.vercel.app/#plans)

## Demo login
Select **Continue as demo user** to open the editor. The sample email `demo@briefready.example` and the public code `BR2027` are prefilled. Choose **Restore demo details** if either value has changed. Only use the supplied example values. No registration is needed.

This is a browser-only walkthrough. The sample values are visible to everyone. They do not authenticate a real identity or secure private data. The form checks them locally without a network request. Pricing and help are available before sign-in. Choosing a demo plan before signing in carries it into the editor.

Choose **Sign out** and confirm **Sign out and clear** to discard the request, drafts, revision history, studio profiles and plan usage. Refreshing also starts a new demo. Copied text and downloaded files remain on the device.

## Run locally

Use Node.js 24 with npm. No accounts, API keys, environment variables, database or remote model are required.

```sh
git clone https://github.com/itsraghvendra/BriefReady.git
cd BriefReady
npm ci
npm start
```

Open the local URL printed by Vite. If you downloaded the ZIP from GitHub, extract it and run `npm ci` and `npm start` in the folder containing `package.json`.

## Test and preview the production build

Stop the development server with Ctrl+C, then run these commands in the project folder.

```sh
npm test
npm run build
npm run preview
```

The preview runs locally. Vercel hosts the [live application](https://brief-ready-7sn5.vercel.app/) using the static files that `npm run build` writes to `dist/`. The production footer links to the [GitHub repository](https://github.com/itsraghvendra/BriefReady).

## Subscription demo
[Open Plans and pricing](https://brief-ready-7sn5.vercel.app/#plans) or select Plans in the header. This is a local simulation. A tab represents one billing period. Refreshing clears the plan, usage, saved studio profiles and drafts. Nothing is billed, persisted, shared or renewed.

- Free includes five valid new briefs. Corrections, follow-ups, restores, copies and exports do not consume credits. Start over clears the brief while retaining usage. Try adding an extra brief for ₹29 after the allowance is used.
- Pro (₹299 monthly or ₹2,990 annually) unlocks unlimited new briefs, tab-local studio profiles and PDF colour themes under Export brief. Save a profile, reopen Export brief and select Use to apply it.
- Agency (₹999 monthly or ₹9,990 annually) adds Team handoff. Enter a reviewer and internal notes, check the review items and copy a handoff. Internal details stay out of the client PDF. Copy the note before leaving Agency or replacing the source. This is a manual workflow, without accounts or real-time collaboration.
- Compare the two billing cycles, then choose a plan and review the zero-charge confirmation. Use Switch to Free to downgrade. The previous Free allowance remains. The demo keeps all core project review tools available on every tier.
- Expand Explore the revenue model. The monthly example uses 500 Pro and 50 Agency accounts generating ₹1,99,450 in recurring fees. ₹65,000 in illustrative monthly costs leaves ₹1,34,450 before taxes and founder compensation. One-off extras affect the surplus only. The annual scenario divides discounted annual fees by 12. These are hypothetical figures.

src/Plans.tsx contains pricing, session state, the scenario calculator and tier controls. The public demo does not enforce paid rights. Commercial launch would require an account service, a payment provider, server-side entitlement checks and billing reconciliation.

## Try the central workflow
Sign in with the prefilled demo details first.

1. Leave the input blank and select Generate brief to see a recovery message.
2. Choose Try an example, then Mixed requirements. Generate the brief.
3. Select the contact form quote to check its source. The three pages and contact form are tasks. Checkout is excluded. The blog is unresolved. The client supplies photos by 3 May 2027. The launch date stays open.
4. Edit a checklist item. It carries a proposed edit label when copied. Edit and reorder Questions. Copy the questions, then the brief independently.
5. Use Edit request to append a reply or correct a statement. Confirm regeneration only after copying edits. Start over and repeat with the short example.

## Review a change
Try Conflicting deadlines. Select Show conflicts and compare the two dates and the checkout instructions. Open Questions to see both decisions prioritised. Flag an unsupported finding and preview its removal from confirmed work. Restore previous to undo. Use Add client reply to append an exact answer and preview changes before applying. Corrections that contradict earlier statements still need human review. Edit the request to remove superseded statements once verified.

## Feature inventory
- Single request editor, counter, validation, five examples, help, light and dark themes, keyboard shortcut (Ctrl or Cmd + Enter) and a responsive layout.
- Confirmed, Unclear and Missing groups. Selectable evidence highlights and exact source quotes. Rules cover common deliverables, page counts and lists, features, content owners, schedules, exclusions, budget, style, sign-off and platform constraints.
- Editable brief with unresolved fields marked To be confirmed. Independent checklist with completion, source lookup, proposal labels and reset. Up to five prioritised questions with editing, reordering, removal and reset.
- Separate copy actions with manual fallback. Source replacement and start-over warnings. Live counts, findings search, status filters, conflict warning, question prioritisation and a mobile shortcut to outputs.
- Add client reply, preview added and removed findings, flag questionable facts, restore up to five prior snapshots and track checklist progress.
- Prepare an editable client message from the prioritised questions. No sending integration. Export the current draft, checklist and questions with an optional project title via text download, Copy all or the browser print dialog (choose Save as PDF where supported). Exports can contain client details. Check them before sharing.

## Review tools and judge walkthrough
1. Generate **Short request**. The meter is 14% (one of seven fields). The numerator counts distinct detected fields with every finding confirmed. The denominator includes every detected field, even a missing decision. It measures coverage only. A high score cannot guarantee that a project is ready.
2. Open **Decisions**, select Deadline, paste the fictional client answer “12 March 2027” without the quotation marks, attest that it resolves the field, then preview and continue. The answer is appended with an exact source offset. The score is now 29% (two of seven). The deadline question goes away. Opt into a checklist item only when the answer actually requests work. Use Restore previous to undo. Editing earlier source text can invalidate verified answers. Check the preview before regenerating.
3. Open **Scope changes**. The first review is the comparison baseline until you explicitly replace it. Paste “Add checkout.” Review and copy the proposed reply. Changes do not alter the draft or assume a fee. Compare removals, changed quantities and dates the same way. An unrecognised clause may require manual review.
4. Add “5 pages in React by March 2027 for ₹30,000” to the draft. The changed-line check flags quantity, technology, timing and price. Even harmless rewording can trigger a warning. The coverage score always refers to findings. Review the edits again on export.
5. Try “Build an online store with checkout. We will supply photos by 18 March 2027. Launch by 12 March 2027.” **Risks** explains the dependency between content delivery and launch and flags payment setup, approval and revision limits. Context questions cover stores, restaurants, healthcare, education, portfolios and mobile apps. Keywords can misclassify a project. Prompts never add scope.
6. **Definition of done** suggests checks for confirmed tasks. Only tick checks already approved by the client. This is a manual record, with no independent identity verification. Approved checks are a separate export section and never raise readiness.
7. Test **Mask details** with dummy email addresses, phone numbers, card numbers or labelled credentials. Redaction replaces matched spans in the input before review. The detector can miss or overmatch data. Review original text and exports yourself. Prior snapshots can still hold earlier unmasked text until reset.
8. Choose **Export brief**, enter the project title, studio and client name, then download the branded PDF. It includes the current draft, edits to verify, checklist, approved checks, questions, evidence, unresolved fields and risk notes. PDF masking defaults on for detected sensitive content. Copy, print and text export use the current unmasked draft. PDF text support is limited to the bundled font. Check non-English text and use browser print if needed.

## Architecture and trade-offs
src/main.tsx holds transient React state and renders plain text. src/review.ts is a pure TypeScript module. It separates clauses while preserving character offsets, recognises uncertainty and negation, matches bounded vocabulary, checks selected conflicts and compares the result against project fields. An item carries a status, field, value, question, task flag, quote and start position. Missing items have no quote. The same set drives the initial outputs. Questions prioritise scope and dates. Editing one output does not silently change another. src/revisions.ts computes differences, reconciles task state using the source clause and builds a plain text handoff. src/profiles.ts adds contextual questions. src/insights.ts derives coverage, risks, suggested checks, comparisons and redaction. src/ReviewTools.tsx renders these controls. src/report.ts loads jsPDF and DM Sans on demand for local PDF generation. src/styles.css handles responsive layouts and print styling. Vite bundles React, Inter and Lucide locally.

The app sends no pasted text to an API and keeps the last five review snapshots in tab memory only. Hosting can log page requests. Redact sensitive data before use. The device clipboard is separate from the page. Refresh clears work. No client communication is sent automatically.

## What changed from the plan
The organiser made Round 2 the final round, so implementation, validation and handoff share the 48-hour window. The final release follows the original hosting plan. Vercel serves the live app and GitHub hosts the source code.

Users can now preview changes before applying them. Unchanged tasks keep their edits and completion if the same supporting sentence survives. Manual flags persist on matching evidence. Changed brief or question sets regenerate as a whole. Restore previous recovers the earlier review. It labels the edited brief as a whole and flags checklist changes individually. The new review tools extend the original paste, clarify and export flow. No external AI model runs in the product. Billing, persistent accounts and shared workspaces remain outside this release.

## Evidence and limits
Run npm test to reproduce 105 automated checks. There are 78 logic and document checks including 20 fictional scope fixtures and a multipage PDF test, plus 27 React Testing Library checks in jsdom. The latter simulate clipboard access and browser dialogs. Earlier manual Chrome preview checks included blank input, an example, generated evidence, copy feedback, reordering, a proposed edit, reset and the short request. Additional checks covered conflict prioritisation, the text download, generated client message and simulated widths of 320 and 390 CSS pixels. No physical phone test or saved print output is claimed. No live freelancer pilot or measured time saving is claimed.

Focus is English web requests. The app accepts up to 8,000 characters, with guardrails on repetition, word count and fragmentation. It may miss custom terminology, context across sentences, quantities or unusual dates. A quote documents what triggered a rule, not proof that the interpretation is right. Conflicting replies may stay unresolved. Review all findings manually. This version has no persistent history or multi-user collaboration.

## Next three steps
1. Run a five-freelancer pilot using matched requests with and without the tool. Measure median reply time and missed decisions separately.
2. Turn the most frequent errors into regression tests and add a per-field merge so individual manual edits can survive unrelated changes within the draft.
3. Evaluate a separate Hindi and Hinglish ruleset on consented, redacted messages before exposing a language option.

## Attribution
The event supplied the problem and short example. The Round 1 plan informed this build. OpenAI ChatGPT/Codex generated substantial application code, styling, tests, documentation and release automation, performed QA and assisted deployment. Git records the automated author. No prior application template was imported. The project uses React, TypeScript, Vite, Vitest, Testing Library, jsdom, Prettier, Inter, Lucide, jsPDF and DM Sans. See package-lock.json and public/THIRD-PARTY.txt for dependencies and shipped notices.
