import { Schema, model, ref, opts } from './schema.js';
export const Comment = model('Comment', new Schema({
    project: ref('Project'),
    task: ref('Task'),
    author: ref('User'),
    body: {
        type: String,
        required: true,
        maxlength: 600
    }
}, opts));
