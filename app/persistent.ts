import "server-only";
import { connect } from "../scripts/hosted.mjs";
import { authorized, authenticate } from "../scripts/store.mjs";
import { revoke } from "../scripts/sessions.mjs";
import type { Command, Data } from "./model";

export const persistent =
  (!process.env.VERCEL_ENV ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.VERCEL_ENV === "development" ||
    (process.env.VERCEL_ENV === "production" &&
      process.env.MAXX_PROTECTED_REVIEW === "1")) &&
  process.env.MAXX_LOCAL_DEMO !== "1" &&
  /^[a-f0-9]{64}$/.test(process.env.MAXX_DB_PASSWORD ?? "");
let pool: ReturnType<typeof connect> | undefined;
function db() {
  if (!persistent) throw Error("Persistence not configured");
  return (pool ??= connect(process.env.MAXX_DB_PASSWORD));
}
export const start = (email: string, password: string) =>
  authenticate(db(), email, password);
export const end = (token: string) => revoke(db(), token);
export const profile = (token: string) =>
  authorized(db(), token, undefined, undefined);
export async function state(
  token: string,
  actor: string,
  command?: Command,
): Promise<Data> {
  if (!actor) throw Error("Missing actor");
  return authorized(db(), token, actor, command) as Promise<Data>;
}

export async function guideState(
  token: string,
  user: { actor: string; org: string; employee: boolean },
): Promise<Data> {
  return authorized(db(), token, user.actor, undefined, user) as Promise<Data>;
}
