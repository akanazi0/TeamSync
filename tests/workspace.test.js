import test from 'node:test';
import assert from 'node:assert/strict';
import { Workspace, APIClient } from '../public/workspace.js';
import { applyTheme, clearTheme } from '../public/theme.js';
const storage = new Map();
globalThis.document = { documentElement: { dataset: {} } };
globalThis.localStorage = { setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) };
globalThis.location = { search: '', replace() {
    } };
const user = { _id: 'u1', theme: 'dark' };
const projects = [{ _id: 'p1' }, { _id: 'p2' }];
const detail = id => ({
    project: { _id: id },
    tasks: [],
    members: []
});
const responses = {
    '/me': user,
    '/projects': projects,
    '/notifications': [],
    '/projects/p1': detail('p1'),
    '/projects/p2': detail('p2')
};
function fixture() {
    const calls = [];
    const api = { async request(url) {
            calls.push(url);
            return responses[url];
        } };
    return {
        w: new Workspace(api),
        calls,
        api
    };
}
test('initial workspace loads account, projects and notifications in parallel; then active detail', async () => {
    const pending = new Map();
    const w = new Workspace({ request(url) {
            return new Promise(resolve => pending.set(url, resolve));
        } });
    const loading = w.load('p2');
    assert.deepEqual([...pending.keys()], ['/me', '/projects', '/notifications']);
    pending.get('/me')(user);
    await Promise.resolve();
    assert.equal(document.documentElement.dataset.theme, 'dark');
    pending.get('/projects')(projects);
    pending.get('/notifications')([]);
    await new Promise(resolve => setImmediate(resolve));
    pending.get('/projects/p2')(detail('p2'));
    assert.equal(await loading, true);
    assert.equal(w.active, 'p2');
});
test('same-project navigation reuses loaded data without API calls', async () => {
    const { w, calls } = fixture();
    await w.load('p1');
    calls.length = 0;
    assert.equal(await w.select('p1'), true);
    assert.deepEqual(calls, []);
    assert.equal(w.detail.project._id, 'p1');
});
test('switching projects only requests the new detail', async () => {
    const { w, calls } = fixture();
    await w.load('p1');
    calls.length = 0;
    await w.select('p2');
    assert.deepEqual(calls, ['/projects/p2']);
    assert.equal(w.active, 'p2');
    assert.equal(w.detail.project._id, 'p2');
});
test('late responses cannot overwrite the latest project selection', async () => {
    const { w, api } = fixture();
    await w.load('p1');
    let finish;
    api.request = () => new Promise(resolve => {
        finish = resolve;
    });
    const stale = w.select('p2');
    assert.equal(await w.select('p1'), true);
    finish(detail('p2'));
    assert.equal(await stale, false);
    assert.equal(w.active, 'p1');
});
test('failed project selection preserves the previous workspace', async () => {
    const { w, api } = fixture();
    await w.load('p1');
    api.request = async () => {
        throw Error('Not available');
    };
    await assert.rejects(w.select('p2'), /Not available/);
    assert.equal(w.active, 'p1');
    assert.equal(w.detail.project._id, 'p1');
});
test('refresh after mutation reloads workspace and publishes updated event', async () => {
    const { w, calls } = fixture();
    await w.load('p1');
    let updates = 0;
    w.addEventListener('updated', () => updates++);
    calls.length = 0;
    await w.mutate('/tasks/t1', 'PUT', {});
    assert.deepEqual(calls, ['/tasks/t1', '/me', '/projects', '/notifications', '/projects/p1']);
    assert.equal(updates, 1);
});
test('theme is applied to root, persisted and cleared on logout', () => {
    applyTheme('dark');
    assert.equal(document.documentElement.dataset.theme, 'dark');
    assert.equal(storage.get('teamsync-theme'), 'dark');
    applyTheme('light');
    assert.equal(storage.get('teamsync-theme'), 'light');
    clearTheme();
    assert.equal(document.documentElement.dataset.theme, undefined);
    assert.equal(storage.has('teamsync-theme'), false);
});
test('GET API requests accept cancellation and return server errors', async () => {
    const previousFetch = globalThis.fetch;
    try {
        const controller = new AbortController();
        globalThis.fetch = async (url, options) => {
            assert.equal(url, '/api/projects');
            assert.equal(options.method, 'GET');
            assert.equal(options.cache, 'no-store');
            assert.ok(options.signal);
            return {
                status: 503,
                ok: false,
                json: async () => ({ error: 'Server unavailable' })
            };
        };
        await assert.rejects(new APIClient().request('/projects', 'GET', undefined, controller.signal), /Server unavailable/);
    }
    finally {
        globalThis.fetch = previousFetch;
    }
});
