// Netlify installs only the root package.json, so the live API runs on those
// versions and not on server/'s. This starts the real function the same way.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const root = require('../../package.json').dependencies;
const server = require('../../server/package.json').dependencies;

test('the live API and the tested API use the same package versions', () => {
  for (const [name, version] of Object.entries(server)) assert.equal(root[name], version, name);
});

test('the Netlify function starts and answers', async () => {
  const { handler } = require('../functions/api');
  const call = (path) => handler({ httpMethod: 'GET', path, headers: {}, queryStringParameters: {}, body: null }, {});
  const health = await call('/.netlify/functions/api/health');
  assert.equal(health.statusCode, 200);
  assert.equal(JSON.parse(health.body).ok, true);
  assert.equal((await call('/api/auth/me')).statusCode, 401);
});
