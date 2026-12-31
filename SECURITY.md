# Security policy

## Supported versions

Only the [latest release](https://github.com/Summit-W/CheckThat/releases/latest) is supported. Fixes are published as a new version.

## Reporting a vulnerability

Report a vulnerability privately on GitHub: **Security → Report a vulnerability** ([open the form](https://github.com/Summit-W/CheckThat/security/advisories/new)). Do not describe it in a public issue.

Include:

- the version and the affected part (server, Android app, desktop widget, installer),
- the steps to reproduce the problem and its impact,
- a suggested fix, if available.

Do not include access tokens, addresses of servers or personal data. The project is maintained by one person in their spare time; reports are handled as soon as possible.

## Scope

The server communicates over unencrypted HTTP by design and is intended for a local network, a VPN or an HTTPS reverse proxy; see [Make it reachable](deploy/README.md#2-make-it-reachable). Risks that arise only from exposing its port to the internet are not considered vulnerabilities.
