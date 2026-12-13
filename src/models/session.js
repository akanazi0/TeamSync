import { Schema, model, ref } from './schema.js';
export const Session = model('Session', new Schema({
    user: ref('User'),
    tokenHash: {
        type: String,
        unique: true,
        required: true
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expireAfterSeconds: 0 }
    }
}));
