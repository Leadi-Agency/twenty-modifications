# Leadi's modifications to Twenty

[Leadi](https://leadi.nl) hosts a modified version of [Twenty](https://github.com/twentyhq/twenty), the open-source CRM,
for its clients. Twenty is licensed under the AGPL-3.0. Section 13 of that license asks whoever runs a modified version
over a network to offer its users the source of that version. This repository is that offer: it holds everything we
change, and the login screen of our CRM links here.

## What runs

The unmodified Twenty image of the version named in the `FROM` line of
[`Dockerfile.twenty-uncapped`](Dockerfile.twenty-uncapped), with the changes in this repository applied on top when the
image is built. The source of Twenty itself is at https://github.com/twentyhq/twenty, under the tag `twenty/<version>`
(for example `twenty/v2.65.1`).

## What we change

| Change | Where |
|---|---|
| The limit of 5 workspaces on a self-hosted instance is raised. Only a constant in AGPL-licensed code changes; the files Twenty marks `/* @license Enterprise */` are untouched. | `Dockerfile.twenty-uncapped` |
| The database upgrade at startup gets a longer query timeout, so migrations on large tables can finish. | `Dockerfile.twenty-uncapped` |
| Branding: the icons, the logo on the loading screen and in emails, the page titles, the app name in the web manifest, the page description and the welcome text. On the login screen the second logo and the links to Twenty's own terms and privacy policy are hidden, and a link to this repository is added. | `huisstijl/pas-toe.mjs` |

Comments in the files are in Dutch.

## Build it yourself

```bash
docker build -f Dockerfile.twenty-uncapped -t twenty-leadi .
```

The build fails on purpose when a change no longer fits a new version of Twenty.

## How this stays current

Our deployment updates this repository automatically, before a new version goes live. Earlier versions are in the
history. Do not expect pull requests to be merged here: this is a copy of what we run.

## License and trademarks

The code in this repository is licensed under the AGPL-3.0, see [LICENSE](LICENSE). The Leadi name and logo
(`huisstijl/beeldmerk.svg`, `huisstijl/beeldmerk.png`) are trademarks of Leadi; the license does not grant rights to
them. "Twenty" and the Twenty logo are trademarks of Twenty.com, PBC. Leadi is not affiliated with or endorsed by Twenty.
