import { Schema, model, opts } from './schema.js';
export const User = model('User', new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true,
        select: false
    },
    skills: [String],
    capacity: {
        type: Number,
        default: 10,
        min: 1,
        max: 80
    },
    theme: {
        type: String,
        enum: ['light', 'dark'],
        default: 'light'
    }
}, opts));
