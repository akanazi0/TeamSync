import { wrap } from '../utils/http.js';
import { fail, validId, txt, num, date, same } from '../utils/validation.js';
import { Membership, Task, Comment } from '../models.js';
import { access, leader, taskAccess, log, notify, tasksFor } from '../services/projects.js';
const taskFields = async (b, p) => {
    const assignee = b.assignee;
    if (!validId(assignee) || !await Membership.exists({ project: p._id, user: assignee }))
        fail(400, 'Choose a project member.');
    if (!['Low', 'Medium', 'High'].includes(b.priority))
        fail(400, 'Invalid priority.');
    const difficulty = num(b.difficulty, 1, 5);
    if (!Number.isInteger(difficulty))
        fail(400, 'Difficulty must be an integer.');
    return {
        title: txt(b.title, 120),
        description: txt(b.description ?? '', 1000, false),
        assignee,
        skill: txt(b.skill ?? '', 80, false),
        priority: b.priority,
        effort: num(b.effort, 1, 80),
        difficulty,
        deadline: date(b.deadline)
    };
};
export function registerTasksRoutes(app) {
    app.get('/api/projects/:id/tasks', wrap(async (req, res) => {
        const { p } = await access(req, req.params.id);
        res.json(await tasksFor(p));
    }));
    app.post('/api/projects/:id/tasks', wrap(async (req, res) => {
        const { p, m } = await access(req, req.params.id);
        leader(m);
        const t = await Task.create({ ...await taskFields(req.body, p), project: p._id });
        await log(p, req.user, `Created task: ${t.title}`);
        await notify(p, t.assignee, `New task assigned: ${t.title}`);
        res.status(201).json(t);
    }));
    app.put('/api/tasks/:id', wrap(async (req, res) => {
        const { p, m, t } = await taskAccess(req);
        leader(m);
        if (['Done', 'Review'].includes(t.status))
            fail(409, 'Return the task to In progress before editing.');
        const old = t.assignee;
        Object.assign(t, await taskFields(req.body, p));
        await t.save();
        if (!same(old, t.assignee))
            await notify(p, t.assignee, `New task assigned: ${t.title}`);
        await log(p, req.user, `Edited task: ${t.title}`);
        res.json(t);
    }));
    app.patch('/api/tasks/:id/status', wrap(async (req, res) => {
        const { p, m, t } = await taskAccess(req);
        if (m.role !== 'leader' && !same(t.assignee, req.user._id))
            fail(403, 'Only the assignee or leader can update this task.');
        const next = req.body.status;
        const allowed = {
            'To do': ['In progress', 'Review'],
            'In progress': ['To do', 'In progress', 'Review'],
            'Review': ['In progress', 'Done'],
            'Done': ['In progress']
        };
        if (!allowed[t.status]?.includes(next))
            fail(400, 'Invalid status transition.');
        if ((next === 'Done' || ['Review', 'Done'].includes(t.status)) && m.role !== 'leader')
            fail(403, 'Only the leader can review or reopen submissions.');
        t.status = next;
        if (next === 'Done') {
            t.progress = 100;
            t.approvedAt = new Date();
            await notify(p, t.assignee, `Approved: ${t.title}`);
        }
        else if (next === 'Review') {
            t.progress = 100;
            t.submittedAt = new Date();
            t.approvedAt = undefined;
            await notify(p, p.owner, `Ready for review: ${t.title}`);
        }
        else {
            t.progress = next === 'To do' ? 0 : num(req.body.progress ?? 0, 0, 99);
            t.submittedAt = undefined;
            t.approvedAt = undefined;
        }
        await t.save();
        await log(p, req.user, `${t.title} → ${next}`);
        res.json(t);
    }));
    app.delete('/api/tasks/:id', wrap(async (req, res) => {
        const { p, m, t } = await taskAccess(req);
        leader(m);
        await Comment.deleteMany({ task: t._id });
        await t.deleteOne();
        await log(p, req.user, `Deleted task: ${t.title}`);
        res.json({ ok: true });
    }));
    app.get('/api/tasks/:id/comments', wrap(async (req, res) => {
        const { t } = await taskAccess(req);
        res.json(await Comment.find({ task: t._id }).populate('author', 'name').sort({ createdAt: 1 }));
    }));
    app.post('/api/tasks/:id/comments', wrap(async (req, res) => {
        const { p, t } = await taskAccess(req);
        const c = await Comment.create({
            project: p._id,
            task: t._id,
            author: req.user._id,
            body: txt(req.body.body, 600)
        });
        await log(p, req.user, `Commented on ${t.title}`);
        res.status(201).json(await c.populate('author', 'name'));
    }));
}
