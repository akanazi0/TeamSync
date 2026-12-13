import { Schema, model, ref, opts } from './schema.js';
export const Activity = model('Activity', new Schema({
    project: ref('Project'),
    actor: ref('User'),
    message: { type: String, required: true }
}, opts));
