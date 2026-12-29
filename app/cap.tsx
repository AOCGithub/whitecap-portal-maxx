import { useState } from "react";
import { ArrowUp, ArrowUpRight, RotateCcw } from "lucide-react";
import { Mark } from "./mark";
import { askCap } from "./actions";
type Turn = {
  question: string;
  reply: { text: string; path: string; label: string } | null;
};
export function Cap({ actor, employee }: { actor: string; employee: boolean }) {
  const [query, write] = useState("");
  const [turns, history] = useState<Turn[]>([]);
  const [pending, wait] = useState(false);
  const questions = [
    "What should I do next?",
    employee ? "When is my kickoff?" : "What is my hiring status?",
    employee ? "Which AI tools can I use?" : "Who manages daily work?",
  ];
  async function ask(value: string) {
    const question = value.trim();
    if (!question || pending) return;
    wait(true);
    write("");
    let reply = null;
    try {
      reply = await askCap(actor, question);
    } catch {}
    history((prev) => [...prev.slice(-4), { question, reply }]);
    wait(false);
  }
  const turn = turns.at(-1);
  return (
    <section className="card cap" aria-label="CAP assistant">
      <h2>
        <Mark />
        Ask CAP <small>Workspace guide</small>
      </h2>
      {!turn && !pending ? (
        <>
          <p>Ask about your tasks, schedule or team.</p>
          {questions.map((q) => (
            <button className="suggest" key={q} onClick={() => ask(q)}>
              {q}
              <ArrowUpRight />
            </button>
          ))}
        </>
      ) : null}
      <div aria-live="polite" aria-busy={pending}>
        {pending ? (
          <p className="answer">Checking your workspace…</p>
        ) : (
          turn && (
            <div className="answer">
              <b>{turn.question}</b>
              <p>
                {turn.reply?.text ??
                  "Unable to verify your session. Refresh and sign in again."}
              </p>
              {turn.reply && (
                <a
                  className="cap-link"
                  href={turn.reply.path}
                  target={
                    turn.reply.path.startsWith("https:") ? "_blank" : undefined
                  }
                  rel="noreferrer"
                >
                  {turn.reply.label}
                  <ArrowUpRight />
                </a>
              )}
              {turns.length > 1 && (
                <details>
                  <summary>Earlier questions</summary>
                  {turns.slice(0, -1).map((t, i) => (
                    <p key={i}>
                      <b>{t.question}</b>
                      <br />
                      {t.reply?.text}
                    </p>
                  ))}
                </details>
              )}
              <button className="link" onClick={() => history([])}>
                <RotateCcw size={16} />
                Show suggestions
              </button>
            </div>
          )
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
      >
        <input
          aria-label="Ask CAP"
          placeholder="Ask CAP a question"
          value={query}
          onChange={(e) => write(e.target.value)}
          maxLength={180}
        />
        <button aria-label="Ask" disabled={!query.trim() || pending}>
          <ArrowUp />
        </button>
      </form>
    </section>
  );
}
