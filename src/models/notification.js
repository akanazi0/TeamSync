import { Schema, model, ref, opts } from './schema.js';
export const Notification = model('Notification', new Schema({
    user: ref('User'),
    project: ref('Project'),
    message: { type: String, required: true },
    read: { type: Boolean, default: false }
}, opts));
