# Skill: Blood

Blood changes quickly. Do not write it from memory: ask the installed compiler.

```sh
blood guide            # start here; blood guide list shows topics
blood guide traps      # what does not work yet
blood show --sig NAME  # exact signature
blood pkg search WORD  # before writing a helper
blood lint
```

## Traps met in this project

* `blood check` does not see every ownership error inside a `layer`; `blood test` does. Run both.
* A layer parameter that is used inside its operations must be `move`, not `view`.
* A `catch` arm names the error type in full: `SettingsError.Damaged`, not `.Damaged`.
* A pure package may still *ask* for host services through `needs`; only our script refuses it.
* `Vec.pop` fails on an empty `Vec` instead of returning an `Option`.
* To test a refusal write `(try { m.apply(..)? }) is .Err(.Taken)`.
* `std.text.Char` is a number: compare it directly.

Add a line here when something costs you time.

## Upgrading

Only at the start of a stage, on its own branch:

1. Install the release and read its `UPGRADE.md`.
2. Change `toolchain` in `workspace.blood` and run `blood pkg update`. Change the version in the README as well: in the text and on the button, `docs/media/written-in-blood.png`.
3. Run `./scripts/verify.sh` and compare frames.
4. Record what broke in the pull request, and here if it may bite again.
