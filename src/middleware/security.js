export function securityHeaders(req, res, next) {
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'"
    });
    if (req.path.startsWith('/api') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        const origin = req.get('origin');
        const protocol = process.env.RENDER === 'true' ? 'https' : req.protocol;
        if (origin && origin !== `${protocol}://${req.get('host')}`)
            return res.status(403).json({ error: 'Invalid origin.' });
        if (req.method !== 'DELETE' && !req.is('application/json'))
            return res.status(415).json({ error: 'JSON required.' });
    }
    next();
}
export function handleError(err, req, res, next) {
    if (res.headersSent)
        return next(err);
    if (err.code === 11000)
        return res.status(409).json({ error: 'This record already exists.' });
    if (err.name === 'ValidationError' || err.name === 'CastError')
        return res.status(400).json({ error: 'Invalid data.' });
    if (err.status && err.status < 500)
        return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Server error. Check the terminal.' });
}
