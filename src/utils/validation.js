import mongoose from 'mongoose';
export const fail = (status, message) => {
    throw Object.assign(new Error(message), { status });
};
export const validId = x => mongoose.isValidObjectId(x);
export const txt = (v, max, required = true) => {
    if (typeof v !== 'string' || v.trim().length > max || (required && !v.trim()))
        fail(400, 'Please enter valid text.');
    return v.trim();
};
export const num = (v, min, max) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
        fail(400, `Number must be between ${min} and ${max}.`);
    return v;
};
export const date = v => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v) || !Number.isFinite(Date.parse(v)))
        fail(400, 'A valid deadline is required.');
    return new Date(v);
};
export const email = v => {
    const e = txt(v, 150).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
        fail(400, 'Invalid email address.');
    return e;
};
export const same = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);
