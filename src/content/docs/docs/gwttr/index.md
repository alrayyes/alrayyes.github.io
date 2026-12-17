---
title: "Overview"
sidebar:
  order: 0
---

A proof-of-concept Go client for [wttr.in](https://wttr.in/), the weather
service you can curl. Give it a location, and it prints the current conditions
there as coloured ASCII art.

## Requirements

To run a released binary you need nothing at all. The builds are static, with
`CGO_ENABLED=0`. Linux and Windows get x86-64, i386 and arm64 archives, and
macOS gets x86-64 and arm64.

To build it yourself you need **Go 1.27 or newer**. That's the version in
`go.mod`, and it's what CI builds with.

Working on it needs more than that — the tooling list is in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Installation

Download an archive for your platform from
[the latest release](https://github.com/alrayyes/gwttr/releases/latest), unpack
it, and put the `gwttr` binary somewhere on your `PATH`.

Or build from source:

```shell
go build ./cmd/gwttr
```

Or install it straight into your Go bin directory:

```shell
go install github.com/alrayyes/gwttr/cmd/gwttr@latest
```

Or run it straight from the multi-arch (amd64/arm64) image on GHCR, with no
Go on your machine at all:

```shell
docker run --rm ghcr.io/alrayyes/gwttr:latest honolulu
```

The image runs non-root already (distroless's own `nonroot` user) and needs
no writable filesystem, so it's safe to run locked down further:

```shell
docker run --rm --cap-drop=ALL --security-opt=no-new-privileges --read-only \
  --memory=64m --cpus=0.5 \
  ghcr.io/alrayyes/gwttr:latest honolulu
```

## Usage

With no arguments it reports on Honolulu:

```shell
./gwttr
```

```text
Weather report: honolulu

   \  /       Partly cloudy
 _ /"".-.     +29(30) °C
   \_(   ).   ↙ 30 km/h
   /(___(__)  16 km
               0.0 mm
```

Give it a location for anywhere else. Quote anything with a space in it:

```shell
./gwttr berlin
./gwttr "new york"
```

`./gwttr --help` lists the flags, and `./gwttr --version` reports the release
you're running.

This is a command, not a library. The packages behind it live under `internal/`,
so they're documented for whoever works on the repo rather than published for
anyone to import.

## Reports

Every push to `main` publishes the test and coverage reports:

- [Test results][tests] as JUnit XML
- [Coverage][cov] as an HTML view, built by `ReportGenerator`: a summary and a
  sortable table
- [Coverage][cov-xml] as Cobertura XML

[tests]: https://apis.ryankes.eu/gwttr/reports/tests/junit.xml
[cov]: https://apis.ryankes.eu/gwttr/reports/coverage/
[cov-xml]: https://apis.ryankes.eu/gwttr/reports/coverage/coverage.xml

## Contributing

Everything about working on this — the tooling, the git hooks, how the checks
run and how a release is cut — is in [CONTRIBUTING.md](CONTRIBUTING.md). Short
version: `bun install`, branch, one change per pull request, and commit under
[Conventional Commits](https://www.conventionalcommits.org/), because those
subjects pick the next version number.

## Licence

[GNU GPLv3](https://choosealicense.com/licenses/gpl-3.0/)
