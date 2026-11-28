---
title: Body Heading Demo
published: 2022-07-02
tags: [Markdown, Demo]
category: Examples
draft: false
description: "Demo post whose Markdown body starts with a level-one heading, shifting the whole body outline down one level to lock the single-visible-h1 contract on post pages."
---

# This Post Starts With a Level-One Heading

When a post body carries its own `#` heading, the whole body outline shifts one
level deeper (`rehypeDemoteH1`, scoped to post content): the page title stays
the page's single visible `h1`, which both screen-reader navigation and the
a11y scan require. The relative heading structure is preserved, so the post
TOC and anchor ids behave exactly as before the shift.

## Second-Level Heading

Content continues here with a lower-level heading so the outline stays sane:

- the title bar renders as the page's `h1`, always;
- the body's `#` heading renders as an `h2` that keeps its anchor id.

Demo fixtures like this one keep that contract pinned by the site a11y scan.
