import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHandler} from './worker.mjs';

const snap = JSON.parse(readFileSync(new URL('./rollback/production-2026-12-04.json', import.meta.url)));
const artwork = readFileSync(new URL('./assets/flta-world-gorilla.webp', import.meta.url));
const landing = createHandler(artwork);
const saved = (url) => snap.routes.find((route) => route.request === url);

function previous(url) {
  const hit = saved(url);
  assert.ok(hit, url);
  const headers = new Headers();
  if (hit.location) headers.set('location', hit.location);
  const body = hit.title ? `<title>${hit.title}</title>` : '';
  return new Response(body, {status: hit.status, headers});
}

test('preserved production is the Astro marketplace, not Coming Soon', () => {
  const home = saved('https://findlocaltattooartists.com/');
  const search = saved('https://findlocaltattooartists.com/search');
  const www = saved('https://www.findlocaltattooartists.com/');
  assert.equal(home.status, 200);
  assert.equal(home.poco, true);
  assert.equal(home.comingSoon, false);
  assert.match(home.title, /Poco Loco/);
  assert.equal(home.sha256, 'cc148dd8119e84eb9007a8e26b7b7545f2eb274535093800a4e0c30e6b9e4182');
  assert.equal(search.status, 200);
  assert.equal(www.status, 301);
  assert.equal(www.location, 'https://findlocaltattooartists.com/');
  assert.equal(snap.productionWorker, 'findlocaltattooartists');
});

test('rollback toggle restores the preserved site and leaves the landing path', async () => {
  let mode = 'landing';
  const dispatch = (url) => mode === 'landing' ? landing(new Request(url)) : previous(url);
  assert.match(await (await dispatch('https://findlocaltattooartists.com/')).text(), /Coming soon/);
  assert.equal((await dispatch('https://findlocaltattooartists.com/search')).status, 404);
  mode = 'previous';
  const home = await dispatch('https://findlocaltattooartists.com/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Poco Loco/);
  assert.equal((await dispatch('https://findlocaltattooartists.com/search')).status, 200);
  const www = await dispatch('https://www.findlocaltattooartists.com/');
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://findlocaltattooartists.com/');
});
