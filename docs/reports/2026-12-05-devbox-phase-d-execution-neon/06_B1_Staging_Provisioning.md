# B1 native staging readback

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Exact source: `49e38a0be816eccb2da9fe466aeda74e791cc410`

**STAGING_BLOCKED / BLOCKED_BUDGET**. Two inherited running containers are labelled as the Phase D staging project. The official backend v0.14.1 registry index `sha256:5f619a3fd21620ca746e66cef3022bee208fb18f663182e70dce858484e9f9a0` selects linux/amd64 digest `sha256:437bb79a777e44de4e2126641bc5c62dd1342072292009a7062eca26a5dfe19b`. This matches the local backend and its OCI revision matches the dispatch. PostgreSQL runs from the local pgvector/pg17 digest `sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd`. No matching frontend is present locally. Backend-only native authentication and dispatch remain unproved.

The backend returned `{"status":"ok","checks":{"db":"ok","migrations":"ok"}}` on an in-container loopback readiness read. The owner-only resolved Compose receipt SHA-256 `0d43a64aada0d7a3ad6de6301e842328d87cc766df99c19d8a435109781b8af8` matched. Docker inspect showed one internal bridge, no published ports, privileged mode off, no added capabilities, no Docker socket bind, 1 GiB RAM and 256 PID limits per service, capped JSON logs and restart off. Sampled backend settings had telemetry disabled and empty Cloud, server LLM and mail settings. The IPv4 route table had no default route. A TEST-NET connection probe failed (wget exit 1). Docker embedded DNS was present. Complete live DNS denial, fresh database provenance, independent daemon identity and runtime egress remain unverified. The probe contacted no provider endpoints.

| Disk item | Visible at sampling |
|---|---:|
| Inherited backend writable layer | 16,384 B |
| Inherited PostgreSQL writable layer | 20,480 B |
| Inherited upload bind | 4,096 B |
| Inherited PostgreSQL bind | 75,862,016 B |
| Total visible writable layers and binds | 75,902,976 B |
| New native stack allocation attributable to this execution | 0 B |
| This execution's component fixture | 12,288 B retained ext4 evidence and 1,048,576 B measured transient private tmpfs peak |
| Inherited stack's actual peak since provisioning | NOT_VERIFIED |

The sampled writable bytes exclude images, build cache, logs, download transients and pre-existing retained evidence. Neither container has a storage limit on its writable layer, and the database and uploads bind paths have no demonstrated growth cap. Current free space and load do not prove the 8 GiB peak bound. Private network/PID isolation is available, but disk-backed containment is missing. No additional service, image pull, build or dispatch started. The inherited service lifecycle belongs to its existing owner.

Next dependency is an enforceably bounded ext4-backed lane for all staging writes, including layers, logs, database, uploads and runtime. Reuse the verified backend and PostgreSQL identities, establish exact frontend provenance or prove the documented backend-only auth path, verify fresh database provenance and live egress denial, and then schedule native tasks.

[Exact-version Compose](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/docker-compose.selfhost.yml) · [Exact-version self-host guide](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/SELF_HOSTING.md)
