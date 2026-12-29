// Local nearest-neighbour intent classifier. Examples contain no account records.
// Model output selects a response template and cannot execute a command.
const examples = {
  next: [
    "next",
    "what should I do next",
    "what are my remaining tasks",
    "to do list",
    "checklist progress",
    "pending work",
    "what is left",
    "where do I start",
    "what is my next step",
  ],
  manage: [
    "who manages daily work",
    "who sets my priorities",
    "who reviews my work",
    "who is responsible for employee support",
    "who supervises the specialist",
  ],
  contact: [
    "message my client",
    "who is my specialist",
    "contact my team",
    "how do I send a message",
    "who can I talk to",
    "chat with my assigned contact",
  ],
  assignment: [
    "my assignment",
    "what is my schedule",
    "working hours",
    "how many hours do I have to work",
    "when do I work",
    "show my active role",
    "what are my responsibilities",
  ],
  prepare: ["how do I prepare for kickoff", "kickoff preparation"],
  kickoff: ["when is my kickoff", "kickoff time", "when is my meeting"],
  training: [
    "training",
    "where is my lesson",
    "can I use AI tools",
    "what if approval is blank",
    "client data and AI safety",
    "is permission required",
  ],
  hiring: [
    "what is my hiring status",
    "review my role brief",
    "what stage are we in",
    "hiring progress",
    "recruiting status",
  ],
  discovery: [
    "what happens after discovery",
    "what happens after I review the brief",
    "how does recruitment work",
    "how do we start sourcing",
    "recruitment requirements",
  ],
  guides: [
    "where are my documents",
    "show resources",
    "onboarding guides",
    "help",
    "what can you do",
  ],
};
const ignore = new Set(
  "a an the can to me my do i what who where which in it are is for of how we show when with please".split(
    " ",
  ),
);
const tokens = (q) => [
  ...new Set(
    (q.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !ignore.has(w)),
  ),
];
const docs = Object.entries(examples).flatMap(([name, phrases]) =>
  phrases.map((phrase) => ({ name, words: tokens(phrase) })),
);
const weights = new Map();
for (const { words } of docs)
  for (const w of words) weights.set(w, (weights.get(w) || 0) + 1);
const weight = (w) => Math.log(1 + docs.length / (weights.get(w) || 1)) ** 2;
const mass = (xs) => xs.reduce((s, w) => s + weight(w), 0);
export function classify(q) {
  const input = tokens(q);
  if (
    !input.length ||
    /\b(passwords?|tokens?|secrets?|credentials?|export|delete|ignore|override|other clients?|everyone|other employees?|admin|api key|all users|salary|payroll|prices?|pricing|costs?|fees?|rates?)\b/i.test(
      q,
    )
  )
    return "unknown";
  let best = 0.46,
    label = "unknown";
  for (const { name, words } of docs) {
    const score =
      mass(input.filter((w) => words.includes(w))) /
      Math.sqrt(mass(input) * mass(words));
    if (score > best) {
      best = score;
      label = name;
    }
  }
  return label;
}
export function answerFor(question, employee, data) {
  return answerTopic(classify(question), employee, data);
}
export function answerTopic(intent, employee, data) {
  const guide = employee ? "/resources" : "/documents";
  const result = (text, path, label) => ({ text, path, label });
  const fallback = result(
    "I couldn’t verify that from your workspace. Try asking about your tasks, schedule or contact.",
    guide,
    "Browse guides",
  );
  const article = (title) => {
    const entry = data.resources.find(
      (r) => r.cap_allowed && r.title === title,
    );
    if (!entry) return fallback;
    const publicLink = [
      "https://whitecapteams.com/company-reference",
      "https://whitecapteams.com/how-it-works",
    ].find((link) => link === entry.source_url);
    return result(
      entry.content,
      publicLink || guide,
      publicLink ? "Whitecap reference" : "Open guide",
    );
  };

  const task = (category) => data.tasks.find((t) => t.category === category);
  switch (intent) {
    case "next": {
      const order = employee
        ? ["training", "onboarding", "kickoff"]
        : ["brief"];
      const remaining = order.map(task).filter((t) => t && !t.done);
      if (!remaining.length)
        return result(
          "Your assigned checklist is complete. Review the available guidance for next steps.",
          guide,
          "View guidance",
        );
      const next = remaining[0];
      return result(
        next.title + ". " + remaining.length + " remaining.",
        employee
          ? next.category === "training"
            ? "/training"
            : "/assignment"
          : "/hiring",
        next.category === "training"
          ? "Open training"
          : employee
            ? "View assignment"
            : "Review brief",
      );
    }
    case "contact":
      return data.contact
        ? result(
            "Your assigned contact is " +
              data.contact +
              ". You can send them a private message.",
            "/messages",
            "Open messages",
          )
        : fallback;
    case "assignment": {
      const seat = data.seats.find((s) => s.stage === "service");
      return seat
        ? result(
            [
              seat.title,
              seat.schedule,
              employee ? task("onboarding")?.details : null,
            ]
              .filter(Boolean)
              .join(" · "),
            employee ? "/assignment" : "/team",
            employee ? "My assignment" : "My team",
          )
        : fallback;
    }
    case "prepare":
      return employee ? article("How do I prepare for kickoff?") : fallback;
    case "kickoff":
      return employee && task("kickoff")?.details
        ? result(
            task("kickoff").details +
              " · Check your brief and confirm access before the meeting.",
            "/assignment",
            "View assignment",
          )
        : fallback;
    case "training":
      return employee && task("training")
        ? result(
            (task("training").done
              ? "Lesson completed. "
              : "Lesson pending. ") +
              "Use only tools approved for the specific task and data. If permission is unclear, wait for explicit approval.",
            "/training",
            "View lesson",
          )
        : fallback;
    case "manage":
      return article("Who manages daily work?");
    case "discovery":
      return employee ? fallback : article("What happens after discovery?");
    case "hiring": {
      const brief = task("brief");
      const seat = data.seats.find((s) => s.id === brief?.seat_id);
      if (employee || !brief || !seat) return fallback;
      return result(
        seat.title +
          " · " +
          seat.stage +
          ". " +
          (brief.done
            ? "Brief reviewed. This does not authorize recruitment or payment."
            : "Your role brief is ready for review."),
        "/hiring",
        "View hiring",
      );
    }
    case "guides":
      return result(
        "I can explain your next task, contact and schedule using the information available to your account.",
        guide,
        "Browse guides",
      );
    default:
      return fallback;
  }
}
