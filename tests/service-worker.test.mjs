import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const location = new URL('https://example.test/learn/service-worker.js');

function worker() {
  const listeners = {};
  const removed = [];
  const items = new Map();
  const cache = {
    async match(request) { return items.get(request.url)?.clone(); },
    async put(request, response) { items.set(request.url, response); }
  };
  const ctx = {
    self: {
      location, clients: {async claim() {}},
      addEventListener(name, callback) { listeners[name] = callback; }
    },
    caches: {
      async keys() { return ['other-app', 'algorithms-visualized-v1']; },
      async delete(key) { removed.push(key); },
      async open() { return cache; }
    },
    async fetch() { throw new Error('offline'); },
    URL, Response
  };
  vm.runInNewContext(source, ctx);
  return {
    ctx, items, removed, cache,
    async activate() {
      let pending;
      listeners.activate({waitUntil(value) { pending = value; }});
      await pending;
    },
    async visit(path) {
      let response;
      const request = {method: 'GET', mode: 'navigate', url: new URL(path, location).href};
      listeners.fetch({request, respondWith(promise) { response = promise; }});
      return response;
    }
  };
}

test('activation leaves unrelated caches intact', async () => {
  const w = worker();
  await w.activate();
  assert.deepEqual(w.removed, ['algorithms-visualized-v1']);
});

test('analytics frames and scripts bypass navigation fallbacks and cache writes', async () => {
  const w = worker();
  for (const path of ['/ga4/analytics.js', '/ga4/frame.html', '/ga4/frame.js', 'https://www.google-analytics.com/g/collect']) {
    assert.equal(await w.visit(path), undefined);
  }
  assert.equal(w.items.size, 0);
});

test('an offline guide resolves the directory assets from the correct base', async () => {
  const w = worker();
  const redirect = await w.visit('docs/ml/linear-regression/');
  assert.equal(redirect.headers.get('Location'), new URL('docs/', location).href);
  assert.equal((await w.visit('docs/')).type, 'error');
});

test('server errors do not overwrite a working offline guide', async () => {
  const w = worker();
  const path = 'docs/ml/linear-regression/';
  w.items.set(new URL(path, location).href, new Response('guide'));
  w.ctx.fetch = async () => new Response('failed', {status: 503});
  assert.equal(await (await w.visit(path)).text(), 'guide');
  w.ctx.fetch = async () => new Response('removed', {status: 404});
  assert.equal((await w.visit(path)).status, 404);
  assert.equal(await w.items.values().next().value.text(), 'guide');
});

test('a successful online response survives a full cache', async () => {
  const w = worker();
  w.cache.put = async () => { throw new Error('quota exceeded'); };
  w.ctx.fetch = async () => Object.defineProperty(new Response('online'), 'type', {value: 'basic'});
  assert.equal(await (await w.visit('./')).text(), 'online');
});
