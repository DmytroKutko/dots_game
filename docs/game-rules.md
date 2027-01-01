# Dots Game — Rules

Agreed with the owner on 2026-12-31 and 2027-01-01.

## Sheet and moves

1. Players take turns placing one dot of their color on a grid **intersection**, never inside a cell.
2. Every intersection is playable, including the edges and corners.
3. The red vertical margin line is decoration only. Dots can go on it and to the left of it.
4. Sheet sizes: 16×12, 24×16 (default), 32×24. The designs count these as intersections: 24×16 has 384.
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

* Online matches: 30 seconds per turn by default.
* The lobby host can choose 30 or 60 seconds.
* No timer versus the bot or on one device. *(Assumption)*
* A turn is never skipped. What happens when time runs out is an open question, see the end of this file.

## End of the match

* The match ends when the sheet is full or when all players accept an offer to finish. The highest score wins.
* A player can surrender and loses. With more than two players, the others continue. *(Assumption for 3–4 players)*
* Equal top scores are a draw. *(Assumption)*

## Modes

* **Quick match:** gathers 2–4 online players. If there are too few after 30 seconds, offer a bot match or keep searching.
* **Friends:** invite by nickname, room code or link. The host picks sheet size and turn time.
* **Bot:** one player against one, two or three bots. Each bot has its own level, so a match can mix easy, medium and hard.
* **One device:** 2–4 named players pass the turn around.

## Controls

* **Web:** the intersection under the cursor is highlighted and a click places the dot immediately. Zoom and pan are available.
* **Tablet and phone:** tapping places a tentative dot. The player can zoom freely, then confirms («Підтвердити хід») or cancels («Скасувати»).

## Settled details

* Free intersections inside captured territory are closed for everybody.
* After a surrender in a 3–4 player match the dots and score stay, that player's turns no longer come, and they cannot win.
* A disconnected player may return while the match lasts. The match is not paused.
* An offer to finish does not stop the clock or the play and expires after 30 seconds. Every other active player must accept; silence is a refusal. A player may repeat an offer only after three more own turns.
* Bots have three levels: easy, medium and hard. The level belongs to each bot, not to the match.

## Open questions

Items marked *(Assumption)* were shown to the owner but not explicitly confirmed.

* What happens when a player's time runs out online? Recommended: that player loses, and with more than two players the others continue. Needed before online play is built.
