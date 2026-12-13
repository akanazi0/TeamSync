import { applyTheme, clearTheme } from './theme.js';
import { APIClient, Workspace } from './workspace.js';
import { $, esc, initials, empty, button } from './js/ui.js';
import { Modal } from './js/pages/modal.js';
import { Dashboard } from './js/pages/dashboard.js';
import { ProjectManager } from './js/pages/projects.js';
import { TaskManager } from './js/pages/tasks.js';
import { TeamManager } from './js/pages/team.js';
import { CalendarManager } from './js/pages/calendar.js';
import { AnalyticsManager } from './js/pages/analytics.js';
import { AccountPages } from './js/pages/account.js';
const PAGE_ROUTES = Object.freeze({
    '/': 'home',
    '/projects': 'projects',
    '/board': 'board',
    '/team': 'team',
    '/calendar': 'calendar',
    '/analytics': 'analytics',
    '/notifications': 'notifications',
    '/settings': 'settings'
});
class Application {
    constructor() {
        this.api = new APIClient();
        this.w = new Workspace(this.api);
        this.modal = new Modal();
        this.toast = this.toast.bind(this);
        this.dashboard = new Dashboard(this.w);
        this.projects = new ProjectManager(this.w, this.modal, this.toast);
        this.tasks = new TaskManager(this.w, this.modal, this.toast);
        this.team = new TeamManager(this.w);
        this.calendar = new CalendarManager(this.w);
        this.analytics = new AnalyticsManager(this.w, this.dashboard);
        this.account = new AccountPages(this.w, this.modal, this.api, this.toast);
        this.page = PAGE_ROUTES[location.pathname] || 'home';
        this.navigationId = 0;
        this.navigating = false;
        this.w.addEventListener('updated', () => {
            if (!this.navigating) {
                this.render();
                this.writeLocation('replace');
            }
        });
        $('#project-select').addEventListener('change', event => {
            this.navigate(this.pathForPage(), event.target.value);
        });
        $('#refresh-workspace').addEventListener('click', () => this.refresh());
        $('#logout').addEventListener('click', async () => {
            try {
                await this.api.request('/auth/logout', 'POST', {});
                clearTheme();
                location.href = '/login';
            }
            catch (error) {
                this.toast(error.message);
            }
        });
        this.bindMenu();
        this.bindNavigation();
        $('#content').addEventListener('click', event => {
            const target = event.target.closest('[data-action]');
            if (target)
                this.action(target.dataset.action, target.dataset.id).catch(error => this.toast(error.message));
        });
        $('#content').addEventListener('keydown', event => {
            if (['Enter', ' '].includes(event.key) && event.target.matches('article[data-action]')) {
                event.preventDefault();
                event.target.click();
            }
        });
        $('#content').addEventListener('input', event => {
            if (event.target.id === 'task-search') {
                this.tasks.filter = event.target.value;
                $('#lanes').innerHTML = this.tasks.lanes();
            }
        });
        $('#content').addEventListener('change', event => {
            if (event.target.id === 'task-filter') {
                this.tasks.mine = event.target.value === 'mine';
                $('#lanes').innerHTML = this.tasks.lanes();
            }
        });
    }
    pathForPage() {
        return Object.keys(PAGE_ROUTES).find(path => PAGE_ROUTES[path] === this.page) || '/';
    }
    routeURL(path = this.pathForPage(), id = this.w.active) {
        return path + (id ? `?project=${encodeURIComponent(id)}` : '');
    }
    writeLocation(mode) {
        const url = this.routeURL();
        if (url !== location.pathname + location.search) {
            history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
        }
    }
    bindNavigation() {
        document.addEventListener('click', event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                return;
            const link = event.target.closest('a[href]');
            if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self'))
                return;
            const url = new URL(link.href, location.href);
            if (url.origin !== location.origin || !Object.hasOwn(PAGE_ROUTES, url.pathname) || !this.w.user)
                return;
            event.preventDefault();
            this.navigate(url.pathname, url.searchParams.get('project') || this.w.active);
            $('#sidebar').classList.remove('open');
            $('#menu').setAttribute('aria-expanded', 'false');
        });
        window.addEventListener('popstate', () => {
            if (!this.w.user)
                return;
            this.navigate(location.pathname, new URLSearchParams(location.search).get('project'), 'replace');
        });
    }
    setBusy(busy) {
        $('#content').inert = busy;
        $('#content').setAttribute('aria-busy', String(busy));
        $('#workspace-status').textContent = busy ? 'Updating…' : '';
        $('#refresh-workspace').disabled = busy;
    }
    async navigate(path, requested, mode = 'push') {
        if (!Object.hasOwn(PAGE_ROUTES, path) || !this.w.user)
            return;
        const id = this.w.projects.find(p => p._id === requested)?._id || this.w.projects[0]?._id || null;
        const token = ++this.navigationId;
        this.navigating = true;
        try {
            if ($('#modal').open)
                this.modal.close();
            // Render from the current workspace immediately when the project did not change.
            if (id !== this.w.active)
                this.setBusy(true);
            const selected = await this.w.select(id);
            if (!selected || token !== this.navigationId)
                return;
            this.page = PAGE_ROUTES[path];
            this.render();
            this.writeLocation(mode);
            window.scrollTo(0, 0);
            this.setBusy(false);
            $('#content').focus({ preventScroll: true });
        }
        catch (error) {
            if (token !== this.navigationId)
                return;
            this.render();
            this.writeLocation('replace');
            this.toast(error.message);
        }
        finally {
            if (token === this.navigationId) {
                this.navigating = false;
                this.setBusy(false);
            }
        }
    }
    async refresh() {
        if (!this.w.user)
            return this.init();
        const token = ++this.navigationId;
        this.navigating = true;
        this.setBusy(true);
        try {
            if (await this.w.load() && token === this.navigationId) {
                this.render();
                this.writeLocation('replace');
                this.toast('Workspace updated.');
            }
        }
        catch (error) {
            if (token === this.navigationId)
                this.toast(error.message);
        }
        finally {
            if (token === this.navigationId) {
                this.navigating = false;
                this.setBusy(false);
            }
        }
    }
    bindMenu() {
        const menu = $('#menu');
        const sidebar = $('#sidebar');
        const close = () => {
            sidebar.classList.remove('open');
            menu.setAttribute('aria-expanded', 'false');
            menu.focus();
        };
        menu.addEventListener('click', () => {
            sidebar.classList.add('open');
            menu.setAttribute('aria-expanded', 'true');
            sidebar.querySelector('nav [aria-current="page"]')?.focus();
        });
        $('#close-menu').addEventListener('click', close);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && sidebar.classList.contains('open') && !$('#modal').open)
                close();
        });
        $('.main-shell').addEventListener('click', event => {
            if (!sidebar.classList.contains('open') || menu.contains(event.target) || !menu.getClientRects().length)
                return;
            event.preventDefault();
            event.stopPropagation();
            close();
        }, true);
        matchMedia('(max-width: 720px)').addEventListener('change', () => {
            sidebar.classList.remove('open');
            menu.setAttribute('aria-expanded', 'false');
        });
    }
    async init() {
        this.setBusy(true);
        try {
            await this.w.load();
        }
        catch (error) {
            $('#content').innerHTML = empty('Could not load workspace', esc(error.message), button('Try again', 'retry-workspace', 'primary'));
        }
        finally {
            this.setBusy(false);
        }
    }
    toast(message) {
        const t = $('#toast');
        t.textContent = message;
        t.classList.add('visible');
        clearTimeout(this.timer);
        this.timer = setTimeout(() => t.classList.remove('visible'), 3500);
    }
    updateLinks() {
        document.querySelectorAll('nav a[data-page], .brand[href], .top-actions a[href], #content a[href^="/"]').forEach(link => {
            const url = new URL(link.href, location.href);
            if (url.origin === location.origin && Object.hasOwn(PAGE_ROUTES, url.pathname)) {
                link.href = this.routeURL(url.pathname);
            }
        });
    }
    render() {
        const w = this.w;
        applyTheme(w.user.theme);
        $('#user-name').textContent = w.user.name;
        $('#avatar').textContent = initials(w.user.name);
        $('#project-select').innerHTML = w.projects.length ? w.projects.map(p => `<option value="${esc(p._id)}" ${p._id === w.active ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="">No active project</option>';
        $('#project-select').disabled = !w.projects.length;
        $('#unread').textContent = w.notifications.filter(n => !n.read).length || '';
        document.querySelectorAll('nav a[data-page]').forEach(a => {
            const active = a.dataset.page === this.page;
            a.classList.toggle('active', active);
            if (active) {
                a.setAttribute('aria-current', 'page');
                $('#crumb').textContent = a.textContent.trim().replace(/^[^A-Za-z]+/, '').replace(/\d+$/, '').trim();
            }
            else
                a.removeAttribute('aria-current');
        });
        const views = {
            home: () => this.dashboard.render(),
            projects: () => this.projects.render(),
            board: () => this.tasks.render(),
            team: () => this.team.render(),
            calendar: () => this.calendar.render(),
            analytics: () => this.analytics.render(),
            notifications: () => this.account.notifications(),
            settings: () => this.account.settings()
        };
        $('#content').innerHTML = views[this.page]();
        this.updateLinks();
        if (this.page === 'settings')
            this.account.bindSettings();
    }
    async action(a, id) {
        const w = this.w;
        switch (a) {
            case 'create-project':
                this.projects.edit();
                break;
            case 'edit-project':
                this.projects.edit(id);
                break;
            case 'delete-project':
                await this.projects.remove(id);
                break;
            case 'join-project':
                this.projects.join();
                break;
            case 'retry-workspace':
                await this.init();
                break;
            case 'select-project':
                await this.navigate('/board', id);
                break;
            case 'open-board':
                await this.navigate('/board', w.active);
                break;
            case 'create-task':
                this.tasks.edit();
                break;
            case 'task-detail':
                await this.tasks.detail(id);
                break;
            case 'prev-month':
                this.calendar.shift(-1);
                this.render();
                break;
            case 'next-month':
                this.calendar.shift(1);
                this.render();
                break;
            case 'copy-code':
                await navigator.clipboard.writeText(w.detail.project.code);
                this.toast('Invite code copied.');
                break;
            case 'remove-member':
                if (confirm('Remove this member?')) {
                    await w.mutate(`/projects/${w.active}/members/${id}`, 'DELETE');
                    this.toast('Member removed.');
                }
                break;
            case 'read-notifications':
                await w.mutate('/notifications/read', 'PATCH', {});
                this.toast('Notifications marked as read.');
                break;
        }
    }
}
new Application().init();
