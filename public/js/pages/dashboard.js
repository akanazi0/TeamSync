import { esc, fmt, bar, tag, head, panel, button } from '../ui.js';
export class Dashboard {
    constructor(w) {
        this.w = w;
    }
    contribution() {
        const a = this.w.detail?.analytics;
        if (!a?.totalPoints)
            return '<p class="muted">Approved work will appear here. No points recorded yet.</p>';
        return a.members.map(m => `<div class="bar-row"><span>${esc(m.name)}</span>${bar(m.share)}<b>${m.share}%</b></div>`).join('');
    }
    activity() {
        return (this.w.detail?.activity || []).slice(0, 5).map(x => `<div class="list-row"><div><b>${esc(x.message)}</b><p>${esc(x.actor?.name || 'Member')} · ${fmt(x.createdAt)}</p></div></div>`).join('') || '<p class="muted">No activity yet.</p>';
    }
    render() {
        const { detail, projects, tasks } = this.w;
        const analytics = detail?.analytics;
        const stages = ['To do', 'In progress', 'Review', 'Done'].map((label, index) => ({
            label,
            index,
            count: tasks.filter(task => task.status === label).length
        }));
        const workflow = analytics ? `
      <div>
        <div class="workflow-header"><span>Project progress</span><strong>${analytics.progress}%</strong></div>
        <span class="workflow-caption">Tasks by status</span>
        <div class="workflow-track" aria-hidden="true">${stages.filter(stage => stage.count).map(({ index, count }) => `<span class="stage-${index}" style="--count:${count}"></span>`).join('')}</div>
        <ul class="workflow-key" aria-label="Tasks by status">${stages.map(({ label, index, count }) => `<li><i class="stage-dot stage-${index}" aria-hidden="true"></i><span>${label} <strong>${count}</strong></span></li>`).join('')}</ul>
      </div>` : '';
        const deadlines = tasks.filter(task => task.status !== 'Done')
            .sort((first, second) => new Date(first.deadline) - new Date(second.deadline)).slice(0, 4);
        const deadlineRows = deadlines.map(task => `
      <div class="list-row">
        <div><b>${esc(task.title)}</b><p>${fmt(task.deadline)} · ${esc(this.w.name(task.assignee))}</p></div>
        ${tag(this.w.risk(task._id))}
      </div>`).join('');
        const projectRows = projects.slice(0, 4).map(project => `
      <div class="list-row">
        <div><b>${esc(project.name)}</b><p>${project.completed} of ${project.total} approved</p></div>
        ${button('Open', 'select-project', '', project._id)}
      </div>`).join('');
        return head('Project overview', '', button('New project', 'create-project', 'primary')) + `
      <section class="project-summary">
        <div>
          <span class="summary-label">${detail ? 'Active project' : 'Workspace'}</span>
          <h2>${esc(detail?.project.name || 'Start with a project')}</h2>
          <p>${detail ? `Due ${fmt(detail.project.deadline)}` : 'Create a project or join a team with an invite code.'}</p>
          ${detail ? button('Open task board', 'open-board') : button('Join a project', 'join-project')}
        </div>
        ${workflow}
      </section>
      <dl class="overview-stats">
        <div><dt>Active projects</dt><dd>${projects.length}</dd></div>
        <div><dt>Project tasks</dt><dd>${analytics?.total || 0}</dd></div>
        <div><dt>Approved tasks</dt><dd>${analytics?.completed || 0}</dd></div>
        <div class="${analytics?.atRisk ? 'needs-attention' : ''}"><dt>At risk or overdue</dt><dd>${analytics?.atRisk || 0}</dd></div>
      </dl>
      <div class="grid two">
        ${panel('Team contributions', 'Share of approved effort', this.contribution(), '<a class="text-link" href="/analytics">View analytics</a>')}
        ${panel('Upcoming deadlines', '', deadlineRows || '<p class="muted">No upcoming tasks.</p>')}
      </div>
      <div class="grid two">
        ${panel('Recent activity', '', this.activity())}
        ${panel('My projects', '', projectRows || '<p class="muted">No projects yet.</p>')}
      </div>`;
    }
}
