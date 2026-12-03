---
title: "Benchmark Post 293"
published: "2020-10-20"
declaredId: "post-293"
description: "Synthetic benchmark post 293 used for the Suntory Round 2 performance baseline."
tags:
  - astro
  - cjk
---
Synthetic benchmark post 293 for the Suntory Round 2 performance baseline. This paragraph is
deliberately long enough to exercise paragraph shaping, hyphenation and line breaking without
depending on any external asset.

## Overview

The corpus is generated deterministically so every target renders the same words, headings,
lists and code fences. Differences in output therefore come from the generator or theme, not
from content volume drift. Post 293 keeps a stable unique token so pages are not deduplicated.

### Details

A second-level discussion with inline `code`, a [link](https://example.com/post/293), and
**bold** plus *emphasis* runs. The body intentionally avoids images so the measurement is not
confounded by per-target image optimisation pipelines; that limitation is disclosed in the
methodology document.

- first bullet for post 293
- second bullet with `inline code`
- third bullet with a [relative link](/about/)

1. ordered step one
2. ordered step two
3. ordered step three

| metric | value | unit |
| --- | --- | --- |
| posts | 293 | count |
| body | synthetic | kind |
| tags | fixed | set |

> A blockquote used to exercise block-level rendering. It carries no external references.

```js
export function post293(input) {
  const doubled = input * 2;
  return { id: 293, doubled, ok: doubled > 0 };
}
```

## Closing

Final paragraph for post 293. It exists so the rendered document has a predictable trailing
block and a stable word count across every target under test.
