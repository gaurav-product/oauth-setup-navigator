// Library guides. Each follows the schema in agent/schema.json.
// Researched on 5 Dec 2026 by an agent (Claude) reading official provider docs,
// and, where an account was signed in, walking the provider's live setup form
// in a real browser up to (never past) the final "Create" button.
window.GUIDE_LIBRARY = [
{
  id: "github",
  app: "GitHub",
  website: "https://github.com",
  category: "Developer tools",
  difficulty: 1,
  difficulty_label: "Easy",
  one_liner: "Self-serve. Register an OAuth app in a few minutes; no approval needed to go live.",
  time: { hands_on: "10–20 min", approval_wait: "None", to_production: "Same day" },
  approval: {
    required: "No",
    summary: "Any user can register an OAuth app and authorize any GitHub user. Listing on GitHub Marketplace is optional and separately reviewed.",
    typical_wait: "None for OAuth; Marketplace listing is a separate, optional review."
  },
  choose_first: [
    { option: "GitHub App (recommended by GitHub)", when: "You need repo-level access, fine-grained permissions, short-lived tokens, or to act without a user present." },
    { option: "OAuth App", when: "You only need to act on behalf of a signed-in user with classic scopes (e.g. read:user, repo)." }
  ],
  prerequisites: ["A GitHub account (or admin rights on the organization that should own the app)", "A homepage URL", "Your redirect URI(s), HTTPS in production"],
  steps: [
    { title: "Open the registration form", detail: "Settings → Developer settings → OAuth Apps → New OAuth App (direct link: github.com/settings/applications/new). Register under an organization if the app belongs to a company, so it outlives any one employee.", owner: "agent", time: "1 min", link: "https://github.com/settings/applications/new" },
    { title: "Fill in name, homepage and description", detail: "The name and description are shown to every user on the consent screen. Use only public information.", owner: "you", time: "3 min" },
    { title: "Add redirect URIs", detail: "The live form (tested 5 Dec 2026) accepts up to 10 redirect URIs and an optional 'Allow wildcard matching'. Leave wildcards off unless you control every possible subdomain and path.", owner: "you", time: "2 min" },
    { title: "Decide on token expiry and device flow", detail: "Tick 'Expire user access tokens' to receive refresh tokens (recommended). Enable Device Flow only for CLIs or devices without a browser.", owner: "you", time: "1 min" },
    { title: "Register, then generate a client secret", detail: "Click Register application, then Generate a new client secret. Copy it straight into your secret manager — GitHub shows it only once.", owner: "you", time: "2 min" },
    { title: "Request the narrowest scopes", detail: "Classic scopes are coarse: 'repo' grants full access to all private repositories. If that is too broad for your users, switch to a GitHub App.", owner: "agent", time: "5 min" }
  ],
  requirements: ["Homepage URL", "At least one redirect URI", "Client secret stored server-side"],
  gotchas: [
    "Organizations can turn on OAuth app access restrictions; their members can authorize your app, but it cannot see org data until an org owner approves it.",
    "Older GitHub docs (including Enterprise Server pages) say an OAuth app can have only one callback URL; the current github.com form allows up to 10.",
    "The client secret is not retrievable after it is generated; rotate it if lost."
  ],
  blockers: [
    { blocker: "Users from a company see no org repositories", fix: "Ask the user to request approval from their org owner (Settings → Third-party access), or ship a GitHub App the org installs." },
    { blocker: "redirect_uri mismatch error", fix: "The redirect_uri in your authorize request must match a registered URI exactly unless wildcard matching is on." }
  ],
  agent_vs_you: {
    agent: ["Open the form and pre-plan every field", "Pick scopes from your feature list", "Generate the authorize URL and test the redirect", "Draft the org-approval message for enterprise customers"],
    you: ["Sign in and click Register (account action)", "Generate and store the client secret", "Decide OAuth App vs GitHub App"]
  },
  evidence: [
    { claim: "Form fields: name, homepage URL, description, up to 10 redirect URIs, wildcard option, device flow, token expiry", status: "tested", source: "Live form at github.com/settings/applications/new, 5 Dec 2026 (walked to the Register button, not submitted)" },
    { claim: "GitHub recommends GitHub Apps over OAuth apps (fine-grained permissions, short-lived tokens)", status: "docs", source: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app" },
    { claim: "Older docs state OAuth apps cannot have multiple callback URLs", status: "docs", source: "https://docs.github.com/en/enterprise-server@3.18/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app" },
    { claim: "Org OAuth app access restrictions require owner approval", status: "unverified", source: "Known GitHub behaviour; not re-checked in this run" }
  ],
  uncertain: ["Whether every GitHub Enterprise Server version supports multiple redirect URIs — likely not on older versions."],
  sources: [
    { title: "Creating an OAuth app — GitHub Docs", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app" },
    { title: "Differences between GitHub Apps and OAuth apps", url: "https://docs.github.com/en/apps/oauth-apps" }
  ]
},
{
  id: "notion",
  app: "Notion",
  website: "https://www.notion.com",
  category: "Productivity",
  difficulty: 2,
  difficulty_label: "Easy–Moderate",
  one_liner: "Create a public connection and ship. Security review only if you want a Marketplace listing.",
  time: { hands_on: "20–40 min", approval_wait: "None to go live; review only for Marketplace listing", to_production: "Same day" },
  approval: {
    required: "Only for Marketplace listing",
    summary: "A public connection (any workspace) works without review. Listing it on the Notion Marketplace requires a Notion security review.",
    typical_wait: "Not published by Notion."
  },
  choose_first: [
    { option: "Public integration ('Any workspace')", when: "Your users bring their own Notion workspaces. This is the right choice for agent products." },
    { option: "OAuth integration scoped to selected workspaces", when: "Pilots with known customers. You cannot widen it later — you would create a new integration." },
    { option: "Internal connection / personal access token", when: "Only your own workspace. Not OAuth." }
  ],
  prerequisites: ["A Notion account and a development workspace", "Redirect URI(s)"],
  steps: [
    { title: "Open the Developer portal", detail: "Build → Public connections → Create new connection.", owner: "agent", time: "1 min", link: "https://www.notion.so/developers/connections" },
    { title: "Choose 'Any workspace' installation scope", detail: "This is the decision you cannot change later. Scoped integrations stay limited to the workspaces picked at creation.", owner: "you", time: "2 min" },
    { title: "Enter name, development workspace and redirect URIs", detail: "These appear on the consent screen and OAuth page picker.", owner: "you", time: "5 min" },
    { title: "Copy client ID and secret", detail: "Store the secret server-side; rotate it if exposed.", owner: "you", time: "2 min" },
    { title: "Build the authorization flow", detail: "Each user completes OAuth individually and picks which pages the connection can see. Design an empty state for 'no pages shared'.", owner: "agent", time: "15–30 min" },
    { title: "Optional: submit for Marketplace listing", detail: "Triggers Notion's security review; Notion emails feedback if changes are needed and you can resubmit.", owner: "provider", time: "Unknown" }
  ],
  requirements: ["Redirect URI", "Connection name and icon", "For Marketplace: listing assets and a security review"],
  gotchas: [
    "Access is page-level, not workspace-level: your agent only sees pages the user selected in the page picker.",
    "If several people in one workspace use your app, each must authorize separately.",
    "A workspace-scoped OAuth integration cannot be converted to 'Any workspace' later."
  ],
  blockers: [
    { blocker: "API returns object_not_found for a page the user can see", fix: "The page was not shared with the connection during OAuth. Send the user back through the page picker." }
  ],
  agent_vs_you: {
    agent: ["Draft listing copy and redirect configuration", "Implement and test the OAuth exchange", "Explain page sharing to end users"],
    you: ["Create the connection while signed in to Notion", "Pick installation scope", "Submit for Marketplace review if wanted"]
  },
  evidence: [
    { claim: "Public connections can be created and used without listing; listing requires a security review", status: "docs", source: "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview" },
    { claim: "To make an app available to any workspace later, create a new integration", status: "docs", source: "https://developers.notion.com/guides/connections-and-tokens/oauth-integrations/overview" },
    { claim: "Each user grants access via the OAuth page picker", status: "docs", source: "https://developers.notion.com/guides/connections-and-tokens/overview" },
    { claim: "Developer portal form", status: "not_tested", source: "Browser session was not signed in to Notion on 5 Dec 2026" }
  ],
  uncertain: ["Marketplace review duration is not published."],
  sources: [
    { title: "Public integrations — Notion Developers", url: "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview" },
    { title: "Choose a connection type — Notion Developers", url: "https://developers.notion.com/guides/connections-and-tokens/overview" },
    { title: "Marketplace listing — Notion Developers", url: "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing" }
  ]
},
{
  id: "slack",
  app: "Slack",
  website: "https://slack.com",
  category: "Communication",
  difficulty: 2,
  difficulty_label: "Moderate",
  one_liner: "Turn on public distribution yourself — no review. The Marketplace is optional and reviewed.",
  time: { hands_on: "30–60 min", approval_wait: "None for unlisted distribution; Marketplace review if listing", to_production: "Same day (unlisted)" },
  approval: {
    required: "Only for Marketplace listing",
    summary: "Unlisted, publicly distributed apps can be installed into any workspace without review. Slack recommends Marketplace listing for commercial apps; that review checks your app against its guidelines.",
    typical_wait: "Not published by Slack; every resubmission resets your place in the queue."
  },
  choose_first: [
    { option: "Unlisted public distribution", when: "Your users install from your product. Fastest path; no review." },
    { option: "Slack Marketplace listing", when: "You want discovery inside Slack, or enterprise buyers expect it." }
  ],
  prerequisites: ["A Slack account and a development workspace (required to create an app — tested)", "HTTPS for every URL your app exposes"],
  steps: [
    { title: "Create the app", detail: "api.slack.com/apps → Create New App, from scratch or from an app manifest. You must be signed in to a workspace.", owner: "you", time: "5 min", link: "https://api.slack.com/apps?new_app=1" },
    { title: "Add OAuth redirect URLs and scopes", detail: "OAuth & Permissions → Redirect URLs, then bot/user token scopes. Request the minimum; each scope is shown at install time.", owner: "agent", time: "10 min" },
    { title: "Use HTTPS everywhere", detail: "Distribution requires SSL on the redirect URL, event subscriptions, interactivity, options-load and slash-command URLs.", owner: "agent", time: "varies" },
    { title: "Implement the OAuth v2 install flow with a state parameter", detail: "Store per-workspace tokens. The state parameter is a Marketplace checklist item for apps touching private data.", owner: "agent", time: "20–40 min" },
    { title: "Activate public distribution", detail: "Manage Distribution → Activate Public Distribution. You get an embeddable 'Add to Slack' button. No review.", owner: "you", time: "2 min" },
    { title: "Optional: submit to the Slack Marketplace", detail: "App settings → Submit to Slack Marketplace. Prepare listing, test plan and agree to policies.", owner: "provider", time: "Unknown" }
  ],
  requirements: ["Redirect URLs over HTTPS", "OAuth v2 flow", "For Marketplace: direct-install URL that 302-redirects to slack.com/oauth/v2/authorize, listing assets, support channel"],
  gotchas: [
    "Many workspaces require admin approval before members can install apps; build an onboarding state for 'waiting for admin'.",
    "Once listed, the live app is locked: changing scopes or configuration needs another review.",
    "Resubmitting during preliminary review puts you back at the end of the queue."
  ],
  blockers: [
    { blocker: "Can't activate distribution", fix: "Check that every configured URL is HTTPS and that the OAuth flow is implemented." },
    { blocker: "Customer's workspace blocks installation", fix: "Send their Slack admin the app's scopes and privacy policy; Slack lets admins approve app requests." }
  ],
  agent_vs_you: {
    agent: ["Write the app manifest (scopes, URLs, events)", "Implement and test OAuth v2 install", "Prepare Marketplace listing copy and test plan"],
    you: ["Sign in and create the app in your workspace", "Click Activate Public Distribution", "Agree to Marketplace terms and submit"]
  },
  evidence: [
    { claim: "Creating an app requires signing in to a Slack account", status: "tested", source: "api.slack.com/apps?new_app=1 showed a sign-in wall when no session was present, 5 Dec 2026" },
    { claim: "Unlisted distribution needs no review; listed apps are reviewed", status: "docs", source: "https://docs.slack.dev/app-management/distribution/" },
    { claim: "All app URLs must support SSL for distribution", status: "docs", source: "https://docs.slack.dev/app-management/distribution/" },
    { claim: "Published Marketplace apps are locked until re-review", status: "docs", source: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide" },
    { claim: "Resubmission resets queue position", status: "docs", source: "Slack Trailhead: Submit your app to the Slack Marketplace" }
  ],
  uncertain: ["Marketplace review duration is not published by Slack."],
  sources: [
    { title: "App lifecycle & distribution — Slack", url: "https://docs.slack.dev/app-management/distribution/" },
    { title: "Slack Marketplace review guide", url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide" },
    { title: "Slack Marketplace app checklist", url: "https://api.slack.com/docs/slack-apps-checklist" }
  ]
},
{
  id: "zoom",
  app: "Zoom",
  website: "https://zoom.us",
  category: "Meetings",
  difficulty: 3,
  difficulty_label: "Moderate–Hard",
  one_liner: "Free to build, but any user outside your own Zoom account needs a reviewed (published or unlisted) app.",
  time: { hands_on: "1–2 hours", approval_wait: "Review required for external users; duration not published", to_production: "Days to weeks (estimate)" },
  approval: {
    required: "Yes, for users outside your Zoom account",
    summary: "Private apps work only for users in your own Zoom account. Beta sharing with outside users is limited and needs Zoom's approval. Published and unlisted apps go through functional and security review, including scope minimization.",
    typical_wait: "Zoom does not publish a duration. A 2020 forum reply from Zoom staff said 'a couple of days' — treat as outdated."
  },
  choose_first: [
    { option: "General app (OAuth), unlisted", when: "Your customers install from your product; no Marketplace discovery needed. Still reviewed." },
    { option: "General app (OAuth), published", when: "You want to be listed in the Zoom App Marketplace." },
    { option: "Private app", when: "Internal use within your own Zoom account only. No review." }
  ],
  prerequisites: ["A Zoom account (a free account can publish apps)", "Production redirect URL", "Privacy policy, support and documentation URLs", "Test account credentials for reviewers"],
  steps: [
    { title: "Build a General app", detail: "Zoom App Marketplace → Develop → Build App → General app → Create.", owner: "you", time: "5 min", link: "https://marketplace.zoom.us/" },
    { title: "Set OAuth redirect URL and scopes", detail: "Zoom issues separate development and production credentials. Request only the scopes you use — reviewers will ask you to remove extras.", owner: "agent", time: "15 min" },
    { title: "Test with development credentials", detail: "Add the app to your own account (Add App Now → Allow).", owner: "agent", time: "20–40 min" },
    { title: "Prepare listing and security information", detail: "App icon, cover image, screenshots, documentation URL, privacy policy, and a description of how data from each scope is used and protected.", owner: "agent", time: "30–60 min" },
    { title: "Write a test plan with reviewer credentials", detail: "An insufficient test plan is a common reason for rejection. Use a test account with placeholder data.", owner: "agent", time: "20 min" },
    { title: "Choose audience and submit", detail: "Publish → external users (reviewed) or users within my account (no standard review). Validate app domains.", owner: "you", time: "5 min" },
    { title: "Answer review notes, then publish", detail: "If you chose 'publish this app myself', click Approve on the Build Apps page after approval.", owner: "provider", time: "Unknown" }
  ],
  requirements: ["Minimal scopes with justification", "Privacy policy and documentation URLs", "Test plan and test credentials", "Listing assets"],
  gotchas: [
    "Private and beta apps cannot join meetings hosted by other accounts.",
    "Beta authorization URLs are time-limited (testing window up to 90 days including two extensions) and become invalid once you publish.",
    "Marketplace submission asks for listing assets even if your app has no user interface."
  ],
  blockers: [
    { blocker: "Review asks you to remove scopes", fix: "Map every scope to a feature in your security write-up; drop the rest before resubmitting." },
    { blocker: "Rejected for test plan", fix: "Provide working test credentials and step-by-step test cases for each feature." }
  ],
  agent_vs_you: {
    agent: ["Draft the scope-to-feature justification and security answers", "Write the test plan", "Generate listing copy and screenshot checklist"],
    you: ["Create the app while signed in", "Provide a reviewer test account", "Accept the Marketplace developer agreement and submit"]
  },
  evidence: [
    { claim: "Private apps are not reviewed and work only inside the developer's account", status: "docs", source: "https://developers.zoom.us/docs/platform/key-concepts/" },
    { claim: "Public apps undergo functional and security review incl. scope evaluation", status: "docs", source: "https://developers.zoom.us/docs/distribute/app-review-process/" },
    { claim: "Test plan is a common rejection reason", status: "docs", source: "https://developers.zoom.us/docs/distribute/app-submission/common-rejection-issues/" },
    { claim: "90-day beta testing window including extensions", status: "docs", source: "https://developers.zoom.us/docs/distribute/app-submission/authorization-url-faq/" },
    { claim: "Free accounts can publish", status: "community", source: "Zoom developer forum answer" },
    { claim: "Build form", status: "not_tested", source: "Browser session was not signed in to Zoom on 5 Dec 2026" }
  ],
  uncertain: ["Current review duration is not published; time estimate here is a rough guess."],
  sources: [
    { title: "App Review Process — Zoom Developers", url: "https://developers.zoom.us/docs/distribute/app-review-process/" },
    { title: "Key concepts — Zoom Developers", url: "https://developers.zoom.us/docs/platform/key-concepts/" },
    { title: "Publish — Zoom Developers", url: "https://developers.zoom.us/docs/build-flow/publish/" },
    { title: "Common rejection issues — Zoom Developers", url: "https://developers.zoom.us/docs/distribute/app-submission/common-rejection-issues/" }
  ]
},
{
  id: "linkedin",
  app: "LinkedIn",
  website: "https://www.linkedin.com",
  category: "Social / Marketing",
  difficulty: 4,
  difficulty_label: "Easy → Hard",
  one_liner: "Sign-in and posting as a member are self-serve. Company-page and ads APIs need vetting and are business-only.",
  time: { hands_on: "30 min (self-serve products)", approval_wait: "None for self-serve; vetting for Community Management / Advertising APIs", to_production: "Same day (sign-in) · weeks+ (marketing APIs, estimate)" },
  approval: {
    required: "Depends on the product",
    summary: "Sign In with LinkedIn (OpenID Connect) and Share on LinkedIn are available to all developers. Community Management and Advertising APIs need an access request, company and use-case vetting, a Development tier first, then a Standard tier upgrade with a screen recording.",
    typical_wait: "Not published by LinkedIn."
  },
  choose_first: [
    { option: "Sign In with LinkedIn (OIDC) + Share on LinkedIn", when: "Your agent signs users in or posts as the member (w_member_social)." },
    { option: "Community Management API", when: "Your agent manages company pages, comments or analytics. Registered legal organizations, commercial use only." },
    { option: "Advertising API", when: "Ads management. Requires partner-level qualification." }
  ],
  prerequisites: ["A LinkedIn Company Page to associate with the app (required by the create form — tested)", "A Page admin to verify the association", "Privacy policy URL", "App logo (square, ≥100px)"],
  steps: [
    { title: "Create the app", detail: "linkedin.com/developers/apps/new: app name, LinkedIn Page, privacy policy URL, logo, agree to API Terms. The Page link cannot be undone once saved.", owner: "you", time: "10 min", link: "https://www.linkedin.com/developers/apps/new" },
    { title: "Verify the app with a Page admin", detail: "Send the verification link to a Page admin. Individual developers must select LinkedIn's default Company page instead.", owner: "you", time: "Minutes to days (depends on your admin)" },
    { title: "Add products", detail: "Products tab → Sign In with LinkedIn using OpenID Connect and Share on LinkedIn are self-serve.", owner: "you", time: "2 min" },
    { title: "Configure redirect URLs and test", detail: "Auth tab → Authorized redirect URLs. Test with openid, profile, email and w_member_social.", owner: "agent", time: "15 min" },
    { title: "Request gated APIs only if needed", detail: "Community Management: fill the access request form; LinkedIn vets your company and use case; start at Development tier; integrate fully; then request Standard tier with a screen recording.", owner: "provider", time: "Unknown" }
  ],
  requirements: ["Company Page association", "Privacy policy URL", "Logo", "For gated APIs: registered legal organization, supported commercial use case, verified organization"],
  gotchas: [
    "The Company Page you pick at creation cannot be changed later.",
    "Some API products must be the only product on an app; plan separate apps for gated products.",
    "If Development tier access is rejected, LinkedIn asks you to create a new app and reapply."
  ],
  blockers: [
    { blocker: "Community Management request button is greyed out", fix: "It needs a dedicated app; create a new app with no other products and request there." },
    { blocker: "Denied for identity vetting", fix: "Submit a vetting appeal via LinkedIn's developer Contact form." }
  ],
  agent_vs_you: {
    agent: ["Draft the use-case description for the access request", "Implement OIDC sign-in and test", "Prepare the Standard-tier screen-recording script"],
    you: ["Create the app and pick the Company Page", "Get a Page admin to verify", "Submit access requests and appeals as the legal organization"]
  },
  evidence: [
    { claim: "Create form requires a LinkedIn Page (irreversible), privacy policy URL, logo and terms agreement", status: "tested", source: "Live form at linkedin.com/developers/apps/new, 5 Dec 2026 (not submitted)" },
    { claim: "Sign In with LinkedIn and Share on LinkedIn are self-serve / auto-enabled", status: "docs", source: "https://www.linkedin.com/help/linkedin/answer/112189" },
    { claim: "Community Management APIs: access request, vetting, legal organizations, commercial use only", status: "docs", source: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review" },
    { claim: "Standard tier upgrade needs a screen recording", status: "docs", source: "LinkedIn API partner support guide (Microsoft Learn)" },
    { claim: "Community Management must be the only product on its app", status: "unverified", source: "Partner support FAQ text was truncated in search results" }
  ],
  uncertain: ["Exact vetting duration.", "Whether Community Management must be the sole product on the app (seen in a truncated FAQ)."],
  sources: [
    { title: "Getting access — LinkedIn (Microsoft Learn)", url: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access" },
    { title: "Community Management App Review", url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review" },
    { title: "LinkedIn API partner support guide", url: "https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide" }
  ]
},
{
  id: "gmail",
  app: "Google (Gmail API)",
  website: "https://developers.google.com/gmail/api",
  category: "Email",
  difficulty: 5,
  difficulty_label: "Very hard",
  one_liner: "Reading mail uses restricted scopes: app verification plus a third-party CASA security assessment, renewed yearly.",
  time: { hands_on: "1–3 days of preparation", approval_wait: "Brand 2–3 business days · sensitive 10 business days · restricted ~6 weeks + security assessment", to_production: "6+ weeks; often longer" },
  approval: {
    required: "Yes for sensitive or restricted scopes",
    summary: "Unverified apps using sensitive or restricted scopes are capped at 100 new users over the project's lifetime. Most Gmail scopes (including reading email) are restricted: verification plus an annual CASA security assessment by an authorized lab, run in parallel.",
    typical_wait: "Google's estimates: 2–3 business days (brand), 10 business days (sensitive), 6 weeks (restricted). The security assessment has no stated timeline. Estimates are not guaranteed."
  },
  choose_first: [
    { option: "Least-privilege scope", when: "Check whether a sensitive scope (e.g. gmail.send) covers your feature before asking for a restricted one (e.g. gmail.readonly). It changes weeks of review into days." },
    { option: "Internal user type", when: "Only users in your own Google Workspace organization — verification is not needed." },
    { option: "Stay in Testing", when: "Prototypes with named test users; refresh tokens expire after 7 days in this mode." }
  ],
  prerequisites: ["A Google Cloud project", "A verified domain you own, with a public homepage", "A privacy policy that meets Google's Limited Use requirements", "A demo video showing each scope in use (for sensitive/restricted review)", "Budget and time for a CASA assessment (restricted scopes)"],
  steps: [
    { title: "Create or pick a Cloud project", detail: "One project per production app; every OAuth client in a project requesting restricted scopes must be ready when you submit.", owner: "agent", time: "5 min", link: "https://console.cloud.google.com/auth/overview" },
    { title: "Run the Google Auth Platform setup", detail: "Get started → App information → Audience → Contact information → Finish → Create (wizard tested 5 Dec 2026).", owner: "you", time: "10 min" },
    { title: "Branding: homepage, privacy policy, authorized domains", detail: "Verify domain ownership in Search Console. Brand verification takes about 2–3 business days.", owner: "you", time: "30 min + wait" },
    { title: "Data Access: declare scopes", detail: "Declared scopes are grouped as non-sensitive, sensitive or restricted, which tells you which review applies.", owner: "agent", time: "15 min" },
    { title: "Clients: create a Web application OAuth client", detail: "Add authorized redirect URIs; store the secret server-side.", owner: "you", time: "5 min" },
    { title: "Test in Testing mode", detail: "Audience → add test users. Expect 7-day refresh-token expiry while in Testing.", owner: "agent", time: "30 min" },
    { title: "Publish to production and submit for verification", detail: "Verification Center → submit. Provide scope justifications and the demo video. Watch the Trust & Safety email thread.", owner: "you", time: "1–2 hours" },
    { title: "Restricted scopes: complete the CASA security assessment", detail: "Google contacts you when it is time; an authorized assessor issues a Letter of Validation. Repeat every year.", owner: "provider", time: "Weeks; no stated timeline" }
  ],
  requirements: ["Verified domain + homepage", "Privacy policy (Limited Use)", "Scope justification per scope", "Demo video", "CASA Letter of Validation (restricted)"],
  gotchas: [
    "The 100-user cap for unverified apps covers the project's whole lifetime and cannot be reset.",
    "Adding scopes during review means resubmitting all materials.",
    "IMAP/SMTP access counts as the broadest Gmail scope; reviewers may require you to move to the Gmail API.",
    "Security assessment is annual — budget it as a recurring cost."
  ],
  blockers: [
    { blocker: "Verification stuck with no reply", fix: "Developers on Google's forum report weeks without updates. Reply on the existing verification email thread and keep Verification Center materials complete; there is no published SLA." },
    { blocker: "Rejected for minimum scope", fix: "Show why a narrower scope cannot deliver the feature, or switch to it." }
  ],
  agent_vs_you: {
    agent: ["Classify your scopes and suggest narrower ones", "Draft scope justifications and the demo-video script", "Check homepage and privacy policy against Google's requirements", "Track verification emails and deadlines"],
    you: ["Verify domain ownership", "Record the demo video", "Submit for verification and sign the CASA engagement", "Pay for and complete the security assessment"]
  },
  evidence: [
    { claim: "Wizard steps: App information → Audience → Contact information → Finish", status: "tested", source: "console.cloud.google.com Google Auth Platform, 5 Dec 2026 (not submitted)" },
    { claim: "Review estimates: brand 2–3 business days, sensitive 10 business days, restricted 6 weeks", status: "docs", source: "https://support.google.com/cloud/answer/13463817" },
    { claim: "100 new-user lifetime cap for unverified apps", status: "docs", source: "https://support.google.com/cloud/answer/13463817" },
    { claim: "Restricted scopes need an annual CASA security assessment", status: "docs", source: "https://support.google.com/cloud/answer/13465431" },
    { claim: "Most Gmail scopes (incl. reading email) are restricted; gmail.send is sensitive", status: "community", source: "https://nango.dev/docs/api-integrations/google-shared/google-security-review.md" },
    { claim: "Real cases pending for months without a CASA invitation", status: "community", source: "https://discuss.google.dev/t/proveerai-oauth-verification-pending-since-august-28-no-trust-safety-email-or-status-update/408431" },
    { claim: "Refresh tokens expire after 7 days in Testing", status: "unverified", source: "Known Google behaviour; not re-checked in this run" }
  ],
  uncertain: ["CASA cost depends on tier and lab.", "Actual timelines vary widely from Google's estimates."],
  sources: [
    { title: "OAuth verification FAQ — Google Cloud", url: "https://support.google.com/cloud/answer/13463817" },
    { title: "Restricted scope verification — Google", url: "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification" },
    { title: "Security assessment (CASA) — Google Cloud", url: "https://support.google.com/cloud/answer/13465431" }
  ]
}
];
