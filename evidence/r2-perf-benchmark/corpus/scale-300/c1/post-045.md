---
title: "Benchmark Post 045"
published: "2020-02-15"
declaredId: "post-045"
description: "Synthetic benchmark post 045 used for the Suntory Round 2 performance baseline."
tags:
  - design
  - hugo
---
Synthetic benchmark post 045 for the Suntory Round 2 performance baseline. This paragraph is
deliberately long enough to exercise paragraph shaping, hyphenation and line breaking without
depending on any external asset.

## Overview

The corpus is generated deterministically so every target renders the same words, headings,
lists and code fences. Differences in output therefore come from the generator or theme, not
from content volume drift. Post 045 keeps a stable unique token so pages are not deduplicated.

### Details

A second-level discussion with inline `code`, a [link](https://example.com/post/045), and
**bold** plus *emphasis* runs. The body intentionally avoids images so the measurement is not
confounded by per-target image optimisation pipelines; that limitation is disclosed in the
methodology document.

- first bullet for post 045
- second bullet with `inline code`
- third bullet with a [relative link](/about/)

1. ordered step one
2. ordered step two
3. ordered step three

| metric | value | unit |
| --- | --- | --- |
| posts | 045 | count |
| body | synthetic | kind |
| tags | fixed | set |

> A blockquote used to exercise block-level rendering. It carries no external references.

```js
export function post045(input) {
  const doubled = input * 2;
  return { id: 45, doubled, ok: doubled > 0 };
}
```

## Closing

Final paragraph for post 045. It exists so the rendered document has a predictable trailing
block and a stable word count across every target under test.
