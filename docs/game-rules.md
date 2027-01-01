# Dots Game — Rules

Agreed with the owner on 2026-12-31 and 2027-01-01.

## Sheet and moves

1. Players take turns placing one dot of their color on a grid **intersection**, never inside a cell.
2. Every intersection is playable, including the edges and corners.
3. The red vertical margin line is decoration only. Dots can go on it and to the left of it.
4. Sheet sizes: 16×12, 24×16 (default), 32×24. The designs count these as intersections: 24×16 has 384.
   * There are only these three, and they are the same on Windows, web, tablet and phone. A device never changes the size of the sheet: a small screen zooms in and out and moves the sheet.
   * Players on different devices play in one match, on the same sheet and by the same rules.
5. 2–4 players. Pen colors are assigned at random before the match.

## Contours and capture

1. A contour connects neighboring dots of one color, one cell apart: horizontally, vertically or diagonally.
2. A closed contour captures territory only if it has **at least one opponent dot** inside.
3. The score is the exact number of captured opponent dots. Empty area gives no points.
4. Captured dots are blocked and cannot be used in new contours.
5. Closed borders are protected: an opponent cannot capture the dots that form a fixed border.
6. **Maximum area:** the game automatically builds the largest outer contour through all adjoining dots of the player, including diagonals, with no inner dividing lines. An adjoining empty part joins the territory but adds no points.
7. **Empty contour:** a loop with no opponent dots captures nothing. If an opponent later places a dot inside, that dot is captured at once, unless the same move closes the opponent's own capture.

## Turn timer

* Online matches: 60 seconds for every turn, the same for all. Nobody can change it.
* No timer versus bots or on one device.
* A turn is never skipped. A player who does not move in time loses, as in chess. With two players the match ends; with more the others play on.

## End of the match

* The match ends when the sheet is full or when all players accept an offer to finish. The highest score wins.
* A player can surrender and loses. With more than two players, the others continue. *(Assumption for 3–4 players)*
* Equal top scores are a draw. *(Assumption)*

## Modes

* **Quick match:** gathers 2–4 online players. If there are too few after 30 seconds, offer a bot match or keep searching.
* **Friends:** invite by nickname, room code or link. The host picks the sheet size.
* **Bot:** one player against one, two or three bots. Each bot has its own level, so a match can mix easy, medium and hard.
* **One device:** 2–4 named players pass the turn around.

## Controls

* **Windows and web:** the intersection under the cursor is highlighted and a click places the dot immediately. Zoom and pan are available.
* **Tablet and phone:** tapping places a tentative dot. The player can zoom freely, then confirms («Підтвердити хід») or cancels («Скасувати»).

## Settled details

* Free intersections inside captured territory are closed for everybody.
* A player who surrendered or ran out of time in a 3–4 player match is out: the dots and score stay, their turns no longer come, they capture nothing more and cannot win.
* A disconnected player may return while the match lasts. The match is not paused.
* An offer to finish does not stop the clock or the play and expires after 30 seconds. Every other active player must accept; silence is a refusal. A player may repeat an offer only after three more own turns.
* Bots have three levels: easy, medium and hard. The level belongs to each bot, not to the match.

## Open questions

None at the moment. Add new ones here and ask the owner.
