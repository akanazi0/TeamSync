import { Schema, model, ref, opts } from './schema.js';
export const Project = model('Project', new Schema({
    name: {
        type: String,
        required: true,
        maxlength: 100
    },
    description: {
        type: String,
        maxlength: 1000,
        default: ''
    },
    deadline: { type: Date, required: true },
    owner: ref('User'),
    code: {
        type: String,
        unique: true,
        required: true
    }
}, opts));
