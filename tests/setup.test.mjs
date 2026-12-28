import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("private project with no publish target", () => {
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).private, true);
});

test("example environment contains only empty, approved placeholders", () => {
  const lines = readFileSync(".env.example", "utf8").split(/\r?\n/).filter(s => s && !s.startsWith("#"));
  assert.deepEqual(lines.sort(), [
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=",
    "NEXT_PUBLIC_SUPABASE_URL=",
    "OPENAI_API_KEY=",
  ]);
});
