# 0003. Own store, built-in dependency injection

**Problem.** We want explicit state management and dependency injection. Blood has no library like BLoC or GetIt.

**Options.** Change state directly in the interface code. Write a large framework. Write a small store and use the language for the rest.

**Choice.** `dots.store`: an event goes in, a pure reducer changes the state, effects come out as data. Ports are `service`s, implementations are `layer`s, hosts join them with `provide`.

**Why.** The interface library already works with messages, so the store fits it directly. A missing implementation is a compile error.

**Price.** Results of effects return as events, which is a few more lines than a direct call.

**Revisit** if several features must share one state.
