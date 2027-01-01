# Skill: From plan to pull request

1. Read the task in `docs/plans/` and the skills for its area.
2. Show the owner a short plan when the task changes what was approved. Otherwise start.
3. Create a branch from the latest `develop`.
4. Test, code, commit, in small steps.
5. Run `./scripts/verify.sh`. For interface changes, look at the result on the affected hosts.
6. Review the diff with [`code-review.md`](code-review.md).
7. Update the documents the change makes wrong: rules, plan, skills, decisions.
8. Push and open a pull request into `develop`. Watch CI. The owner merges.
