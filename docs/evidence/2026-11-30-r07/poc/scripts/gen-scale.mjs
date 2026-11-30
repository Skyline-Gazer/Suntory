// Deterministic scale-fixture generator (closeout). Writes only inside this
// snapshot directory; 100 synthetic posts with fixed content and CJK tokens.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BODY = `本文は日本語と English が混在するテスト用の長い段落です。相対リンク [guide](/posts/guide/)、そして \`inline code\` を含みます。日本語の句読点。「引用」も含む。

\`\`\`ts
export const n = 42; // fence with | pipe | characters
\`\`\`

> blockquote line
`;
const dir = join(ROOT, "src", "content", "posts");
mkdirSync(dir, { recursive: true });
for (let i = 1; i <= 100; i++) {
  const pad = String(i).padStart(3, "0");
  const day = String((i % 28) + 1).padStart(2, "0");
  writeFileSync(join(dir, `scale-${pad}.md`), `---
title: "Scale Post ${pad} — 合成記事"
description: "Deterministic synthetic post ${pad} for scale measurement. スケール測定用。"
published: 2026-06-${day}
tags: [scale, ${i % 2 ? "even" : "odd"}]
category: Scale
---
# Scale Post ${pad}

Synthetic body ${pad}. MARKER-SCALE-BODY-${pad} を置く。

${BODY}
`);
}
console.log("generated 100 deterministic scale posts");
