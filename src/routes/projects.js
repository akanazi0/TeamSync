import { wrap } from '../utils/http.js';
import { fail, validId, txt, date, same } from '../utils/validation.js';
import { Project, Membership, Task, Comment, Activity, Notification } from '../models.js';
import { access, leader, log, notify, team, tasksFor } from '../services/projects.js';
import { TeamAnalytics } from '../analytics.js';
import { randomBytes } from 'node:crypto';
const projectFields = b => ({
    name: txt(b.name, 100),
    description: txt(b.description ?? '', 1000, false),
    deadline: date(b.deadline)
});
export function registerProjectsRoutes(app) {
    app.get('/api/projects', wrap(async (req, res) => {
        const memberships = await Membership.find({ user: req.user._id }).populate('project');
        const results = await Promise.all(memberships.filter(m => m.project).map(async (m) => {
            const p = m.project;
            const ts = await tasksFor(p);
            const a = TeamAnalytics.calculate([], ts);
            return {
                ...p.toObject(),
                code: m.role === 'leader' ? p.code : undefined,
                role: m.role,
                progress: a.progress,
                total: a.total,
                completed: a.completed,
                atRisk: a.atRisk
            };
        }));
        res.json(results);
    }));
    app.post('/api/projects', wrap(async (req, res) => {
        const p = await Project.create({
            ...projectFields(req.body),
            owner: req.user._id,
            code: randomBytes(6).toString('hex')
        });
        await Membership.create({
            project: p._id,
            user: req.user._id,
            role: 'leader'
        });
        await log(p, req.user, 'Created the project');
        res.status(201).json(p);
    }));
    app.post('/api/projects/join', wrap(async (req, res) => {
        const p = await Project.findOne({ code: txt(req.body.code, 32).toLowerCase() });
        if (!p)
            fail(404, 'Invalid invite code.');
        if (!await Membership.exists({ project: p._id, user: req.user._id })) {
            await Membership.create({
                project: p._id,
                user: req.user._id,
                role: 'member'
            });
            await log(p, req.user, `${req.user.name} joined the project`);
            await notify(p, p.owner, `${req.user.name} joined ${p.name}`);
        }
        res.json({ _id: p._id });
    }));
    app.get('/api/projects/:id', wrap(async (req, res) => {
        const { p, m } = await access(req, req.params.id);
        const [members, tasks, activity] = await Promise.all([team(p), tasksFor(p), Activity.find({ project: p._id }).populate('actor', 'name').sort({ createdAt: -1 }).limit(50)]);
        res.json({
            project: { ...p.toObject(), code: m.role === 'leader' ? p.code : undefined },
            role: m.role,
            members,
            tasks,
            activity,
            analytics: TeamAnalytics.calculate(members, tasks)
        });
    }));
    app.put('/api/projects/:id', wrap(async (req, res) => {
        const { p, m } = await access(req, req.params.id);
        leader(m);
        Object.assign(p, projectFields(req.body));
        await p.save();
        await log(p, req.user, 'Updated project details');
        res.json(p);
    }));
    app.delete('/api/projects/:id', wrap(async (req, res) => {
        const { p, m } = await access(req, req.params.id);
        leader(m);
        await Promise.all([Membership, Task, Comment, Activity, Notification].map(M => M.deleteMany({ project: p._id })));
        await p.deleteOne();
        res.json({ ok: true });
    }));
    app.delete('/api/projects/:id/members/:user', wrap(async (req, res) => {
        const { p, m } = await access(req, req.params.id);
        leader(m);
        const uid = req.params.user;
        if (!validId(uid) || same(uid, p.owner))
            fail(400, 'Cannot remove the leader.');
        if (await Task.exists({ project: p._id, assignee: uid }))
            fail(409, 'Reassign or delete this member’s tasks first.');
        await Membership.deleteOne({ project: p._id, user: uid });
        await Notification.deleteMany({ project: p._id, user: uid });
        await log(p, req.user, 'Removed a team member');
        res.json({ ok: true });
    }));
}
