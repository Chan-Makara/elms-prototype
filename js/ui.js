/* Reusable interface components. Every component returns an HTML string.
   esc() must be used for all data that comes from users or the store. */
const UI = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PATHS = {
    home: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10', book: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zm0 0v14',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
    history: 'M4 12a8 8 0 1 0 3-6M4 4v4h4M12 8v4l3 2', award: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-1 7 4-2 4 2-1-7',
    leave: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', megaphone: 'M4 10v4h3l9 5V5l-9 5zM19 9c1 2 1 4 0 6', user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-5 4-7 8-7s8 2 8 7',
    users: 'M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2 20c0-4 3-6 7-6s7 2 7 6M16 5a3.5 3.5 0 0 1 0 7M18 14c3 1 4 3 4 6',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', menu: 'M4 7h16M4 12h16M4 17h16', logout: 'M10 4H5v16h5M10 12h11M17 8l4 4-4 4',
    file: 'M6 3h8l4 4v14H6zM14 3v4h4', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
    check: 'M5 12l5 5 9-10', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', clipboard: 'M6 5h12v16H6zM9 3h6v4H9zM9 12h6M9 16h4'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

  /* ---- dates ---- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const date = v => { if (!v) return '–'; const [y, m, d] = v.slice(0, 10).split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const time = v => { const t = v.length > 8 ? v.slice(11, 16) : v.slice(0, 5); return t; };
  const dateTime = v => `${date(v)}, ${time(v)}`;
  const weekday = v => DAYS[new Date(v.slice(0, 10) + 'T12:00:00').getDay() || 7];
  const daysUntil = v => Math.round((new Date(v.slice(0, 10) + 'T12:00:00') - new Date(Store.TODAY + 'T12:00:00')) / 864e5);
  const score = v => v == null ? '–' : String(Number(v));

  /* ---- components ---- */
  const TONES = { Approved: 'good', Present: 'good', Late: 'warn', Absent: 'bad', Excused: 'info', 'Not taken': 'warn', Ready: 'good', Completed: 'good', Collected: 'good', Submitted: 'good', Active: 'good', Published: 'good',
    Pending: 'warn', 'Not submitted': 'warn', Midterm: 'info', Final: 'info', 'Re-exam': 'bad', Rejected: 'bad', Overdue: 'bad', Inactive: 'bad', 'Re-exam required': 'bad' };
  const badge = (text, tone) => `<span class="badge ${tone || TONES[text] || 'plain'}">${esc(text)}</span>`;
  const button = (label, attrs = '', kind = 'primary', ic) => `<button type="button" class="btn ${kind}" ${attrs}>${ic ? icon(ic) : ''}${esc(label)}</button>`;
  const linkButton = (label, href, kind = 'quiet') => `<a class="btn ${kind}" href="${esc(href)}">${esc(label)}</a>`;
  const head = (title, sub = '', actions = '') => `<header class="page-head"><div><h1 tabindex="-1">${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;
  const card = (title, body, action = '', cls = '') => `<section class="card ${cls}">${title ? `<div class="card-head"><h2>${esc(title)}</h2>${action}</div>` : ''}${body}</section>`;
  const stat = (label, value, note, href) => `<a class="stat" href="${href}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></a>`;
  const empty = (title, text) => `<div class="empty"><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
  const meter = (percent, label) => `<div class="meter" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${percent}%"></i></div>`;

  const LOW_ATTENDANCE = 80;   // project assumption, to be confirmed with the school
  const rate = v => v == null ? '–' : `<span><strong>${v}%</strong>${v < LOW_ATTENDANCE ? ' ' + badge('Low', 'bad') : ''}</span>`;

  /* columns: [heading, row => html, className?] */
  function table(columns, rows, caption) {
    return `<div class="table-wrap"><table><caption class="sr">${esc(caption)}</caption><thead><tr>${columns.map(c => `<th scope="col" class="${c[2] || ''}">${esc(c[0])}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${columns.map(c => `<td data-label="${esc(c[0])}" class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  /* ---- forms ---- */
  let fieldNo = 0;
  function field(label, name, opt = {}) {
    const id = `f${++fieldNo}`, a = `id="${id}" name="${name}" ${opt.required === false ? '' : 'required'} ${opt.attrs || ''}`;
    let control;
    if (opt.options) control = `<select ${a}>${opt.options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(opt.value) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
    else if (opt.type === 'textarea') control = `<textarea rows="4" ${a}>${esc(opt.value)}</textarea>`;
    else control = `<input type="${opt.type || 'text'}" value="${esc(opt.value)}" ${a}>`;
    return `<div class="field"><label for="${id}">${esc(label)}</label>${control}${opt.hint ? `<small>${esc(opt.hint)}</small>` : ''}</div>`;
  }
  const form = (name, fields, submit, extra = '') => `<form data-form="${name}" ${extra}><p class="form-error" role="alert" hidden></p>${fields}<div class="form-actions"><button class="btn primary">${esc(submit)}</button></div></form>`;

  /* ---- dialog and toast ---- */
  function modal(title, body) {
    const m = document.getElementById('modal');
    m.innerHTML = `<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="icon-btn" data-action="closeModal" aria-label="Close">${icon('close')}</button></div>${body}`;
    if (!m.open) m.showModal();
  }
  const closeModal = () => document.getElementById('modal').close();
  let timer;
  function toast(text) {
    const t = document.getElementById('toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(timer); timer = setTimeout(() => t.classList.remove('show'), 3500);
  }

  return { esc, icon, DAYS, date, time, dateTime, weekday, daysUntil, score, badge, button, linkButton, head, card, stat, empty, meter, LOW_ATTENDANCE, rate, table, field, form, modal, closeModal, toast };
})();

/* Page, click and form handlers are registered here by the page files */
const Pages = { shared: {}, Student: {}, Teacher: {}, 'Academic Office': {} };
const Actions = { closeModal: UI.closeModal };
const Forms = {};
