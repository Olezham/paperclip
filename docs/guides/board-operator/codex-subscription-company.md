---
title: Running a company on a Codex subscription
summary: Settings for a small team that runs Paperclip agents on a ChatGPT or Codex subscription
---

Use this guide when agents sign in with a ChatGPT or Codex subscription instead of an OpenAI API key. A subscription records each run at $0, so a dollar budget does not stop the work.

## Shared allowance

Since 14 December 2026, paid ChatGPT and Codex plans share one usage allowance. ChatGPT use and Codex agent runs draw from the same pool. When the allowance is exhausted, Codex reports a reset time. Paperclip holds the affected agents until that reset and shows the reason on the agent.

## Recommended small-team setup

1. Sign in to Codex with the subscription. Do not put an API key on the agent unless you want metered billing.
2. Keep timer heartbeats off. Wake agents from assigned tasks.
3. Set a company token cap and a runtime cap on Costs → Budgets. Also set an attempted-run cap.
4. Leave **Require approval for new hires** on. The default agent limit is 8.
5. Keep the Codex sandbox on (`workspace-write`). Do not enable `dangerouslyBypassApprovalsAndSandbox` for normal work. For a stronger boundary, run the agent in a container.
6. Require a review checklist, and escalate to a person after 2 change-request rounds.
7. Give the CEO one company goal. The CEO may create at most 3 self-assigned issues per heartbeat and 8 per day. Each issue needs a goal and a done criterion. Issues assigned to a report do not count toward that cap.
8. Leave **Managers delegate execution work** on. For a website agency, follow [Set up an agency org](agency-org).
9. Leave **Default skills for all agents** on so new Codex hires receive Caveman and Ponytail. For agents hired earlier, click **Apply default skills to all agents**.

## Codex CLI version

ChatGPT sign-in needs Codex CLI 0.159.0 or newer. The default model `gpt-6.1-sol` needs 0.159.0. Paperclip pins 0.177.4. If the environment test says the CLI is too old, upgrade Codex where the agent runs, then test again.

## Outbound actions

Paperclip does not give agents a Gmail send tool. Codex can still see ChatGPT apps that were connected outside Paperclip. New Codex agents disable those apps and plugins. Sending email, publishing, or deploying still needs a board decision when Paperclip controls the action. A local CLI agent is not a full container boundary. For stronger isolation, run the agent in a sandbox or container.

## Existing companies

Companies created before this change keep their saved hire-approval setting. Turn on **Require approval for new hires** in company settings if it is off. The agent limit defaults to 8. Raise **Maximum agents** if the company already has more agents than that. Existing agents do not receive Caveman and Ponytail until you click **Apply default skills to all agents**.
