import { supplemental, profiles } from "./profiles";
export type Status = "Confirmed" | "Unclear" | "Missing";
export type Finding = {
  field: string;
  status: Status;
  quote: string;
  start: number;
  value: string;
  task: boolean;
  conflict?: boolean;
  flagged?: boolean;
  verified?: boolean;
  question: string;
};
export const examples = [
  [
    "Website redesign",
    "We need a modern five-page website for our bakery with a contact form and a photo gallery. We will provide the copy and photos by 3 May 2027. No online payments. Maybe add a blog. Launch ASAP.",
  ],
  ["Short request", "Build a modern website quickly."],
  [
    "Online store",
    "Build a Shopify store with a product catalogue and checkout. Budget is $3,000. Launch by 12 March 2027. We will supply product photos. Maybe include customer reviews.",
  ],
  [
    "Mixed requirements",
    "Build three pages with a contact form. No checkout. Maybe add a blog. We will supply photos by 3 May 2027.",
  ],
  [
    "Conflicting deadlines",
    "Build a responsive website with a booking form. Launch by 12 March 2027. Launch by 18 March 2027. No checkout. Include checkout. Budget is ₹35,000.",
  ],
];
const prompts: Record<string, string> = {
  "Page list": "Which pages or screens should be included?",

  Deliverable: "What should the finished project include?",
  Pages: "Which pages or screens are required, and how many?",
  Features: "What should users be able to do?",
  Deadline: "What is the target delivery date, and is it fixed?",
  Content: "Who will supply the content and assets, and when?",
  Style: "Which example best captures the look you want, and why?",
  Approval: "Who will approve the work, and what will they check?",
  Budget: "What budget range should the project stay within?",
};
const product =
  /\b(e-?commerce website|business cards?|brand kit|business website|portfolio website|social media graphics|event page|marketing site|web portal|product page|landing page|web\s?site|web\s?app(?:lication)?|mobile app(?:lication)?|android app|ios app|e-?commerce (?:site|store|platform)|online store|shopify store|site|store|app|application|dashboard|portal|logo|brochure|poster|flyer|pitch deck|presentation|video|banner|newsletter|platform|prototype|api|chatbot|report|campaign|portfolio|wireframe|brand identity|design system|illustration|article|social media posts?)\b/i;
const features =
  /\b((?:online )?appointments?|email notifications?|social sharing|product search|checkout flow|coupon codes?|discount codes?|contact page|multi-language support|google maps|user accounts?|export to (?:pdf|csv)|(?:csv|pdf) export|newsletter subscriptions?|real-time updates|google analytics|ticketing|file sharing|testimonials section|(?:online |restaurant )?menu|(?:online |table )?reservations?|appointment scheduling|contact us form|(?:admin |user )?dashboard|(?:contact|enquiry|inquiry|signup|sign-up|registration|booking|feedback|lead capture|order) forms?|forms?|(?:photo |image )?galler(?:y|ies)|(?:online |appointment |table )?booking(?: system)?|(?:user |social )?log[ -]?in|sign[ -]?up|authentication|registration|checkout|(?:online )?payments?(?: gateway| integration)?|shopping cart|cart|(?:product )?catalog(?:ue)?|product listings?|blog|(?:live )?chat|(?:customer )?reviews|search(?: bar)?|filters?|maps?|newsletter signup|analytics|admin (?:panel|dashboard)|dark mode|file uploads?|notifications|password reset|reservations?|wishlist|testimonials|faq|subscriptions?|comments|whatsapp(?: integration)?|stripe|paypal|razorpay|cms|seo|inventory management|user profiles?|order tracking)\b/gi;
const count =
  /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -](pages?|screens?)\b/i;
