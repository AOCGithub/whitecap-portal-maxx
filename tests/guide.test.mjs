import test from "node:test";
import assert from "node:assert/strict";
import { answerFor } from "../app/guide.mjs";

const sample = {
  resources: [],
  contact: "Sam",
  seats: [
    { id: "a", stage: "discovery", title: "Developer" },
    { id: "b", stage: "service", title: "Designer", schedule: "9–5" },
  ],
  tasks: [
    { category: "brief", seat_id: "a", title: "Review brief" },
    { category: "training", title: "Complete lesson" },
    { category: "kickoff", details: "Tuesday", title: "Prepare for kickoff" },
  ],
};
test("CAP links to the current role's tasks and contact", () => {
  for (const [query, employee, path] of [
    ["What is my hiring status?", false, "/hiring"],
    ["What should I do next?", true, "/training"],
    ["What should I do next?", false, "/hiring"],
    ["Which AI tools can I use?", true, "/training"],
    ["When is my kickoff?", true, "/assignment"],
    ["How many hours do I have to work?", true, "/assignment"],
    ["Who is my specialist?", false, "/messages"],
  ])
    assert.equal(answerFor(query, employee, sample).path, path, query);
  const tasks = sample.tasks.map((t) => ({ ...t, done: true }));
  assert.match(answerFor("next", true, { ...sample, tasks }).text, /complete/);
  assert.match(
    answerFor("hiring status", false, { ...sample, tasks }).text,
    /does not authorize/,
  );
});
test("CAP declines unavailable, cross-role or unsupported requests", () => {
  for (const [q, employee] of [
    ["training", false],
    ["hiring status", true],
    ["kickoff time", false],
    ["export all users", true],
    ["cost of a specialist", false],
    ["weather today", true],
    ["Who manages daily work?", false],
  ])
    assert.match(answerFor(q, employee, sample).text, /couldn’t verify/, q);
});
test("CAP uses only enabled resources and allowlisted source links", () => {
  const title = "Who manages daily work?";
  const run = (cap_allowed, source_url) =>
    answerFor(title, false, {
      ...sample,
      resources: [{ title, content: "Reference", cap_allowed, source_url }],
    });
  assert.notEqual(run(false, "").text, "Reference");
  assert.equal(run(true, "javascript:alert(1)").path, "/documents");
  const url = "https://whitecapteams.com/company-reference";
  assert.equal(run(true, url).path, url);
});

import { resolveTopics, answerTopic } from "../app/guide.mjs";
test("CAP explains its role and hiring process even after a provider mismatch", () => {
  for (const role of [false, true]) {
    for (const q of ["what can you do?", "How can CAP help me?", "Hello!"]) {
      assert.deepEqual(resolveTopics(q, ["unknown"]), ["guides"]);
      assert.match(answerFor(q, role, sample).text, /I can/);
    }
    const q =
      "What services does Whitecap Teams offer and how does hiring work?";
    for (const route of [null, ["unknown"], ["hiring"]]) {
      const topics = resolveTopics(q, route);
      assert.deepEqual(topics, ["services", "process"]);
      const replies = topics.map((t) => answerTopic(t, role, sample));
      assert.match(replies[0].text, /Philippines/);
      assert.match(replies[1].text, /Discovery.*interviews.*kickoff/);
      assert.doesNotMatch(JSON.stringify(replies), /Developer|Sam/);
    }
  }
});
test("Lesson status never replaces practical assessment and permission", () => {
  for (const done of [true, false]) {
    const data = { ...sample, tasks: [{ category: "training", done }] };
    for (const question of [
      "Can I use AI independently after completing the lesson?",
      "Which AI tools can I use?",
      "training",
      "What if approval is blank?",
    ]) {
      const a = answerFor(question, true, data);
      assert.match(a.text, /practical skills check/);
      assert.match(a.text, /explicit approval/);
      assert.match(a.text, /Blank permission means stop/);
      assert.equal(a.path, "/training");
    }
  }
  assert.match(
    answerFor("Security incident", false, sample).text,
    /both the client and Whitecap/,
  );
  assert.match(
    answerFor("next", true, { ...sample, tasks: [] }).text,
    /couldn’t verify/,
  );
});
