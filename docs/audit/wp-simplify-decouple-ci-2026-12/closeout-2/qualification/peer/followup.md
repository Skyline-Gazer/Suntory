# Peer range evidence extract

The GC rejected the original attribution and verdicts. Six unique records are triggered by the theme chain. This extract covers range parsing only. Original report SHA-256 278b0687c92e2b0a2c7bfdc3724cfbece6edb127d860f697d2067d85334d1f5b

## Tailwind OR peer range

- Raw range: `>=3.0.0 || >=4.0.0 || insiders`.
- Resolved peer: tailwindcss@4.3.5 in both managers.

| Arm | Semver valid | Satisfies 4.3.5 | Classification |
| --- | --- | --- | --- |
| `>=3.0.0` | true | true | stable-arm-satisfied |
| `>=4.0.0` | true | true | stable-arm-satisfied |
| `insiders` | false | null | non-semver-token |

- Stable-arm combination: `>=3.0.0 || >=4.0.0`; valid true; satisfies 4.3.5 true.
- Full raw range is semver-verifiable: false. Non-semver token remains: `insiders`. No waiver.

## Three npm alias closure specs

| Alias key | Raw spec | Resolved name | npm version | pnpm version | Satisfied |
| --- | --- | --- | --- | --- | --- |
| string-width-cjs | `npm:string-width@^4.2.0` | string-width | 4.2.3 | 4.2.3 | true |
| strip-ansi-cjs | `npm:strip-ansi@^6.0.1` | strip-ansi | 6.0.1 | 6.0.1 | true |
| wrap-ansi-cjs | `npm:wrap-ansi@^7.0.0` | wrap-ansi | 7.0.0 | 7.0.0 | true |

- Unique alias specs: 3; all satisfied: true; closure issues after alias parsing: 0.

