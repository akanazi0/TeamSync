import { esc, head, panel, empty, button } from '../ui.js';
export class CalendarManager {
    constructor(w) {
        this.w = w;
        this.month = new Date();
        this.month.setDate(1);
    }
    shift(n) {
        this.month.setMonth(this.month.getMonth() + n);
    }
    render() {
        const w = this.w;
        if (!w.detail)
            return head('Calendar', 'Track deadlines.') + empty('No active project', 'Create or join a project first.');
        const first = new Date(this.month.getFullYear(), this.month.getMonth(), 1);
        const start = new Date(first);
        start.setDate(1 - first.getDay());
        const dates = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
        const sameDay = (a, b) => a.toDateString() === b.toDateString();
        return head('Calendar', 'Project deadlines and task due dates.') + panel(first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), 'Select a task to open its details.', `<div class="calendar-wrap"><div class="calendar">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="day-label">${d}</div>`).join('')}${dates.map(d => `<div class="day ${d.getMonth() !== first.getMonth() ? 'out' : ''} ${sameDay(d, new Date()) ? 'today' : ''}"><b>${d.getDate()}</b>${sameDay(d, new Date(w.detail.project.deadline)) ? '<span class="tag amber">Project due</span>' : ''}${w.tasks.filter(t => sameDay(d, new Date(t.deadline))).map(t => button(esc(t.title), 'task-detail', '', t._id)).join('')}</div>`).join('')}</div></div>`, button('←', 'prev-month') + button('→', 'next-month'));
    }
}
