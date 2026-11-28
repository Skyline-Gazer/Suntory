---
title: Body Heading Demo
published: 2022-07-02
tags: [Markdown, Demo]
category: Examples
draft: false
description: "Demo post whose Markdown body starts with a level-one heading, which Shirone demotes to h2 so the page title stays the single visible h1."
---

# This Post Starts With a Level-One Heading

When a post body carries its own `#` heading, Shirone demotes it to an `h2`
(`rehypeDemoteH1`, scoped to post content), so the page title stays the page's
single visible `h1` — something both screen-reader navigation and the a11y scan
require. Deeper headings keep their level, and the demoted heading keeps its
anchor id.

## Second-Level Heading

Content continues here with a lower-level heading so the outline stays sane:

- the title bar renders as the page's `h1`, always;
- the body's `#` heading renders as an `h2` that keeps its anchor id.

Demo fixtures like this one keep that contract pinned by the site a11y scan.
