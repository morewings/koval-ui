# GEMINI.md

> **CRITICAL RULE #1 — NEVER COMMIT OR MUTATE GIT STATE**: Never commit anything. Read-only git operations (`git status`, `git diff`, `git log`, `git show`, `git blame`, `git branch`) are allowed; all git write/mutating operations (`git commit`, `git add`, `git push`, `git pull`, `git fetch`, `git merge`, `git rebase`, `git reset`, `git revert`, `git checkout`, `git switch`, `git restore`, `git clean`, `git stash`, `git tag`, etc.) are **strictly forbidden**.

All project architecture, tech stack details, coding standards, CSS/SSR rules, and verification commands are maintained in [AGENTS.md](./AGENTS.md) as the single source of truth.

- In **Google Antigravity**, `AGENTS.md` is loaded automatically alongside this file, and workspace skills/hooks live under `.agents/`.
- In standalone **Gemini CLI** or tools that only read `GEMINI.md`, read and follow `./AGENTS.md` in full before making any changes.
