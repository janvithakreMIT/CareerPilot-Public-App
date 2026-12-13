# CareerPilot public dashboard

This is the public, read-only static dashboard. Visitors can use its career-planning tools without GitHub accounts or write access to this repository. Changes visitors make in the dashboard are saved only in their own browser.

## Use the dashboard

Open the published GitHub Pages site. The dashboard automatically reads the sanitized
public feed at
`https://raw.githubusercontent.com/janvithakreMIT/CareerPilot-Public-App/main/jobs.json`;
no GitHub account or manual feed configuration is required. Add your own profile in
**Profile & Resume**. Saved legacy Render/API feed URLs are migrated to this public feed,
as are saved raw/GitHub URLs to the private `CareerPilot-Hybrid` repository. The canonical
public URL is persisted in browser settings and imported backups; custom public JSON feed
URLs remain supported. The public repository contains
only public job listings and dashboard assets, never the private scanner profile,
job-agent configuration, or application database.

All published listings appear by default, including jobs with a low local fit score.
Visitors can raise the minimum-fit filter after setting up a profile.
The dashboard's **Feed diagnostics** panel reports the selected feed, HTTP status,
received/parsed/filtered/rendered counts, last successful fetch, and any actionable
error. Use **Retry Feed** to make a fresh request; diagnostics never include profile
data or URL query parameters.

Profile details, resume text, and application stages are stored locally in the browser. Do not enter credentials, passwords, one-time codes, or other sensitive information.

The site source is publicly readable, as required for GitHub Pages on this plan. Visitors do not have permission to change the published site; only repository collaborators can publish changes.
