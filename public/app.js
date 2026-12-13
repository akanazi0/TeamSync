import { applyTheme, clearTheme } from './theme.js';
import { APIClient, Workspace } from './workspace.js';

const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>String(n||'?').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const fmt=v=>v?new Date(v).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
const localDate=v=>{const d=new Date(v);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const todayInput=()=>localDate(new Date(Date.now()+86400000*7));
const bar=v=>`<div class="track"><span style="width:${Math.max(0,Math.min(100,Number(v)||0))}%"></span></div>`;
const tag=(v)=>`<span class="tag ${['Done','Complete','On track','Low','leader'].includes(v)?'green':['High','Overdue'].includes(v)?'red':['At risk','Review','Awaiting review','Medium'].includes(v)?'amber':''}">${esc(v)}</span>`;
const head=(title,sub,actions='')=>`<section class="page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></section>`;
const stat=(label,value,note)=>`<article class="stat"><div class="stat-top">${label}</div><strong>${value}</strong><small>${note}</small></article>`;
const panel=(title,sub,body,extra='')=>`<section class="panel"><div class="panel-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;
const empty=(title,sub,action='')=>`<section class="panel empty"><h2>${title}</h2><p>${sub}</p>${action}</section>`;
const button=(text,action,cls='',id='')=>`<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${text}</button>`;
const formData=f=>Object.fromEntries(new FormData(f));
class Modal {
  constructor(){this.dialog=$('#modal');$('#close-modal').addEventListener('click',()=>this.close());}
  open(title,body){$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;if(!this.dialog.open)this.dialog.showModal();}
  close(){this.dialog.close();}
  bind(selector,handler){const f=$(selector);if(!f)return;f.addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{await handler(formData(f),f);}catch(err){const error=f.querySelector('.error');if(error)error.textContent=err.message;else throw err;}finally{if(b)b.disabled=false;}});}
}
class Dashboard {
  constructor(w){this.w=w;}
  contribution(){const a=this.w.detail?.analytics;if(!a?.totalPoints)return '<p class="muted">Approved work will appear here. No points recorded yet.</p>';return a.members.map(m=>`<div class="bar-row"><span>${esc(m.name)}</span>${bar(m.share)}<b>${m.share}%</b></div>`).join('');}
  activity(){return (this.w.detail?.activity||[]).slice(0,5).map(x=>`<div class="list-row"><div><b>${esc(x.message)}</b><p>${esc(x.actor?.name||'Member')} · ${fmt(x.createdAt)}</p></div></div>`).join('')||'<p class="muted">No activity yet.</p>';}
  render() {
    const { detail, projects, tasks } = this.w;
    const analytics = detail?.analytics;
    const stages = ['To do', 'In progress', 'Review', 'Done'].map((label, index) => ({
      label, index, count: tasks.filter(task => task.status === label).length
    }));
    const workflow = analytics ? `
      <div>
        <div class="workflow-header"><span>Project progress</span><strong>${analytics.progress}%</strong></div>
        <span class="workflow-caption">Tasks by status</span>
        <div class="workflow-track" aria-hidden="true">${stages.filter(stage => stage.count).map(({index, count}) => `<span class="stage-${index}" style="--count:${count}"></span>`).join('')}</div>
        <ul class="workflow-key" aria-label="Tasks by status">${stages.map(({label, index, count}) => `<li><i class="stage-dot stage-${index}" aria-hidden="true"></i><span>${label} <strong>${count}</strong></span></li>`).join('')}</ul>
      </div>` : '';
    const deadlines = tasks.filter(task => task.status !== 'Done')
      .sort((first, second) => new Date(first.deadline) - new Date(second.deadline)).slice(0, 4);
    const deadlineRows = deadlines.map(task => `
      <div class="list-row">
        <div><b>${esc(task.title)}</b><p>${fmt(task.deadline)} · ${esc(this.w.name(task.assignee))}</p></div>
        ${tag(this.w.risk(task._id))}
      </div>`).join('');
    const projectRows = projects.slice(0, 4).map(project => `
      <div class="list-row">
        <div><b>${esc(project.name)}</b><p>${project.completed} of ${project.total} approved</p></div>
        ${button('Open','select-project','',project._id)}
      </div>`).join('');

    return head('Project overview', '', button('New project', 'create-project', 'primary')) + `
      <section class="project-summary">
        <div>
          <span class="summary-label">${detail ? 'Active project' : 'Workspace'}</span>
          <h2>${esc(detail?.project.name || 'Start with a project')}</h2>
          <p>${detail ? `Due ${fmt(detail.project.deadline)}` : 'Create a project or join a team with an invite code.'}</p>
          ${detail ? button('Open task board', 'open-board') : button('Join a project', 'join-project')}
        </div>
        ${workflow}
      </section>
      <dl class="overview-stats">
        <div><dt>Active projects</dt><dd>${projects.length}</dd></div>
        <div><dt>Project tasks</dt><dd>${analytics?.total || 0}</dd></div>
        <div><dt>Approved tasks</dt><dd>${analytics?.completed || 0}</dd></div>
        <div class="${analytics?.atRisk ? 'needs-attention' : ''}"><dt>At risk or overdue</dt><dd>${analytics?.atRisk || 0}</dd></div>
      </dl>
      <div class="grid two">
        ${panel('Team contributions', 'Share of approved effort', this.contribution(), '<a class="text-link" href="/analytics">View analytics</a>')}
        ${panel('Upcoming deadlines', '', deadlineRows || '<p class="muted">No upcoming tasks.</p>')}
      </div>
      <div class="grid two">
        ${panel('Recent activity', '', this.activity())}
        ${panel('My projects', '', projectRows || '<p class="muted">No projects yet.</p>')}
      </div>`;
  }
}
class ProjectManager {
  constructor(w,modal,toast){this.w=w;this.modal=modal;this.toast=toast;}
  render(){return head('Projects','Manage projects and collaborate with your teammates.',button('Join project','join-project')+button('+ New project','create-project','primary'))+(this.w.projects.length?`<div class="grid project-grid">${this.w.projects.map(p=>`<article class="project-card"><div class="project-meta">${tag(p.role)}<span>Due ${fmt(p.deadline)}</span></div><h2>${esc(p.name)}</h2><p>${esc(p.description||'No description')}</p><div class="project-meta"><span>Progress</span><b>${p.progress}%</b></div>${bar(p.progress)}<small>${p.completed} / ${p.total} tasks approved</small><div class="actions">${button('Open project','select-project','primary',p._id)}${p.role==='leader'?button('Edit','edit-project','',p._id)+button('Delete','delete-project','danger',p._id):''}</div></article>`).join('')}</div>`:empty('No projects yet','Create your first project or join using an invite code.',button('+ New project','create-project','primary')));}
  edit(id){const p=this.w.projects.find(x=>x._id===id);this.modal.open(p?'Edit project':'Create project',`<form id="project-form"><label>Project name<input name="name" required maxlength="100" value="${esc(p?.name)}"></label><label>Description<textarea name="description" maxlength="1000">${esc(p?.description)}</textarea></label><label>Deadline<input name="deadline" type="datetime-local" required value="${p?localDate(p.deadline):todayInput()}"></label><p class="error" role="alert"></p><div class="modal-actions"><button class="primary">${p?'Save changes':'Create project'}</button></div></form>`);this.modal.bind('#project-form',async d=>{d.deadline=new Date(d.deadline).toISOString();if(p)await this.w.mutate(`/projects/${id}`,'PUT',d);else{const result=await this.w.api.request('/projects','POST',d);await this.w.load(result._id);}this.modal.close();this.toast('Project saved.');});}
  join(){this.modal.open('Join a project','<form id="join-form"><p class="muted">Ask the project leader for the invite code.</p><label>Invite code<input name="code" required maxlength="32"></label><p class="error" role="alert"></p><button class="primary">Join project</button></form>');this.modal.bind('#join-form',async d=>{const r=await this.w.api.request('/projects/join','POST',d);await this.w.load(r._id);this.modal.close();this.toast('Project joined.');});}
  async remove(id){if(confirm('Delete this project and all its tasks?')){await this.w.mutate(`/projects/${id}`,'DELETE');this.toast('Project deleted.');}}
}
class TaskManager {
  constructor(w,modal,toast){this.w=w;this.modal=modal;this.toast=toast;this.filter='';this.mine=false;}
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
    if (!w.detail) return head('Task board', '') + empty('No active project', 'Create or join a project first.');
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
  edit(id){const w=this.w,t=w.tasks.find(x=>x._id===id);this.modal.open(t?'Edit task':'New task',`<form id="task-form"><label>Title<input name="title" required maxlength="120" value="${esc(t?.title)}"></label><label>Description<textarea name="description" maxlength="1000">${esc(t?.description)}</textarea></label><div class="form-grid"><label>Required skill<input name="skill" maxlength="80" placeholder="e.g. Backend" value="${esc(t?.skill)}"></label><label>Priority<select name="priority">${['Low','Medium','High'].map(p=>`<option ${p===(t?.priority||'Medium')?'selected':''}>${p}</option>`).join('')}</select></label><label>Estimated effort (hours)<input name="effort" type="number" required min="1" max="80" value="${t?.effort||4}"></label><label>Difficulty (1–5)<input name="difficulty" type="number" required min="1" max="5" value="${t?.difficulty||3}"></label></div><label>Deadline<input name="deadline" type="datetime-local" required value="${t?localDate(t.deadline):todayInput()}"></label><label>Assignee<select name="assignee">${w.members.map(m=>`<option value="${esc(m.user._id)}" ${m.user._id===t?.assignee?'selected':''}>${esc(m.user.name)}</option>`).join('')}</select></label><button type="button" id="recommend">Suggest assignee</button><div id="recommend-result" class="section-gap"></div><p class="error" role="alert"></p><div class="modal-actions"><button class="primary">Save task</button></div></form>`);$('#recommend').addEventListener('click',async()=>{try{const f=$('#task-form'),q=new URLSearchParams({skill:f.elements.skill.value,effort:f.elements.effort.value});const rows=await w.api.request(`/projects/${w.active}/recommendations?${q}`);$('#recommend-result').innerHTML=rows.map((r,i)=>`<div class="list-row"><div><b>${esc(r.name)} ${i===0?' <span class="tag">Best match</span>':''}</b><p>${esc(r.reason)} · score ${r.score}</p></div><button type="button" data-pick="${esc(r.id)}">Select</button></div>`).join('');$('#recommend-result').querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{f.elements.assignee.value=b.dataset.pick;}));}catch(err){$('#recommend-result').textContent=err.message;}});this.modal.bind('#task-form',async d=>{d.effort=Number(d.effort);d.difficulty=Number(d.difficulty);d.deadline=new Date(d.deadline).toISOString();await w.mutate(t?`/tasks/${id}`:`/projects/${w.active}/tasks`,t?'PUT':'POST',d);this.modal.close();this.toast('Task saved.');});}
  async detail(id){const w=this.w,t=w.tasks.find(x=>x._id===id);if(!t)return;const comments=await w.api.request(`/tasks/${id}/comments`);const owner=w.leader||t.assignee===w.user._id;const allowed={'To do':['In progress','Review'],'In progress':['To do','In progress','Review'],'Review':w.leader?['In progress','Done']:[],'Done':w.leader?['In progress']:[]}[t.status];this.modal.open(t.title,`<p>${esc(t.description||'No description')}</p><div class="actions section-gap">${tag(t.status)}${tag(t.priority)}${tag(w.risk(id))}</div><p class="muted section-gap">${esc(w.name(t.assignee))} · ${t.effort}h · Difficulty ${t.difficulty} · Due ${fmt(t.deadline)}</p>${bar(t.progress)}${owner&&allowed.length?`<form id="status-form"><div class="form-grid"><label>Next status<select name="status">${allowed.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Progress (%)<input name="progress" type="number" min="0" max="99" value="${Math.min(t.progress,99)}"></label></div><p class="error" role="alert"></p><button class="primary">Update status</button></form>`:''}${w.leader?`<div class="actions section-gap">${!['Done','Review'].includes(t.status)?'<button id="edit-task">Edit task</button>':''}<button class="danger" id="remove-task">Delete task</button></div>`:''}<h3 class="section-gap">Discussion</h3><div class="section-gap">${comments.map(c=>`<article class="comment"><b>${esc(c.author?.name||'Member')}</b><small>${fmt(c.createdAt)}</small><p>${esc(c.body)}</p></article>`).join('')||'<p class="muted">No comments yet.</p>'}</div><form id="comment-form"><label>Add a comment<textarea name="body" required maxlength="600"></textarea></label><p class="error" role="alert"></p><button>Post comment</button></form>`);this.modal.bind('#status-form',async d=>{d.progress=Number(d.progress);await w.mutate(`/tasks/${id}/status`,'PATCH',d);this.modal.close();this.toast('Status updated.');});this.modal.bind('#comment-form',async d=>{await w.mutate(`/tasks/${id}/comments`,'POST',d);await this.detail(id);});$('#edit-task')?.addEventListener('click',()=>this.edit(id));$('#remove-task')?.addEventListener('click',async()=>{if(confirm('Delete this task?')){try{await w.mutate(`/tasks/${id}`,'DELETE');this.modal.close();this.toast('Task deleted.');}catch(e){this.toast(e.message);}}});}
}
class TeamManager {
  constructor(w){this.w=w;}
  render(){const w=this.w;if(!w.detail)return head('Team members','Manage your project team.')+empty('No active project','Create or join a project first.');return head('Team members',`${esc(w.detail.project.name)} · ${w.members.length} collaborators`)+ (w.leader?`<div class="notice"><b>Invite code:</b> <code>${esc(w.detail.project.code)}</code> — share with teammates so they can join. ${button('Copy','copy-code')}</div>`:'')+panel('People','Capacity and skills are set in each member’s profile.',`<div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Skills</th><th>Weekly capacity</th><th></th></tr></thead><tbody>${w.members.map(m=>`<tr><td><div class="member-cell"><span class="avatar">${esc(initials(m.user.name))}</span><div><b>${esc(m.user.name)}</b><small>${esc(m.user.email)}</small></div></div></td><td>${tag(m.role)}</td><td>${esc(m.user.skills.join(', ')||'Not set')}</td><td>${m.user.capacity} h</td><td>${w.leader&&m.role!=='leader'?button('Remove','remove-member','danger',m.user._id):''}</td></tr>`).join('')}</tbody></table></div>`);}
}
class CalendarManager {
  constructor(w){this.w=w;this.month=new Date();this.month.setDate(1);}
  shift(n){this.month.setMonth(this.month.getMonth()+n);}
  render(){const w=this.w;if(!w.detail)return head('Calendar','Track deadlines.')+empty('No active project','Create or join a project first.');const first=new Date(this.month.getFullYear(),this.month.getMonth(),1);const start=new Date(first);start.setDate(1-first.getDay());const dates=Array.from({length:42},(_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));const sameDay=(a,b)=>a.toDateString()===b.toDateString();return head('Calendar','Project deadlines and task due dates.')+panel(first.toLocaleDateString('en-GB',{month:'long',year:'numeric'}),'Select a task to open its details.',`<div class="calendar-wrap"><div class="calendar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="day-label">${d}</div>`).join('')}${dates.map(d=>`<div class="day ${d.getMonth()!==first.getMonth()?'out':''} ${sameDay(d,new Date())?'today':''}"><b>${d.getDate()}</b>${sameDay(d,new Date(w.detail.project.deadline))?'<span class="tag amber">Project due</span>':''}${w.tasks.filter(t=>sameDay(d,new Date(t.deadline))).map(t=>button(esc(t.title),'task-detail','',t._id)).join('')}</div>`).join('')}</div></div>`,button('←','prev-month')+button('→','next-month'));}
}
class AnalyticsManager {
  constructor(w,dashboard){this.w=w;this.dashboard=dashboard;}
  render(){const w=this.w,a=w.detail?.analytics;if(!a)return head('Analytics','Understand your team’s work.')+empty('No active project','Create or join a project first.');return head('Team analytics','Recorded contribution, workload balance and deadline risk.')+`<div class="grid stats">${stat('Project progress',a.progress+'%','Weighted by estimated effort')}${stat('Approved points',a.totalPoints.toFixed(1),'Difficulty and timing adjusted')}${stat('Over capacity',a.members.filter(m=>m.overloaded).length,'Active workload exceeds capacity')}${stat('At risk / overdue',a.atRisk,'Excludes review and done')}</div><div class="grid two">${panel('Contribution share','Approved weighted points only',this.dashboard.contribution())}${panel('Workload balance','Remaining active hours vs stated weekly capacity',a.members.map(m=>`<div class="list-row"><div style="flex:1"><b>${esc(m.name)}</b><small>${m.workload}h remaining / ${m.capacity}h capacity</small>${bar(m.workload/m.capacity*100)}</div>${tag(m.overloaded?'At risk':'On track')}</div>`).join(''))}</div>${panel('Member breakdown','Scores are indicators of recorded work, not academic grades.',`<div class="table-wrap"><table><thead><tr><th>Member</th><th>Assigned</th><th>Approved</th><th>Points</th><th>Share</th></tr></thead><tbody>${a.members.map(m=>`<tr><td>${esc(m.name)}</td><td>${m.assigned}</td><td>${m.completed}</td><td>${m.points}</td><td>${m.share}%</td></tr>`).join('')}</tbody></table></div>`)}<div class="section-gap">${panel('Deadline risk','Heuristic based on remaining hours, due date and progress.',a.risks.map(r=>`<div class="list-row"><b>${esc(r.title)}</b>${tag(r.risk)}</div>`).join('')||'<p class="muted">No tasks yet.</p>')}</div><div class="notice section-gap">Contribution = approved effort × difficulty multiplier × on-time factor. Shares are normalized across approved points. Workload compares all active remaining effort with self-reported capacity as a planning signal, not a weekly schedule.</div>`;}
}
const PAGE_ROUTES = Object.freeze({
  '/': 'home', '/projects': 'projects', '/board': 'board', '/team': 'team',
  '/calendar': 'calendar', '/analytics': 'analytics', '/notifications': 'notifications',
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
      } catch (error) { this.toast(error.message); }
    });
    this.bindMenu();
    this.bindNavigation();
    $('#content').addEventListener('click', event => {
      const target = event.target.closest('[data-action]');
      if (target) this.action(target.dataset.action, target.dataset.id).catch(error => this.toast(error.message));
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
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !Object.hasOwn(PAGE_ROUTES, url.pathname) || !this.w.user) return;
      event.preventDefault();
      this.navigate(url.pathname, url.searchParams.get('project') || this.w.active);
      $('#sidebar').classList.remove('open');
      $('#menu').setAttribute('aria-expanded', 'false');
    });
    window.addEventListener('popstate', () => {
      if (!this.w.user) return;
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
    if (!Object.hasOwn(PAGE_ROUTES, path) || !this.w.user) return;
    const id = this.w.projects.find(p => p._id === requested)?._id || this.w.projects[0]?._id || null;
    const token = ++this.navigationId;
    this.navigating = true;
    try {
      if ($('#modal').open) this.modal.close();
      // Render from the current workspace immediately when the project did not change.
      if (id !== this.w.active) this.setBusy(true);
      const selected = await this.w.select(id);
      if (!selected || token !== this.navigationId) return;
      this.page = PAGE_ROUTES[path];
      this.render();
      this.writeLocation(mode);
      window.scrollTo(0, 0);
      this.setBusy(false);
      $('#content').focus({ preventScroll: true });
    } catch (error) {
      if (token !== this.navigationId) return;
      this.render();
      this.writeLocation('replace');
      this.toast(error.message);
    } finally {
      if (token === this.navigationId) {
        this.navigating = false;
        this.setBusy(false);
      }
    }
  }

  async refresh() {
    if (!this.w.user) return this.init();
    const token = ++this.navigationId;
    this.navigating = true;
    this.setBusy(true);
    try {
      if (await this.w.load() && token === this.navigationId) {
        this.render();
        this.writeLocation('replace');
        this.toast('Workspace updated.');
      }
    } catch (error) {
      if (token === this.navigationId) this.toast(error.message);
    } finally {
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
      if (event.key === 'Escape' && sidebar.classList.contains('open') && !$('#modal').open) close();
    });
    $('.main-shell').addEventListener('click', event => {
      if (!sidebar.classList.contains('open') || menu.contains(event.target) || !menu.getClientRects().length) return;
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
    } catch (error) {
      $('#content').innerHTML = empty('Could not load workspace', esc(error.message), button('Try again', 'retry-workspace', 'primary'));
    } finally {
      this.setBusy(false);
    }
  }
  toast(message){const t=$('#toast');t.textContent=message;t.classList.add('visible');clearTimeout(this.timer);this.timer=setTimeout(()=>t.classList.remove('visible'),3500);}
  updateLinks() {
    document.querySelectorAll('nav a[data-page], .brand[href], .top-actions a[href], #content a[href^="/"]').forEach(link => {
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && Object.hasOwn(PAGE_ROUTES, url.pathname)) {
        link.href = this.routeURL(url.pathname);
      }
    });
  }
  render(){const w=this.w;applyTheme(w.user.theme);$('#user-name').textContent=w.user.name;$('#avatar').textContent=initials(w.user.name);$('#project-select').innerHTML=w.projects.length?w.projects.map(p=>`<option value="${esc(p._id)}" ${p._id===w.active?'selected':''}>${esc(p.name)}</option>`).join(''):'<option value="">No active project</option>';$('#project-select').disabled=!w.projects.length;$('#unread').textContent=w.notifications.filter(n=>!n.read).length||'';document.querySelectorAll('nav a[data-page]').forEach(a=>{const active=a.dataset.page===this.page;a.classList.toggle('active',active);if(active){a.setAttribute('aria-current','page');$('#crumb').textContent=a.textContent.trim().replace(/^[^A-Za-z]+/,'').replace(/\d+$/,'').trim();}else a.removeAttribute('aria-current');});const views={home:()=>this.dashboard.render(),projects:()=>this.projects.render(),board:()=>this.tasks.render(),team:()=>this.team.render(),calendar:()=>this.calendar.render(),analytics:()=>this.analytics.render(),notifications:()=>this.notifications(),settings:()=>this.settings()};$('#content').innerHTML=views[this.page]();this.updateLinks();if(this.page==='settings')this.bindSettings();}
  notifications(){return head('Notifications','Updates from your projects.',button('Mark all as read','read-notifications'))+panel('Inbox','Assignment and review updates.',this.w.notifications.map(n=>`<div class="list-row"><div><b>${esc(n.message)}</b><p>${fmt(n.createdAt)}</p></div>${tag(n.read?'Read':'New')}</div>`).join('')||'<p class="muted">No notifications yet.</p>');}
  settings(){const u=this.w.user;return head('Settings','Manage your profile, skills and preferences.')+`<div class="grid two">${panel('Your profile','Skills and capacity support task recommendations.',`<form id="profile-form"><label>Full name<input name="name" required maxlength="80" value="${esc(u.name)}"></label><label>Email<input value="${esc(u.email)}" disabled></label><label>Skills (comma separated)<input name="skills" maxlength="300" value="${esc(u.skills.join(', '))}"></label><label>Weekly capacity (hours)<input name="capacity" type="number" min="1" max="80" value="${u.capacity}" required></label><label>Theme<select name="theme"><option value="light">Light</option><option value="dark" ${u.theme==='dark'?'selected':''}>Dark</option></select></label><p class="error" role="alert"></p><button class="primary">Save profile</button></form>`)}${panel('Password','Choose a strong password for your account.',`<form id="password-form"><label>Current password<input type="password" name="current" required autocomplete="current-password"></label><label>New password<input type="password" name="password" required minlength="8" maxlength="72" autocomplete="new-password"></label><p class="error" role="alert"></p><button class="primary">Change password</button></form>`)}</div>`;}
  bindSettings(){this.modal.bind('#profile-form',async d=>{d.capacity=Number(d.capacity);this.w.user=await this.api.request('/me','PUT',d);applyTheme(this.w.user.theme);await this.w.load();this.toast('Profile updated.');});this.modal.bind('#password-form',async(d,f)=>{await this.api.request('/me/password','PUT',d);f.reset();this.toast('Password changed.');});}
  async action(a,id){const w=this.w;switch(a){case 'create-project':this.projects.edit();break;case 'edit-project':this.projects.edit(id);break;case 'delete-project':await this.projects.remove(id);break;case 'join-project':this.projects.join();break;case 'retry-workspace':await this.init();break;case 'select-project':await this.navigate('/board',id);break;case 'open-board':await this.navigate('/board',w.active);break;case 'create-task':this.tasks.edit();break;case 'task-detail':await this.tasks.detail(id);break;case 'prev-month':this.calendar.shift(-1);this.render();break;case 'next-month':this.calendar.shift(1);this.render();break;case 'copy-code':await navigator.clipboard.writeText(w.detail.project.code);this.toast('Invite code copied.');break;case 'remove-member':if(confirm('Remove this member?')){await w.mutate(`/projects/${w.active}/members/${id}`,'DELETE');this.toast('Member removed.');}break;case 'read-notifications':await w.mutate('/notifications/read','PATCH',{});this.toast('Notifications marked as read.');break;}}
}
new Application().init();
