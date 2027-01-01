# Skill: Testing

* Test first. A test's name is a sentence about behaviour.
* Reducers: send an event, check the state and the effects. No layers needed.
* The client of the server: take the request out of the state, give it an answer, check what it does next. No network needed.
* Screens: drive `dots.view.App` with messages and frames, as in `app_tests.blood`.
* Rules: a test per rule and random matches with `verify`.
* View: approved frames rendered offscreen.
* Long suites are split into independent groups that run at the same time with `BLOOD_JOBS` limited. Never drop a test to save time.
