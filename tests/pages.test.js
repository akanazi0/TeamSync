import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { Workspace } from '../public/workspace.js';
import { Dashboard } from '../public/js/pages/dashboard.js';
import { ProjectManager } from '../public/js/pages/projects.js';
import { TaskManager } from '../public/js/pages/tasks.js';
import { TeamManager } from '../public/js/pages/team.js';
import { CalendarManager } from '../public/js/pages/calendar.js';
import { AnalyticsManager } from '../public/js/pages/analytics.js';
import { AccountPages } from '../public/js/pages/account.js';

const data = JSON.parse(execFileSync(process.execPath, ['scripts/preview-fixture.js'], {encoding:'utf8'}));
function workspace() {
    const w = new Workspace({});
    Object.assign(w, data, {active:data.detail.project._id});
    return w;
}
test('all eight separated workspace pages render sample data', () => {
    const w = workspace();
    const dashboard = new Dashboard(w);
    const account = new AccountPages(w);
    const pages = [
        [dashboard.render(), 'Project overview'],
        [new ProjectManager(w).render(), 'Projects'],
        [new TaskManager(w).render(), 'Task board'],
        [new TeamManager(w).render(), 'Team members'],
        [new CalendarManager(w).render(), 'Calendar'],
        [new AnalyticsManager(w,dashboard).render(), 'Team analytics'],
        [account.notifications(), 'Notifications'],
        [account.settings(), 'Settings']
    ];
    for (const [html, title] of pages) assert.ok(html.includes(`<h1>${title}</h1>`), title);
});
test('member board hides leader-only creation and escapes user content', () => {
    const w = workspace();
    w.detail.role = 'member';
    w.detail.tasks = [{...w.tasks[0], title:'<img src=x onerror=alert(1)>'}];
    const html = new TaskManager(w).render();
    assert.ok(!html.includes('data-action="create-task"'));
    assert.ok(!html.includes('<img src=x'));
    assert.ok(html.includes('&lt;img'));
});
