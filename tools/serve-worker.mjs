#!/usr/bin/env node
// Serves the worker built in the current directory from its wrangler.jsonc, as `wrangler dev --env <name>`
// does, on the ports the config's `dev` block names, and stops on SIGINT or SIGTERM.
//
// `wrangler dev` watches the assets directory, and on macOS its watcher holds one open descriptor per asset.
// Past about 10,240 assets the descriptors reach OPEN_MAX, and every child process wrangler starts after
// that fails with `spawn EBADF`. The CLI has no switch for the watcher; only the programmatic input's
// `dev.watch` turns it off. `unstable_startWorker` is unstable, so a wrangler release can rename it, and
// this script then fails at start rather than serving.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { env: { type: 'string' } } });
// The app's own wrangler, at the version its manifest pins, rather than one resolved from tools/.
const { unstable_startWorker } = createRequire(join(process.cwd(), 'package.json'))('wrangler');

// Once the runtime is up, miniflare's own handlers for these signals stop it and exit with 128 plus the
// signal's number; these cover a signal that arrives while it is still starting.
let worker;
async function stop() {
  await worker?.dispose();
  process.exit(0);
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

worker = await unstable_startWorker({ config: 'wrangler.jsonc', env: values.env, dev: { watch: false } });
try {
  await worker.ready;
  console.log(`serve-worker: ready on ${await worker.url}`);
} catch (error) {
  console.error(error);
  await worker.dispose();
  process.exit(1);
}
