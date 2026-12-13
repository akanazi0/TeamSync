import test from 'node:test';
import assert from 'node:assert/strict';
import { TeamAnalytics as A } from '../src/analytics.js';
const members = [{ user: {
            _id: 'a',
            name: 'Alex',
            skills: ['Backend'],
            capacity: 10
        }, role: 'leader' }, { user: {
            _id: 'b',
            name: 'Sam',
            skills: ['Backend'],
            capacity: 10
        }, role: 'member' }];
const base = {
    _id: '1',
    title: 'Task',
    assignee: 'a',
    effort: 4,
    difficulty: 3,
    deadline: '2026-12-10T00:00:00Z',
    status: 'Done',
    progress: 100,
    approvedAt: '2026-12-11T00:00:00Z',
    submittedAt: '2026-12-09T00:00:00Z'
};
const now = new Date('2026-12-08T00:00:00Z');
test('weighted approval points and normalized share', () => {
    const a = A.calculate(members, [base, {
            ...base,
            _id: '2',
            assignee: 'b',
            difficulty: 1,
            submittedAt: '2026-12-11T00:00:00Z'
        }], now);
    assert.equal(a.members[0].points, 6);
    assert.equal(a.members[1].points, 3.2);
    assert.equal(a.members[0].share, 65.2);
    assert.equal(a.progress, 100);
});
test('review not counted as approved contribution', () => {
    const a = A.calculate(members, [{
            ...base,
            status: 'Review',
            approvedAt: undefined
        }], now);
    assert.equal(a.totalPoints, 0);
    assert.equal(a.progress, 99);
    assert.equal(a.members[0].share, 0);
});
test('empty project returns zero', () => {
    const a = A.calculate(members, [], now);
    assert.equal(a.progress, 0);
    assert.equal(a.total, 0);
});
test('workload uses remaining effort and detects overload', () => {
    const a = A.calculate(members, [{
            ...base,
            effort: 30,
            status: 'In progress',
            progress: 50
        }], now);
    assert.equal(a.members[0].workload, 15);
    assert.equal(a.members[0].overloaded, true);
});
test('recommendation ranks skill match with free capacity', () => {
    const r = A.recommend(members, [{
            ...base,
            status: 'In progress',
            progress: 0,
            effort: 8
        }], 'backend', 2);
    assert.equal(r[0].id, 'b');
    assert.equal(r[0].projected, 2);
});
test('deadline risk classifies overdue, close, safe, review, done', () => {
    const t = {
        ...base,
        status: 'In progress',
        progress: 0
    };
    assert.equal(A.risk(t, now), 'On track');
    assert.equal(A.risk({ ...t, deadline: '2026-12-08T10:00:00Z' }, now), 'At risk');
    assert.equal(A.risk({ ...t, deadline: '2026-12-07T00:00:00Z' }, now), 'Overdue');
    assert.equal(A.risk({ ...t, status: 'Review' }, now), 'Awaiting review');
    assert.equal(A.risk(base, now), 'Complete');
});
test('editing a task replaces its remaining effort instead of counting it twice', () => {
    const task = {
        ...base,
        status: 'In progress',
        progress: 50,
        effort: 8
    };
    const rows = A.recommend(members, [task], 'Backend', 10, task._id);
    assert.equal(rows.find(m => m.id === 'a').projected, 5);
    assert.equal(rows.find(m => m.id === 'b').projected, 5);
});
