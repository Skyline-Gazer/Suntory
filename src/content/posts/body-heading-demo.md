---
title: Body Heading Demo
published: 2022-07-02
tags: [Markdown, Demo]
category: Examples
draft: false
description: "Demo post whose Markdown body starts with a level-one heading, locking the single-visible-h1 contract on post pages."
---

# This Post Starts With a Level-One Heading

When a post body carries its own `#` heading, the title bar above must **not**
repeat an `<h1>`: the page would then have two visible level-one headings, which
both screen-reader navigation and the a11y scan treat as a structural error.

## Second-Level Heading

Content continues here with a lower-level heading so the outline stays sane:

- the title bar renders as a plain `div` when the body already has an `h1`;
- otherwise the title bar is promoted to the page's single `h1`.

Demo fixtures like this one keep that contract pinned by the site a11y scan.
