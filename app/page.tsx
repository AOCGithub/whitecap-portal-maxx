"use client";
import { useState, useRef, useEffect } from "react";
import {
  House,
  Users,
  BriefcaseBusiness,
  MessageSquare,
  Files,
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ArrowUp,
  Pause,
  Play,
  Check,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Clock3,
} from "lucide-react";
import { Ocean } from "./ocean";

const checklist = [
  "Review client brief",
  "Complete AI safety training",
  "Prepare for kickoff",
];
const stages = ["Discovery", "Recruitment & selection", "Service & kickoff"];
const topics = [
  [
    "Who manages daily work?",
    "The client sets priorities and reviews daily work. Whitecap supports the specialist and handles employment matters.",
  ],
  [
    "What happens after discovery?",
    "Review the role brief and quote. If you decide to proceed, Whitecap confirms written authorization and the recruitment deposit before sourcing starts.",
  ],
  [
    "Which tools can I use?",
    "Only use tools approved for your assignment, task and data. If approval is unclear, check with Whitecap before sharing anything.",
  ],
  [
    "How do I prepare for kickoff?",
    "Review your role brief, confirm your schedule and bring any questions about access or client priorities.",
  ],
];
function Mark() {
  return (
    <svg viewBox="0 0 64 43" width="48" aria-hidden>
      <path
        fill="#13bcfa"
        d="M0 20Q8 29 17 16Q25 5 37 4Q14 17 31 37Q12 43 0 20"
      />
      <path fill="#f0ffff" d="M10 23Q19 2 37 4Q24 6 20 18Z" />
      <path fill="#23edff" d="M62 9C30 -13 12 45 54 36L62 30C32 40 37 3 62 9" />
      <path fill="white" d="M31 23Q33 -5 62 9Q44 5 38 17Z" />
    </svg>
  );
}
function Cap({ employee }: { employee: boolean }) {
  const choices = employee ? topics.slice(2) : [topics[1], topics[0]];
  const [answer, setAnswer] = useState<string[]>([]);
  const [question, ask] = useState("");
  function respond(q: string) {
    if (!q.trim()) return;
    const pair =
      topics.find(([title]) => title === q) ||
      topics[
        [
          /manage|priorit/i,
          /discovery|recruit/i,
          /tool|data/i,
          /kickoff/i,
        ].findIndex((re) => re.test(q))
      ];
    setAnswer([
      q,
      pair?.[1] ??
        "This demo covers hiring, daily work, approved tools and kickoff. For other questions, message Whitecap.",
    ]);
    ask("");
  }
  return (
    <section className="card cap">
      <h2>
        <Mark />
        Ask CAP <small>Demo</small>
      </h2>
      {answer.length ? (
        <div className="answer" aria-live="polite">
          <b>{answer[0]}</b>
          <p>{answer[1]}</p>
          <button className="link" onClick={() => setAnswer([])}>
            Show suggestions
          </button>
        </div>
      ) : (
        <>
          <p>Whitecap’s AI assistant</p>
          {choices.map(([q]) => (
            <button className="suggest" key={q} onClick={() => respond(q)}>
              {q}
              <ArrowUpRight />
            </button>
          ))}
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          respond(question);
        }}
      >
        <input
          aria-label="Ask CAP"
          placeholder="Ask CAP a question"
          value={question}
          onChange={(e) => ask(e.target.value)}
          maxLength={160}
        />
        <button aria-label="Ask" disabled={!question.trim()}>
          <ArrowUp />
        </button>
      </form>
    </section>
  );
}
function Workspace({
  employee,
  change,
}: {
  employee: boolean;
  change: () => void;
}) {
  const person = employee ? "Bea Cruz" : "Alex Morgan";
  const nav = employee
    ? ["Home", "My assignment", "Training", "Messages", "Resources"]
    : ["Home", "Hiring", "My team", "Messages", "Documents"];
  const icons = [
    House,
    BriefcaseBusiness,
    employee ? GraduationCap : Users,
    MessageSquare,
    Files,
  ];
  const [moving, motion] = useState(true);
  const [panel, open] = useState("");
  const [done, update] = useState([true, false, false]);
  const [reviewed, review] = useState(false);
  const [draft, write] = useState("");
  const [messages, append] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  function toggle(i: number) {
    update(done.map((v, k) => (k === i ? !v : v)));
  }
  const action = employee
    ? !done[1]
      ? "Training"
      : "My assignment"
    : reviewed
      ? "Messages"
      : "Hiring";
  const progress = (
    <div className="steps">
      {stages.map((name, i) => (
        <div className="step" key={name}>
          <span>{i + 1}</span>
          <div>
            <b>{name}</b>
            {!i && (
              <p>
                {reviewed
                  ? "Brief reviewed · Awaiting follow-up"
                  : "Role brief ready for review"}
              </p>
            )}
          </div>
          {!i && <em>Current</em>}
        </div>
      ))}
    </div>
  );
  const menu = (
    <>
      <div className="brand">
        <Mark />
        Whitecap<span>Teams</span>
      </div>
      <label>{employee ? "Employee" : "Client"} portal</label>
      <nav>
        {nav.map((title, i) => {
          const Icon = icons[i];
          return (
            <button
              key={title}
              aria-current={!i ? "page" : undefined}
              onClick={() => open(i ? title : "")}
            >
              <Icon />
              {title}
            </button>
          );
        })}
      </nav>
      <div className="profile">
        <span className="avatar">{employee ? "BC" : "AM"}</span>
        <div>
          <b>{person}</b>
          <p>{employee ? "AI Digital Specialist" : "Northstar Studio"}</p>
        </div>
      </div>
    </>
  );
  const brief = (
    <>
      <h3>AI Digital Specialist</h3>
      <p>Northstar Studio · Sample role brief</p>
      <p>
        Maintain the product catalog, check listing accuracy and report issues
        to the client lead.
      </p>
      <p>Skills · Ecommerce merchandising and spreadsheet analysis</p>
      <p>40 hours per week · Monday to Friday</p>
    </>
  );
  return (
    <div className="shell">
      <aside>{menu}</aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => open("Menu")}
          >
            <Menu />
          </button>
          <span className="crumb">
            {employee ? "Whitecap Teams" : "Northstar Studio"} <ChevronRight />{" "}
            <b>Home</b>
          </span>
          <button className="switch" onClick={change} title="Switch demo role">
            Preview · {employee ? "Employee" : "Client"} <ChevronDown />
          </button>
          <button
            className="motion"
            aria-label={moving ? "Pause animation" : "Resume animation"}
            title={moving ? "Pause animation" : "Resume animation"}
            onClick={() => motion(!moving)}
          >
            {moving ? <Pause /> : <Play />}
          </button>
        </header>
        <div className="inner">
          <h1>{employee ? "Hello, Bea" : "Welcome back, Alex"}</h1>
          <section className="hero">
            <Ocean moving={moving} />
            <div className="copy">
              <label>
                {employee && !done[1] ? "Continue training" : "Your next step"}
              </label>
              <h2>
                {employee
                  ? done[1]
                    ? "Check your assignment"
                    : "Client data & AI safety"
                  : reviewed
                    ? "Connect with Whitecap"
                    : "Review your role brief"}
              </h2>
              <p>
                {employee
                  ? done[1]
                    ? "Review your priorities with Northstar Studio."
                    : "Learn when you can use AI with client information."
                  : reviewed
                    ? "Ask Mia about your quote and next steps."
                    : "Check the skills, hours and priorities for your AI Digital Specialist."}
              </p>
              <button className="primary" onClick={() => open(action)}>
                {employee
                  ? done[1]
                    ? "View assignment"
                    : "Resume lesson"
                  : reviewed
                    ? "Message Mia"
                    : "Review brief"}
                <ArrowRight />
              </button>
            </div>
          </section>
          <div className="gridbox">
            <div className="stack">
              <section className="card work">
                <h2>{employee ? "Today’s checklist" : "Hiring progress"}</h2>
                {employee
                  ? checklist.map((item, i) => (
                      <button
                        className="check"
                        key={item}
                        role="checkbox"
                        aria-checked={done[i]}
                        onClick={() =>
                          i === 1 && !done[i] ? open("Training") : toggle(i)
                        }
                      >
                        <span>{done[i] && <Check />}</span>
                        {item}
                      </button>
                    ))
                  : progress}
              </section>
              <section className="card contact">
                {employee ? (
                  <CalendarDays />
                ) : (
                  <span className="avatar">MS</span>
                )}
                <div>
                  <b>{employee ? "Northstar Studio kickoff" : "Mia Santos"}</b>
                  <p>
                    {employee
                      ? "Jan 11 · 9 PM Manila / 8 AM New York"
                      : "Whitecap coordinator"}
                  </p>
                </div>
                <button onClick={() => open("Messages")}>
                  <MessageSquare />
                  Message
                </button>
              </section>
            </div>
            <Cap employee={employee} />
          </div>
          <footer>
            Interactive preview · Sample data only · Changes reset when
            switching roles or refreshing.
          </footer>
        </div>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        aria-label={panel || "Details"}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <article key={panel}>
          <button className="close" aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
          {panel === "Menu" ? (
            menu
          ) : (
            <>
              <h2>{panel}</h2>
              {panel === "Hiring" && (
                <>
                  {brief}
                  <p>
                    Reviewing this brief does not authorize recruitment or
                    payment.
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      review(!reviewed);
                      open("");
                    }}
                  >
                    {reviewed ? "Reopen brief" : "Mark as reviewed"}
                  </button>
                </>
              )}
              {panel === "My team" && (
                <>
                  <p>
                    No specialist assigned yet. Your team will appear here after
                    selection and onboarding.
                  </p>
                  {progress}
                </>
              )}
              {panel === "My assignment" && (
                <>
                  {brief}
                  <h3>
                    <Clock3 /> Kickoff
                  </h3>
                  <p>January 11, 2027 · 9 PM Manila / 8 AM New York</p>
                  <button className="primary" onClick={() => open("Messages")}>
                    Message Whitecap
                  </button>
                </>
              )}
              {panel === "Training" && (
                <>
                  <h3>Client data & AI safety</h3>
                  <p>
                    Only use AI tools approved for the specific task and data.
                    Keep client information out of unapproved tools. Review any
                    output before using it.
                  </p>
                  <b>A client’s AI approval field is blank. What do you do?</b>
                  <button
                    className="suggest"
                    onClick={() => {
                      if (dialog.current)
                        dialog.current.querySelector("output")!.value =
                          "Try again. A blank field does not grant permission.";
                    }}
                  >
                    Use the tool anyway
                  </button>
                  <button
                    className="suggest"
                    onClick={() => {
                      update([done[0], true, done[2]]);
                      open("");
                    }}
                  >
                    Wait for explicit approval <Check />
                  </button>
                  <output aria-live="polite" />
                </>
              )}
              {(panel === "Documents" || panel === "Resources") && (
                <>
                  <h3>
                    <BookOpen />{" "}
                    {employee ? "Getting started" : "Client onboarding"}
                  </h3>
                  <p>
                    {employee
                      ? "Your client sets daily priorities and reviews your work. Contact Whitecap for employment support."
                      : "Confirm the role and quote first. Recruitment requires written authorization and deposit verification. The service agreement, seat schedule and security requirements follow selection."}
                  </p>
                  <button
                    className="primary"
                    onClick={() => open(employee ? "Training" : "Hiring")}
                  >
                    {employee ? "Open training" : "View role brief"}
                  </button>
                </>
              )}
              {panel === "Messages" && (
                <>
                  <h3>Mia Santos · Whitecap</h3>
                  <p>Demo only. Messages stay in this preview.</p>
                  <div className="chat" aria-live="polite">
                    <p>
                      {employee
                        ? "Do you have everything you need for kickoff?"
                        : "Let me know if you have questions about the brief."}
                    </p>
                    {messages.map((m, i) => (
                      <p key={i}>{m}</p>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (draft.trim()) {
                        append([...messages, draft]);
                        write("");
                      }
                    }}
                  >
                    <input
                      aria-label="Message Mia"
                      value={draft}
                      onChange={(e) => write(e.target.value)}
                      placeholder="Write a demo message"
                      maxLength={500}
                    />
                    <button
                      aria-label="Send demo message"
                      disabled={!draft.trim()}
                    >
                      <ArrowUp />
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </article>
      </dialog>
    </div>
  );
}
export default function Home() {
  const [employee, set] = useState(false);
  return (
    <Workspace
      key={String(employee)}
      employee={employee}
      change={() => set(!employee)}
    />
  );
}
