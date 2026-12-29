"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  House,
  Users,
  BriefcaseBusiness,
  MessageSquare,
  Files,
  GraduationCap,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  Check,
  Menu,
  X,
  LogOut,
  ChevronRight,
  BookOpen,
  Clock3,
} from "lucide-react";
import { signOut } from "./actions";
import { Ocean } from "./ocean";

import { Mark } from "./mark";
import { submit } from "./actions";
import {
  aiPolicy,
  incident,
  services,
  processOverview,
  recruitment,
} from "./whitecap.mjs";
import { Cap } from "./cap";
import type { Data, Command } from "./model";
import { navigation, href, type Section } from "./navigation";
const stages = ["Discovery", "Recruitment & selection", "Service & kickoff"];
export default function Workspace({
  section,
  employee,
  person,
  actor,
  aiAvailable,
  persistent,
  initial,
}: {
  section: Section;
  employee: boolean;
  person: string;
  actor: string;
  aiAvailable: boolean;
  persistent: boolean;
  initial: Data;
}) {
  const panel = section === "Home" ? "" : section;
  const [expanded, expand] = useState(false);
  const [practice, markPractice] = useState("");
  const [feedback, explain] = useState("");
  const router = useRouter();
  const open = (target: Section) => router.push(href(target));
  const [data, set] = useState(initial);
  const [pending, busy] = useState(false);
  const [error, report] = useState("");
  const find = (category: string) =>
    data.tasks.find((t) => t.category === category);
  const training = find("training"),
    role = find("brief"),
    kickoff = find("kickoff");
  const reviewed = role?.done;
  const active = data.seats.find((s) => s.stage === "service");
  const seat = employee
    ? active
    : data.seats.find((s) => s.id === role?.seat_id);
  const stage = ["discovery", "recruitment", "service"].indexOf(
    seat?.stage ?? "",
  );
  async function save(command: Command, close = false) {
    if (pending) return;
    busy(true);
    report("");
    try {
      const updated = await submit(actor, command);
      if (!updated) {
        report("Access unavailable. Refresh and sign in again.");
        return;
      }
      set(updated);
      if ("body" in command) write("");
      if (close) open("Home");
    } catch {
      report("Unable to confirm the change. Refresh before retrying.");
    } finally {
      busy(false);
    }
  }
  useEffect(() => {
    const check = () => window.location.reload();
    const timer = window.setTimeout(check, 1800000);
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) check();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  const nav = navigation(employee);
  const icons = [
    House,
    BriefcaseBusiness,
    employee ? GraduationCap : Users,
    MessageSquare,
    Files,
  ];
  const [moving, motion] = useState(true);
  const [draft, write] = useState("");
  const action = employee
    ? training && !training.done
      ? "Training"
      : "My assignment"
    : reviewed
      ? "Documents"
      : "Hiring";
  const checklist = data.tasks.map((task) => (
    <button
      key={task.id}
      className="check"
      role="checkbox"
      disabled={pending}
      aria-checked={task.done}
      onClick={() =>
        task.category === "training"
          ? open("Training")
          : save({
              type: "task",
              id: task.id,
              done: !task.done,
            })
      }
    >
      <span>{task.done && <Check />}</span>
      {task.title}
    </button>
  ));
  const progress = (
    <div className="steps">
      {stages.map((name, i) => (
        <div className="step" key={name}>
          <span>{i + 1}</span>
          <div>
            <b>{name}</b>
            {i === stage && (
              <p>
                {reviewed
                  ? "Brief reviewed · Awaiting follow-up"
                  : "Role brief ready for review"}
              </p>
            )}
          </div>
          {i === stage && <em>Current</em>}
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
            <Link
              key={title}
              href={href(title)}
              aria-current={section === title ? "page" : undefined}
            >
              <Icon />
              {title}
            </Link>
          );
        })}
      </nav>
      <div className="profile">
        <span className="avatar">
          {person
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")}
        </span>
        <div>
          <b>{person}</b>
          <p>{employee ? active?.title : data.name}</p>
        </div>
      </div>
    </>
  );
  const brief = (
    <>
      <h3>{seat?.title ?? "No active role"}</h3>
      <p>{data.name} · Sample role brief</p>
      <p>{(employee ? find("onboarding") : role)?.details}</p>
      <p>{seat?.schedule}</p>
    </>
  );
  const notice = (
    <div role="status" className="notice">
      {pending ? "Updating…" : error}
    </div>
  );
  return (
    <div className="shell">
      <aside>{menu}</aside>
      <main className="dashboard-main">
        <div className="dashboard-background" aria-hidden="true">
          <Ocean moving={moving} />
        </div>
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            aria-expanded={expanded}
            aria-controls="mobile-menu"
            onClick={() => expand(!expanded)}
          >
            {expanded ? <X /> : <Menu />}
          </button>
          <span className="crumb">
            {data.name} <ChevronRight /> <b>{section}</b>
          </span>
          <form action={signOut} className="logout">
            <button className="switch">
              Sign out <LogOut />
            </button>
          </form>
          <button
            className="motion"
            aria-label={moving ? "Pause animation" : "Resume animation"}
            title={moving ? "Pause animation" : "Resume animation"}
            onClick={() => motion(!moving)}
          >
            {moving ? <Pause /> : <Play />}
          </button>
        </header>
        <div id="mobile-menu" hidden={!expanded}>
          {expanded && menu}
        </div>
        <div className="inner">
          {!panel ? (
            <>
              <h1>
                {employee ? "Hello" : "Welcome back"}, {person.split(" ")[0]}
              </h1>
              <section className="hero">
                <div className="copy">
                  <label>
                    {employee && training && !training.done
                      ? "Continue training"
                      : "Your next step"}
                  </label>
                  <h2>
                    {employee
                      ? training?.done
                        ? "Check your assignment"
                        : "Client data & AI safety"
                      : reviewed
                        ? "Prepare for recruitment"
                        : "Review your role brief"}
                  </h2>
                  <p>
                    {employee
                      ? training?.done
                        ? `Review your priorities with ${data.name}.`
                        : "Learn when you can use AI with client information."
                      : reviewed
                        ? "Read the next steps before authorizing recruitment."
                        : `Check the skills, hours and priorities for your ${seat?.title ?? "role"}.`}
                  </p>
                  <Link className="primary" href={href(action)}>
                    {employee
                      ? training?.done
                        ? "View assignment"
                        : "Resume lesson"
                      : reviewed
                        ? "View documents"
                        : "Review brief"}
                    <ArrowRight />
                  </Link>
                </div>
              </section>
              <div className="gridbox">
                <div className="stack">
                  <section className="card work">
                    <h2>
                      {employee ? "Today’s checklist" : "Hiring progress"}
                    </h2>
                    {employee ? checklist : progress}
                  </section>
                  <section className="card contact">
                    <MessageSquare />
                    <div>
                      <b>{data.contact || "No assigned contact"}</b>
                      <p>
                        {employee ? "Client contact" : "Assigned specialist"}
                      </p>
                    </div>
                    <button
                      disabled={!data.contact}
                      onClick={() => open("Messages")}
                    >
                      Messages <ChevronRight />
                    </button>
                  </section>
                  {!panel && notice}
                </div>
              </div>
            </>
          ) : (
            <>
              <h1>{panel}</h1>
              <article className="card detail">
                <Link className="back" href="/">
                  ← Back to dashboard
                </Link>
                {notice}
                {panel === "Hiring" && (
                  <>
                    {brief}
                    {progress}
                    <p>{recruitment}</p>
                    <button
                      className="primary"
                      disabled={pending || !role}
                      onClick={() =>
                        role &&
                        save(
                          { type: "task", id: role.id, done: !role.done },
                          true,
                        )
                      }
                    >
                      {reviewed ? "Reopen brief" : "Mark as reviewed"}
                    </button>
                  </>
                )}
                {panel === "My team" && (
                  <>
                    {active ? (
                      <>
                        <h3>
                          {data.contact} · {active.title}
                        </h3>
                        <p>{active.schedule}</p>
                        <button
                          className="suggest"
                          onClick={() => open("Messages")}
                        >
                          Message specialist <MessageSquare />
                        </button>
                      </>
                    ) : (
                      <p>No active assignment.</p>
                    )}
                    <h3>{seat?.title}</h3>
                    {progress}
                  </>
                )}
                {panel === "My assignment" && (
                  <>
                    {brief}
                    <h3>
                      <Clock3 /> Kickoff
                    </h3>
                    <p>{kickoff?.details}</p>
                    <h3>Today’s checklist</h3>
                    {checklist}
                    <button
                      className="primary"
                      onClick={() => open("Messages")}
                    >
                      Message client
                    </button>
                  </>
                )}
                {panel === "Training" && (
                  <>
                    <h3>Client data & AI safety</h3>
                    <p>{aiPolicy}</p>
                    <p>
                      Whitecap coordinates the assessment. This portal records
                      lesson completion only. It cannot verify a practical pass
                      or client permission.
                    </p>
                    <h3>Lesson check</h3>
                    {!training?.done && (
                      <>
                        <b>
                          A client’s AI approval field is blank. What do you do?
                        </b>
                        <button
                          className="suggest"
                          onClick={() => {
                            explain(
                              "Try again. A blank field does not grant permission.",
                            );
                          }}
                        >
                          Use the tool anyway
                        </button>
                      </>
                    )}
                    <button
                      className="suggest"
                      disabled={!training || training.done || pending}
                      onClick={() =>
                        training &&
                        save(
                          {
                            type: "task",
                            id: training.id,
                            answer: "wait",
                            done: true,
                          },
                          true,
                        )
                      }
                    >
                      {training?.done
                        ? "Lesson completed"
                        : "Wait for explicit approval"}{" "}
                      <Check />
                    </button>
                    <output aria-live="polite">{feedback}</output>
                    <section>
                      <h3>Practice · Review before sending</h3>
                      <p>
                        You have permission to draft a reply with an approved
                        tool. It includes an unverified claim and you have no
                        approval to send. What do you do?
                      </p>
                      <button
                        className="suggest"
                        onClick={() =>
                          markPractice(
                            "Pause. Drafting permission does not cover sending. Verify the claim and confirm authorization first.",
                          )
                        }
                      >
                        Send the draft as written
                      </button>
                      <button
                        className="suggest"
                        onClick={() =>
                          markPractice(
                            "Correct. Check the claim against an authorized source, correct the draft and wait for client authorization before sending. This practice does not grant permission.",
                          )
                        }
                      >
                        Check the claim and request approval
                      </button>
                      <output aria-live="polite">{practice}</output>
                    </section>
                  </>
                )}
                {(panel === "Documents" || panel === "Resources") && (
                  <>
                    <h3>
                      <BookOpen />{" "}
                      {employee ? "Getting started" : "Client onboarding"}
                    </h3>
                    <section>
                      <b>Whitecap services</b>
                      <p>{services}</p>
                      <p>{processOverview}</p>
                    </section>
                    {!employee && (
                      <section>
                        <b>Authorizing recruitment</b>
                        <p>{recruitment}</p>
                      </section>
                    )}
                    <section>
                      <b>AI permissions</b>
                      <p>{aiPolicy}</p>
                    </section>
                    <section>
                      <b>Report a security incident</b>
                      <p>{incident}</p>
                    </section>
                    {data.resources.map((r) => (
                      <section key={r.title}>
                        <b>{r.title}</b>
                        <p>{r.content}</p>
                      </section>
                    ))}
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
                    <h3>{data.contact ?? "No assigned contact"}</h3>
                    <button
                      className="link"
                      disabled={pending}
                      onClick={() => save({})}
                    >
                      Refresh messages
                    </button>
                    {!data.messages.length && (
                      <p>No messages yet. Start the conversation below.</p>
                    )}
                    <div className="chat" aria-live="polite">
                      {data.messages
                        .slice()
                        .reverse()
                        .map((m) => (
                          <p key={m.id} className={m.mine ? "mine" : "theirs"}>
                            <b>{m.mine ? "You" : data.contact}</b>
                            <br />
                            <span>{m.body}</span>
                          </p>
                        ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        save({ type: "message", body: draft });
                      }}
                    >
                      <input
                        aria-label="Message"
                        placeholder="Write a message"
                        disabled={pending || !data.contact}
                        value={draft}
                        maxLength={500}
                        onChange={(e) => write(e.target.value)}
                      />
                      <button
                        aria-label="Send message"
                        disabled={!draft.trim() || pending || !data.contact}
                      >
                        <ArrowUp />
                      </button>
                    </form>
                  </>
                )}
              </article>
            </>
          )}
          <Cap
            aiAvailable={aiAvailable}
            key={JSON.stringify(data.tasks.map((task) => task.done))}
            actor={actor}
            employee={employee}
          />
          <footer>
            {persistent
              ? "Private test · Fictional records · Saved in Maxx"
              : "Local demo · Fictional records · Changes last until the demo server stops."}
          </footer>
        </div>
      </main>
    </div>
  );
}
