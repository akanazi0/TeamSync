import { applyTheme, clearTheme } from './theme.js';
export class APIClient {
    async request(url, method = 'GET', body, signal) {
        const options = {
            method,
            headers: { Accept: 'application/json' },
            cache: 'no-store'
        };
        if (method === 'GET') {
            const timeout = AbortSignal.timeout(20000);
            options.signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
        }
        if (body !== undefined) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }
        try {
            const response = await fetch(`/api${url}`, options);
            if (response.status === 401) {
                clearTheme();
                location.replace('/login');
                throw Error('Session expired. Please sign in.');
            }
            const data = await response.json();
            if (!response.ok)
                throw Error(data.error || 'Request failed.');
            return data;
        }
        catch (error) {
            if (error.name === 'TimeoutError')
                throw Error('The server is taking too long. Please retry.');
            if (error instanceof TypeError)
                throw Error('Could not reach the server. Check your connection and retry.');
            throw error;
        }
    }
}
export class Workspace extends EventTarget {
    constructor(api) {
        super();
        this.api = api;
        this.projects = [];
        this.detail = null;
        this.notifications = [];
        this.active = null;
        this.controller = null;
    }
    cancelPending() {
        this.controller?.abort();
        this.controller = null;
    }
    beginRequest() {
        this.cancelPending();
        this.controller = new AbortController();
        return this.controller;
    }
    async load(requested = this.active || new URLSearchParams(location.search).get('project')) {
        const controller = this.beginRequest();
        const signal = controller.signal;
        try {
            const [user, projects, notifications] = await Promise.all([
                this.api.request('/me', 'GET', undefined, signal).then(user => {
                    if (!signal.aborted)
                        applyTheme(user.theme);
                    return user;
                }),
                this.api.request('/projects', 'GET', undefined, signal),
                this.api.request('/notifications', 'GET', undefined, signal)
            ]);
            if (signal.aborted)
                return false;
            const active = projects.find(p => p._id === requested)?._id || projects[0]?._id || null;
            const detail = active ? await this.api.request(`/projects/${active}`, 'GET', undefined, signal) : null;
            if (signal.aborted)
                return false;
            Object.assign(this, {
                user,
                projects,
                notifications,
                active,
                detail
            });
            this.dispatchEvent(new CustomEvent('updated'));
            return true;
        }
        catch (error) {
            if (signal.aborted)
                return false;
            throw error;
        }
        finally {
            if (this.controller === controller)
                this.controller = null;
        }
    }
    async select(id) {
        const controller = this.beginRequest();
        const signal = controller.signal;
        try {
            if (id === this.active)
                return true;
            const detail = id ? await this.api.request(`/projects/${id}`, 'GET', undefined, signal) : null;
            if (signal.aborted)
                return false;
            this.active = id;
            this.detail = detail;
            return true;
        }
        catch (error) {
            if (signal.aborted)
                return false;
            throw error;
        }
        finally {
            if (this.controller === controller)
                this.controller = null;
        }
    }
    async mutate(url, method, body) {
        await this.api.request(url, method, body);
        await this.load();
    }
    get tasks() {
        return this.detail?.tasks || [];
    }
    get members() {
        return this.detail?.members || [];
    }
    get leader() {
        return this.detail?.role === 'leader';
    }
    name(id) {
        return this.members.find(m => m.user._id === id)?.user.name || 'Unknown member';
    }
    risk(id) {
        return this.detail?.analytics.risks.find(r => r.id === id)?.risk || 'On track';
    }
}
