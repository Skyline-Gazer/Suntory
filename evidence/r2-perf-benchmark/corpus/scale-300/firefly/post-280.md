---
title: Benchmark Post 280
published: 2020-10-07
description: Synthetic benchmark post 280 used for the Suntory Round 2 performance baseline.
tags: [performance, benchmark]
category: engineering
draft: false
---
Synthetic benchmark post 280 for the Suntory Round 2 performance baseline. This paragraph is
deliberately long enough to exercise paragraph shaping, hyphenation and line breaking without
depending on any external asset.

## Overview

The corpus is generated deterministically so every target renders the same words, headings,
lists and code fences. Differences in output therefore come from the generator or theme, not
from content volume drift. Post 280 keeps a stable unique token so pages are not deduplicated.

### Details

A second-level discussion with inline `code`, a [link](https://example.com/post/280), and
**bold** plus *emphasis* runs. The body intentionally avoids images so the measurement is not
confounded by per-target image optimisation pipelines; that limitation is disclosed in the
methodology document.

- first bullet for post 280
- second bullet with `inline code`
- third bullet with a [relative link](/about/)

1. ordered step one
2. ordered step two
3. ordered step three

| metric | value | unit |
| --- | --- | --- |
| posts | 280 | count |
| body | synthetic | kind |
| tags | fixed | set |

> A blockquote used to exercise block-level rendering. It carries no external references.

```js
export function post280(input) {
  const doubled = input * 2;
  return { id: 280, doubled, ok: doubled > 0 };
}
```

## Closing

Final paragraph for post 280. It exists so the rendered document has a predictable trailing
block and a stable word count across every target under test.
