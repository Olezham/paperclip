---
name: website-review
description: >
  Review a website deliverable with desktop and mobile screenshots, score a
  checklist, and send concrete fixes back until the page passes.
key: paperclipai/bundled/quality/website-review
recommendedForRoles:
  - qa
  - designer
  - cto
tags:
  - website
  - review
  - qa
  - screenshots
---

# Website review

Review the rendered page. Do not approve from source code alone.

## When to use

- A website or landing page is ready for review.
- You are the review-stage participant on a website task.

## Review steps

1. Open the delivered page or preview URL. If it is a local HTML file, serve it and open it in a browser.
2. Capture a desktop screenshot at about 1280px wide and a mobile screenshot at about 390px wide. Use Playwright or another available browser tool.
3. Score every item on the task review checklist. Typical items: specific hero hook, visible CTA, required sections, mobile layout, real imagery, no placeholder copy.
4. If any item fails, request changes. Name the failed item, the screenshot evidence, and the exact fix.
5. If every item passes, approve and attach the screenshots.
6. Post findings on your review task and mark that review done. Do not require writes to a parent task.

## Fail examples

- "Make it better" is not a finding. "Hero headline is 'Welcome'. Replace it with the client offer and audience." is a finding.
- A desktop-only screenshot is not enough. Capture mobile too.
