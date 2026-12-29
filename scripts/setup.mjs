import { authenticate, authorized } from "./store.mjs";
import { revoke } from "./sessions.mjs";
import { connect, provision } from "./hosted.mjs";
import { appendFileSync, readFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
const file = ".env.local";
async function setup() {
  if (!process.stdin.isTTY) throw Error("Interactive terminal required");
  const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
  const saved = existing.match(/^MAXX_DB_PASSWORD=([a-f0-9]{64})\r?$/m)?.[1];
  if (!saved && existing.includes("MAXX_DB_PASSWORD"))
    throw Error("Existing key");
  let password = saved;
  if (!password) {
    console.log(
      "Paste the one-time maxx_portal password from the Supabase result cell, then press Enter. Input is hidden.",
    );
    const reader = createInterface({
      input: process.stdin,
      output: new Writable({
        write(_c, _e, done) {
          done();
        },
      }),
      terminal: true,
    });
    try {
      password = (await reader.question("")).trim();
    } finally {
      reader.close();
    }
  }
  if (!/^[a-f0-9]{64}$/.test(password)) throw Error("Format");
  const db = connect(password);
  try {
    const {
      rows: [who],
    } = await db.query("select current_user as name");
    if (who.name !== "maxx_portal") throw Error("Wrong role");
    if (!saved)
      appendFileSync(file, "\nMAXX_DB_PASSWORD=" + password + "\n", {
        mode: 0o600,
      });
    const accounts = await provision(db);
    if (!accounts.length)
      console.log("Connected. Existing credentials preserved.");
    else {
      console.log(
        "Save these two sample logins privately now. Passwords are shown once.",
      );
      for (const a of accounts) console.log(a.email + "   " + a.password);
    }
    for (const a of accounts) {
      const token = await authenticate(db, a.email, a.password);
      if (!token) throw Error("Login check failed");
      try {
        const u = await authorized(db, token);
        if (u.employee !== (a.email === "employee@example.test"))
          throw Error("Role mismatch");
        const data = await authorized(db, token, u.actor);
        if (!data.tasks.length || !data.contact)
          throw Error("Incomplete workspace");
      } finally {
        await revoke(db, token);
      }
    }
    if (accounts.length)
      console.log(
        "Verified both logins, roles, task access and logout requests.",
      );
    console.log("Start with npm run portal");
  } finally {
    await db.close();
  }
}
setup().catch((e) => {
  console.error(
    "Setup stopped. Check the Maxx password, .env.local and connection. Never send the password in chat.",
    /^[0-9A-Z_]+$/.test(e.code ?? "") ? e.code : "",
  );
  process.exitCode = 1;
});
