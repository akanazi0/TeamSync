import { TeamAnalytics } from '../src/analytics.js';
const day = n => new Date(Date.now() + n * 86400000).toISOString();
const people = [['Mohammed', 'Frontend, Design', 12], ['Ali', 'Backend, Database', 12], ['Ahmed', 'Design, Frontend', 10], ['Tariq', 'Database, Backend', 10], ['Ayman', 'Testing, Documentation', 8]].map(([name, skills, capacity], i) => ({
    _id: `u${i}`,
    name,
    email: `member${i}@teamsync.test`,
    skills: skills.split(', '),
    capacity,
    theme: 'light'
}));
const members = people.map((user, i) => ({ user, role: i ? 'member' : 'leader' }));
const project = {
    _id: 'p1',
    name: 'Web Development Project',
    description: 'Build a collaborative web application for CS1445.',
    deadline: day(14),
    code: 'teamsyncdemo'
};
const tasks = [['Interface wireframes', 'Design', 0, 6, 3, 'Done', 100, -5], ['Database schema', 'Database', 3, 8, 4, 'Done', 100, -4], ['Authentication', 'Backend', 1, 10, 4, 'Done', 100, -2], ['Project overview', 'Documentation', 4, 3, 2, 'Done', 100, -1], ['Task board', 'Frontend', 2, 8, 3, 'In progress', 55, 4], ['REST API integration', 'Backend', 1, 18, 5, 'In progress', 25, 1], ['Analytics dashboard', 'Frontend', 0, 10, 4, 'Review', 100, 5], ['Testing scenarios', 'Testing', 4, 12, 3, 'To do', 0, 2], ['Project report', 'Documentation', 4, 8, 3, 'To do', 0, 7], ['Database indexes', 'Database', 3, 4, 3, 'In progress', 50, 6]].map(([title, skill, i, effort, difficulty, status, progress, due], n) => ({
    _id: `t${n}`,
    project: 'p1',
    title,
    description: `Complete and verify ${title.toLowerCase()}.`,
    assignee: `u${i}`,
    skill,
    effort,
    difficulty,
    status,
    progress,
    priority: effort >= 10 ? 'High' : 'Medium',
    deadline: day(due),
    ...(['Review', 'Done'].includes(status) ? { submittedAt: day(due - 1) } : {}),
    ...(status === 'Done' ? { approvedAt: day(due) } : {})
}));
const analytics = TeamAnalytics.calculate(members, tasks);
const activity = [{
        actor: people[0],
        message: 'Analytics dashboard → Review',
        createdAt: day(0)
    }, {
        actor: people[1],
        message: 'Authentication → Done',
        createdAt: day(-2)
    }, {
        actor: people[0],
        message: 'Created the project',
        createdAt: day(-7)
    }];
const notifications = [{
        message: 'Ready for review: Analytics dashboard',
        read: false,
        createdAt: day(0)
    }];
console.log(JSON.stringify({
    user: people[0],
    projects: [{
            ...project,
            role: 'leader',
            progress: analytics.progress,
            total: analytics.total,
            completed: analytics.completed,
            atRisk: analytics.atRisk
        }],
    detail: {
        project,
        role: 'leader',
        members,
        tasks,
        activity,
        analytics
    },
    notifications,
    recommendations: TeamAnalytics.recommend(members, tasks, 'Backend', 4)
}));
