import { Schema, model, ref, opts } from './schema.js';
const membershipSchema = new Schema({
    project: ref('Project'),
    user: ref('User'),
    role: {
        type: String,
        enum: ['leader', 'member'],
        required: true
    }
}, opts);
membershipSchema.index({ project: 1, user: 1 }, { unique: true });
export const Membership = model('Membership', membershipSchema);
