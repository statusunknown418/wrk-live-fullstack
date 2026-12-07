import type { Session } from "@wrk-live-fullstack/auth";
import type { Database } from "@wrk-live-fullstack/db";

export type Context = {
  session: Session | null;
  db: Database;
};
