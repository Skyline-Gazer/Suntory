// Single source of truth for Q-SP qualification obligations. The analysis report,
// coverage matrix, tests and runner all consume this registry; no second obligation list.
export const OBLIGATIONS = [
	{
		id: "QSP-OB-01",
		requirement: "Documented exit semantics 0=PASS, 1=FAIL, 2=INCOMPLETE, 3=BASELINE; usage errors 64.",
		refs: "G-P11-10; SEC-R11-16; RH-31",
	},
	{
		id: "QSP-OB-02",
		requirement: "Positive leak detection on every retained output surface (HTML, JSON, feed, search, LLM, assets, cache, tarball).",
		refs: "G-P11-20; SEC-R11-14; SEC-R11-16; RH-31",
	},
	{
		id: "QSP-OB-03",
		requirement: "Negative clean fixture passes only when every required surface and positive control is present.",
		refs: "G-P11-15; G-P11-19; SEC-R11-16",
	},
	{
		id: "QSP-OB-04",
		requirement: "Missing dist, missing required artifact, zero-byte artifact and missing required surface are named failures, never silent.",
		refs: "G-P11-11; G-P11-12; G-P11-19",
	},
	{
		id: "QSP-OB-05",
		requirement: "Corrupt compressed artifact and unreadable artifact produce INCOMPLETE with an explicit reason.",
		refs: "G-P11-11; G-P11-13; SEC-R11-16",
	},
	{
		id: "QSP-OB-06",
		requirement: "Unsupported archive/compression format is detected; it cannot be silently counted as clean or ordinary binary.",
		refs: "G-P11-13; G-P11-25; SEC-R11-16",
	},
	{
		id: "QSP-OB-07",
		requirement: "Gzip text payloads are inflated and scanned; a corrupted payload is INCOMPLETE.",
		refs: "G-P11-13; SEC-R11-14; SEC-R11-16",
	},
	{
		id: "QSP-OB-08",
		requirement: "Binary assets are counted and disclosed as NOT_VERIFIED, never scanned as text and never reported as verified clean.",
		refs: "G-P11-13; G-P11-25; SEC-R11-14",
	},
	{
		id: "QSP-OB-09",
		requirement: "HTML/list surface forbids protected body and attachment markers.",
		refs: "G-P11-20; G-P11-22; SEC-R11-01; SEC-R11-15",
	},
	{
		id: "QSP-OB-10",
		requirement: "JSON/metadata surface forbids protected body and attachment markers.",
		refs: "G-P11-20; G-P11-32",
	},
	{
		id: "QSP-OB-11",
		requirement: "RSS/Atom feed surface forbids protected body and attachment markers.",
		refs: "G-P11-20; G-P11-21",
	},
	{
		id: "QSP-OB-12",
		requirement: "Pagefind/search fragment surface forbids protected body markers, including gzip fragments.",
		refs: "G-P11-20; G-P11-24; RH-31",
	},
	{
		id: "QSP-OB-13",
		requirement: "llms.txt/llms-full surface forbids protected body and attachment markers.",
		refs: "G-P11-20; OD-04/OD-06; RH-19",
	},
	{
		id: "QSP-OB-14",
		requirement: "Text assets are scanned; opaque binary assets are explicitly NOT_VERIFIED.",
		refs: "G-P11-22; G-P11-25; SEC-R11-15",
	},
	{
		id: "QSP-OB-15",
		requirement: "Build/cache artifacts inside the scan root are scanned on every surface; a cache leak fails.",
		refs: "G-P11-23; G-P11-52; SEC-R11-14d",
	},
	{
		id: "QSP-OB-16",
		requirement: "Tarball boundaries are traversed; entry leaks fail, unsafe entry paths and nested archives are INCOMPLETE.",
		refs: "G-P11-40; G-P11-45; SEC-R11-12",
	},
	{
		id: "QSP-OB-17",
		requirement: "Surface-specific public-field allowlists permit only declared metadata fields and reject fields on any other surface.",
		refs: "G-P11-21; OD-02/OD-05; SEC-R11-14b",
	},
	{
		id: "QSP-OB-18",
		requirement: "Legacy protected-content negative fixtures (plaintext body, password, album manifest) fail closed.",
		refs: "OD-02/OD-05; P2-NEW-OD-01/02; RH-13; RH-29",
	},
	{
		id: "QSP-OB-19",
		requirement: "Removed/legacy surfaces are explicitly checked for absence; a present removed path fails and a clean absence is recorded as a control.",
		refs: "P2-NEW-OD-05; SP-10/SP-12; SEC-R11-16",
	},
	{
		id: "QSP-OB-20",
		requirement: "Every incomplete scan carries machine-readable incomplete_reasons; INCOMPLETE always exits 2.",
		refs: "G-P11-10; G-P11-11; SEC-R11-16",
	},
	{
		id: "QSP-OB-21",
		requirement: "Known false-PASS families are rejected: zero-byte required, unscanned required, wrong-surface positive control, empty/vacuous tree, invalid mode/spec.",
		refs: "SEC-R11-16; G-P11-18; G-P11-19",
	},
	{
		id: "QSP-OB-22",
		requirement: "Baseline mode reports expected known-defect hits as BASELINE/3; acceptance mode fails them; a missing expected hit is INCOMPLETE/2.",
		refs: "G-P11-10; SEC-R11-16; SEC-R11-01",
	},
	{
		id: "QSP-OB-23",
		requirement: "Required surfaces are enumerated and must exist; a whole missing output family cannot pass by omission.",
		refs: "G-P11-15; G-P11-19",
	},
	{
		id: "QSP-OB-24",
		requirement: "Spec and CLI arguments are fail-closed (unknown marker/field/surface/mode/path escape) and usage errors exit 64.",
		refs: "G-P11-18; SEC-R11-16",
	},
	{
		id: "QSP-OB-25",
		requirement: "Root and nested symlinks are rejected or contained; symlink escape is INCOMPLETE.",
		refs: "G-P11-14; G-P11-17; SEC-R11-16",
	},
	{
		id: "QSP-OB-26",
		requirement: "Evidence is reproducible and integrity-checked: provenance SHA, fixture spec, self-tests, coverage matrix, actual logs and SHA256SUMS.",
		refs: "G-P11-01; G-P11-02; RH-31",
		covered_by: "results/qualification.json; coverage-matrix.tsv; SHA256SUMS; logs/self-tests.log",
	},
	{
		id: "QSP-OB-27",
		requirement: "Retained positive controls prove each output family was actually scanned, not merely present.",
		refs: "G-P11-19; G-P11-15",
	},
];
