# Third-party notices

## TabulaBili / TabulaBili-Plus

TabulaThreads is an independent implementation for the Threads web app. Its
architecture and mode design are inspired by, and derived from the ideas of,
TabulaBili and TabulaBili-Plus:

- Upstream repository: <https://github.com/tjsky/TabulaBili>
- Original TabulaBili author: wangdaodao (王导导)
- TabulaBili-Plus author: tjsky
- Upstream project page: <https://wangdaodao.me/2026/tabulabili/>
- Plus project page: <https://www.tjsky.net/best-software/1587>

The upstream project is distributed under the MIT License. Its copyright and
permission notice is retained verbatim in `LICENSE`, together with a notice of
the TabulaThreads modifications.

No upstream JavaScript source file is copied verbatim into this package. The
Threads-specific request analysis, XMLHttpRequest interception, virtual XHR
response handling, public-feed fetching, overlay UI, popup, and background
service worker in this package were written for Threads.

## Threads and Meta

Threads is a product of Meta Platforms, Inc. This project is not affiliated
with, endorsed by, or sponsored by Meta or Threads. Threads GraphQL operation
names, persisted query IDs, and request formats were determined by observing
the public Threads web app on 2026-12-16. Those values are controlled by Meta
and may change without notice; see the "匿名公域流與 feed-config.js" section
of `README.md` for update instructions.

No Threads account credentials, cookies, or user content are collected,
stored, or transmitted by this extension to any third party. The public-feed
request made by the extension goes directly from the user's browser to
threads.com without account cookies.
