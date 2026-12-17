// The lesson and the calculator use the same grid and the same rounded areas.
const base = '/apps/lc_statistics_probability/normal_distribution/';
const pane = document.querySelector('#normal-pane');
const toggle = document.querySelector('#normal-toggle');
const swap = document.querySelector('#normal-swap');
const device = document.querySelector('#normal-device');
const panels = document.querySelector('#panels');
const compact = matchMedia('(max-width: 800px)');
let paint, index = null, page = 36, loading, insert, note;

function showDevice(show) {
  document.body.classList.toggle('show-device', show);
  swap.textContent = show ? 'Normal table' : 'Calculator';
  window.dispatchEvent(new Event('resize'));
}

function switchDevice() {
  document.body.dataset.device = device.value;
  showDevice(compact.matches && document.body.classList.contains('show-device'));
}

function setOpen(open) {
  pane.hidden = !open;
  document.body.classList.toggle('with-table', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close table' : 'Normal table';
  if (open) {
    if (panels.classList.contains('mode-menu')) device.value = 'menu';
    if (panels.classList.contains('mode-scientific')) device.value = 'scientific';
    document.body.dataset.device = device.value;
    if (!loading) loading = loadTable();
  }
  showDevice(false);
}

function choose(i, notify = true) {
  index = i;
  if (i !== null) page = i < 110 ? 36 : 37;
  if (!paint) return;
  paint(page, i);
  note.textContent = '';
  insert.disabled = i === null;
  if (notify && i !== null && parent !== window) {
    parent.postMessage({ type: 'normal-select', index: i }, location.origin);
  }
}

function openAt(z, requestedPage) {
  const valid = z != null && z !== '' && Number.isFinite(Number(z)) && Math.abs(Number(z)) <= 3.09;
  page = Number(requestedPage) === 37 ? 37 : 36;
  setOpen(true);
  choose(valid ? Math.round(Math.abs(Number(z)) * 100) : null, false);
}

// Use ordinary number keys on just one device. The existing Dual Control
// handler mirrors those key presses if the teacher has linked the devices.
function insertArea() {
  if (index === null) return;
  const frame = document.getElementById(device.value);
  const doc = frame.contentDocument;
  const scientific = device.value === 'scientific';
  if (!frame.contentWindow.wcEngine ||
      (scientific ? doc.querySelector('.screen.lcd-menu-mode') : !doc.body.classList.contains('calc-mode-active'))) {
    note.textContent = 'Open Calculate mode, then try again.';
    return;
  }
  if (doc.querySelector('#shift.active, #alpha.active, .alpha-ready, body.shift-active')) {
    note.textContent = 'Turn off Shift or Alpha before inserting the area.';
    return;
  }
  const expression = doc.querySelector(scientific ? '#expression' : '#display .expression')?.textContent.trim();
  if (frame.contentWindow.wcEngine.getNumericResult() == null && /[0-9.,)]$/.test(expression)) {
    note.textContent = 'Choose an operation first, or press AC to start again.';
    return;
  }
  const area = pane.querySelector('#selection-value').textContent;
  const keys = [...area].map((digit) => doc.querySelector(scientific
    ? `#keys button[data-key="${digit}"]` : `.cw-number-keys button[data-cmd="${digit}"]`));
  if (!keys.every((key) => key && !key.disabled)) {
    note.textContent = 'Choose Calculate mode to use the number keys.';
    return;
  }
  note.textContent = '';
  keys.forEach((key) => key.click());
  if (compact.matches) showDevice(true);
  frame.contentWindow.focus();
}

async function loadTable() {
  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = base + 'normal-table.css?v=4';
  document.head.append(styles);
  pane.textContent = 'Loading normal table…';
  try {
    const { tableMarkup, bindNormalTable } = await import(base + 'normal-table.mjs?v=4');
    pane.innerHTML = tableMarkup();
    insert = document.createElement('button');
    insert.id = 'insert-area';
    insert.type = 'button';
    insert.textContent = 'Insert area';
    insert.addEventListener('click', insertArea);
    pane.querySelector('.lookup').append(insert);
    note = document.createElement('div');
    note.id = 'insert-note';
    note.setAttribute('role', 'status');
    pane.querySelector('.tablebox').before(note);
    paint = bindNormalTable(pane, choose, (next, column) => {
      page = next;
      choose(index === null ? null : (next === 36 ? 0 : 110) + column);
    });
    choose(index, false);
  } catch {
    loading = null;
    pane.innerHTML = '<p>The table could not load. Close it and try again.</p>' +
      '<a href="' + base + '#bell" target="_blank" rel="noopener">Open the lesson table</a>';
  }
}

device.addEventListener('change', switchDevice);
swap.addEventListener('click', () => showDevice(!document.body.classList.contains('show-device')));
toggle.addEventListener('click', () => setOpen(pane.hidden));
compact.addEventListener('change', () => { if (!pane.hidden) showDevice(false); });
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent || parent === window) return;
  if (event.data?.type === 'normal-open') openAt(event.data.z, event.data.page);
});
const params = new URLSearchParams(location.search);
if (params.get('table') === 'normal') openAt(params.get('z'), params.get('page'));
