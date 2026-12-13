import { wrap } from '../utils/http.js';
import { fail, validId, txt, num, same } from '../utils/validation.js';
import { access, team, tasksFor } from '../services/projects.js';
import { TeamAnalytics } from '../analytics.js';
export function registerAnalyticsRoutes(app) {
    app.get('/api/projects/:id/analytics', wrap(async (req, res) => {
        const { p } = await access(req, req.params.id);
        res.json(TeamAnalytics.calculate(await team(p), await tasksFor(p)));
    }));
    app.get('/api/projects/:id/recommendations', wrap(async (req, res) => {
        const { p } = await access(req, req.params.id);
        const effort = Number(req.query.effort ?? 1);
        const excluded = req.query.excludeTask;
        if (excluded !== undefined && !validId(excluded))
            fail(400, 'Invalid task ID.');
        const tasks = await tasksFor(p);
        if (excluded && !tasks.some(t => same(t._id, excluded)))
            fail(404, 'Task not found.');
        res.json(TeamAnalytics.recommend(await team(p), tasks, txt(req.query.skill ?? '', 80, false), num(effort, 1, 80), excluded));
    }));
}
