import { applyTheme } from './theme.js';
class AuthManager {
    constructor() {
        this.register = location.pathname === '/register';
        document.title = this.register ? 'TeamSync | Create account' : 'TeamSync | Sign in';
        this.form = document.querySelector('#auth-form');
        document.querySelector('#auth-title').textContent = this.register ? 'Create your TeamSync account' : 'Sign in to TeamSync';
        document.querySelector('#auth-sub').textContent = this.register ? 'Use your email to create an account' : 'Use your email address to open your workspace';
        document.querySelector('#name-field').hidden = !this.register;
        this.form.elements.name.required = this.register;
        this.form.elements.password.autocomplete = this.register ? 'new-password' : 'current-password';
        document.querySelector('#auth-button').textContent = this.register ? 'Create account' : 'Sign in';
        document.querySelector('#auth-switch').innerHTML = this.register ? 'Already registered? <a href="/login">Sign in</a>' : 'New to TeamSync? <a href="/register">Create an account</a>';
        this.form.addEventListener('submit', e => this.submit(e));
    }
    async submit(e) {
        e.preventDefault();
        const button = document.querySelector('#auth-button');
        button.disabled = true;
        try {
            const data = Object.fromEntries(new FormData(this.form));
            const res = await fetch(`/api/auth/${this.register ? 'register' : 'login'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const json = await res.json();
            if (!res.ok)
                throw Error(json.error);
            applyTheme(json.user?.theme);
            location.href = '/';
        }
        catch (err) {
            document.querySelector('#auth-error').textContent = err.message;
        }
        finally {
            button.disabled = false;
        }
    }
}
new AuthManager();
