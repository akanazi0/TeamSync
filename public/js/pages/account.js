import { esc, fmt, tag, head, panel, button } from '../ui.js';
import { applyTheme } from "../../theme.js";
export class AccountPages {
    constructor(w, modal, api, toast) {
        Object.assign(this, {
            w,
            modal,
            api,
            toast
        });
    }
    notifications() {
        return head('Notifications', 'Updates from your projects.', button('Mark all as read', 'read-notifications')) + panel('Inbox', 'Assignment and review updates.', this.w.notifications.map(n => `<div class="list-row"><div><b>${esc(n.message)}</b><p>${fmt(n.createdAt)}</p></div>${tag(n.read ? 'Read' : 'New')}</div>`).join('') || '<p class="muted">No notifications yet.</p>');
    }
    settings() {
        const u = this.w.user;
        return head('Settings', 'Manage your profile, skills and preferences.') + `<div class="grid two">${panel('Your profile', 'Skills and capacity support task recommendations.', `<form id="profile-form"><label>Full name<input name="name" required maxlength="80" value="${esc(u.name)}"></label><label>Email<input value="${esc(u.email)}" disabled></label><label>Skills (comma separated)<input name="skills" maxlength="300" value="${esc(u.skills.join(', '))}"></label><label>Weekly capacity (hours)<input name="capacity" type="number" min="1" max="80" value="${u.capacity}" required></label><label>Theme<select name="theme"><option value="light">Light</option><option value="dark" ${u.theme === 'dark' ? 'selected' : ''}>Dark</option></select></label><p class="error" role="alert"></p><button class="primary">Save profile</button></form>`)}${panel('Password', 'Choose a strong password for your account.', `<form id="password-form"><label>Current password<input type="password" name="current" required autocomplete="current-password"></label><label>New password<input type="password" name="password" required minlength="8" maxlength="72" autocomplete="new-password"></label><p class="error" role="alert"></p><button class="primary">Change password</button></form>`)}</div>`;
    }
    bindSettings() {
        this.modal.bind('#profile-form', async (d) => {
            d.capacity = Number(d.capacity);
            this.w.user = await this.api.request('/me', 'PUT', d);
            applyTheme(this.w.user.theme);
            await this.w.load();
            this.toast('Profile updated.');
        });
        this.modal.bind('#password-form', async (d, f) => {
            await this.api.request('/me/password', 'PUT', d);
            f.reset();
            this.toast('Password changed.');
        });
    }
}
