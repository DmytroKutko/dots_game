# Skill: Design and motion

[`design/DESIGN.md`](../../design/DESIGN.md) has the tokens; `design/html` has exact sizes and texts.

* We call the playing field the sheet («листок»): a page of squared paper, not a board. Use `sheet` in code and documents.
* Everything moves: smoothly, independent of the frame rate, interruptible, and never blocking input.
* Ink and notebook: dots drop with a small squash and an ink ring, contours draw themselves, hatching sweeps in, captured dots turn hollow one after another, "+N" flies up, scores roll, rows come in one by one.
* Each animation is listed in `docs/motion.md` (written with the first sheet) with its duration, easing and calm version.
* Calm effects: no trail, splash, wipe or stagger, only short fades. On by default when the system asks for reduced motion.
* Every animation exists on all platforms. If one cannot, tell the owner and write a decision record.
* `draw` may run several times for one frame, so it never changes state.
* `v.canvas` takes at most 256 strokes and 128 triangles. Stack canvases or use `v.tris`.
* Touch: a tap places a tentative dot, then confirm or cancel. Mouse: hover highlights, a click places at once.
* Layout depends on the viewport, never on the platform. Nothing is clipped from 360 points wide upwards.
