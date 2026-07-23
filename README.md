# BikkuFinder Relay

Relay service that fetches biccamera.com on behalf of the BikkuFinder
Cloudflare Worker. BIC Camera's bot protection blocks requests originating
from Cloudflare's own network, so this relay runs on separate
infrastructure and proxies the fetch instead.

## Status

Work in progress — evaluating free hosting options (Cloudflare Workers
themselves are blocked by the target site; Deno Deploy is the current
candidate being tested).

## API

`GET /fetch?url=<encoded biccamera.com URL>`

Header: `X-Relay-Secret: <shared secret>`

Only proxies to `www.biccamera.com` — not a general-purpose open proxy.
