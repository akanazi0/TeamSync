import { Schema, model, ref, opts } from './schema.js';
export const Task = model('Task', new Schema({
    project: ref('Project'),
    title: {
        type: String,
        required: true,
        maxlength: 120
    },
    description: {
        type: String,
        maxlength: 1000,
        default: ''
    },
    assignee: ref('User'),
    skill: { type: String, default: '' },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    effort: {
        type: Number,
        min: 1,
        max: 80,
        required: true
    },
    difficulty: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    deadline: { type: Date, required: true },
    status: {
        type: String,
        enum: ['To do', 'In progress', 'Review', 'Done'],
        default: 'To do'
    },
    progress: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    submittedAt: Date,
    approvedAt: Date
}, opts));
