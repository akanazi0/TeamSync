import path from 'node:path';
import { requireUser } from '../middleware/auth.js';
export function registerPageRoutes(app, root) {
    app.get('/login', (req, res) => req.user ? res.redirect('/') : res.sendFile(path.join(root, 'views/login.html')));
    app.get('/register', (req, res) => req.user ? res.redirect('/') : res.sendFile(path.join(root, 'views/login.html')));
    app.get('/', (req, res) => {
        res.set('Cache-Control', 'no-store');
        res.sendFile(path.join(root, req.user ? 'views/app.html' : 'views/landing.html'));
    });
    app.get(['/projects', '/board', '/team', '/calendar', '/analytics', '/notifications', '/settings'], requireUser, (req, res) => res.sendFile(path.join(root, 'views/app.html')));
}
