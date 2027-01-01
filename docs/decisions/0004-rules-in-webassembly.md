# 0004. Server runs the same rules as WebAssembly

**Problem.** Online play needs a server that decides, and the capture rules are complex.

**Options.** Repeat the rules in TypeScript. Run an own server in Blood. Run the Blood rules as WebAssembly inside Supabase functions.

**Choice.** WebAssembly inside thin TypeScript functions.

**Why.** Rules exist once. Supabase gives accounts, database and realtime without a server to maintain.

**Price.** A small TypeScript layer and a binary boundary. The module has no imports, takes about 120 KB and runs in Deno and in the local Supabase runtime; a function on a hosted project is still to be tried.

**Details.** The function makes a fresh instance for every question, so nothing leaks between matches and a crash stays in one request. The module file is built by a script and is not kept in Git; `static_files` in `supabase/config.jsonc` puts it beside the function.

**Revisit** if the module does not load in Supabase.
