# Searching Atlas

Use `rg -n --max-columns 180 'pattern' .` for source searches. It respects
the repository's ignore rules and includes new, untracked source files.
For tracked files only, `git grep -n -I -e 'pattern'` also works.

A recursive `grep -r 'pattern' .` can scan gigabytes of local datasets, SQLite files,
screenshots, and generated exports. When investigating those artifacts,
target the relevant file or directory explicitly.
