import assert from 'node:assert/strict';
const base = process.env.BASE_URL || 'http://localhost:3000';
const stamp = Date.now();
let leader = '', member = '', outsider = '', project, task;
async function call(path, method = 'GET', body, cookie = '', expected = 200) {
    const headers = {};
    if (body !== undefined)
        headers['Content-Type'] = 'application/json';
    if (cookie)
        headers.Cookie = cookie;
    const r = await fetch(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'manual'
    });
    assert.equal(r.status, expected, `${method} ${path}: ${r.status}`);
    const data = await r.json();
    return { data, cookie: r.headers.get('set-cookie')?.split(';')[0] };
}
async function register(name) {
    return (await call('/api/auth/register', 'POST', {
        name,
        email: `${name}.${stamp}@example.test`,
        password: 'LocalTest123!'
    })).cookie;
}
try {
    const landing = await fetch(base + '/', { redirect: 'manual' });
    assert.equal(landing.status, 200);
    assert.match(await landing.text(), /class="landing-page"/);
    await call('/api/projects', 'GET', undefined, '', 401);
    const gate = await fetch(base + '/board', { redirect: 'manual' });
    assert.equal(gate.status, 302);
    assert.equal(gate.headers.get('location'), '/login');
    leader = await register('leader');
    member = await register('member');
    outsider = await register('outsider');
    const workspace = await fetch(base + '/', { headers: { Cookie: leader }, redirect: 'manual' });
    assert.equal(workspace.status, 200);
    assert.match(await workspace.text(), /<title>TeamSync [|] Workspace<\/title>/);
    const date = new Date(Date.now() + 86400000 * 7).toISOString();
    project = (await call('/api/projects', 'POST', {
        name: 'API test ' + stamp,
        description: 'Temporary test',
        deadline: date
    }, leader, 201)).data;
    await call('/api/projects/' + project._id, 'GET', undefined, outsider, 404);
    await call('/api/projects/join', 'POST', { code: project.code }, member);
    const user = (await call('/api/me', 'GET', undefined, member)).data;
    const fields = {
        title: 'Test task',
        description: 'Verify workflow',
        assignee: user._id,
        skill: 'Backend',
        priority: 'High',
        effort: 4,
        difficulty: 3,
        deadline: date
    };
    await call(`/api/projects/${project._id}/tasks`, 'POST', fields, member, 403);
    task = (await call(`/api/projects/${project._id}/tasks`, 'POST', fields, leader, 201)).data;
    await call(`/api/tasks/${task._id}/status`, 'PATCH', { status: 'In progress', progress: 40 }, member);
    const recommendations = (await call(`/api/projects/${project._id}/recommendations?skill=Backend&effort=4&excludeTask=${task._id}`, 'GET', undefined, leader)).data;
    assert.equal(recommendations.find(m => m.id === user._id).projected, 2.4);
    await call(`/api/tasks/${task._id}/status`, 'PATCH', { status: 'Review' }, member);
    await call(`/api/tasks/${task._id}/status`, 'PATCH', { status: 'Done' }, member, 403);
    await call(`/api/tasks/${task._id}/status`, 'PATCH', { status: 'Done' }, leader);
    await call(`/api/tasks/${task._id}/comments`, 'POST', { body: 'Verified' }, member, 201);
    const a = (await call(`/api/projects/${project._id}/analytics`, 'GET', undefined, leader)).data;
    assert.equal(a.completed, 1);
    assert.equal(a.members.find(m => m.id === user._id).share, 100);
    await call(`/api/projects/${project._id}/recommendations?skill=Backend&effort=4`, 'GET', undefined, leader);
    await call(`/api/projects/${project._id}`, 'DELETE', undefined, leader);
    project = null;
    await call('/api/auth/logout', 'POST', {}, member);
    await call('/api/me', 'GET', undefined, member, 401);
    console.log('API checks passed. Three test accounts remain in the local database.');
}
finally {
    if (project)
        await call(`/api/projects/${project._id}`, 'DELETE', undefined, leader).catch(() => {
        });
    for (const cookie of [leader, member, outsider].filter(Boolean))
        await call('/api/auth/logout', 'POST', {}, cookie).catch(() => {
        });
}
