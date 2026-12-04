# DevBox Shared Environment Candidate Rule
- Use `~/workspace/tmp` (`TMPDIR`) for ephemeral build/install scratch, never `/tmp` tmpfs.
- Use `devbox-install` for project dependency installation.
- Never place persistent stores, credentials, unique Git objects, or required evidence inside `~/workspace/tmp`.
