# OAuth Setup Navigator

**Composio APM (Integrations) take-home — Gaurav Kumar Singh**

A developer building an AI agent wants their users to connect an app. Before launch they may need their own OAuth app and an approval they can't predict. This tool answers, for any app:

- **How hard is it?** A 1–5 difficulty score, from self-serve in minutes to a security assessment.
- **How long will it take?** Hands-on time, approval wait and time to production, kept separate because they are different problems.
- **What could block me?** Review requirements, the nuances that catch people out, and a fix for each blocker.
- **What can an agent do, and where do I take over?** Every step is tagged *Agent can do*, *You* or *Provider wait*.
- **How sure are we?** Each claim is marked **Tested** (an agent walked the provider's live setup form), **Official docs**, **Community** or **Unverified**, with sources.

## Try it

**Live:** https://gaurav-product.github.io/oauth-setup-navigator/ · **Code:** https://github.com/gaurav-product/oauth-setup-navigator

Or open `index.html` locally.

1. **Library.** Six varied, researched guides: GitHub (1/5), Notion (2), Slack (2), Zoom (3), LinkedIn (easy for sign-in, hard for marketing APIs), and Gmail (5/5, restricted scopes plus a CASA security assessment).
2. **Investigate any app.** Enter a name or website and paste an API key. A free Google Gemini key from aistudio.google.com/apikey works, as does an Anthropic key. The agent researches the app live and opens a shareable guide in about 30–90 seconds.
3. **Share.** Library guides have stable links. A generated guide is compressed into its own link, so no server or account is needed. Every guide also exports to Markdown or prints to PDF.

## How the agent works

```
research pass   model + web search; official docs first, community only to fill gaps
     ↓          returns a guide in a fixed JSON schema with an evidence list
critic pass     downgrades unsourced timelines and caps to "Unverified",
     ↓          fixes vague steps and wrong owners, checks difficulty against approval
validation      schema normalisation; generated guides can never claim "Tested"
```

The same prompts (`agent/prompt.md`, `agent/critic.md`) drive the website and the batch CLI:

```bash
pip install requests
export GEMINI_API_KEY=...            # or ANTHROPIC_API_KEY
python agent/agent.py "HubSpot" "Airtable"
python agent/agent.py --file agent/apps.txt --limit 10   # towards the 100-app library
python agent/build_prompts.py        # after editing the prompts
```

## What I tested, and what I didn't

| What | How | Result |
|---|---|---|
| Live setup forms (GitHub, Google Auth Platform, LinkedIn) | A browser agent opened each signed-in console and read every field, stopping before the final Create/Register button | Captured real fields. GitHub's form now allows **up to 10 redirect URIs** with wildcard matching, while older GitHub docs say one callback URL. LinkedIn **requires a Company Page, and that choice cannot be undone**. |
| Slack, Zoom, Notion consoles | Same attempt | Sign-in walls; recorded as *Not tested*. The guides rely on docs. |
| Website, all pages | Headless Chromium at desktop and mobile widths | No console errors |
| Live-generation pipeline | Full flow (research → critic → validate → save → share link opened in a clean browser) against a **simulated** model response | Works. Model output is HTML-escaped and `javascript:` links are blocked |
| Live generation against a real model | **Not run before submission**: I had no API key. It needs a reviewer's key. | — |

## Decisions and trade-offs

- **No backend; the reviewer brings their own key.** It's free to host, nobody's key is stored, and requests go straight from the browser to the model provider. The cost is friction for the reviewer (pasting a key). In production this becomes a server-side agent with caching per app.
- **Library guides were researched more deeply than live ones.** Live guides are fast and labelled as not human-reviewed. Library guides add a browser walk-through and a human check.
- **Timelines are never invented.** If a provider publishes no review duration, the guide says so.
- **Difficulty is about approval, not code.** Most of the pain is review, not the OAuth handshake itself.

## Getting to 100 apps

`agent/apps.txt` lists 100 OAuth apps. The plan: batch-run the CLI, put every guide in a review queue (a human checks timelines and review requirements), then publish. A weekly browser agent re-walks each console up to the last screen and flags drift, like the GitHub redirect-URI change above. Feedback from developers who used a guide ("my review took 9 days") turns estimates into data over time.

## Files

```
index.html, styles.css, app.js   the website (no build step)
data/guides.js                   the 6 library guides
data/prompts.js                  generated from agent/*.md
agent/agent.py                   batch CLI agent
agent/prompt.md, critic.md       the agent's instructions
agent/apps.txt                   100-app target list
```
