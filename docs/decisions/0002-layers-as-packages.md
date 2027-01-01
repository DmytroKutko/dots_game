# 0002. Clean Architecture layers are packages

**Problem.** Boundaries that live only in a document get broken.

**Options.** Folders in one package with a convention. Separate packages with declared dependencies and capabilities.

**Choice.** Separate packages. Pure ones declare `caps: []`.

**Why.** The compiler refuses an undeclared dependency and host access that a pure package provides itself.

**Price.** More manifests. One gap remains: the compiler lets a pure package ask for host services in `needs`, so `scripts/check-boundaries.sh` looks for that in CI.

**Revisit** when Blood can forbid this by itself.
