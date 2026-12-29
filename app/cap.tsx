import { useState } from "react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Mark } from "./mark";
import type { Data } from "./model";
export function Cap({ data }: { data: Data }) {
  const articles = data.resources.filter((r) => r.cap_allowed);
  const [query, ask] = useState("");
  const [question, answer] = useState("");
  const next = data.tasks.find((t) => !t.done);
  const key = "What should I do next?";
  const selected =
    articles.find((r) => r.title === question) ??
    articles.find((r) =>
      r.title
        .toLowerCase()
        .split(/\W+/)
        .some((w) => w.length > 4 && question.toLowerCase().includes(w)),
    );
  return (
    <section className="card cap">
      <h2>
        <Mark />
        Ask CAP <small>Local guide</small>
      </h2>
      {question ? (
        <div className="answer" aria-live="polite">
          <b>{question}</b>
          {question === key || /next|task/i.test(question) ? (
            <p>
              {next ? next.title : "All assigned tasks are complete."} · Your
              checklist
            </p>
          ) : selected ? (
            <>
              <p>{selected.content}</p>
              {selected.source_url?.startsWith("https://whitecapteams.com/") ? (
                <a
                  className="link"
                  target="_blank"
                  rel="noreferrer"
                  href={selected.source_url}
                >
                  Whitecap reference ↗
                </a>
              ) : (
                <p>Sample onboarding guide</p>
              )}
            </>
          ) : (
            <p>
              I couldn’t find that in the available guides. Check with Whitecap.
            </p>
          )}
          <button className="link" onClick={() => answer("")}>
            Show suggestions
          </button>
        </div>
      ) : (
        <>
          <p>Answers from your checklist and sample guides</p>
          {[key, ...articles.map((r) => r.title)].slice(0, 3).map((q) => (
            <button className="suggest" key={q} onClick={() => answer(q)}>
              {q}
              <ArrowUpRight />
            </button>
          ))}
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          answer(query.trim());
          ask("");
        }}
      >
        <input
          aria-label="Ask CAP"
          placeholder="Ask CAP a question"
          value={query}
          onChange={(e) => ask(e.target.value)}
          maxLength={160}
        />
        <button aria-label="Ask" disabled={!query.trim()}>
          <ArrowUp />
        </button>
      </form>
    </section>
  );
}
