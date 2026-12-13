import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Project, Membership, Task, Activity, Notification } from '../src/models.js';
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/teamsync';
await mongoose.connect(uri);
try {
    const code = 'teamsyncdemo';
    if (await Project.exists({ code })) {
        console.log('Demo already exists. Sign in with leader@teamsync.test / DemoPass123!');
    }
    else {
        const data = [['Mohammed', 'leader', 'Frontend, Design', 12], ['Ali', 'ali', 'Backend, Database', 12], ['Ahmed', 'ahmed', 'Design, Frontend', 10], ['Tariq', 'tariq', 'Database, Backend', 10], ['Ayman', 'ayman', 'Testing, Documentation', 8]];
        const passwordHash = await bcrypt.hash('DemoPass123!', 10);
        const users = [];
        for (const [name, mail, skills, capacity] of data) {
            users.push(await User.findOneAndUpdate({ email: `${mail}@teamsync.test` }, { $setOnInsert: {
                    name,
                    passwordHash,
                    skills: skills.split(', '),
                    capacity
                } }, { upsert: true, new: true }));
        }
        const day = n => new Date(Date.now() + n * 86400000);
        const p = await Project.create({
            name: 'Web Development Project',
            description: 'Build a complete collaborative web application for CS1445.',
            deadline: day(14),
            owner: users[0]._id,
            code
        });
        await Membership.insertMany(users.map((u, i) => ({
            project: p._id,
            user: u._id,
            role: i === 0 ? 'leader' : 'member'
        })));
        const tasks = [['Interface wireframes', 'Design', 0, 6, 3, 'Done', 100, -5], ['Database schema', 'Database', 3, 8, 4, 'Done', 100, -4], ['Authentication', 'Backend', 1, 10, 4, 'Done', 100, -2], ['Project overview', 'Documentation', 4, 3, 2, 'Done', 100, -1], ['Task board', 'Frontend', 2, 8, 3, 'In progress', 55, 4], ['REST API integration', 'Backend', 1, 18, 5, 'In progress', 25, 1], ['Analytics dashboard', 'Frontend', 0, 10, 4, 'Review', 100, 5], ['Testing scenarios', 'Testing', 4, 12, 3, 'To do', 0, 2], ['Project report', 'Documentation', 4, 8, 3, 'To do', 0, 7], ['Database indexes', 'Database', 3, 4, 3, 'In progress', 50, 6]];
        await Task.insertMany(tasks.map(([title, skill, i, effort, difficulty, status, progress, due]) => ({
            project: p._id,
            title,
            description: `Complete and verify ${title.toLowerCase()}.`,
            assignee: users[i]._id,
            skill,
            effort,
            difficulty,
            status,
            progress,
            priority: effort >= 10 ? 'High' : 'Medium',
            deadline: day(due),
            ...(['Review', 'Done'].includes(status) ? { submittedAt: day(due - 1) } : {}),
            ...(status === 'Done' ? { approvedAt: day(due) } : {})
        })));
        await Activity.insertMany([{
                project: p._id,
                actor: users[0]._id,
                message: 'Created the project'
            }, {
                project: p._id,
                actor: users[1]._id,
                message: 'Authentication → Done'
            }, {
                project: p._id,
                actor: users[0]._id,
                message: 'Analytics dashboard → Review'
            }]);
        await Notification.create({
            project: p._id,
            user: users[0]._id,
            message: 'Ready for review: Analytics dashboard'
        });
        console.log('Demo ready. leader@teamsync.test / DemoPass123! (local demo only)');
    }
}
finally {
    await mongoose.disconnect();
}
