import { esc, bar, tag, head, stat, panel, empty } from '../ui.js';
export class AnalyticsManager {
    constructor(w, dashboard) {
        this.w = w;
        this.dashboard = dashboard;
    }
    render() {
        const w = this.w, a = w.detail?.analytics;
        if (!a)
            return head('Analytics', 'Understand your team’s work.') + empty('No active project', 'Create or join a project first.');
        return head('Team analytics', 'Recorded contribution, workload balance and deadline risk.') + `<div class="grid stats">${stat('Project progress', a.progress + '%', 'Weighted by estimated effort')}${stat('Approved points', a.totalPoints.toFixed(1), 'Difficulty and timing adjusted')}${stat('Over capacity', a.members.filter(m => m.overloaded).length, 'Active workload exceeds capacity')}${stat('At risk / overdue', a.atRisk, 'Excludes review and done')}</div><div class="grid two">${panel('Contribution share', 'Approved weighted points only', this.dashboard.contribution())}${panel('Workload balance', 'Remaining active hours vs stated weekly capacity', a.members.map(m => `<div class="list-row"><div style="flex:1"><b>${esc(m.name)}</b><small>${m.workload}h remaining / ${m.capacity}h capacity</small>${bar(m.workload / m.capacity * 100)}</div>${tag(m.overloaded ? 'At risk' : 'On track')}</div>`).join(''))}</div>${panel('Member breakdown', 'Scores are indicators of recorded work, not academic grades.', `<div class="table-wrap"><table><thead><tr><th>Member</th><th>Assigned</th><th>Approved</th><th>Points</th><th>Share</th></tr></thead><tbody>${a.members.map(m => `<tr><td>${esc(m.name)}</td><td>${m.assigned}</td><td>${m.completed}</td><td>${m.points}</td><td>${m.share}%</td></tr>`).join('')}</tbody></table></div>`)}<div class="section-gap">${panel('Deadline risk', 'Heuristic based on remaining hours, due date and progress.', a.risks.map(r => `<div class="list-row"><b>${esc(r.title)}</b>${tag(r.risk)}</div>`).join('') || '<p class="muted">No tasks yet.</p>')}</div><div class="notice section-gap">Contribution = approved effort × difficulty multiplier × on-time factor. Shares are normalized across approved points. Workload compares all active remaining effort with self-reported capacity as a planning signal, not a weekly schedule.</div>`;
    }
}
