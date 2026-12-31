import type { Finding } from "./review";
export const profiles = [
  [
    /\b(shopify|e-?commerce|online store|shopping cart|checkout)\b/i,
    "Order fulfilment",
    "How will orders be delivered, collected or fulfilled?",
  ],
  [
    /\b(restaurant|cafe|café|bakery|pizzeria)\b/i,
    "Dining",
    "Should guests see a menu, reserve a table or place an order?",
  ],
  [
    /\b(clinic|hospital|healthcare|dental|medical)\b/i,
    "Patient data",
    "Will the site collect patient information? If so, who may access it?",
  ],
  [
    /\b(school|college|university|education|learning|courses?)\b/i,
    "Enrolment",
    "How should students enquire or enrol, if at all?",
  ],
  [
    /\b(portfolio|photographer|artist)\b/i,
    "Work samples",
    "Which work samples are approved for public display?",
  ],
  [
    /\b(mobile app|android|ios|iphone)\b/i,
    "App release",
    "Which devices and store accounts should the release support?",
  ],
] as const;
export function supplemental(raw: string, items: Finding[]) {
  const confirmed = items
    .filter((f) => f.status === "Confirmed" && f.field !== "Exclusion")
    .map((f) => f.value)
    .join(" ");
  const missing = (field: string, question: string) =>
    items.push({
      field,
      question,
      status: "Missing",
      start: -1,
      value: "To be confirmed",
      quote: "",
      task: false,
    });
  for (const [test, field, q] of profiles)
    if (
      raw
        .split(/[.!?;\n]/)
        .some(
          (clause) =>
            test.test(clause) &&
            !/\b(no|not|skip|exclude|without|remove|omit)\b/i.test(clause),
        )
    )
      missing(field, q);
  if (
    /\b(payments?|checkout|gateway)\b/i.test(confirmed) &&
    !/(stripe|paypal|razorpay)/i.test(confirmed)
  )
    missing(
      "Payment setup",
      "Which payment provider, if any, should be used and who supplies access?",
    );
  const m = raw.match(
    /\b(?:\d+|one|two|three|four|five|six|no)\s+(?:rounds? of )?revisions?\b/i,
  );
  if (
    m &&
    !/maybe|possibly|\?|optional|might|\bor\b/i.test(
      raw.split(/[.!\n;]/).find((x) => x.includes(m[0])) || "",
    )
  ) {
    items.push({
      field: "Revisions",
      status: "Confirmed",
      value: m[0],
      quote: m[0],
      start: m.index!,
      task: false,
      question: "",
    });
    for (const i of items.slice())
      if (i.field === "Review" && i.quote === m[0])
        items.splice(items.indexOf(i), 1);
  }
}
