A cloud bill spikes overnight. Someone's deploy did it, but finding out whose means an hour of cross-referencing billing dashboards, deploy logs and Git history, and the answer is often "probably something we shipped last week?". I built costblame to do that investigation automatically, every time.

It is one Go binary and one SQLite file. It watches cloud spend, listens to CI/CD webhooks, and when a cost anomaly appears it ranks the deploys most likely to have caused it, with a score you can read factor by factor. A result looks like this:

> *PR #847 by @alice, 6 h before the spike, confidence 0.86*

## How it works

<figure class="fig">
<svg viewBox="0 0 640 300" role="img" aria-label="Billing data and deploy webhooks flow into an embedded store; the correlation engine scores anomaly and deploy pairs, then writes a narrative and sends alerts; human feedback flows back into scoring">
<defs><marker id="ahc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>
<rect x="20" y="10" width="190" height="50" rx="6" class="box"/><text x="115" y="31" class="t">Cloud billing API</text><text x="115" y="47" class="s">pulled every 15 min</text>
<rect x="430" y="10" width="190" height="50" rx="6" class="box"/><text x="525" y="31" class="t">CI/CD webhooks</text><text x="525" y="47" class="s">GitHub · GitLab · ArgoCD</text>
<rect x="20" y="95" width="190" height="50" rx="6" class="box"/><text x="115" y="116" class="t">Anomaly detection</text><text x="115" y="132" class="s">median + MAD baseline</text>
<rect x="430" y="95" width="190" height="50" rx="6" class="box"/><text x="525" y="116" class="t">Deploy receivers</text><text x="525" y="132" class="s">202 in ~1 ms, enrich later</text>
<rect x="170" y="180" width="300" height="50" rx="6" class="box hl"/><text x="320" y="201" class="t">SQLite: the blame graph</text><text x="320" y="217" class="s">anomaly ◀ scored edge ▶ deploy</text>
<rect x="20" y="245" width="190" height="45" rx="6" class="box"/><text x="115" y="272" class="t">Scorer (4 factors)</text>
<rect x="245" y="245" width="150" height="45" rx="6" class="box"/><text x="320" y="272" class="t">Narrative</text>
<rect x="430" y="245" width="190" height="45" rx="6" class="box"/><text x="525" y="264" class="t">Alerts + feedback</text><text x="525" y="280" class="s">Slack · API · TUI</text>
<line x1="115" y1="60" x2="115" y2="93" class="ln" marker-end="url(#ahc)"/>
<line x1="525" y1="60" x2="525" y2="93" class="ln" marker-end="url(#ahc)"/>
<path d="M115 145 V165 H230 V178" class="ln" marker-end="url(#ahc)"/>
<path d="M525 145 V165 H410 V178" class="ln" marker-end="url(#ahc)"/>
<path d="M170 205 H115 V243" class="ln" marker-end="url(#ahc)"/>
<line x1="210" y1="267" x2="243" y2="267" class="ln" marker-end="url(#ahc)"/>
<line x1="395" y1="267" x2="428" y2="267" class="ln" marker-end="url(#ahc)"/>
<path d="M525 245 V205 H472" class="ln" marker-end="url(#ahc)"/>
</svg>
<figcaption>One process: two collectors feed the store, the engine turns events into blame, people confirm or dismiss it.</figcaption>
</figure>

1. **Detect.** For each cloud service, costblame keeps a rolling 30-day baseline of daily spend. It flags a day as an anomaly only when the robust z-score is above 3.5 *and* spend rose by at least 20%.
2. **Collect deploys.** Each CI/CD system posts a webhook. The receiver checks the signature, answers `202 Accepted`, and fetches the pull request, author and changed files in the background.
3. **Score.** For every anomaly, each deploy from the 72 hours before it is scored on four factors.
4. **Explain.** High-confidence results get a two-to-three-sentence explanation, written by any LLM you configure or by a template if you don't.
5. **Alert and learn.** Alerts go to Slack or any webhook. Confirming a blame makes future scoring sharper; dismissing one records the false positive.

## Decisions worth explaining

**Median and MAD, not mean and standard deviation.** A past spike inflates the mean and the standard deviation, which hides the next spike. The median and the median absolute deviation barely move. The second condition, a minimum 20% increase, filters out "statistically unusual but nobody cares" jumps on services that cost a few cents.

**A score you can read.** The confidence is a weighted sum of four named factors, all stored on the result:

| Factor | Weight | Meaning |
|---|---|---|
| Time | 40% | how close the deploy landed before the spike |
| Service | 30% | whether the changed files touch the service that spiked |
| Tags | 20% | whether cost-allocation tags match the deploy's team and environment |
| History | 10% | whether this author has caused confirmed spikes on this service before |

An alert also always requires a service match. Timing and history alone can add up to a high score, but then nothing links the deploy to the service that spiked.

**Skip a factor you can't evaluate; don't guess it.** An earlier version scored missing tags as a neutral 0.5. That quietly added 0.10 to every score and capped the maximum at 0.90. Now a factor without data is skipped, the remaining weights are rescaled, and each result shows the effective weights, so the numbers always add up.

**One commit is one deploy.** A deploy's id comes from the repository and the commit, never from the webhook delivery. Redeliveries, several workflows finishing for one commit, and the raw-then-enriched update all land on one row, so a single merge can't appear as four competing suspects. The deploy time keeps the *earliest* event, so a nightly job re-running an old commit can't make it look freshly deployed.

**Alerts through an outbox.** A result is marked as alerted only after a notifier accepts it. If Slack is down, the alert stays queued and is retried for up to 48 hours. Delivery is at-least-once by design: losing an alert is worse than sending one twice.

**SQLite, on purpose.** A few rows per poll and one row per deploy is far inside SQLite's comfort zone, and it keeps the product to one binary plus one file. No queue, no broker: goroutines and channels do the fan-in, SQLite does the durability.

**Interfaces at every boundary.** Billing sources, deploy sources, narrative generators and notifiers are small Go interfaces. The correlation engine imports no vendor SDK, so a new cloud or CI system is a new adapter, not a fork.

## Try it

```bash
go install github.com/prem0x01/costblame/cmd/costblame@latest
costblame migrate   # create the database
costblame serve     # start the daemon
costblame tui       # browse blames in the terminal
```

It needs CGO for SQLite, and a URL your CI/CD can reach for webhooks. There's also a Docker Compose setup in the repository.
