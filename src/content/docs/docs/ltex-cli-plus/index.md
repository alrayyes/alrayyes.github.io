---
title: "Overview"
sidebar:
  order: 0
---

A Debian-based container image bundling [ltex-cli-plus](https://github.com/ltex-plus/ltex-ls-plus),
built once and reused by CI grammar checks instead of every consuming repo
downloading and unpacking the same 319 MB tarball on every run.

## Why this exists

`ltex-ls-plus` ships no official Docker image - its GitHub releases carry only
platform tarballs, and `ghcr.io/ltex-plus/ltex-ls-plus` 401s on every tag
lookup (either unpublished or still mid-flight upstream). Each repo running
a grammar check in CI was fetching and extracting the same tarball fresh on
every single run.

Consumed by more than one of this account's own CI pipelines, each running
the same grammar check.

## Image

```text
ghcr.io/alrayyes/ltex-cli-plus:<ltex-ls-plus version>
ghcr.io/alrayyes/ltex-cli-plus:latest
ghcr.io/alrayyes/ltex-cli-plus:<ltex-ls-plus version>-fix1
```

A `-fix1` tag is an older release rebuilt with the current `Dockerfile`, for
when the bare tag predates a fix to it (see `CONTRIBUTING.md`).

Nothing is published until `tests/smoke-test.sh` shows the build passing clean
prose and failing a spelling mistake.

The entrypoint is `ltex-cli-plus` itself - run it the same way you would the
unpacked binary:

```sh
docker run --rm -v "$PWD:/work" -w /work ghcr.io/alrayyes/ltex-cli-plus:19.0.0 \
  --client-configuration=.ltex.json README.md
```

It doesn't need root. A read-only mount is enough, so you can run it as yourself:

```sh
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/work:ro" -w /work \
  ghcr.io/alrayyes/ltex-cli-plus:19.0.0 --client-configuration=.ltex.json README.md
```

### Why the image also ships `git` and `node`

A CI job that runs `container: <image>` (GitHub Actions and Forgejo Actions
alike) executes every step inside that container's own filesystem, not the
runner's. `actions/checkout` is a JavaScript action, so it needs a `node`
runtime to execute at all, and it shells out to `git` to actually fetch the
repository - neither is optional for checkout to run. Baking both into the
image means a consumer can go straight from `container: ghcr.io/alrayyes/
ltex-cli-plus:<version>` to `actions/checkout` with no package-install step
in between; without them, every consumer would otherwise install the same
two packages themselves, on every single run.

Override the entrypoint (`options: --entrypoint ""` on GitHub Actions and
Forgejo alike) to run anything other than `ltex-cli-plus` itself in that
container.

## Keeping it current

The pinned version lives in `Dockerfile`'s `ARG LTEX_VERSION`.
`.github/workflows/check-upstream.yml` runs weekly, compares that pin
against `ltex-plus/ltex-ls-plus`'s latest release, and opens a pull request
when it's fallen behind. It pushes that branch with the `RELEASE_TOKEN`
secret, which needs write access to contents and pull requests.
`.github/workflows/build.yml` builds and pushes the image on every push to
`main`, tagged with the version and `latest`.

`.github/workflows/docs.yml` lints this repo's own prose with the published
image, pinned by version and digest. `.github/workflows/docs-image.yml` runs
weekly and opens a pull request moving that pin once the `Dockerfile`'s
version is published. That pull request waits for a manual merge. The
`RELEASE_TOKEN` it uses also needs write access to workflows, since the pin
lives in one.

A consuming repo's own Renovate (or Dependabot) picks up the new image tag
from there the same way it tracks any other pinned Docker image - there's
nothing repo-specific to configure on this end.
