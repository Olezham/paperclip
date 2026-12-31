---
title: Set up an agency org that delegates and reviews websites
summary: Hire a CEO with CTO, Marketing, and Sales reports, keep delegation on, and review website work before it reaches the board
---

Use this guide when a company builds client websites and the CEO currently does the work alone.

## What to turn on

1. Open **Company settings**.
2. Leave **Managers delegate execution work** on.
3. Leave **Review website deliverables before the board** on.
4. Keep timer heartbeats off. Assignment wakes the report.

## Org

Hire this tree:

- CEO
- CTO, reports to CEO
- Marketing, reports to CEO, role CMO
- Sales, reports to CEO
- QA, reports to CTO

Give each agent a capability line the CEO can match, for example "Builds client websites" or "Writes hooks and campaign copy".

You can also install the optional **Web Agency** team from the teams catalog.

## Skills

Leave **Default skills for all agents** on. New hires then receive Caveman and Ponytail. Caveman keeps internal comments terse. It does not shorten website copy, outreach, or other customer text. Ponytail keeps code small and still requires the website quality items.

To give those two skills to agents who were already hired, open **Company settings** and click **Apply default skills to all agents**. That adds the skills and keeps skills the agent already has.

Install these catalog skills into the company, then assign them:

| Agent | Skills |
| --- | --- |
| CEO | `task-planning`, `paperclip-converting-plans-to-tasks` |
| CTO | `client-website` |
| Marketing | `design-critique` |
| QA | `website-review` |

Codex agents already receive the Paperclip coordination skill at runtime. They still need the website skills assigned before those procedures load.

## Instructions for an existing company

Existing agents keep the instructions they were hired with. Paste the matching text into each agent's `AGENTS.md`.

CEO:

```
You are the CEO. When reports exist, delegate execution work to the right report. Assign website work to the CTO, research and hooks to Marketing, and proposals to Sales. Create a child task, assign it, link the goal, and write "Done when …". Do not build the client site yourself.
```

CTO, Marketing, Sales, and QA:

```
When a task is assigned to you, check it out and start in this heartbeat. For website work, follow the client-website or website-review skill. Do not return a raw unstyled draft.
```

## Website quality loop

A website task should not reach the board as a raw first draft.

1. Marketing writes the hook and copy.
2. CTO builds the page from that copy, with a hero, CTA, mobile layout, and real imagery.
3. QA renders the page, takes desktop and mobile screenshots, and scores the review checklist.
4. Failed items go back with concrete fixes. After 2 change-request rounds, the review escalates to a person.
5. A person approves the page after the agent review passes.

## Check that delegation is working

Open a website task assigned to the CEO. If a report should do that work, the task page shows a warning that names the report. Reassign the task, or ask the CEO to create a child task for that report.
