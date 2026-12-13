import { wrap } from '../utils/http.js';
import { Membership, Notification } from '../models.js';
export function registerNotificationsRoutes(app) {
    app.get('/api/notifications', wrap(async (req, res) => {
        const ms = await Membership.find({ user: req.user._id }).select('project');
        res.json(await Notification.find({ user: req.user._id, project: { $in: ms.map(m => m.project) } }).sort({ createdAt: -1 }).limit(100));
    }));
    app.patch('/api/notifications/read', wrap(async (req, res) => {
        await Notification.updateMany({ user: req.user._id }, { read: true });
        res.json({ ok: true });
    }));
}
