import { App } from '@modelcontextprotocol/ext-apps';
import { dueDisplay } from './due-display.js';

const style = document.createElement('style');
style.textContent = `
  :root{font:14px system-ui,sans-serif;color:#20302d;background:#f7f5ef}*{box-sizing:border-box}body{margin:0}button,input,textarea{font:inherit}button{cursor:pointer}
  .app-shell{height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column}.app-header{min-height:70px;display:flex;flex:none;align-items:center;justify-content:space-between;gap:12px;padding:10px 28px;border-bottom:1px solid #deddd6;background:#fbfaf7}
  .logo{display:flex;flex:none;align-items:center;gap:10px;color:#214a43;font-size:19px;font-weight:750}.logo-icon{width:30px;height:30px;display:block}.header-actions{min-width:0;flex:1;display:flex;align-items:center;justify-content:flex-end;gap:9px}
  .workspace{display:grid;flex:1;min-height:0;grid-template-columns:minmax(290px,38%) minmax(0,1fr)}.task-pane{display:flex;flex-direction:column;min-height:0;min-width:0;background:#fbfaf7;border-right:1px solid #deddd6}
  #refresh,.filter-button{width:32px;height:32px;display:grid;place-items:center;border:1px solid #d5dbd7;border-radius:9px;background:#fff;color:#496a63}#refresh{font-size:22px;line-height:1}#refresh:hover,.filter-button:hover,.filter-button.active{background:#edf3f0}.filter-button.active{border-color:#7da99a}.filter-wrap{position:relative;flex:none}.count{min-width:31px;height:31px;display:grid;place-items:center;border-radius:50%;color:#63726f;background:#ecece6;font-size:12px}
  #status{min-width:0;color:#63726f;font-size:12px;text-align:right;overflow-wrap:anywhere}.task-list{min-height:0;flex:1;overflow:auto}
  .group-heading{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;margin:0;padding:9px 24px;background:#f1f0eb;border-bottom:1px solid #deddd6;color:#65736f;font-size:11px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}.group-heading.overdue{background:#f7e9e4;color:#99493c}
  .task-row{width:100%;display:flex;align-items:center;gap:12px;min-height:66px;padding:11px 20px;border:0;border-bottom:1px solid #e7e5df;background:transparent;text-align:left;color:#263b37}.task-row:hover,.task-row.selected{background:#eef3ef}.task-row.selected{box-shadow:inset 3px 0 #2e695e}.task-row.overdue{background:#fff9f7}.task-row.overdue:hover{background:#f9ece8}
  .row-select{min-width:0;flex:1;display:block;padding:0;border:0;background:none;text-align:left;color:inherit;cursor:pointer}.task-copy{min-width:0;display:grid;gap:3px}.task-copy strong,.task-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.task-copy strong{font-weight:650}.task-copy small{color:#7c8984}.task-row.completed strong{text-decoration:line-through;color:#7b8983}.task-due{padding:5px 7px;border-radius:7px;background:#edf0ea;color:#67736f;font-size:11px;font-weight:700;white-space:nowrap}.task-due.urgent{background:#f8e1d8;color:#9c4938}.chevron{font-size:20px;color:#a0ada7}
  .mark{width:20px;height:20px;flex:none;border:2px solid #aebdb6;border-radius:50%;padding:0;background:transparent}.mark:hover{border-color:#2e695e;background:#e8f0eb}.mark:focus-visible{outline:2px solid #2e695e;outline-offset:3px}.mark:disabled{opacity:.55;cursor:wait}.completed .mark{background:#5b8974;border-color:#5b8974}.completed .mark:after{content:'✓';display:block;color:white;font-size:13px;font-weight:800;line-height:16px;text-align:center}
  .drag-handle{flex:none;color:#667b73;padding:1px 5px;cursor:grab;font-size:18px}.task-row.drop-before{box-shadow:inset 0 3px #2e695e}.task-row.drop-after{box-shadow:inset 0 -3px #2e695e}
  .add-button{margin:15px 22px 8px;padding:12px 15px;border:0;border-radius:10px;background:#285a51;color:#fff;text-align:left;font-weight:700}.add-button:hover,.primary:hover{background:#1d473e}.history-button{margin:0 22px 17px;padding:8px 5px;border:0;background:transparent;text-align:left;color:#496a63;font-weight:650}.history-button span{margin-left:5px;color:#85948d}
  .named-lists{position:absolute;z-index:5;right:0;top:calc(100% + 8px);width:min(260px,calc(100vw - 24px));max-height:min(420px,70vh);overflow:auto;padding:8px;background:#fff;border:1px solid #d5dbd7;border-radius:11px;box-shadow:0 12px 30px #17352c26}.named-lists[hidden]{display:none}.named-lists h2{margin:6px 8px 9px;color:#65736f;font-size:11px;letter-spacing:.12em;text-transform:uppercase}.named-list{display:block;width:100%;margin:2px 0;padding:9px 10px;border:0;border-radius:7px;background:transparent;color:#285a51;text-align:left;font-weight:650}.named-list:hover,.named-list.active{background:#e4ece8}.named-list.add-list{margin-top:8px;border-top:1px solid #e7e5df;border-radius:0}
  .detail-pane{min-width:0;overflow:auto;padding:34px clamp(25px,5vw,70px);background:#f7f5ef}.eyebrow{margin:0 0 9px;color:#b97535;font-size:11px;font-weight:750;letter-spacing:.18em}.welcome{max-width:430px;margin:clamp(35px,16vh,130px) auto 0;text-align:center}.welcome-icon{display:grid;place-items:center;width:62px;height:62px;margin:0 auto 19px;border-radius:18px;background:#e4ece8;color:#2e695e;font-size:32px}
  h2{margin:0 0 11px;color:#193b35;font-size:25px;letter-spacing:-.035em}.welcome p:last-of-type,.empty p{color:#71807a;line-height:1.5}.welcome button{margin-top:15px;padding:11px 18px;border:0;border-radius:9px;background:#285a51;color:white;font-weight:700}
  .detail-top{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;flex-wrap:wrap;margin-bottom:25px}.detail-actions{display:flex;gap:8px;flex-wrap:wrap}.secondary,.primary{padding:9px 14px;border-radius:9px;font-weight:650}.secondary{border:1px solid #cbd6d0;background:#fff;color:#285a51}.primary{border:1px solid #285a51;background:#285a51;color:#fff}
  .detail-field{margin:0 0 23px}.detail-field>span,.task-form label{display:block;margin-bottom:8px;color:#65736f;font-size:12px;font-weight:700}.read-value{padding:13px 15px;border:1px solid #e0e1d9;border-radius:9px;background:#fbfaf7;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}.muted{color:#85918b}
  .task-form{max-width:620px}.task-form label{display:block;margin-top:20px;margin-bottom:8px;color:#65736f;font-size:12px;font-weight:700}.task-form input,.task-form textarea,.task-form select{width:100%;padding:12px 13px;border:1px solid #cbd6d0;border-radius:9px;background:#fff;color:#20302d}.task-form textarea{min-height:130px;resize:vertical}.form-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:24px}
  .back{display:none}.empty{padding:42px 20px;text-align:center;color:#6c7c74}.empty-icon{display:block;font-size:33px;color:#5b8974;margin-bottom:10px}.history-list{display:grid;gap:9px;margin-top:25px}.history-row{padding:14px 16px;border:1px solid #e0e1d9;border-radius:10px;background:#fbfaf7;text-align:left;color:#263b37}.history-row:hover{background:#eef3ef}.history-row strong{display:block}.history-row small{color:#74817b}.history-search{width:100%;padding:11px;border:1px solid #cbd6d0;border-radius:9px;background:#fff;margin-top:12px}
  @media(max-width:650px){.app-header{min-height:58px;padding:8px 15px}.logo{font-size:17px;gap:6px}.logo-icon{width:26px;height:26px}.header-actions{gap:6px}.workspace{display:block}.task-pane{height:100%;border-right:0}.detail-pane{display:none;height:100%;padding:24px 20px}.app-shell.detail-open .task-pane{display:none}.app-shell.detail-open .detail-pane{display:block}.back{display:inline-block;margin-bottom:25px;border:0;background:none;color:#285a51;font-weight:700;padding:0}}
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
let tasks = [], lists = [], listFilter = 'all', storeRevision = null, selectedId = null, view = 'welcome', pendingForm = null, pendingList = null, historyQuery = '';
let pendingReorder = null, reordering = false, draggedId = null;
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
  view = next; selectedId = id; pendingForm = null;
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
}
function closeFilterMenu() { filterMenu.hidden = true; filterButton.setAttribute('aria-expanded', 'false'); }
function inSelectedList(task) { return listFilter === 'all' || (listFilter === 'none' ? task.listId === null : task.listId === listFilter); }
function listName(id) { return lists.find(item => item.id === id)?.name ?? 'No list'; }
function renderList() {
  const open = tasks.filter(task => task.status === 'open' && inSelectedList(task));
  document.getElementById('open-count').textContent = open.length;
  document.getElementById('completed-count').textContent = tasks.filter(task => task.status === 'completed' && inSelectedList(task)).length;
  list.replaceChildren();
  if (!open.length) {
    const empty = el('div', 'empty');
    empty.append(el('span', 'empty-icon', '✓'), el('h2', '', 'No tasks in this view'), el('p', '', 'Add a task when something comes up.'));
    list.append(empty); return;
  }
  const now = new Date();
  const groups = [['Overdue', open.filter(task => dueDisplay(task, now)?.overdue), 'overdue'], ['Current Tasks', open.filter(task => !dueDisplay(task, now)?.overdue), '']];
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
  row.append(circle, handle, select);
  const due = dueDisplay(task);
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
  if (view === 'history') return renderHistory();
  const task = currentTask();
  if (view === 'details' && task) {
    const top = el('div', 'detail-top');
    const heading = el('div'); heading.append(el('p', 'eyebrow', 'TASK DETAILS'), el('h2', '', task.title));
    const actions = el('div', 'detail-actions');
    const toggle = el('button', 'secondary', task.status === 'open' ? 'Complete' : 'Reopen');
    toggle.addEventListener('click', () => toggleTask(task, toggle));
    const edit = el('button', 'secondary', 'Edit'); edit.addEventListener('click', () => setView('edit', task.id));
    actions.append(toggle, edit); top.append(heading, actions); detail.append(top);
    field('Task name', task.title); field('Task Description', task.notes || 'No task description has been added.');
    field('List', listName(task.listId));
    field('Due', task.dueDate ? `${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''}` : 'No due date');
    field('Status', task.status === 'open' ? 'Open' : 'Completed');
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
function field(label, value) {
  const wrap = el('div', 'detail-field'); wrap.append(el('span', '', label), el('div', 'read-value', value)); detail.append(wrap);
}
function renderForm() {
  const task = view === 'edit' ? currentTask() : null;
  const form = el('form', 'task-form');
  form.append(el('p', 'eyebrow', task ? 'EDIT TASK' : 'NEW TASK'), el('h2', '', task ? 'Edit task' : 'Add task'));
  const titleLabel = el('label', '', 'Task name *'); titleLabel.htmlFor = 'task-title';
  const title = el('input'); title.id = 'task-title'; title.required = true; title.maxLength = 200; title.placeholder = 'What needs doing?'; title.value = task?.title ?? '';
  const notesLabel = el('label', '', 'Task Description'); notesLabel.htmlFor = 'task-notes';
  const notes = el('textarea'); notes.id = 'task-notes'; notes.maxLength = 10000; notes.placeholder = 'Add helpful details…'; notes.value = task?.notes ?? '';
  const dateLabel = el('label', '', 'Due date'); dateLabel.htmlFor = 'task-due';
  const date = el('input'); date.id = 'task-due'; date.type = 'date'; date.value = task?.dueDate ?? '';
  const timeLabel = el('label', '', 'Due time'); timeLabel.htmlFor = 'task-time';
  const time = el('input'); time.id = 'task-time'; time.type = 'time'; time.value = task?.dueTime ?? '';
  const listLabel = el('label', '', 'List'); listLabel.htmlFor = 'task-list';
  const listSelect = el('select'); listSelect.id = 'task-list';
  for (const [id, name] of [['', 'No list'], ...lists.map(item => [item.id, item.name])]) {
    const option = el('option', '', name); option.value = id; listSelect.append(option);
  }
  listSelect.value = task?.listId ?? (listFilter !== 'all' && listFilter !== 'none' ? listFilter : '');
  const actions = el('div', 'form-actions');
  const cancel = el('button', 'secondary', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', () => setView(task ? 'details' : 'welcome', task?.id));
  const save = el('button', 'primary', 'Save task'); save.type = 'submit'; actions.append(cancel, save);
  form.append(titleLabel, title, notesLabel, notes, dateLabel, date, timeLabel, time, listLabel, listSelect, actions);
  form.addEventListener('submit', event => saveForm(event, task, { title, notes, date, time, listSelect, save })); detail.append(form);
}
function renderHistory() {
  detail.append(el('p', 'eyebrow', 'TASK HISTORY'), el('h2', '', 'Completed tasks'));
  const search = el('input', 'history-search'); search.type = 'search'; search.placeholder = 'Search completed tasks'; search.value = historyQuery; search.setAttribute('aria-label', 'Search completed tasks'); detail.append(search);
  const results = el('div', 'history-list'); detail.append(results);
  const draw = () => {
    results.replaceChildren();
    const found = tasks.filter(task => task.status === 'completed' && inSelectedList(task) && `${task.title} ${task.notes}`.toLowerCase().includes(search.value.toLowerCase()));
    if (!found.length) { results.append(el('p', 'muted', 'No matching completed tasks.')); return; }
    for (const task of found.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
      const row = el('button', 'history-row'); row.type = 'button';
      row.append(el('strong', '', task.title), el('small', '', `Last changed · ${new Date(task.updatedAt).toLocaleDateString()}`));
      row.addEventListener('click', () => setView('details', task.id)); results.append(row);
    }
  };
  search.addEventListener('input', () => { historyQuery = search.value; draw(); }); draw();
}
async function refresh() {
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
  const group = tasks.filter(task => task.status === 'open' && inSelectedList(task) && Boolean(dueDisplay(task)?.overdue) === overdue);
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
  const args = { title: controls.title.value.trim(), notes: controls.notes.value,
    dueDate: controls.date.value || null, dueTime: controls.time.value || null, listId: controls.listSelect.value || null };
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
document.getElementById('history').addEventListener('click', () => setView('history'));
setInterval(() => { if (!document.hidden && view !== 'create' && view !== 'edit') renderList(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && view !== 'create' && view !== 'edit') renderList(); });
try { await app.connect(); await refresh(); }
catch (error) { status.textContent = `Could not connect to Codex: ${error.message ?? String(error)}`; }
