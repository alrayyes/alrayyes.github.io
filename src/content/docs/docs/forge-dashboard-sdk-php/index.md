---
title: "Overview"
sidebar:
  order: 0
---

A PHP client for [forge-dashboard](https://github.com/alrayyes/forge-dashboard)'s
REST API, generated from its OpenAPI spec with
[openapi-generator](https://openapi-generator.tech/)'s `php` target and a
Guzzle HTTP transport. It saves you from hand-rolling HTTP requests, auth
and retries against the API yourself.

## Requirements

- PHP 8.2 or later, with the `json` extension (bundled by default).
- [Composer](https://getcomposer.org/).
- A running forge-dashboard instance.
- A personal API token for that instance (see "Authentication" below) —
  most endpoints need one. `getStatus` and the sign-in calls do not.

## Installation

```sh
composer require alrayyes/forge-dashboard-sdk-php
```

This package isn't on Packagist yet — see "Publishing" below. Until it is,
require it as a VCS repository pointed at this Git URL, or `composer require`
a specific commit.

## Authentication

forge-dashboard accepts either a browser's passkey session cookie or a
personal API token — `Authorization: Bearer <token>` — as an alternative
that needs no WebAuthn ceremony. This SDK only speaks the token half, the
one a script can actually use. Mint one on the dashboard's Settings page after
signing in, then pass it to the constructor or set
`FORGE_DASHBOARD_API_TOKEN` in the environment:

```php
use ForgeDashboard\Client;

$client = new Client(
    'https://forge-dashboard.example.com',
    apiToken: getenv('FORGE_DASHBOARD_API_TOKEN'),
);
```

## Usage

`getStatus` needs no token and is a good first call to prove the client
reaches the server at all:

```php
use ForgeDashboard\Client;

$client = new Client('https://forge-dashboard.example.com');

$status = $client->health->getStatus();
echo "server phase: {$status->getPhase()}\n";
```

The aggregated dashboard needs a token, and demonstrates error handling:

```php
use ForgeDashboard\Client;
use ForgeDashboard\Exception\ApiError;
use ForgeDashboard\Generated\ApiException;

$client = new Client(
    'https://forge-dashboard.example.com',
    apiToken: getenv('FORGE_DASHBOARD_API_TOKEN'),
);

try {
    $dashboard = $client->dashboard->getDashboard();
    foreach ($dashboard->getPullRequests() as $pr) {
        echo "{$pr->getTitle()}: {$pr->getCi()}\n";
    }
} catch (ApiException $exception) {
    $error = ApiError::fromGeneratedException($exception);
    if ($error->statusCode === 401) {
        exit('API token expired or invalid');
    }

    throw $error;
}
```

Every other operation is a direct call on the matching generated Api class —
`$client->settings`, `$client->issues`, `$client->pullRequests`,
`$client->mergeStackJobs`, `$client->queuedActions`, `$client->auth` —
each named after the spec's own tags. These throw the generated
`ForgeDashboard\Generated\ApiException` on any non-2xx response; convert
it to a typed error uniformly with `ApiError::fromGeneratedException()`, as
above.

`ApiError` carries the HTTP status (`statusCode`) and the API's own error
message (`getMessage()`).

The client retries a `429` or `5xx` response with exponential backoff and
jitter (honoring a server-sent `Retry-After`), and never retries any other
`4xx`. Tune it via the constructor's `$maxRetries`/`$retryBaseDelaySeconds`,
or swap the underlying Guzzle handler stack entirely with `$handlerStack`.

## Reports

Every push to `main` publishes the latest test and coverage reports:

- [Test results](https://apis.ryankes.eu/forge-dashboard-sdk-php/reports/tests/) (JUnit XML)
- [Coverage](https://apis.ryankes.eu/forge-dashboard-sdk-php/reports/coverage/)
  and its [Cobertura XML](https://apis.ryankes.eu/forge-dashboard-sdk-php/reports/coverage/coverage.xml)

They're built by the `docs` workflow alongside the API reference, and a
failing test run publishes nothing.

## Regenerating the client

See [CONTRIBUTING.md](CONTRIBUTING.md) — the generated code is pinned to a
specific forge-dashboard commit and shouldn't drift from it silently.

## Publishing

This package isn't claimed on [Packagist](https://packagist.org/) yet —
that's a manual step (linking a GitHub webhook to a Packagist account) left
for a maintainer to do once the SDK is ready for general use, not something
done as part of this bootstrap.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing and the release
process.

## License

[MIT](LICENSE) — a permissive license for the client, independent of
forge-dashboard's own AGPL-3.0.

[API reference](https://alrayyes.github.io/forge-dashboard-sdk-php/)
