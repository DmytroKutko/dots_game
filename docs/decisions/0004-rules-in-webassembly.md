# 0004. Server runs the same rules as WebAssembly

**Problem.** Online play needs a server that decides, and the capture rules are complex.

**Options.** Repeat the rules in TypeScript. Run an own server in Blood. Run the Blood rules as WebAssembly inside Supabase functions.

**Choice.** WebAssembly inside thin TypeScript functions.

**Why.** Rules exist once. Supabase gives accounts, database and realtime without a server to maintain.

**Price.** A small TypeScript layer and a binary boundary. A module without imports was run in Deno; a deployed function is still to be tried.

**Revisit** if the module does not load in Supabase.
