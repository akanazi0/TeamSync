import { esc, fmt, localDate, todayInput, bar, tag, head, empty, button } from '../ui.js';
export class ProjectManager {
    constructor(w, modal, toast) {
        this.w = w;
        this.modal = modal;
        this.toast = toast;
    }
    render() {
        return head('Projects', 'Manage projects and collaborate with your teammates.', button('Join project', 'join-project') + button('+ New project', 'create-project', 'primary')) + (this.w.projects.length ? `<div class="grid project-grid">${this.w.projects.map(p => `<article class="project-card"><div class="project-meta">${tag(p.role)}<span>Due ${fmt(p.deadline)}</span></div><h2>${esc(p.name)}</h2><p>${esc(p.description || 'No description')}</p><div class="project-meta"><span>Progress</span><b>${p.progress}%</b></div>${bar(p.progress)}<small>${p.completed} / ${p.total} tasks approved</small><div class="actions">${button('Open project', 'select-project', 'primary', p._id)}${p.role === 'leader' ? button('Edit', 'edit-project', '', p._id) + button('Delete', 'delete-project', 'danger', p._id) : ''}</div></article>`).join('')}</div>` : empty('No projects yet', 'Create your first project or join using an invite code.', button('+ New project', 'create-project', 'primary')));
    }
    edit(id) {
        const p = this.w.projects.find(x => x._id === id);
        this.modal.open(p ? 'Edit project' : 'Create project', `<form id="project-form"><label>Project name<input name="name" required maxlength="100" value="${esc(p?.name)}"></label><label>Description<textarea name="description" maxlength="1000">${esc(p?.description)}</textarea></label><label>Deadline<input name="deadline" type="datetime-local" required value="${p ? localDate(p.deadline) : todayInput()}"></label><p class="error" role="alert"></p><div class="modal-actions"><button class="primary">${p ? 'Save changes' : 'Create project'}</button></div></form>`);
        this.modal.bind('#project-form', async (d) => {
            d.deadline = new Date(d.deadline).toISOString();
            if (p)
                await this.w.mutate(`/projects/${id}`, 'PUT', d);
            else {
                const result = await this.w.api.request('/projects', 'POST', d);
                await this.w.load(result._id);
            }
            this.modal.close();
            this.toast('Project saved.');
        });
    }
    join() {
        this.modal.open('Join a project', '<form id="join-form"><p class="muted">Ask the project leader for the invite code.</p><label>Invite code<input name="code" required maxlength="32"></label><p class="error" role="alert"></p><button class="primary">Join project</button></form>');
        this.modal.bind('#join-form', async (d) => {
            const r = await this.w.api.request('/projects/join', 'POST', d);
            await this.w.load(r._id);
            this.modal.close();
            this.toast('Project joined.');
        });
    }
    async remove(id) {
        if (confirm('Delete this project and all its tasks?')) {
            await this.w.mutate(`/projects/${id}`, 'DELETE');
            this.toast('Project deleted.');
        }
    }
}
