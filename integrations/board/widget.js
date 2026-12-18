import { App } from '@modelcontextprotocol/ext-apps';
import { dueDisplay, startDisplay, startsLater } from './due-display.js';
import { startAutoRefresh } from './auto-refresh.js';
import { taskGroups } from './task-groups.js';

const style = document.createElement('style');
style.textContent = `
  :root{font:14px system-ui,sans-serif;color:#20302d;background:#f7f5ef}*{box-sizing:border-box}body{margin:0}button,input,textarea{font:inherit}button{cursor:pointer}
  .app-shell{height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column}.app-header{min-height:70px;display:flex;flex:none;align-items:center;justify-content:space-between;gap:12px;padding:10px 28px;border-bottom:1px solid #deddd6;background:#fbfaf7}
  .logo{display:flex;flex:none;align-items:center;gap:10px;color:#214a43;font-size:19px;font-weight:750}.logo-icon{width:30px;height:30px;display:block}.header-actions{min-width:0;flex:1;display:flex;align-items:center;justify-content:flex-end;gap:9px}
  .workspace{display:grid;flex:1;min-height:0;grid-template-columns:minmax(290px,38%) minmax(0,1fr)}.task-pane{display:flex;flex-direction:column;min-height:0;min-width:0;background:#fbfaf7;border-right:1px solid #deddd6}
  #refresh,.filter-button{height:32px;display:grid;place-items:center;border:1px solid #d5dbd7;background:#fff;color:#496a63}#refresh{width:32px;border-radius:9px;font-size:22px;line-height:1}#refresh:hover,.filter-button:hover,.filter-button[aria-expanded="true"]{background:#edf3f0}.filter-button[aria-expanded="true"]{border-color:#7da99a}.filter-wrap{position:relative;flex:none}.count{min-width:50px;padding:0 8px;border-radius:17px;font-size:12px;font-weight:700;white-space:nowrap}
  #status{min-width:0;color:#63726f;font-size:12px;text-align:right;overflow-wrap:anywhere}.task-list{min-height:0;flex:1;overflow:auto}
  .group-heading{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;margin:0;padding:9px 24px;background:#f1f0eb;border-bottom:1px solid #deddd6;color:#65736f;font-size:11px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}.group-heading.overdue{background:#f7e9e4;color:#99493c}.group-heading.upcoming{background:#eaf0f6;color:#49647e}
  .task-row{width:100%;display:flex;align-items:center;gap:12px;min-height:66px;padding:11px 20px;border:0;border-bottom:1px solid #e7e5df;background:transparent;text-align:left;color:#263b37}.task-row:hover,.task-row.selected{background:#eef3ef}.task-row.selected{box-shadow:inset 3px 0 #2e695e}.task-row.overdue{background:#fff9f7}.task-row.overdue:hover{background:#f9ece8}
  .row-select{min-width:0;flex:1;display:block;padding:0;border:0;background:none;text-align:left;color:inherit;cursor:pointer}.task-copy{min-width:0;display:grid;gap:3px}.task-copy strong,.task-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.task-copy strong{font-weight:650}.task-copy small{color:#7c8984}.task-row.completed strong{text-decoration:line-through;color:#7b8983}.task-due{padding:5px 7px;border-radius:7px;background:#edf0ea;color:#67736f;font-size:11px;font-weight:700;white-space:nowrap}.task-due.urgent{background:#f8e1d8;color:#9c4938}.chevron{font-size:20px;color:#a0ada7}
  .task-start{padding:5px 7px;border-radius:7px;background:#eaf0f6;color:#49647e;font-size:11px;font-weight:700;white-space:nowrap}
  .mark{width:20px;height:20px;flex:none;border:2px solid #aebdb6;border-radius:50%;padding:0;background:transparent}.mark:hover{border-color:#2e695e;background:#e8f0eb}.mark:focus-visible{outline:2px solid #2e695e;outline-offset:3px}.mark:disabled{opacity:.55;cursor:wait}.completed .mark{background:#5b8974;border-color:#5b8974}.completed .mark:after{content:'✓';display:block;color:white;font-size:13px;font-weight:800;line-height:16px;text-align:center}
  .drag-handle{flex:none;color:#667b73;padding:1px 5px;cursor:grab;font-size:18px}.task-row.drop-before{box-shadow:inset 0 3px #2e695e}.task-row.drop-after{box-shadow:inset 0 -3px #2e695e}
  .add-button{margin:15px 22px 17px;padding:12px 15px;border:0;border-radius:10px;background:#285a51;color:#fff;text-align:left;font-weight:700}.add-button:hover,.primary:hover{background:#1d473e}
  .named-lists{position:absolute;z-index:5;right:0;top:calc(100% + 8px);width:min(260px,calc(100vw - 24px));max-height:min(420px,70vh);overflow:auto;padding:8px;background:#fff;border:1px solid #d5dbd7;border-radius:11px;box-shadow:0 12px 30px #17352c26}.named-lists[hidden]{display:none}.named-lists h2{margin:6px 8px 9px;color:#65736f;font-size:11px;letter-spacing:.12em;text-transform:uppercase}.named-list{display:block;width:100%;margin:2px 0;padding:9px 10px;border:0;border-radius:7px;background:transparent;color:#285a51;text-align:left;font-weight:650}.named-list:hover,.named-list.active{background:#e4ece8}.named-list.add-list{margin-top:8px;border-top:1px solid #e7e5df;border-radius:0}.show-completed{display:flex;align-items:center;gap:9px;margin:8px 2px 2px;padding:11px 8px 5px;border-top:1px solid #e7e5df;color:#285a51;font-weight:650;cursor:pointer}.show-completed input{width:16px;height:16px;accent-color:#285a51}
  .detail-pane{min-width:0;overflow:auto;padding:34px clamp(25px,5vw,70px);background:#f7f5ef}.eyebrow{margin:0 0 9px;color:#b97535;font-size:11px;font-weight:750;letter-spacing:.18em}.welcome{max-width:430px;margin:clamp(35px,16vh,130px) auto 0;text-align:center}.welcome-icon{display:grid;place-items:center;width:62px;height:62px;margin:0 auto 19px;border-radius:18px;background:#e4ece8;color:#2e695e;font-size:32px}
  h2{margin:0 0 11px;color:#193b35;font-size:25px;letter-spacing:-.035em}.welcome p:last-of-type,.empty p{color:#71807a;line-height:1.5}.welcome button{margin-top:15px;padding:11px 18px;border:0;border-radius:9px;background:#285a51;color:white;font-weight:700}
  .detail-top{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;flex-wrap:wrap;margin-bottom:12px}.detail-top h2{margin:0}.detail-actions{display:flex;gap:8px;flex-wrap:wrap}.secondary,.primary,.danger{padding:9px 14px;border-radius:9px;font-weight:650}.secondary{border:1px solid #cbd6d0;background:#fff;color:#285a51}.primary{border:1px solid #285a51;background:#285a51;color:#fff}.danger{border:1px solid #a83f35;background:#fff;color:#a83f35}.danger:hover{background:#fff0ed}
  .task-detail,.task-form{max-width:620px}.detail-description{margin:0 0 18px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}.detail-description.empty{padding:0;text-align:left;color:#85918b}.detail-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}.detail-chip{padding:5px 9px;border-radius:14px;background:#e7ece7;color:#36584d;font-size:12px}.detail-schedule{display:grid;gap:0}.detail-schedule>div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #deddd6}.detail-schedule strong{font-weight:650}.detail-schedule span{color:#65736f;text-align:right}
  .task-form label{display:block;margin:14px 0 6px;color:#65736f;font-size:12px;font-weight:700}.task-form input,.task-form textarea,.task-form select{width:100%;padding:9px 10px;border:1px solid #cbd6d0;border-radius:9px;background:#fff;color:#20302d}.task-form textarea{min-height:64px;resize:vertical}.inline-form .detail-top{align-items:center;margin-bottom:14px}.inline-form .title-input{min-width:0;flex:1;font-size:19px;font-weight:650}.inline-form .detail-chips{align-items:center;margin:12px 0 20px}.inline-form .detail-chips select{width:auto;max-width:100%;padding:6px 9px;border:0;border-radius:14px;background:#e7ece7;color:#36584d}.schedule-inputs{display:flex;gap:8px;min-width:0}.schedule-inputs input[type=date]{flex:1.5;min-width:0}.schedule-inputs input[type=time]{flex:1;min-width:0}.inline-form .detail-schedule>div{align-items:center}.inline-form .detail-schedule strong{min-width:45px}.form-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:20px}.form-actions .delete-trigger{margin-right:auto}.delete-confirm{margin-top:18px;padding:14px;border:1px solid #e7b8b1;border-radius:9px;background:#fff8f6}.delete-confirm p{margin:0 0 12px}.delete-confirm-actions{display:flex;gap:9px}
  .repeat-controls{flex:1;min-width:0}.repeat-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:9px}.repeat-days[hidden]{display:none}.task-form .repeat-days label{display:flex;align-items:center;justify-content:center;gap:4px;margin:0;padding:7px 2px;border:1px solid #cbd6d0;border-radius:8px;color:#36584d;font-size:11px;cursor:pointer}.task-form .repeat-days input[type=checkbox]{width:auto;margin:0;padding:0;accent-color:#285a51}.repeat-days label:has(input:checked){background:#e7ece7;border-color:#8eaaa0}
  .back{display:none}.empty{padding:42px 20px;text-align:center;color:#6c7c74}.empty-icon{display:block;font-size:33px;color:#5b8974;margin-bottom:10px}
  @media(max-width:650px){.app-header{min-height:58px;padding:8px 15px}.logo{font-size:17px;gap:6px}.logo-icon{width:26px;height:26px}.header-actions{gap:6px}.workspace{display:block}.task-pane{height:100%;border-right:0}.detail-pane{display:none;height:100%;padding:24px 20px}.app-shell.detail-open .task-pane{display:none}.app-shell.detail-open .detail-pane{display:block}.back{display:inline-block;margin-bottom:25px;border:0;background:none;color:#285a51;font-weight:700;padding:0}.inline-form .detail-top{align-items:stretch}.inline-form .title-input{width:100%}.inline-form .detail-schedule>div{align-items:stretch;flex-direction:column}.schedule-inputs{width:100%}}
  @media(max-width:420px){.schedule-inputs{flex-direction:column}}
`;
document.head.append(style);

