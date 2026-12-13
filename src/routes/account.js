import { wrap } from '../utils/http.js';
import { fail, txt, num } from '../utils/validation.js';
import { User, Session } from '../models.js';
import bcrypt from 'bcryptjs';
import { publicUser } from '../middleware/auth.js';
export function registerAccountRoutes(app) {
    app.get('/api/me', (req, res) => res.json(publicUser(req.user)));
    app.post('/api/auth/logout', wrap(async (req, res) => {
        await Session.deleteOne({ tokenHash: req.tokenHash });
        res.clearCookie('teamsync', { path: '/' }).json({ ok: true });
    }));
    app.put('/api/me', wrap(async (req, res) => {
        const u = req.user;
        u.name = txt(req.body.name, 80);
        u.skills = txt(req.body.skills ?? '', 300, false).split(',').map(s => s.trim()).filter(Boolean).slice(0, 20);
        u.capacity = num(req.body.capacity, 1, 80);
        if (!['light', 'dark'].includes(req.body.theme))
            fail(400, 'Invalid theme.');
        u.theme = req.body.theme;
        await u.save();
        res.json(publicUser(u));
    }));
    app.put('/api/me/password', wrap(async (req, res) => {
        const u = await User.findById(req.user._id).select('+passwordHash');
        const old = txt(req.body.current, 72), next = txt(req.body.password, 72);
        if (!await bcrypt.compare(old, u.passwordHash))
            fail(400, 'Current password is incorrect.');
        if (next.length < 8 || Buffer.byteLength(next) > 72)
            fail(400, 'Use at least 8 characters and at most 72 bytes.');
        u.passwordHash = await bcrypt.hash(next, 10);
        await u.save();
        await Session.deleteMany({ user: u._id, tokenHash: { $ne: req.tokenHash } });
        res.json({ ok: true });
    }));
}
