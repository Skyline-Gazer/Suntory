# Phase C closure readback

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**D0_CHECKPOINT_RECOVERY_PASS** for the deployed bytes and live checkpoint. On 2026-12-05 at 04:43 UTC, the remote Phase C review ref resolved to evidence commit `7ccd7107c47c6e54da42736905b88cf6fde2816e`. Its manifest verified all 35 deployed source files against the installed release identified as V6 `6fed38bcc626925ab3c058d08645807fc9b3e8b5`. The original V6 Git object was unavailable in the local product repo. This is byte verification through the Phase C evidence snapshot and historical independent approval. The baseline backup hash manifest passed 11/11. Phase C previously rehearsed restoring the old wrappers and C1 user units atomically while preserving both release trees. No restore or qualification rerun took place here.

| Installed file | SHA-256, matches C4 |
|---|---|
| devbox-disk-check | 413768035ad68ee9fe4e2970afb195707fed9744bded37fbc916d3f8970254a5 |
| devbox-install | c1a8df4f08a680c63d22a484b5c6bcc701f87120345090f029954cf5cc6f0157 |
| devbox-clean | 8e3902b229b1fd1d7f7e2a2cd6a4c1fbacea1304af1e40d90cbfdd38b368b513 |
| devbox-disk-check.service | cc05c6a2df9ad48f56544ed899f2a57598475919b9d5ee59f38e8bf4bbb5ce3e |
| devbox-disk-check.timer | 3230565e3078678f6219bec25e1c3a3cd45ae68bacbfbf633f5b0e90cff40dc0 |

Timer enabled and active, no drop-ins, five-minute interval; service accepts 0/10/11/12. Journal runs at 04:23:07, 04:28:17, 04:33:27 and 04:38:28 UTC all reported 100.0% user quota. 04:33 recorded a reminder with journal delivery and desktop notification timeout. Most recent probe exited 12, accepted by systemd.

Multica stayed at the Phase C start time (Dec 4 12:40:20 UTC), live executable 0.14.1, revision `49e38a0be816eccb2da9fe466aeda74e791cc410`, executable SHA-256 `9f5cfa3d241f27335460fb0b9114c558de00dbea1a6ca9864d822e11188005e5`. Its cgroup is the active user `tern-remote.service`, whose main PID is distinct from Multica. The config SHA-256 remains `734e2908d2fef26c8bf0203c298590f1e941a0e1aa4f14151b2b12f875f7099d`; DevBox policy fingerprint remains `dd3d01a578e66bfb1805981f5bf6a5772428da2e3b4d54791e21d2b481aa6425`. Existing Suntory checkout is at `923da07e4b897c3b0040c3647809bf9b6f302f09` with four existing modifications. Canonical main remains `9df2a1a2ebe895c277ea267434476acff7758fd6`; dev advanced since C0 to `2c8c9160f077295af1b396564a8eb928dfea109c`. No dependency installation or product change was needed for readback.
