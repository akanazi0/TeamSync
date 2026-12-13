import { esc, initials, tag, head, panel, empty, button } from '../ui.js';
export class TeamManager {
    constructor(w) {
        this.w = w;
    }
    render() {
        const w = this.w;
        if (!w.detail)
            return head('Team members', 'Manage your project team.') + empty('No active project', 'Create or join a project first.');
        return head('Team members', `${esc(w.detail.project.name)} · ${w.members.length} collaborators`) + (w.leader ? `<div class="notice"><b>Invite code:</b> <code>${esc(w.detail.project.code)}</code> — share with teammates so they can join. ${button('Copy', 'copy-code')}</div>` : '') + panel('People', 'Capacity and skills are set in each member’s profile.', `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Skills</th><th>Weekly capacity</th><th></th></tr></thead><tbody>${w.members.map(m => `<tr><td><div class="member-cell"><span class="avatar">${esc(initials(m.user.name))}</span><div><b>${esc(m.user.name)}</b><small>${esc(m.user.email)}</small></div></div></td><td>${tag(m.role)}</td><td>${esc(m.user.skills.join(', ') || 'Not set')}</td><td>${m.user.capacity} h</td><td>${w.leader && m.role !== 'leader' ? button('Remove', 'remove-member', 'danger', m.user._id) : ''}</td></tr>`).join('')}</tbody></table></div>`);
    }
}
