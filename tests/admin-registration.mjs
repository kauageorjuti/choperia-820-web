import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9095';
const auth = getAuth(initializeApp({ projectId: 'demo-choperia820' }));
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3105';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Execute somente contra o servidor local com emuladores.');
const identityBase = 'http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1/';
async function identity(method, body) {
  const response = await fetch(identityBase + method + '?key=demo-api-key', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, 200, JSON.stringify(data));
  return data;
}
async function register(token) {
  return fetch(base + '/api/auth/register', {
    method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
}

assert.equal((await register()).status, 401);
assert.equal((await register('invalid-token')).status, 401);
const anonymous = await identity('accounts:signUp', { returnSecureToken: true });
assert.equal((await register(anonymous.idToken)).status, 403);
assert.equal((await auth.getUser(anonymous.localId)).customClaims?.admin, undefined);

const email = 'registration-' + Date.now() + '@example.test';
const password = 'Emulator-only-820!';
const created = await identity('accounts:signUp', { email, password, returnSecureToken: true });
await auth.setCustomUserClaims(created.localId, { existingClaim: 'preserved' });
assert.equal((await fetch(base + '/api/admin/products', { headers: { Authorization: 'Bearer ' + created.idToken } })).status, 401);
assert.equal((await register(created.idToken)).status, 200);
assert.equal((await register(created.idToken)).status, 200);
const user = await auth.getUser(created.localId);
assert.equal(user.customClaims.admin, true);
assert.equal(user.customClaims.existingClaim, 'preserved');
const signedIn = await identity('accounts:signInWithPassword', { email, password, returnSecureToken: true });
assert.equal((await fetch(base + '/api/admin/products', { headers: { Authorization: 'Bearer ' + signedIn.idToken } })).status, 200);

const google = await identity('accounts:signInWithIdp', {
  requestUri: base,
  postBody: new URLSearchParams({ providerId: 'google.com', id_token: JSON.stringify({ sub: 'google-' + Date.now(), email: 'google-' + Date.now() + '@example.test', email_verified: true, name: 'Google de teste' }) }).toString(),
  returnSecureToken: true,
});
assert.equal((await register(google.idToken)).status, 200);
assert.equal((await auth.getUser(google.localId)).customClaims.admin, true);
await Promise.all([anonymous.localId, created.localId, google.localId].map(uid => auth.deleteUser(uid)));
console.log('Cadastro, login e acesso por e-mail e Google validados nos emuladores.');
