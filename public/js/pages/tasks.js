import { $, esc, initials, fmt, localDate, todayInput, bar, tag, head, empty, button } from '../ui.js';
export class TaskManager {
    constructor(w, modal, toast) {
        this.w = w;
        this.modal = modal;
        this.toast = toast;
        this.filter = '';
        this.mine = false;
    }
    card(task) {
        const assignee = this.w.name(task.assignee);
        return `<article class="task" tabindex="0" role="button" data-action="task-detail" data-id="${esc(task._id)}">
      <div class="project-meta">${tag(task.priority)}<span>${task.effort} h · Difficulty ${task.difficulty}</span></div>
      <h3>${esc(task.title)}</h3>
      ${task.description ? `<p>${esc(task.description)}</p>` : ''}
      <div class="task-foot"><span class="avatar" aria-hidden="true">${esc(initials(assignee))}</span>${esc(assignee)}</div>
      <div class="task-foot task-details"><span>Due ${fmt(task.deadline)}</span>${tag(this.w.risk(task._id))}</div>
      ${bar(task.progress)}<div class="task-foot"><span class="task-progress">${task.progress}%</span></div>
    </article>`;
    }
    render() {
        const w = this.w;
        if (!w.detail)
            return head('Task board', '') + empty('No active project', 'Create or join a project first.');
        return head('Task board', esc(w.detail.project.name), w.leader ? button('New task', 'create-task', 'primary') : '') + `
      <div class="filter">
        <input id="task-search" type="search" placeholder="Search tasks" value="${esc(this.filter)}" aria-label="Search tasks">
        <select id="task-filter" aria-label="Filter tasks"><option value="all">All tasks</option><option value="mine" ${this.mine ? 'selected' : ''}>My tasks</option></select>
      </div>
      <div id="lanes" class="board">${this.lanes()}</div>`;
    }
    lanes() {
        const tasks = this.w.tasks.filter(task => (!this.mine || task.assignee === this.w.user._id) &&
            `${task.title} ${task.description}`.toLowerCase().includes(this.filter.toLowerCase()));
        return ['To do', 'In progress', 'Review', 'Done'].map((status, index) => {
            const laneTasks = tasks.filter(task => task.status === status);
            return `<section class="lane"><div class="lane-head"><i class="stage-dot stage-${index}" aria-hidden="true"></i><h2>${status}</h2><span class="tag">${laneTasks.length}</span></div>${laneTasks.map(task => this.card(task)).join('') || '<p class="muted">No tasks</p>'}</section>`;
        }).join('');
    }
    edit(id) {
        const w = this.w, t = w.tasks.find(x => x._id === id);
        this.modal.open(t ? 'Edit task' : 'New task', `<form id="task-form"><label>Title<input name="title" required maxlength="120" value="${esc(t?.title)}"></label><label>Description<textarea name="description" maxlength="1000">${esc(t?.description)}</textarea></label><div class="form-grid"><label>Required skill<input name="skill" maxlength="80" placeholder="e.g. Backend" value="${esc(t?.skill)}"></label><label>Priority<select name="priority">${['Low', 'Medium', 'High'].map(p => `<option ${p === (t?.priority || 'Medium') ? 'selected' : ''}>${p}</option>`).join('')}</select></label><label>Estimated effort (hours)<input name="effort" type="number" required min="1" max="80" value="${t?.effort || 4}"></label><label>Difficulty (1–5)<input name="difficulty" type="number" required min="1" max="5" value="${t?.difficulty || 3}"></label></div><label>Deadline<input name="deadline" type="datetime-local" required value="${t ? localDate(t.deadline) : todayInput()}"></label><label>Assignee<select name="assignee">${w.members.map(m => `<option value="${esc(m.user._id)}" ${m.user._id === t?.assignee ? 'selected' : ''}>${esc(m.user.name)}</option>`).join('')}</select></label><button type="button" id="recommend">Suggest assignee</button><div id="recommend-result" class="section-gap"></div><p class="error" role="alert"></p><div class="modal-actions"><button class="primary">Save task</button></div></form>`);
        $('#recommend').addEventListener('click', async () => {
            try {
                const f = $('#task-form'), q = new URLSearchParams({ skill: f.elements.skill.value, effort: f.elements.effort.value });
                if (t)
                    q.set('excludeTask', t._id);
                const rows = await w.api.request(`/projects/${w.active}/recommendations?${q}`);
                $('#recommend-result').innerHTML = rows.map((r, i) => `<div class="list-row"><div><b>${esc(r.name)} ${i === 0 ? ' <span class="tag">Best match</span>' : ''}</b><p>${esc(r.reason)} · score ${r.score}</p></div><button type="button" data-pick="${esc(r.id)}">Select</button></div>`).join('');
                $('#recommend-result').querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
                    f.elements.assignee.value = b.dataset.pick;
                }));
            }
            catch (err) {
                $('#recommend-result').textContent = err.message;
            }
        });
        this.modal.bind('#task-form', async (d) => {
            d.effort = Number(d.effort);
            d.difficulty = Number(d.difficulty);
            d.deadline = new Date(d.deadline).toISOString();
            await w.mutate(t ? `/tasks/${id}` : `/projects/${w.active}/tasks`, t ? 'PUT' : 'POST', d);
            this.modal.close();
            this.toast('Task saved.');
        });
    }
    async detail(id) {
        const w = this.w, t = w.tasks.find(x => x._id === id);
        if (!t)
            return;
        const comments = await w.api.request(`/tasks/${id}/comments`);
        const owner = w.leader || t.assignee === w.user._id;
        const allowed = {
            'To do': ['In progress', 'Review'],
            'In progress': ['To do', 'In progress', 'Review'],
            'Review': w.leader ? ['In progress', 'Done'] : [],
            'Done': w.leader ? ['In progress'] : []
        }[t.status];
        this.modal.open(t.title, `<p>${esc(t.description || 'No description')}</p><div class="actions section-gap">${tag(t.status)}${tag(t.priority)}${tag(w.risk(id))}</div><p class="muted section-gap">${esc(w.name(t.assignee))} · ${t.effort}h · Difficulty ${t.difficulty} · Due ${fmt(t.deadline)}</p>${bar(t.progress)}${owner && allowed.length ? `<form id="status-form"><div class="form-grid"><label>Next status<select name="status">${allowed.map(s => `<option>${s}</option>`).join('')}</select></label><label>Progress (%)<input name="progress" type="number" min="0" max="99" value="${Math.min(t.progress, 99)}"></label></div><p class="error" role="alert"></p><button class="primary">Update status</button></form>` : ''}${w.leader ? `<div class="actions section-gap">${!['Done', 'Review'].includes(t.status) ? '<button id="edit-task">Edit task</button>' : ''}<button class="danger" id="remove-task">Delete task</button></div>` : ''}<h3 class="section-gap">Discussion</h3><div class="section-gap">${comments.map(c => `<article class="comment"><b>${esc(c.author?.name || 'Member')}</b><small>${fmt(c.createdAt)}</small><p>${esc(c.body)}</p></article>`).join('') || '<p class="muted">No comments yet.</p>'}</div><form id="comment-form"><label>Add a comment<textarea name="body" required maxlength="600"></textarea></label><p class="error" role="alert"></p><button>Post comment</button></form>`);
        this.modal.bind('#status-form', async (d) => {
            d.progress = Number(d.progress);
            await w.mutate(`/tasks/${id}/status`, 'PATCH', d);
            this.modal.close();
            this.toast('Status updated.');
        });
        this.modal.bind('#comment-form', async (d) => {
            await w.mutate(`/tasks/${id}/comments`, 'POST', d);
            await this.detail(id);
        });
        $('#edit-task')?.addEventListener('click', () => this.edit(id));
        $('#remove-task')?.addEventListener('click', async () => {
            if (confirm('Delete this task?')) {
                try {
                    await w.mutate(`/tasks/${id}`, 'DELETE');
                    this.modal.close();
                    this.toast('Task deleted.');
                }
                catch (e) {
                    this.toast(e.message);
                }
            }
        });
    }
}
