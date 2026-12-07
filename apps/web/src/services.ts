import { createAuth } from "@wrk-live-fullstack/auth";
import { createDb } from "@wrk-live-fullstack/db";

import { ENV } from "./env.server";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db);
