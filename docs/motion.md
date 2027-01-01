# Motion

Every animation of the game: how long it takes, how it moves, and what is left of it with calm effects. Calm effects are on when the system asks for reduced motion. The numbers live in the code of `packages/view`; change them there and here together.

"Follows at rate r" means that a value covers `1 - e^(-r * dt)` of the remaining way each frame, so every frame rate shows the same motion. Nothing here blocks input.

## Sheet

| What | Time and easing | Calm |
| --- | --- | --- |
| Lines of the paper draw on, one after another | 0.5 s each, ease in-out; they tremble and settle by 1.6 s | Fade in, 0.25 s |
| A dot drops | Falls 0.13 s, squashes, wobbles out by 1.2 s | Grows, 0.18 s |
| Ink ring and specks around a fresh dot | 0.55 s, from 0.12 s after the move | None |
| Ring around the last dot | Glides at rate 11, breathes slowly | Stands at the dot |
| Dots breathe | Endless slow turn | None |
| Contour of a captured territory | 0.4 to 1.0 s by its length, from 0.14 s after the move, ease in-out | Fades in, 0.25 s |
| Fill | 0.6 s, from 45 % of the contour | Fades in, 0.25 s |
| Hatching sweeps in | 0.35 s a line, from 40 % of the contour, ease out | Fades in, 0.25 s |
| Captured dots turn hollow one after another | 0.32 s each, nearest to the move first | At once |
| "+N" rises | 1.5 s, from 0.5 s after the contour starts | Stands and fades |
| Territory absorbed by a larger one | Fades out, 0.35 s (contour 0.3 s) | The same |
| Target under the pointer | Size at rate 16 in and 24 out | The same |
| Links to neighbours from the target | Rate 14 in, 30 out | The same |
| Free crossings swell near the pointer | Rate 9 | None |
| "Not here" cross and shake | 0.6 s | The cross without the shake |
| Zoom | Rate 13 | The same |
| Pan past the edge springs back | Rate 14 | The same |

## Around the sheet

| What | Time and easing | Calm |
| --- | --- | --- |
| Elements of the screen arrive one by one | 0.45 s each, 0.06 s apart, ease out | At once |
| Highlight glides to the next player | Spring, 0.26 s in front and 0.46 s behind | At once |
| Scores roll | At least two points a second, rate 5 when far | At once |
| Button under the pointer fills with ink from where it entered | Spring, 0.34 s in and 0.30 s out | At once |
| Button pressed | Spring, 0.12 s down and 0.42 s back | At once |
| One screen changes into another | Ink covers the window and uncovers the next screen | At once |
| Choice in a row of options | The highlight glides like the one of the players | At once |
| Short message | Slides in, stays, fades | Fades |
| Result after the last move | The sheet stays in sight for 1.5 s first | The same |
| Demo match in the menu | Plays itself, then the ink wipes the sheet | Stands still |
| Dot of the title | Drops and bounces above the letters | Stands still |
| Theme changes | 0.22 s, ease in-out | The same |
| Clean page for a rematch | 0.5 s | Fades |

## Ink

| What | Time and easing | Calm |
| --- | --- | --- |
| Pen trail behind the pointer | Dries in 0.38 s, at most 300 points long | None |
| Loose drops beside a fast pen | 0.45 to 0.85 s | None |
| Drops linked into a small contour | 1.15 s | None |
| Splash of a click outside the sheet | 0.35 to 0.6 s | None |
| Celebration of a single winner | Falls up to 4.2 s in the winner's color | None |
