# 0009. Notes between the game and the device, and the network of the system

**Problem.** The game needs HTTPS and a place for its settings. The TLS and HTTP of Blood 0.0.30 call themselves unaudited and not ready for production, and they do not exist in WebAssembly. A package that asks for files cannot be built for a browser at all.

**Choice.** The game never touches the device. It puts notes into a list, plain text with a kind in the first line: `ask` (send a request) and `keep` (save the settings). The host takes them, and brings back `answer` and `kept`. `packages/bridge` writes and reads the notes.

| Platform | Network | Settings |
| --- | --- | --- |
| Windows | WinHTTP, `hosts/windows/native/net.c` | `%APPDATA%` |
| Browser | `fetch` | `localStorage` |
| Android | `HttpURLConnection` | `SharedPreferences` |

The host says `opens` when it can show a page in a browser; the menu then has a button to the project on GitHub, and a press sends `open` with the address. Windows and the browser do, Android does not. Windows opens nothing but `https://` addresses.

Two more pairs carry an invitation: `copy` puts a link or a code on the clipboard and `copied` says whether it worked; `place` tells where the game opens in a browser and `room` which room a link leads to. A link looks like `https://…/dots_game/#CODE`. The part after `#` never reaches the server of the page.

**On Android** the window announces itself before its View does, and a View that is not attached drops every event. `GameActivity` therefore starts the notes through `View.post`.

**Why.** Every system already has a client with maintained TLS, certificates and proxies. Text crosses the border to C, JavaScript and Java in the same way, so the three hosts need only one small function in each direction. Requests run beside the frames and never stop the picture.

**Price.** A little C, JavaScript and Java. Every note is copied, which does not matter at a few notes a second.

**Revisit** when Blood has an audited TLS that also works in a browser.
