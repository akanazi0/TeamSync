import { wrap } from '../utils/http.js';
import { fail, txt, email } from '../utils/validation.js';
import { User } from '../models.js';
import bcrypt from 'bcryptjs';
import { login } from '../middleware/auth.js';
export function registerAuthRoutes(app) {
    app.post('/api/auth/register', wrap(async (req, res) => {
        const name = txt(req.body.name, 80), mail = email(req.body.email), password = txt(req.body.password, 72);
        if (password.length < 8 || Buffer.byteLength(password) > 72)
            fail(400, 'Use at least 8 characters and at most 72 bytes.');
        if (await User.exists({ email: mail }))
            fail(409, 'Email already registered.');
        const user = await User.create({
            name,
            email: mail,
            passwordHash: await bcrypt.hash(password, 10)
        });
        await login(req, res, user);
    }));
    app.post('/api/auth/login', wrap(async (req, res) => {
        const user = await User.findOne({ email: email(req.body.email) }).select('+passwordHash');
        const password = txt(req.body.password, 72);
        if (!user || !await bcrypt.compare(password, user.passwordHash))
            fail(401, 'Incorrect email or password.');
        await login(req, res, user);
    }));
}
