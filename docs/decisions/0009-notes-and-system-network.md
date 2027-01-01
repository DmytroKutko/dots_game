# 0009. Notes between the game and the device, and the network of the system

**Problem.** The game needs HTTPS and a place for its settings. The TLS and HTTP of Blood 0.0.30 call themselves unaudited and not ready for production, and they do not exist in WebAssembly. A package that asks for files cannot be built for a browser at all.

**Choice.** The game never touches the device. It puts notes into a list, plain text with a kind in the first line: `ask` (send a request) and `keep` (save the settings). The host takes them, and brings back `answer` and `kept`. `packages/bridge` writes and reads the notes.

| Platform | Network | Settings |
| --- | --- | --- |
| Windows | WinHTTP, `hosts/windows/native/net.c` | `%APPDATA%` |
| Browser | `fetch` | `localStorage` |
| Android | `HttpURLConnection` | `SharedPreferences` |

**Why.** Every system already has a client with maintained TLS, certificates and proxies. Text crosses the border to C, JavaScript and Java in the same way, so the three hosts need only one small function in each direction. Requests run beside the frames and never stop the picture.

**Price.** A little C, JavaScript and Java. Every note is copied, which does not matter at a few notes a second.

**Revisit** when Blood has an audited TLS that also works in a browser.
