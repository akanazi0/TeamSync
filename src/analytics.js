const id = value => String(value?._id ?? value);
export class TeamAnalytics {
    static risk(task, now = new Date()) {
        if (task.status === 'Done')
            return 'Complete';
        if (task.status === 'Review')
            return 'Awaiting review';
        const hours = (new Date(task.deadline) - now) / 3600000;
        if (hours <= 0)
            return 'Overdue';
        const remaining = task.effort * (1 - task.progress / 100);
        return hours <= Math.max(24, remaining * 2) ? 'At risk' : 'On track';
    }
    static calculate(members, tasks, now = new Date()) {
        const rows = members.map(m => {
            const user = m.user;
            const assigned = tasks.filter(t => id(t.assignee) === id(user));
            const approved = assigned.filter(t => t.status === 'Done' && t.approvedAt);
            const active = assigned.filter(t => !['Done', 'Review'].includes(t.status));
            const points = approved.reduce((sum, t) => sum + t.effort * (1 + (t.difficulty - 1) * .25) * (new Date(t.submittedAt) <= new Date(t.deadline) ? 1 : .8), 0);
            const workload = active.reduce((sum, t) => sum + t.effort * (1 - t.progress / 100), 0);
            return {
                id: id(user),
                name: user.name,
                skills: user.skills ?? [],
                capacity: user.capacity ?? 10,
                role: m.role,
                assigned: assigned.length,
                completed: approved.length,
                points: Math.round(points * 100) / 100,
                workload: Math.round(workload * 10) / 10
            };
        });
        const total = rows.reduce((s, r) => s + r.points, 0);
        for (const r of rows) {
            r.share = total ? Math.round(r.points / total * 1000) / 10 : 0;
            r.overloaded = r.workload > r.capacity;
        }
        const risks = tasks.map(t => ({
            id: id(t),
            title: t.title,
            risk: this.risk(t, now)
        }));
        const effort = tasks.reduce((s, t) => s + t.effort, 0);
        const progress = effort ? Math.min(tasks.every(t => t.status === 'Done') ? 100 : 99, Math.round(tasks.reduce((s, t) => s + t.effort * (t.status === 'Done' ? 100 : Math.min(t.progress, 99)), 0) / effort)) : 0;
        return {
            members: rows,
            risks,
            progress,
            completed: tasks.filter(t => t.status === 'Done').length,
            total: tasks.length,
            atRisk: risks.filter(r => ['At risk', 'Overdue'].includes(r.risk)).length,
            totalPoints: total
        };
    }
    static recommend(members, tasks, skill = '', effort = 1, excludeTask) {
        const edited = excludeTask ? tasks.find(t => id(t) === id(excludeTask)) : undefined;
        const remainingEffort = edited ? effort * (1 - edited.progress / 100) : effort;
        const otherTasks = edited ? tasks.filter(t => id(t) !== id(edited)) : tasks;
        const normalized = skill.trim().toLowerCase();
        return this.calculate(members, otherTasks).members.map(m => {
            const match = !normalized || m.skills.some(s => s.toLowerCase() === normalized);
            const ratio = (m.workload + remainingEffort) / m.capacity;
            return {
                ...m,
                match,
                score: Math.round(((match ? 40 : 0) + 60 * Math.max(0, 1 - ratio)) * 10) / 10,
                projected: Math.round((m.workload + remainingEffort) * 10) / 10,
                reason: `${match ? 'Skill match' : 'No recorded skill match'}; ${Math.round(ratio * 100)}% projected capacity`
            };
        }).sort((a, b) => b.score - a.score || a.projected - b.projected || a.name.localeCompare(b.name));
    }
}
