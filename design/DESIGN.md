# Dots Game — Design

Modern stationery: a quiet neutral frame around a white sheet of squared paper, ink-blob dots and pen hatching over captured territory.

* `screens/`: PNG at 2x. `html/`: the same screens as standalone pages that link to each other.

## Theme tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#E9EAEC` | `#26282D` | Screen frame, panels, bars |
| `surface` | `#FEFEFB` | `#34373E` | Lobby, player names and rules |
| `foreground` | `#1D2C63` | `#FFFFFF` | Text, icons, borders, primary button fill |
| `onPrimary` | `#FFFFFF` | `#26282D` | Text on primary buttons and the active player |
| `muted` | `#4B5260` | `#C9CDD5` | Secondary text |
| `divider` | `#C3D6EA` | `#5A5F69` | List dividers |

Default theme: system. The Settings screen switches between System, Light and Dark.

## Sheet (same in both themes)

| Element | Value |
| --- | --- |
| Paper | `#FEFEFB` |
| Grid | `#C3D6EA` |
| Margin line (decorative, 4th vertical line) | `#E98A8A` |
| Next-move marker | `#FFD84D` fill, `#17181C` ring |

| Player | Color | Hatching |
| --- | --- | --- |
| Blue | `#1D4ED8` | diagonal `\` |
| Red | `#D92626` | diagonal `/` |
| Green | `#0B7A43` | horizontal |
| Purple | `#7A2FC4` | vertical |

* Each player has their own hatching angle, so territory does not depend on color alone.
* Dots are slightly uneven ink blobs. Captured dots become hollow rings in their own color.
* The last opponent move has a thin ring in that player's color.
* On the frame, a player's dot sits on a white halo so it stays visible in both themes.

## Type and controls

* **Geologica** (Google Fonts, supports Cyrillic): 400 text, 600 labels and buttons, 800 titles and scores.
* Buttons: 10 px radius, 2 px border, at least 44 px high. Primary is filled, secondary is outlined.

## Layout

Reference sizes: web 1440×900, tablet 834×1194, phone 390×844. The host lobby and rules are taller and scroll.

* **Web:** controls in a left panel, sheet or form on the right. During play the players are on top and the sheet fills the width.
* **Tablet and phone:** controls stack around the sheet. During play a minimap shows the visible part, and the confirm bar stays at the bottom. Three and four players stand on a phone as a grid of two columns, not in one row as in the picture: whole names fit that way. A phone on its side has the sheet over the whole height and a panel on the right.
* **Every screen around a match** goes from the choices at the top to one main button, which stays at the bottom and never scrolls away. A phone on its side puts the heading into the top bar, and all controls fit without scrolling: the menu becomes a grid, and levels, names and half of the rules move to the other side.
* **Rules** take the whole window: four pictures that play themselves, in a row, two by two or one under another, and six short sections under them. With calm effects the pictures stand still, finished.
* **Above a keyboard** only the line being written stays; Enter does what the main button would do.
* **Online** the player on turn has the time left beside the name, in a grid too.

## Screens

| File | Screen |
| --- | --- |
| `main_menu` | Main menu |
| `quick_start_not_enough_players` | Quick match, too few players after 30 seconds |
| `host_lobby` | Friends room for the host: invites, sheet size, turn time |
| `local_setup` | One device: number of players, names, sheet size |
| `game_2_players`, `game_4_players` | Match in progress (online, with timer) |
| `finish_match` | Offer to finish or surrender |
| `match_result` | Final score |
| `rules` | Rules |
| `settings` | Theme choice |

The turn time choice in `host_lobby` is out of date: every online turn has 60 seconds, so leave that control out.

The pictures do not show the search, the room of a guest, the bot setup and the nickname; they follow the same rules in `packages/view`. Where a picture has the main button in the middle of the choices, the rule above wins. Names, scores and the room code are sample data.
