# Skill: Testing

* Test first. A test's name is a sentence about behaviour.
* Reducers: send an event, check the state and the effects. No layers needed.
* Use cases: `provide` a small layer that answers or fails as the test needs.
* Data packages: in-memory services such as `std.sys.MemFs`.
* Rules: a test per rule and random matches with `verify`.
* View: approved frames rendered offscreen.
* Long suites are split into independent groups that run at the same time with `BLOOD_JOBS` limited. Never drop a test to save time.