const vague =
  /\b(modern|simple|clean|beautiful|nice|user[- ]friendly|sleek|professional|elegant|intuitive|attractive|eye[- ]catching|minimal(?:ist)?|premium|cool|creative|quick(?:ly)?|urgent(?:ly)?|asap|soon|fast|affordable|cheap|easy|a few|some|basic|flexible|reasonable|etc|as soon as possible|next week|tomorrow|today|end of (?:the )?month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;
const dates =
  /\b(?:\d{4}-\d{2}-\d{2}|(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?\d{4}|within \d+ (?:business )?(?:days?|weeks?|months?))\b/i;
const negative =
  /\b(no|without|exclude|excluding|omit|avoid|never|skip|not|remove|except|don['’]t|doesn['’]t|won['’]t|can['’]t)\b/i;
const tentative =
  /\b(maybe|perhaps|possibly|optional|might|if possible|consider|could|may add|ideally|unsure|undecided|tbd|or|later|if needed|eventually|should we|would you|possibly|may require|future|might want|preferably|if time permits|would be nice)\b|\?/i;
const asset =
  /\b(content|copy|copywriting|text|photos?|images?|assets?|materials?|pictures?|branding|logo|graphics)\b/i;
const owner =
  /\b(provide|provides|providing|suppl\w+|send|sends|deliver|write|share|responsible|prepared by|owned by|handle|create|prepare|give)\b/i;
export function validate(raw: string) {
  const s = raw.trim();
  if (!s) return "Paste a project request or choose an example to start.";
  if (raw.length > 8000)
    return "Please shorten your request to 8,000 characters or fewer.";
  if (!/[a-z]{3}/i.test(s) || !/\s/.test(s) || /(.)\1{20}/.test(s))
    return "Enter a short English description, such as “Build a website”.";
  if (s.split(/[.!?;\n]/).length > 160 || s.split(/\s+/).length > 1200)
    return "Please review one shorter request at a time.";
  return "";
}
export function review(raw: string) {
  const items: Finding[] = [];
  // Replace only separators, without changing offsets into the original request.
  const segmented = raw
    .replace(
      /\s+(?=(?:and |but )?(?:maybe |perhaps |possibly |optional:|no checkout|no payments|no blog|we will |i will |the client will |budget(?: is|:)|deadline(?: is|:)))/gi,
      (m) => ";".repeat(m.length),
    )
    .replace(
      /\s+(?=(?:and |but )?(?:launch|deliver|go live|finish) by )/gi,
      (m) => ";".repeat(m.length),
    )
    .replace(
      /\b(?:and|but)\b(?=\s+(?:maybe |perhaps |possibly |optional:|no checkout|no payments|no blog|we will |i will |the client will |budget|deadline|launch by|go live by))/gi,
      (m) => ";".repeat(m.length),
    )
    .replace(
      /,\s*(?:and |but )?(?=maybe |perhaps |no |optional |we will |i will |i'll |launch |budget |deadline |add |include |build |the client |they will )/gi,
      (m) => ";".repeat(m.length),
    )
    .replace(
      /(?:,|\band\b|\bbut\b|\bwith(?:out)?\b)\s+(?=(?:no |maybe |optional |perhaps |we will |i will |the client will |launch |budget |deadline |do not |don['’]t |please |add |include |build ))/gi,
      (m) => ";".repeat(m.length),
    )

    .replace(/\s+(?=without\b)/gi, (m) => ";".repeat(m.length))
    .replace(/\b(?:and|but)\s+(?=without\b)/gi, (m) => ";".repeat(m.length))
    .replace(/(?<=\d)\.(?=\d)/g, "_");
  for (const match of segmented.matchAll(/[^;.!?\n]+[?]?/g)) {
    match[0] = raw.slice(match.index, match.index + match[0].length);
    const part = match[0]
      .trim()
      .replace(/^[-•]\s*/, "")
      .replace(/,\s*$/, "");
    if (!part || /^(and|but|with|plus|also|please|then|optional:)$/i.test(part))
      continue;
    const base = match.index + match[0].indexOf(part);
    const add = (
      field: string,
      quote = part,
      value = quote,
      task = false,
      question = "",
      offset = part.indexOf(quote),
    ) => {
      const start = base + offset;
      if (
        !items.some(
          (i) => i.start === start && i.field === field && i.value === value,
        )
      )
        items.push({
          field,
          quote,
          value,
          start,
          task,
          status: question ? "Unclear" : "Confirmed",
          question,
        });
    };
    const prior = items.length;
    const neg = negative.test(part),
      maybe = tentative.test(part);
    const p = part.match(product),
      n = part.match(count);
    const reference =
      /\b(existing|already (?:have|has|includes?)|like our|reference|example of|inspiration|our current|we have|competitor|used to|previous|currently|old site)\b/i.test(
        part,
      );
    const requested =
      /\b(build|create|make|need|want|design|redesign|develop|implement|add|must|include|require|looking for|please|features?|deliverables?|scope|should|set up|integrate)\b/i.test(
        part,
      );
    const contextual =
      /\b(not sure|nice[- ]to[- ]have|not decided|possibly|may be|might be|suggest|recommend|wondering|to be confirmed|tbc|undetermined|subject to|unspecified|unknown|depending on|can include|can add|is it possible|no longer|might|possibly|unless|if|can we|considering|someday|may want|may need|may include|could|maybe|thinking about|can you|nice to have|would like to discuss|such as|for example|potential|possible|optional|pending|undecided|depends on|might need|unsure)\b/i.test(
        part,
      );
    const assets =
      asset.test(part) &&
      owner.test(part) &&
      /\b(i|we|you|client|team|designer|developer|agency|they|us)\b/i.test(
        part,
      );
    const time =
      /\b(asap|urgent|quickly|soon|tomorrow)\b/i.test(part) ||
      dates.test(part) ||
      /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(part) ||
      /\b(deadline|due|launch|delivery|by \d|before|finish|ready by|go live|in \d+ days?)\b/i.test(
        part,
      );
    const money = /[$₹£€]|\b(budget|usd|inr|cost|price|rs\b)/i.test(part);
    const approval =
      /\b(approve[ds]?|sign[- ]?off|acceptance|complete when|done when|pass(?:es)?|approval)\b/i.test(
        part,
      );
    const vs = [...part.matchAll(vague)];
    const shortDate = part.match(
      /\b(?:by |on |due |before )?(?:\d{1,2}\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\s*\d{0,2}\b/i,
    );
    if (
      shortDate &&
      !dates.test(part) &&
      !assets &&
      !time &&
      /\d/.test(shortDate[0])
    )
      add("Deadline", shortDate[0], shortDate[0], false, prompts.Deadline);

    const specific =
      /\b(wordpress|wix|react|shopify|webflow|figma|responsive|mobile[- ]friendly|multilingual|bootstrap|html|pdf|png|svg|android|ios|revisions?|accessibility|wcag|language|hosting|bilingual)\b/i;
    if (time && !assets && !money && (maybe || contextual) && !p && !neg) {
      add("Deadline", part, "Undecided", false, prompts.Deadline);
    } else if (money && (maybe || contextual)) {
      add("Budget", part, "Undecided", false, prompts.Budget);
    } else if (
      /\b(no|not) (?:fixed )?(?:deadline|budget|content|date)\b/i.test(part)
    ) {
      const k = /budget/i.test(part)
        ? "Budget"
        : /content/i.test(part)
          ? "Content"
          : "Deadline";
      add(k, part, "Undecided", false, prompts[k]);
    } else if (maybe || neg || contextual || reference) {
      if (
        maybe ||
        contextual ||
        reference ||
        /[,].*\band\b/i.test(part) ||
        /\b(no|not)\s+(deadline|budget|content|sure|yet|decided|more|later|less)\b/i.test(
          part,
        ) ||
        (/\b(without|except|but|and no|not only)\b/i.test(part) && !!p) ||
        (neg &&
          !/^(no |exclude|skip|omit|avoid|without|do not|don['’]t|we don['’]t|please (?:don['’]t|do not))/i.test(
            part,
          ))
      ) {
        add(
          "Scope",
          part,
          "Check intent",
          false,
          "Could you clarify whether this is required: “" +
            part.slice(0, 110) +
            "”?",
        );
      } else add("Exclusion");
    } else {
      const unclear = vs.length > 0;
      const supplied =
        assets &&
        /\b(we|i|client|us|they)\b/i.test(part) &&
        !/\b(need|want|build|design|make)\b/i.test(part);
      if (assets)
        add(
          "Content",
          part,
          part,
          false,
          unclear || (/\b(?:by|on)\s+\d/.test(part) && !dates.test(part))
            ? prompts.Content
            : "",
        );
      const scope =
        requested ||
        (!time &&
          !money &&
          !approval &&
          !assets &&
          part.split(/\s+/).length <= 9 &&
          !/\b(have|likes?|sell|example|reference|old|saw|hate|owns?|already|see|view|visit|use my|other|their|look at|from|used|similar to)\b/i.test(
            part,
          ));
      if (
        /\b(due|by|before|deadline)\b/i.test(part) &&
        /\b(photos?|images?|content|copy|assets?)\b/i.test(part) &&
        !assets &&
        !requested
      ) {
        add("Content", part, part, false, prompts.Content);
      }
      if (scope && !supplied) {
        for (const term of part.matchAll(new RegExp(product, "gi"))) {
          const prefix = part.slice(0, term.index);
          if (
            /\b(?:on|to|in|of|for|using|like) (?:a |the |our |my )?$/i.test(
              prefix,
            ) &&
            !/looking for (?:a |an )?$/i.test(prefix)
          )
            continue;
          if (
            /\b(?:for|on|like) (?:our |the |my |an? )?(?:[a-z]+ ){1,2}$/i.test(
              prefix,
            )
          )
            continue;
          if (
            term.index !== p?.index &&
            !/(?:,|\band|\bplus|\bwith)\s*(?:a |an |the )?$/i.test(prefix)
          )
            continue;
          if (/dashboard/i.test(term[0]) && /admin |user $/i.test(prefix))
            continue;
          add("Deliverable", term[0], term[0], true, "", term.index);
        }
      }
      if (
        n &&
        scope &&
        !/\b(about|around|up to|roughly|between|at least|approximately)\s+(?=\d|one|two|three|four|five|six|seven|eight|nine|ten)|\d\s*[-–]\s*\d/i.test(
          part,
        )
      )
        add(
          "Pages",
          n[0],
          n[0]
            .replace("-", " ")
            .replace(/(?<!one |single )\b(page|screen)$/i, "$1s"),
          true,
        );
      if (
        scope &&
        /\b(pages?|screens?)\b/i.test(part) &&
        /\b(home|about us|services|contact us|pricing|portfolio)\b/i.test(part)
      ) {
        for (const term of part.matchAll(
          /\b(home|about us|about|services|contact us|contact(?! form)|pricing|portfolio|gallery|products)\b/gi,
        ))
          add("Page list", term[0], term[0], false, "", term.index);
      }
      if (!supplied && scope)
        for (const f of part.matchAll(features))
          if (
            !items
              .slice(prior)
              .some(
                (i) => i.start === base + f.index && i.field === "Deliverable",
              )
          )
            add("Features", f[0], f[0], true, "", f.index);
      if (money)
        add(
          "Budget",
          part,
          part,
          false,
          /(?:[$₹£€]\s*\d|\d[\d,.]*[kK]?\s*(?:usd|inr|dollars|rupees)|(?:budget|price|cost|rs)\s*(?:is|:|of|under)?\s*\d)/i.test(
            part,
          ) && !unclear
            ? ""
            : prompts.Budget,
        );
      if (
        time &&
        !assets &&
        !money &&
        !items.slice(prior).some((i) => i.field === "Content")
      ) {
        const date = part
          .match(dates)?.[0]
          ?.replace(/(\d+)(st|nd|rd|th)\b/i, "$1");
        const valid =
          date &&
          [...part.matchAll(new RegExp(dates, "gi"))].length === 1 &&
          (/within/i.test(date) ||
            (!isNaN(Date.parse(date)) &&
              /\d{1,2}\s+[a-z]+\s+\d{4}|[a-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}/i.test(
                date,
              ) &&
              (/^\d{4}-/.test(date)
                ? new Date(date).toISOString().startsWith(date)
                : new Date(date).getDate() ===
                  Number(date.match(/\d+/)?.[0]))));
        if (valid || !vs.length || date) {
          const token = part.match(dates)?.[0];
          const mixed =
            token &&
            (p || n || vs.length || items.slice(prior).some((i) => i.task));
          const evidence = mixed ? token : part;
          add(
            "Deadline",
            evidence,
            evidence,
            false,
            valid &&
              !/\b(around|about|roughly|tentative|possibly|approximately)\b/i.test(
                part,
              )
              ? ""
              : prompts.Deadline,
          );
        }
      }
      if (approval)
        add(
          "Approval",
          part,
          part,
          false,
          unclear || /\b(tbd|pending|needed|unknown)\b/i.test(part)
            ? prompts.Approval
            : "",
        );
      if (specific.test(part) && !assets && !time && !money) {
        for (const term of part.matchAll(new RegExp(specific, "gi")))
          add("Constraint", term[0], term[0], false, "", term.index);
      }
      if (
        !unclear &&
        /\b(colors?|colours?|palette|theme|typography|brand guidelines)\b/i.test(
          part,
        )
      )
        add("Style");
      for (const v of vs) {
        if (
          assets &&
          /quick|urgent|asap|soon|tomorrow|today|week|day|month|as soon/i.test(
            v[0],
          )
        )
          continue;
        const field =
          /quick|urgent|asap|soon|tomorrow|today|week|day|month|as soon/i.test(
            v[0],
          )
            ? "Deadline"
            : /few|some|basic|etc|easy|fast|reasonable|flexible/i.test(v[0])
              ? "Scope"
              : /cheap|affordable/i.test(v[0])
                ? "Budget"
                : "Style";
        add(
          field,
          v[0],
          "Needs clarification",
          false,
          prompts[field] ||
            "What measurable result would define “" + v[0] + "”?",
          v.index,
        );
      }
    }
    if (
      items.length === prior &&
      !p &&
      !n &&
      /\b(?:build|create|design|develop|deliver|implement|provide|produce)\b/i.test(
        part,
      ) &&
      !neg &&
      !maybe &&
      !contextual &&
      !reference &&
      !time &&
      !assets &&
      !money &&
      !vs.length &&
      part.split(/\s+/).length > 1 &&
      !/\b(something|anything|it|this|stuff|things|help|that|nothing)\b/i.test(
        part,
      )
    )
      add("Deliverable", part, part, true);
    if (
      prior === items.length &&
      !/^(hi|hello|thanks|thank you|hey)\b.{0,10}$/i.test(part)
    )
      add(
        "Review",
        part,
        "Review manually",
        false,
        "What should the brief specify for “" + part.slice(0, 100) + "”?",
      );
  }
  if (
    items.some(
      (i) =>
        i.field === "Pages" &&
        count.test(i.quote) &&
        !/^one |single |1 /i.test(i.value),
    ) &&
    !/\b(home|about|services|contact us|pricing)\b/i.test(raw)
  )
    items.push({
      field: "Page list",
      status: "Missing",
      quote: "",
      start: -1,
      value: "To be confirmed",
      task: false,
      question: prompts["Page list"],
    });
  // Later explicit delivery dates answer earlier urgency cues. Never pick a winner between competing dates.
  const finalDates = items.filter(
    (i) => i.field === "Deadline" && i.status === "Confirmed",
  );
  if (finalDates.length === 1) {
    for (let j = items.length - 1; j >= 0; j--) {
      const cue = items[j];
      if (
        cue.field === "Deadline" &&
        cue.status === "Unclear" &&
        cue.start < finalDates[0].start &&
        /^(quickly|urgent|urgently|soon|asap|as soon as possible)$/i.test(
          cue.quote,
        )
      )
        items.splice(j, 1);
    }
  }
  for (const key of ["Pages", "Deadline", "Budget", "Content"]) {
    const values = items.filter(
      (i) => i.field === key && i.status === "Confirmed",
    );
    const unique = new Set(
      values.map((i) =>
        (key === "Deadline"
          ? i.value.match(dates)?.[0] || i.value
          : i.value
        ).toLowerCase(),
      ),
    );
    if (unique.size > 1)
      for (const i of values) {
        i.status = "Unclear";
        i.task = false;
        i.conflict = key !== "Content";
        i.question =
          key === "Content"
            ? prompts[key]
            : "Which " +
              (key === "Pages" ? "page count" : key.toLowerCase()) +
              " should we use? I found " +
              values
                .slice(0, 3)
                .map((v) => "“" + v.quote.slice(0, 80) + "”")
                .join(" and ") +
              ".";
      }
  }
  for (const f of items.filter((i) => i.task)) {
    for (const other of items.filter(
      (i) => i.field === "Exclusion" || i.field === "Scope",
    )) {
      if (
        (
          " " +
          other.quote.toLowerCase().replace(/[^a-z0-9-]+/g, " ") +
          " "
        ).includes(" " + f.quote.toLowerCase() + " ")
      ) {
        f.status = other.status = "Unclear";
        f.conflict = other.conflict = other.field === "Exclusion";
        f.task = false;
        f.question = other.question =
          "Should the scope include “" + f.quote + "”?";
      }
    }
  }
  const web = items.some((i) =>
    /website|site|app\b|portal|page|store|dashboard|web|screen/i.test(i.quote),
  );
  const keys = [
    ...(items.some((i) => i.field === "Pages" && i.status === "Confirmed")
      ? []
      : ["Deliverable"]),
    ...(web
      ? [
          ...(items.some(
            (i) => i.field === "Page list" && i.status === "Confirmed",
          )
            ? []
            : ["Pages"]),
          "Features",
        ]
      : []),
    "Deadline",
    "Content",
    ...(web ? ["Style"] : []),
    "Approval",
  ];
  for (const field of keys)
    if (!items.some((i) => i.field === field))
      items.push({
        field,
        status: "Missing",
        quote: "",
        value: "To be confirmed",
        start: -1,
        task: false,
        question: prompts[field],
      });
  supplemental(raw, items);
  return assemble(items);
}
export function assemble(items: Finding[]) {
  const order = [
    "Conflict",
    "Deliverable",
    "Page list",
    "Pages",
    "Features",
    "Deadline",
    "Scope",
    "Payment setup",
    ...profiles.map((p) => p[1]),
    "Budget",
    "Content",
    "Style",
    "Approval",
    "Review",
  ];
  let qs = [
    ...new Set(
      items
        .filter((i) => i.question)
        .sort(
          (a, b) =>
            (a.conflict
              ? -2
              : order.includes(a.field)
                ? order.indexOf(a.field)
                : order.length) -
            (b.conflict
              ? -2
              : order.includes(b.field)
                ? order.indexOf(b.field)
                : order.length),
        )
        .map((i) => i.question),
    ),
  ];
  if (qs.includes(prompts.Pages) && qs.includes(prompts.Features))
    qs = qs
      .filter((q) => q !== prompts.Features)
      .map((q) =>
        q === prompts.Pages
          ? "Which pages do you need, and what should visitors be able to do?"
          : q,
      );
  const facts = items.filter((i) => i.status === "Confirmed");
  const brief =
    [...new Set(items.map((i) => i.field))]
      .filter((k) => !["Scope", "Review"].includes(k))
      .map((key) => {
        const vs = [
          ...new Set(facts.filter((i) => i.field === key).map((i) => i.value)),
        ];
        if (items.some((i) => i.field === key && i.status !== "Confirmed"))
          vs.push("To be confirmed");
        const value = vs.join(" • ");
        return new RegExp("^" + key + "(?: is|:|\\s+\\d)", "i").test(value)
          ? value
          : key + ": " + value;
      })
      .join("\n") +
    (items.some((i) => ["Scope", "Review"].includes(i.field))
      ? "\nOther scope: To be confirmed"
      : "");
  const tasks = facts.filter(
    (i, j) =>
      i.task &&
      facts.findIndex(
        (f) => f.value.toLowerCase() === i.value.toLowerCase(),
      ) === j,
  );
  return {
    items,
    brief,
    tasks: tasks.map((f) => ({
      ...f,
      value:
        /^(build|create|deliver|design|develop|implement|provide|produce) /i.test(
          f.value,
        )
          ? f.value
          : (f.field === "Features"
              ? "Include "
              : f.field === "Pages"
                ? "Prepare "
                : "Deliver ") + f.value,
    })),
    questions: qs.slice(0, 5),
  };
}
