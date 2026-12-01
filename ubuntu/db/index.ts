import { openDatabase } from "./sqlite.mjs";

// Screen data is still illustrative; this connection is for server-side use.
export function getDb() { return openDatabase(); }
