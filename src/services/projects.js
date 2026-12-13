import { Membership, Project, Task, Activity, Notification } from '../models.js';
import { fail, validId } from '../utils/validation.js';
export const access = async (req, projectId) => {
    if (!validId(projectId))
        fail(404, 'Project not found.');
    const m = await Membership.findOne({ project: projectId, user: req.user._id });
    if (!m)
        fail(404, 'Project not found.');
    const p = await Project.findById(projectId);
    if (!p)
        fail(404, 'Project not found.');
    return { p, m };
};
export const leader = m => {
    if (m.role !== 'leader')
        fail(403, 'Only the project leader can do this.');
};
export const taskAccess = async (req) => {
    if (!validId(req.params.id))
        fail(404, 'Task not found.');
    const t = await Task.findById(req.params.id);
    if (!t)
        fail(404, 'Task not found.');
    return { ...await access(req, t.project), t };
};
export const log = (p, u, message) => Activity.create({
    project: p._id,
    actor: u._id,
    message
});
export const notify = (p, u, message) => Notification.create({
    project: p._id,
    user: u,
    message
});
export const team = async (p) => Membership.find({ project: p._id }).populate('user', 'name email skills capacity');
export const tasksFor = p => Task.find({ project: p._id }).sort({ createdAt: -1 }).lean();
