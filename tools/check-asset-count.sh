#!/usr/bin/env bash
# Prints how many files the OpenNext build in the current directory will upload as static assets, and exits 1
# at 19,000 or more. Cloudflare refuses a worker's deploy holding more than 20,000 static assets on the free
# plan, and the deploy copies .open-next/cache into the assets. Every registry item adds files under each
# style, so a registry that grew past the cap builds and passes every test and fails only the deploy.
set -euo pipefail

limit_files=19000

if [ ! -d .open-next/assets ]; then
  echo "check-asset-count: no .open-next/assets in $(pwd); run it from an app after its OpenNext build" >&2
  exit 2
fi
dirs=(.open-next/assets)
# `opennextjs-cloudflare populateCache local`, which a preview runs, has already copied the cache here.
if [ -d .open-next/cache ] && [ ! -d .open-next/assets/cdn-cgi/_next_cache ]; then
  dirs+=(.open-next/cache)
fi

count=$(find "${dirs[@]}" -type f | wc -l | tr -d ' ')
echo "check-asset-count: $count static assets, the limit $limit_files"
if [ "$count" -ge "$limit_files" ]; then
  echo "check-asset-count: $count static assets reach $limit_files, near Cloudflare's 20,000 per worker" >&2
  exit 1
fi
