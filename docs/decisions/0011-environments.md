# 0011. `dev` is a container, `prod` is hosted

**Problem.** Development must not touch the accounts and matches of real players, and must work without the internet.

**Choice.** `DOTS_ENV` is chosen when the game is built.

| | `dev`, the default | `prod` |
| --- | --- | --- |
| Server | Supabase in Docker on this computer | The hosted Supabase project |
| Address and key | Asked from the running container | `.env.prod`, which is not in Git |
| Account and settings on a device | Separate | Separate |

`scripts/server-env.sh` writes `server.json` beside the game. It takes the publishable key only and refuses a secret one: what a player may do is decided by the database and the functions, not by hiding the key.

**Why.** The same migrations and functions run in both, so a match that works in `dev` works in `prod`. One file beside the game means that the code has no conditions about environments.

**Price.** On Android both builds have the same application ID, so a phone holds one of them at a time.
