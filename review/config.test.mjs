import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const config=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
test('review deployment has an isolated target and no public routes or alternate URLs',()=>{
  assert.equal(config.name,'flta-private-review-e0');
  assert.equal(config.main,'worker.mjs');
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  for(const key of ['routes','route','previews','assets','env','services','kv_namespaces','r2_buckets','triggers'])assert.equal(Object.hasOwn(config,key),false,key);
  assert.deepEqual(config.vars,{REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:'https://lasting-light-ai-pages.cloudflareaccess.com'});
  assert.match(config.vars.ACCESS_ISSUER,/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/);
  assert.equal(config.keep_vars,true);
});
test('only the dedicated quota database and AI binding are declared',()=>{
  assert.deepEqual(config.ai,{binding:'AI'});
  assert.deepEqual(config.d1_databases,[{binding:'QUOTA',database_name:'flta-review-quota-e0',database_id:'16bbb2d1-de46-435a-b818-61d8bd9b7529'}]);
  assert.equal(config.observability.logs.invocation_logs,false);
  assert.deepEqual(Object.keys(config).sort(),['name','main','compatibility_date','workers_dev','preview_urls','keep_vars','vars','ai','d1_databases','observability'].sort());
});
