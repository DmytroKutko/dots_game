# 0008. Online play by asking again, not by Realtime

**Problem.** A match has to reach every player within a moment, on Windows, in a browser and on Android. The server sends every move through Supabase Realtime, but there is no Realtime client for Blood.

**Options.**

1. Write a WebSocket and Phoenix client, or three of them, one for each platform.
2. Ask the server for the state again and again over HTTP.

**Choice.** The second one. `packages/online` decides when to ask, and a host only carries the request.

**Why.** The server already answers every question with the whole state, so a lost answer costs nothing and a player who returns needs no special case. One state machine is tested once for the three platforms. A turn lasts up to 60 seconds, so a delay of about a second is fine.

**Price.** More requests than with Realtime, and another player's dot comes up to about a second late. When many people play, move to Realtime: the messages are already sent by the server.

**A lost connection.** The dot of this player appears at once and waits. Its command has its own number, so it is sent again until the server answers, and it counts once. The game says that there is no connection and hides the clock, because only the server knows the time. A game that was closed comes back into its match after the start.

**The account.** A player has an anonymous account without an e-mail or a password. The server gives the name to the account, compares names without case, and refuses a name that belongs to somebody else. The proof of the account is a refresh token kept on the device. Therefore the same nickname comes back by itself on the same device, and nobody can take it from another one, but after the data of the game is deleted its owner cannot get it back either. A way to move an account would need a second proof, such as a recovery code.
