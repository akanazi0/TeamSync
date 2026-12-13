export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));
export const initials = n => String(n || '?').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
export const fmt = v => v ? new Date(v).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
}) : '—';
export const localDate = v => {
    const d = new Date(v);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const todayInput = () => localDate(new Date(Date.now() + 86400000 * 7));
export const bar = v => `<div class="track"><span style="width:${Math.max(0, Math.min(100, Number(v) || 0))}%"></span></div>`;
export const tag = (v) => `<span class="tag ${['Done', 'Complete', 'On track', 'Low', 'leader'].includes(v) ? 'green' : ['High', 'Overdue'].includes(v) ? 'red' : ['At risk', 'Review', 'Awaiting review', 'Medium'].includes(v) ? 'amber' : ''}">${esc(v)}</span>`;
export const head = (title, sub, actions = '') => `<section class="page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></section>`;
export const stat = (label, value, note) => `<article class="stat"><div class="stat-top">${label}</div><strong>${value}</strong><small>${note}</small></article>`;
export const panel = (title, sub, body, extra = '') => `<section class="panel"><div class="panel-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;
export const empty = (title, sub, action = '') => `<section class="panel empty"><h2>${title}</h2><p>${sub}</p>${action}</section>`;
export const button = (text, action, cls = '', id = '') => `<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${text}</button>`;
export const formData = f => Object.fromEntries(new FormData(f));
