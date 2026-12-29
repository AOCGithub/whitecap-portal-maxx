// Loopback-only simulator for local UI tests. No external Auth or API requests.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { work } from "./work.mjs";
import { fixtures, id, asUser, demoData } from "./fixtures.mjs";
const db = await fixtures();
await demoData(db);
const random = () => randomBytes(18).toString("base64url");
const accounts = ["client", "employee", "inactive"].map((role, i) => ({
  id: id(i === 2 ? 4 : i + 1),
  email: role + "@example.test",
  password: random(),
}));
const key = random(),
  tokens = new Map();
const server = createServer(async (req, res) => {
  const send = (code, body) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  const deny = () => send(401, { message: "Denied" });
  try {
    if (req.headers.apikey !== key) return deny();
    const { pathname, searchParams } = new URL(req.url, "http://127.0.0.1");
    if (pathname === "/auth/v1/token" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return deny();
      }
      const { email, password } = JSON.parse(body);
      const a = accounts.find(
        (u) => u.email === email && u.password === password,
      );
      if (!a) return deny();
      const user = {
        id: a.id,
        email: a.email,
        email_confirmed_at: new Date().toISOString(),
        role: "authenticated",
      };
      const token = random();
      tokens.set(token, { user, expires: Date.now() + 1800000 });
      return send(200, {
        user,
        access_token: token,
        token_type: "bearer",
        refresh_token: random(),
        expires_in: 1800,
      });
    }
    const token = req.headers.authorization?.slice(7);
    const session = tokens.get(token);
    if (!session || session.expires < Date.now()) return deny();
    const { user } = session;
    if (pathname === "/work" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return deny();
      }
      const { actor, command } = JSON.parse(body);
      if (actor !== user.id) return deny();
      return send(200, await work(db, user.id, command));
    }
    if (pathname === "/auth/v1/user") return send(200, user);
    if (pathname === "/auth/v1/logout") {
      tokens.delete(token);
      return send(200, {});
    }
    if (
      pathname === "/rest/v1/memberships" &&
      req.method === "GET" &&
      req.headers["accept-profile"] === "maxx" &&
      searchParams.get("user_id") === "eq." + user.id
    ) {
      const result = await asUser(db, user.id, (tx) =>
        tx.query(
          "select org_id,kind,display_name from maxx.memberships limit 2",
        ),
      );
      return send(200, result.rows);
    }
    deny();
  } catch {
    deny();
  }
});
server.listen(0, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  console.log(
    "Local demo only. Passwords expire on restart. The inactive account should be denied.",
  );
  for (const a of accounts) console.log(a.email + "   " + a.password);
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--webpack",
      "-H",
      "127.0.0.1",
      "-p",
      "3000",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        MAXX_LOCAL_DEMO: "1",
        MAXX_API_URL: url,
        MAXX_API_KEY: key,
      },
    },
  );
  child.once("exit", (code) => {
    server.close();
    process.exit(code ?? 0);
  });
  for (const signal of ["SIGTERM", "SIGINT"])
    process.on(signal, () => child.kill(signal));
});
