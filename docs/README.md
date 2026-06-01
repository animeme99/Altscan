# AltIntel Documentation

This folder is the single documentation root for the product and build process.

## Canonical Files

| Path | Purpose |
|---|---|
| `spec/SOURCE_OF_TRUTH_INDEX.md` | Durable documentation index and reading order |
| `spec/ALTINTEL_AGENT_DOCS.md` | Canonical English product and agent specification |
| `spec/BUILD_PLAN_AND_STACK.md` | Stack, phase plan, deployment, and test plan |
| `spec/AGENT_TEAM_AND_COORDINATION.md` | Sub-agent ownership and coordination rules |
| `spec/PAGE_DASHBOARD_TERMINAL.md` | Dashboard market terminal UI spec |
| `spec/PAGE_SCANNER.md` | Scanner UI, filters, action labels, and tradeability behavior |
| `spec/PAGE_MARKET_LAB.md` | Market Lab deep research workspace spec |
| `spec/PAGE_DEEP_ANALYSIS.md` | Adaptive `/analysis/:symbol` deep analysis workspace |
| `spec/RISK_TRADEABILITY_PLAYBOOK_INTELLIGENCE.md` | Cross-page tradeability, playbook, contradiction, and danger layer |
| `DEPLOYMENT_VPS.md` | VPS backend deployment, reverse proxy, and Cloudflare Pages setup |
| `BUILD_COORDINATION.md` | Current implementation ownership, boundaries, and API contracts |
| `config/coinglass_endpoint_registry.yml` | Machine-readable CoinGlass endpoint registry |
| `appendices/source-links.md` | Official reference links |
| `spec/split/` | Redirect stubs for older split document names |

Agents should read `spec/SOURCE_OF_TRUTH_INDEX.md` first, then `spec/ALTINTEL_AGENT_DOCS.md`, then the page or subsystem file relevant to the change. For deployment work, read `DEPLOYMENT_VPS.md`; for implementation work, read `BUILD_COORDINATION.md` before editing code.