const app = new App({ name: 'TaskHub board', version: '0.3.0' });
const shell = document.querySelector('.app-shell');
const list = document.getElementById('items');
const detail = document.getElementById('detail');
const status = document.getElementById('status');
new MutationObserver(() => { status.title = status.textContent; }).observe(status, { childList: true, characterData: true, subtree: true });
const refreshButton = document.getElementById('refresh');
const filterButton = document.getElementById('filter-lists');
const filterMenu = document.getElementById('lists');
let tasks = [], lists = [], listFilter = 'all', showCompleted = false, storeRevision = null, selectedId = null, view = 'welcome', pendingForm = null, pendingDelete = null, pendingList = null;
let pendingReorder = null, reordering = false, draggedId = null;
let refreshInFlight = null;
const pendingStatusChanges = new Map();

function el(tag, className = '', value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}
function resultBody(result) {
  return result.structuredContent ?? JSON.parse(result.content?.find(item => item.type === 'text')?.text ?? '{}');
}
function currentTask() { return tasks.find(task => task.id === selectedId); }
function setView(next, id = null) {
  if (pendingList?.uncertain) {
    status.textContent = 'The last list save outcome is unknown. Retry the unchanged name before leaving it.';
    return;
  }
  if (pendingForm?.uncertain) {
    status.textContent = 'The last save outcome is unknown. Retry the unchanged form before leaving it.';
    return;
  }
  if (pendingDelete?.uncertain) {
    status.textContent = 'The delete outcome is unknown. Retry deletion before leaving this form.';
    return;
  }
  view = next; selectedId = id; pendingForm = null; pendingDelete = null;
  shell.classList.toggle('detail-open', next !== 'welcome'); render();
}
function render() { renderList(); renderNamedLists(); renderDetail(); }
function renderNamedLists() {
  const area = filterMenu; area.replaceChildren();
  area.append(el('h2', '', 'Lists'));
  for (const [id, name] of [['all', 'All tasks'], ['none', 'No list'], ...lists.map(item => [item.id, item.name])]) {
    const button = el('button', `named-list ${listFilter === id ? 'active' : ''}`, name);
    button.type = 'button'; button.setAttribute('aria-pressed', String(listFilter === id));
    button.addEventListener('click', () => {
      listFilter = id;
      closeFilterMenu();
      if (view === 'create' || view === 'edit' || view === 'create-list') { renderList(); renderNamedLists(); }
      else render();
    }); area.append(button);
  }
  const add = el('button', 'named-list add-list', '＋ Add a list'); add.type = 'button';
  add.addEventListener('click', () => { closeFilterMenu(); setView('create-list'); }); area.append(add);
  const completedLabel = el('label', 'show-completed');
  const completedInput = el('input'); completedInput.type = 'checkbox'; completedInput.checked = showCompleted;
  completedInput.addEventListener('change', () => { showCompleted = completedInput.checked; renderList(); });
  completedLabel.append(completedInput, el('span', '', 'Show completed')); area.append(completedLabel);
}
function closeFilterMenu() { filterMenu.hidden = true; filterButton.setAttribute('aria-expanded', 'false'); }
function inSelectedList(task) { return listFilter === 'all' || (listFilter === 'none' ? task.listId === null : task.listId === listFilter); }
function listName(id) { return lists.find(item => item.id === id)?.name ?? 'No list'; }
function renderList() {
  const open = tasks.filter(task => task.status === 'open' && inSelectedList(task));
  const totalOpen = tasks.filter(task => task.status === 'open').length;
  document.getElementById('open-count').textContent = `${open.length} / ${totalOpen}`;
  filterButton.setAttribute('aria-label', `Filter tasks by list; ${open.length} of ${totalOpen} open tasks visible`);
  const groups = taskGroups(tasks, listFilter, showCompleted, new Date());
  list.replaceChildren();
  if (groups.every(([, group]) => !group.length)) {
    const empty = el('div', 'empty');
    empty.append(el('span', 'empty-icon', '✓'), el('h2', '', 'No tasks in this view'), el('p', '', 'Add a task when something comes up.'));
    list.append(empty); return;
  }
  for (const [label, group, kind] of groups) {
    if (!group.length) continue;
    if (label) {
      const heading = el('h2', `group-heading ${kind}`, label);
      heading.append(el('span', '', String(group.length))); list.append(heading);
    }
    for (const [index, task] of group.entries()) list.append(taskRow(task, kind, group, index));
  }
}
function taskRow(task, kind, group, index) {
  const row = el('div', `task-row ${kind} ${task.status} ${selectedId === task.id ? 'selected' : ''}`);
  const circle = el('button', 'mark'); circle.type = 'button';
  circle.setAttribute('aria-label', `${task.status === 'open' ? 'Complete' : 'Reopen'} ${task.title}`);
  circle.setAttribute('aria-pressed', task.status === 'completed' ? 'true' : 'false');
  circle.addEventListener('click', () => toggleTask(task, circle));
  const select = el('button', 'row-select'); select.type = 'button';
  select.setAttribute('aria-label', `View ${task.title}`);
  const copy = el('span', 'task-copy'); copy.append(el('strong', '', task.title));
  if (task.notes) copy.append(el('small', '', task.notes));
  if (task.status === 'completed') copy.append(el('small', '', task.completedAt
    ? `Completed ${new Date(task.completedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}`
    : 'Completion date unavailable'));
  if (listFilter === 'all') copy.append(el('small', '', listName(task.listId)));
  select.append(copy); select.addEventListener('click', () => setView('details', task.id));
  const handle = el('span', 'drag-handle', '⠿'); handle.draggable = true;
  handle.setAttribute('role', 'img'); handle.setAttribute('aria-label', `Drag to reorder ${task.title}`);
  handle.addEventListener('dragstart', event => {
    draggedId = task.id; event.dataTransfer.setData('text/plain', task.id);
    event.dataTransfer.effectAllowed = 'move';
  });
  handle.addEventListener('dragend', () => { draggedId = null; row.classList.remove('drop-before', 'drop-after'); });
  row.addEventListener('dragover', event => {
    if (!draggedId || !group.some(item => item.id === draggedId) || draggedId === task.id) return;
    event.preventDefault();
    const after = event.clientY >= row.getBoundingClientRect().top + row.offsetHeight / 2;
    row.classList.toggle('drop-before', !after);
    row.classList.toggle('drop-after', after);
  });
  row.addEventListener('dragleave', () => row.classList.remove('drop-before', 'drop-after'));
  row.addEventListener('drop', event => {
    event.preventDefault(); row.classList.remove('drop-before', 'drop-after');
    if (!draggedId || !group.some(item => item.id === draggedId) || draggedId === task.id) return;
    const from = group.findIndex(item => item.id === draggedId);
    const after = event.clientY >= row.getBoundingClientRect().top + row.offsetHeight / 2;
    const destination = index + (after ? 1 : 0) - (from < index + (after ? 1 : 0) ? 1 : 0);
    moveTask(draggedId, destination); draggedId = null;
  });
  if (task.status === 'completed') row.append(circle, select);
  else row.append(circle, handle, select);
  const due = task.status === 'open' ? dueDisplay(task) : null;
  if (kind === 'upcoming') row.append(el('span', 'task-start', startDisplay(task)));
  if (due) row.append(el('span', `task-due ${due.overdue ? 'urgent' : ''}`, due.label));
  row.append(el('span', 'chevron', '›'));
  return row;
}
function renderDetail() {
  detail.replaceChildren();
  const back = el('button', 'back', '‹ All tasks'); back.type = 'button';
  back.addEventListener('click', () => setView('welcome')); detail.append(back);
  if (view === 'create' || view === 'edit') return renderForm();
  if (view === 'create-list') return renderListForm();
  const task = currentTask();
  if (view === 'details' && task) {
    const content = el('div', 'task-detail');
    const top = el('div', 'detail-top');
    const heading = el('h2', '', task.title);
    const actions = el('div', 'detail-actions');
    const toggle = el('button', 'secondary', task.status === 'open' ? 'Complete' : 'Reopen');
    toggle.addEventListener('click', () => toggleTask(task, toggle));
    const edit = el('button', 'secondary', 'Edit task'); edit.addEventListener('click', () => setView('edit', task.id));
    actions.append(toggle, edit); top.append(heading, actions); content.append(top);
    content.append(el('p', `detail-description ${task.notes ? '' : 'empty'}`, task.notes || 'No description'));
    const chips = el('div', 'detail-chips');
    chips.append(el('span', 'detail-chip', listName(task.listId)), el('span', 'detail-chip', task.status === 'open' ? 'Open' : 'Completed'));
    content.append(chips);
    const schedule = el('div', 'detail-schedule');
    displayRow(schedule, 'Start', scheduleText(task.startDate, task.startTime));
    displayRow(schedule, 'Due', scheduleText(task.dueDate, task.dueTime));
    if (task.recurrence) displayRow(schedule, 'Repeats', recurrenceText(task.recurrence));
    if (task.status === 'completed') displayRow(schedule, 'Completed', task.completedAt
      ? new Date(task.completedAt).toLocaleString()
      : 'Date unavailable');
    content.append(schedule); detail.append(content);
    return;
  }
  const welcome = el('div', 'welcome');
  welcome.append(el('span', 'welcome-icon', '✓'), el('p', 'eyebrow', 'YOUR TASK SPACE'), el('h2', '', 'Choose a task'), el('p', '', 'Select a task from the list to see its details, or add something new to get started.'));
  const create = el('button', '', 'Create a task'); create.addEventListener('click', () => setView('create'));
  welcome.append(create); detail.append(welcome);
}
function renderListForm() {
  const form = el('form', 'task-form');
  form.append(el('p', 'eyebrow', 'NEW LIST'), el('h2', '', 'Add a list'));
  const label = el('label', '', 'List name *'); label.htmlFor = 'list-name';
  const name = el('input'); name.id = 'list-name'; name.required = true; name.maxLength = 80;
  name.placeholder = 'Name your list';
  const actions = el('div', 'form-actions');
  const cancel = el('button', 'secondary', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', () => setView('welcome'));
  const save = el('button', 'primary', 'Save list'); save.type = 'submit';
  actions.append(cancel, save); form.append(label, name, actions);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const normalized = name.value.trim();
    if (pendingList?.uncertain && pendingList.name !== normalized) {
      status.textContent = 'The previous save outcome is unknown. Retry the unchanged name first.'; return;
    }
    if (pendingList?.name !== normalized) pendingList = { name: normalized, operationId: crypto.randomUUID() };
    save.disabled = true; status.textContent = 'Creating list…';
    try {
      const body = resultBody(await app.callServerTool({ name: 'board_create_list', arguments: pendingList && { operationId: pendingList.operationId, name: normalized } }));
      if (!body.ok) {
        if (body.error?.code === 'OUTCOME_UNKNOWN') pendingList.uncertain = true;
        else pendingList = null;
        throw new Error(body.error?.message ?? 'List could not be saved');
      }
      pendingList = null; lists.push(body.data); listFilter = body.data.id; setView('welcome'); await refresh();
    } catch (error) { status.textContent = `Could not create list: ${error.message ?? String(error)}`; }
    finally { save.disabled = false; }
  });
  detail.append(form);
}
function scheduleText(date, time) {
  if (!date) return 'Not set';
  const value = new Date(`${date}T${time ?? '00:00'}:00`);
  return value.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric',
    ...(time ? { hour: 'numeric', minute: '2-digit' } : {}) });
}
function recurrenceText(rule) {
  if (!rule) return 'Never';
  if (rule.kind === 'daily') return 'Daily';
  if (rule.kind === 'weekdays') return 'Weekdays';
  if (rule.kind === 'weekly') return `Weekly: ${rule.days.map(day => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]).join(', ')}`;
  return `Monthly: ${rule.days.join(', ')}`;
}
function displayRow(parent, label, value) {
  const row = el('div'); row.append(el('strong', '', label), el('span', '', value)); parent.append(row);
}
function renderForm() {
  const task = view === 'edit' ? currentTask() : null;
  const form = el('form', `task-form ${task ? 'inline-form' : ''}`);
  const title = el('input', task ? 'title-input' : ''); title.id = 'task-title'; title.required = true; title.maxLength = 200; title.placeholder = 'What needs doing?'; title.value = task?.title ?? '';
  title.setAttribute('aria-label', 'Task name');
  const notes = el('textarea'); notes.id = 'task-notes'; notes.maxLength = 10000; notes.placeholder = 'Add a description…'; notes.value = task?.notes ?? '';
  notes.setAttribute('aria-label', 'Description');
  const startDate = el('input'); startDate.id = 'task-start-date'; startDate.type = 'date'; startDate.value = task?.startDate ?? ''; startDate.setAttribute('aria-label', 'Start date');
  const startTime = el('input'); startTime.id = 'task-start-time'; startTime.type = 'time'; startTime.value = task?.startTime ?? ''; startTime.setAttribute('aria-label', 'Start time');
  const date = el('input'); date.id = 'task-due'; date.type = 'date'; date.value = task?.dueDate ?? ''; date.setAttribute('aria-label', 'Due date');
  const time = el('input'); time.id = 'task-time'; time.type = 'time'; time.value = task?.dueTime ?? ''; time.setAttribute('aria-label', 'Due time');
  const recurrence = el('select'); recurrence.id = 'task-recurrence'; recurrence.setAttribute('aria-label', 'Repeat');
  for (const [kind, label] of [['', 'Never'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Selected weekdays'], ['monthly', 'Selected month days']]) {
    const option = el('option', '', label); option.value = kind; recurrence.append(option);
  }
  recurrence.value = task?.recurrence?.kind ?? '';
  const dayChoices = (kind, names) => {
    const grid = el('div', `repeat-days ${kind === 'monthly' ? 'month-days' : ''}`);
    grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', kind === 'weekly' ? 'Repeat on weekdays' : 'Repeat on month days');
    return { grid, inputs: names.map((name, day) => {
      const label = el('label'); const input = el('input'); input.type = 'checkbox';
      input.value = String(kind === 'weekly' ? day : day + 1);
      input.checked = task?.recurrence?.kind === kind && task.recurrence.days.includes(Number(input.value));
      label.append(input, document.createTextNode(String(name))); grid.append(label); return input;
    }) };
  };
  const weekdays = dayChoices('weekly', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const monthDays = dayChoices('monthly', Array.from({ length: 31 }, (_, index) => index + 1));
  const repeatControls = el('div', 'repeat-controls'); repeatControls.append(recurrence, weekdays.grid, monthDays.grid);
  const repeatRow = el('div'); repeatRow.append(el('strong', '', 'Repeat'), repeatControls);
  const showDays = () => { weekdays.grid.hidden = recurrence.value !== 'weekly'; monthDays.grid.hidden = recurrence.value !== 'monthly'; };
  recurrence.addEventListener('change', showDays); showDays();
  const listSelect = el('select'); listSelect.id = 'task-list'; listSelect.setAttribute('aria-label', 'List');
  for (const [id, name] of [['', 'No list'], ...lists.map(item => [item.id, item.name])]) {
    const option = el('option', '', name); option.value = id; listSelect.append(option);
  }
  listSelect.value = task?.listId ?? (listFilter !== 'all' && listFilter !== 'none' ? listFilter : '');
  const save = el('button', 'primary', task ? 'Save' : 'Save task'); save.type = 'submit';
  if (task) {
    const top = el('div', 'detail-top'); top.append(title); form.append(top, notes);
    const chips = el('div', 'detail-chips'); chips.append(listSelect, el('span', 'detail-chip', task.status === 'open' ? 'Open' : 'Completed')); form.append(chips);
  } else {
    form.append(el('h2', '', 'Add task'));
    const titleLabel = el('label', '', 'Task name *'); titleLabel.htmlFor = title.id;
    const notesLabel = el('label', '', 'Description'); notesLabel.htmlFor = notes.id;
    const listLabel = el('label', '', 'List'); listLabel.htmlFor = listSelect.id;
    form.append(titleLabel, title, notesLabel, notes, listLabel, listSelect);
  }
  const schedule = el('div', 'detail-schedule');
  for (const [label, day, clock] of [['Start', startDate, startTime], ['Due', date, time]]) {
    const row = el('div'); const inputs = el('div', 'schedule-inputs');
    inputs.append(day, clock); row.append(el('strong', '', label), inputs); schedule.append(row);
  }
  schedule.append(repeatRow); form.append(schedule);
  const actions = el('div', 'form-actions');
  const cancel = el('button', 'secondary', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', () => setView(task ? 'details' : 'welcome', task?.id));
  if (task) {
    const remove = el('button', 'danger delete-trigger', 'Delete task'); remove.type = 'button';
    remove.addEventListener('click', () => {
      if (save.disabled) { status.textContent = 'Wait for the task save to finish before deleting.'; return; }
      if (pendingForm?.uncertain) { status.textContent = 'Resolve the previous save before deleting this task.'; return; }
      remove.hidden = true;
      const confirm = el('div', 'delete-confirm');
      confirm.append(el('p', '', `Permanently delete “${task.title}”?`));
      const confirmActions = el('div', 'delete-confirm-actions');
      const back = el('button', 'secondary', 'Keep task'); back.type = 'button';
      back.addEventListener('click', () => {
        if (pendingDelete?.uncertain) { status.textContent = 'Retry deletion before leaving this confirmation.'; return; }
        pendingDelete = null; confirm.remove(); remove.hidden = false;
      });
      const yes = el('button', 'danger', 'Delete permanently'); yes.type = 'button';
      yes.addEventListener('click', () => deleteTask(task, yes));
      confirmActions.append(back, yes); confirm.append(confirmActions); form.append(confirm);
    });
    actions.append(remove);
  }
  actions.append(cancel, save);
  form.append(actions);
  form.addEventListener('submit', event => saveForm(event, task, { title, notes, startDate, startTime, date, time, listSelect, recurrence, weekdays, monthDays, save })); detail.append(form);
}
async function deleteTask(task, button) {
  if (pendingForm?.uncertain) { status.textContent = 'Resolve the previous save before deleting this task.'; return; }
  if (pendingDelete && (pendingDelete.id !== task.id || pendingDelete.expectedRevision !== task.revision)) return;
  pendingDelete ??= { operationId: crypto.randomUUID(), id: task.id, expectedRevision: task.revision };
  button.disabled = true; status.textContent = `Deleting ${task.title}…`;
  try {
    const { uncertain: _uncertain, ...arguments_ } = pendingDelete;
    const body = resultBody(await app.callServerTool({ name: 'board_delete_task', arguments: arguments_ }));
    if (!body.ok) {
      if (body.error?.code === 'OUTCOME_UNKNOWN') pendingDelete.uncertain = true;
      else pendingDelete = null;
      if (body.error?.code === 'CONFLICT' || body.error?.code === 'DRIVE_CHANGED' || body.error?.code === 'NOT_FOUND') {
        await refresh(); setView(currentTask() ? 'details' : 'welcome', currentTask()?.id);
        throw new Error(`${body.error.message}. Review the current task list.`);
      }
      throw new Error(body.error?.message ?? 'Task could not be deleted');
    }
    pendingDelete = null;
    tasks = tasks.filter(item => item.id !== task.id);
    setView('welcome'); await refresh();
  } catch (error) { status.textContent = `Could not delete task: ${error.message ?? String(error)}`; }
  finally { button.disabled = false; }
}
function refresh() {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = loadTasks().finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}
async function loadTasks() {
  refreshButton.disabled = true; status.textContent = 'Gathering your tasks…';
  try {
    const body = resultBody(await app.callServerTool({ name: 'board_tasks', arguments: {} }));
    if (!body.ok || !Array.isArray(body.data)) throw new Error(body.error?.message ?? 'Task list unavailable');
    tasks = body.data; lists = body.lists ?? []; storeRevision = body.storeRevision;
    if (listFilter !== 'all' && listFilter !== 'none' && !lists.some(item => item.id === listFilter)) listFilter = 'all';
    if (view === 'details' && !currentTask()) setView('welcome');
    else if (view === 'create' || view === 'edit' || view === 'create-list') { renderList(); renderNamedLists(); }
    else render();
    status.textContent = `Updated ${new Date().toLocaleTimeString()}`; return true;
  } catch (error) { status.textContent = `Could not refresh: ${error.message ?? String(error)}`; return false; }
  finally { refreshButton.disabled = false; }
}
async function moveTask(id, destination) {
  if (reordering) return;
  if (pendingReorder && pendingReorder.id !== id) {
    status.textContent = 'Resolve the previous move before starting another.'; return;
  }
  const moved = tasks.find(task => task.id === id);
  if (!moved || moved.status !== 'open' || storeRevision === null) return;
  const overdue = Boolean(dueDisplay(moved)?.overdue);
  const upcoming = startsLater(moved);
  const group = tasks.filter(task => task.status === 'open' && inSelectedList(task) && startsLater(task) === upcoming &&
    (upcoming || Boolean(dueDisplay(task)?.overdue) === overdue));
  const remaining = group.filter(task => task.id !== id);
  if (!Number.isInteger(destination) || destination < 0 || destination > remaining.length) return;
  const beforeId = remaining[destination]?.id ?? null;
  if (!pendingReorder && group[destination]?.id === id) return;
  const input = pendingReorder ?? { operationId: crypto.randomUUID(), id, beforeId, expectedStoreRevision: storeRevision };
  pendingReorder = input; reordering = true; status.textContent = pendingReorder === input && input.beforeId !== beforeId ?
    `Retrying the previous move of ${moved.title}…` : `Moving ${moved.title}…`;
  try {
    const body = resultBody(await app.callServerTool({ name: 'board_reorder_task', arguments: input }));
    if (!body.ok) {
      if (body.error?.code !== 'OUTCOME_UNKNOWN') pendingReorder = null;
      if (body.error?.code === 'CONFLICT' || body.error?.code === 'DRIVE_CHANGED') {
        await refresh(); throw new Error(`${body.error.message}. Review the list before moving again.`);
      }
      throw new Error(body.error?.message ?? 'Task could not be moved');
    }
    pendingReorder = null;
    await refresh();
  } catch (error) { status.textContent = `Could not move task: ${error.message ?? String(error)}`; }
  finally { reordering = false; }
}
async function toggleTask(task, button) {
  const target = task.status === 'open' ? 'completed' : 'open';
  const prior = pendingStatusChanges.get(task.id);
  const pending = prior?.target === target && prior.expectedRevision === task.revision ? prior : { operationId: crypto.randomUUID(), id: task.id, expectedRevision: task.revision, target };
  pendingStatusChanges.set(task.id, pending);
  button.disabled = true; status.textContent = `${target === 'completed' ? 'Completing' : 'Reopening'} ${task.title}…`;
  try {
    const { target: _target, ...arguments_ } = pending;
    const body = resultBody(await app.callServerTool({ name: target === 'completed' ? 'board_complete_task' : 'board_reopen_task', arguments: arguments_ }));
    if (!body.ok) {
      if (body.error?.code !== 'OUTCOME_UNKNOWN') pendingStatusChanges.delete(task.id);
      if (body.error?.code === 'CONFLICT' || body.error?.code === 'DRIVE_CHANGED') {
        await refresh(); throw new Error(`${body.error.message}. Review the current task before trying again.`);
      }
      throw new Error(body.error?.message ?? 'Task status could not be changed');
    }
    pendingStatusChanges.delete(task.id);
    tasks = tasks.map(item => item.id === task.id ? body.data : item);
    render(); await refresh();
  } catch (error) { status.textContent = `Could not change task: ${error.message ?? String(error)}`; }
  finally { button.disabled = false; }
}
async function saveForm(event, task, controls) {
  event.preventDefault();
  if (pendingDelete) { status.textContent = 'Resolve the pending deletion before saving this task.'; return; }
  let recurrence = null;
  const kind = controls.recurrence.value;
  if (kind) {
    recurrence = { kind };
    if (kind === 'weekly' || kind === 'monthly') {
      recurrence.days = (kind === 'weekly' ? controls.weekdays : controls.monthDays).inputs
        .filter(input => input.checked).map(input => Number(input.value));
      if (!recurrence.days.length) {
        status.textContent = kind === 'weekly' ? 'Choose at least one weekday.' : 'Choose at least one month day.'; return;
      }
    }
  }
  const args = { title: controls.title.value.trim(), notes: controls.notes.value,
    startDate: controls.startDate.value || null, startTime: controls.startTime.value || null,
    dueDate: controls.date.value || null, dueTime: controls.time.value || null, listId: controls.listSelect.value || null, recurrence };
  const signature = JSON.stringify({ id: task?.id, revision: task?.revision, args });
  if (pendingForm?.uncertain && pendingForm.signature !== signature) {
    status.textContent = 'The previous save outcome is unknown. Retry the unchanged form first.';
    return;
  }
  if (pendingForm?.signature !== signature) pendingForm = { signature, operationId: crypto.randomUUID() };
  const input = { operationId: pendingForm.operationId, ...args, ...(task ? { id: task.id, expectedRevision: task.revision } : {}) };
  controls.save.disabled = true; status.textContent = task ? 'Saving task…' : 'Creating task…';
  try {
    const body = resultBody(await app.callServerTool({ name: task ? 'board_update_task' : 'board_create_task', arguments: input }));
    if (!body.ok) {
      if (body.error?.code === 'OUTCOME_UNKNOWN') pendingForm.uncertain = true;
      else pendingForm = null;
      if (body.error?.code === 'CONFLICT' || body.error?.code === 'DRIVE_CHANGED') {
        await refresh(); setView('details', task?.id); throw new Error(`${body.error.message}. Review the current task before editing again.`);
      }
      throw new Error(body.error?.message ?? 'Task could not be saved');
    }
    pendingForm = null; const savedId = body.data.id;
    tasks = task ? tasks.map(item => item.id === savedId ? body.data : item) : [...tasks, body.data];
    setView('details', savedId); await refresh();
  } catch (error) { status.textContent = `Could not save task: ${error.message ?? String(error)}`; }
  finally { controls.save.disabled = false; }
}
refreshButton.addEventListener('click', refresh);
filterButton.addEventListener('click', () => {
  filterMenu.hidden = !filterMenu.hidden;
  filterButton.setAttribute('aria-expanded', String(!filterMenu.hidden));
});
document.addEventListener('click', event => { if (!event.target.closest('.filter-wrap')) closeFilterMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !filterMenu.hidden) { closeFilterMenu(); filterButton.focus(); } });
document.getElementById('add-task').addEventListener('click', () => setView('create'));
setInterval(() => { if (!document.hidden && view !== 'create' && view !== 'edit') renderList(); }, 60000);
startAutoRefresh({ document, refresh, setInterval });
document.addEventListener('visibilitychange', () => { if (!document.hidden && view !== 'create' && view !== 'edit') renderList(); });
try { await app.connect(); await refresh(); }
catch (error) { status.textContent = `Could not connect to Codex: ${error.message ?? String(error)}`; }
