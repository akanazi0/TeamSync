import { randomBytes, createHash } from 'node:crypto';
import { User, Session } from '../models.js';
import { wrap } from '../utils/http.js';
const hash = x => createHash('sha256').update(x).digest('hex');
export const publicUser = u => ({
    _id: u._id,
    name: u.name,
    email: u.email,
    skills: u.skills,
    capacity: u.capacity,
    theme: u.theme
});
export const loadSession = wrap(async (req, res, next) => {
    const match = (req.headers.cookie || '').match(/(?:^|;\s*)teamsync=([a-f0-9]{64})(?:;|$)/);
    if (match) {
        req.tokenHash = hash(match[1]);
        const s = await Session.findOne({ tokenHash: req.tokenHash, expiresAt: { $gt: new Date() } });
        if (s)
            req.user = await User.findById(s.user);
    }
    next();
});
export const requireUser = (req, res, next) => {
    if (!req.user)
        return req.originalUrl.startsWith('/api') ? res.status(401).json({ error: 'Please sign in.' }) : res.redirect('/login');
    res.set('Cache-Control', 'no-store');
    next();
};
export async function login(req, res, user) {
    if (req.tokenHash)
        await Session.deleteOne({ tokenHash: req.tokenHash });
    const token = randomBytes(32).toString('hex');
    await Session.create({
        user: user._id,
        tokenHash: hash(token),
        expiresAt: new Date(Date.now() + 86400000 * 7)
    });
    res.cookie('teamsync', token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.RENDER === 'true' || process.env.COOKIE_SECURE === 'true',
        maxAge: 86400000 * 7,
        path: '/'
    });
    return res.json({ user: publicUser(user) });
}
