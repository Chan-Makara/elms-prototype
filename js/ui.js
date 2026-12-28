/* Reusable parts: safe HTML, forms, tables, lesson path, red pen mark, dialog. */
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = v => v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(part).join('') : escapeHtml(v);
// h`...` escapes every value, so text typed by a user can never become HTML
const h = (strings, ...values) => new Html(strings.reduce((out, s, i) => out + part(values[i - 1]) + s));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const showDate = v => { if (!v) return 'No due date'; const [d, t] = v.split(' '), [y, m, n] = d.split('-'); return `${Number(n)} ${MONTHS[m - 1]} ${y}, ${t.slice(0, 5)}`; };
const percent = v => v == null ? 'No grades yet' : v + '%';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const TYPE = { quiz: 'Quiz', assignment: 'Assignment' }, ROLE = { student: 'Student', teacher: 'Teacher', admin: 'Admin' };
const REQUEST = { pending: 'Waiting for approval', approved: 'Approved', rejected: 'Rejected' };

const UI = {
  head: (title, lead, action, back) => h`<header class="page-head">${back && h`<a class="back" href="${back[0]}">Back to ${back[1]}</a>`}<div class="head-row"><h1 tabindex="-1">${title}</h1>${action}</div>${lead && h`<p class="lead">${lead}</p>`}</header>`,
  link: (href, label, kind = '') => h`<a class="btn ${kind}" href="${href}">${label}</a>`,
  button: (act, id, label, kind = '', about = '') => h`<button type="button" class="btn ${kind}" data-act="${act}" data-id="${id}">${label}${about && h`<span class="sr"> ${about}</span>`}</button>`,
  empty: (text, action) => h`<div class="empty"><p>${text}</p>${action}</div>`,
  state: (kind, label) => h`<span class="state ${kind}">${label}</span>`,

  field(name, label, o = {}) {
    const id = 'f-' + name, note = o.note && h`<small id="${id}-n">${o.note}</small>`, more = new Html((o.required === false ? '' : ' required') + (o.note ? ` aria-describedby="${id}-n"` : ''));
    const input = o.rows ? h`<textarea id="${id}" name="${name}" rows="${o.rows}"${more}>${o.value}</textarea>`
      : o.options ? h`<select id="${id}" name="${name}"${more}>${o.options.map(([v, t]) => h`<option value="${v}"${new Html(v === o.value ? ' selected' : '')}>${t}</option>`)}</select>`
      : h`<input id="${id}" name="${name}" type="${o.type || 'text'}" value="${o.value}" autocomplete="${o.auto || 'off'}"${new Html((o.max ? ` maxlength="${Number(o.max)}"` : '') + (o.type === 'number' ? ` min="0" step="0.01"${o.top ? ` max="${Number(o.top)}"` : ''}` : ''))}${more}>`;
    return h`<div class="field"><label for="${id}">${label}${o.required === false && h` <span>(optional)</span>`}</label>${input}${note}</div>`;
  },
  form: (name, id, fields, submit, extra) => h`<form data-form="${name}" data-id="${id}" novalidate>${fields}<p class="error" role="alert" hidden></p><div class="actions"><button class="btn primary">${submit}</button>${extra}</div></form>`,
  table: (caption, heads, rows) => h`<div class="table"><table><caption class="sr">${caption}</caption><thead><tr>${heads.map(t => h`<th scope="col">${t}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map((c, i) => h`<td data-label="${heads[i]}">${c}</td>`)}</tr>`)}</tbody></table></div>`,
  meter: (p, label) => h`<span class="meter"><span class="bar" role="img" aria-label="${label}: ${p}%"><i style="width:${p}%"></i></span><b>${p}%</b></span>`,

  // Lessons are a real sequence, so they are drawn as numbered stops on one path
  path(lessons, studentId) {
    const next = lessons.find(l => !Store.isDone(studentId, l.lesson_id));
    return h`<ol class="path" aria-label="Lessons">${lessons.map((l, i) => { const done = Store.isDone(studentId, l.lesson_id); return h`<li class="${done ? 'done' : l === next ? 'next' : ''}"><a href="#/lesson/${l.lesson_id}"><i>${i + 1}</i><span>${l.title}<small>${done ? 'Completed' : l === next ? 'Next lesson' : 'Not started'}</small></span></a></li>`; })}</ol>`;
  },
  // A published grade looks like a teacher's red pen
  mark: (score, max, big) => h`<span class="mark ${big ? 'big' : ''}"><svg viewBox="0 0 120 78" preserveAspectRatio="none" aria-hidden="true"><path d="M95 14C76 3 32 3 14 22-3 42 13 70 55 73c36 2 61-15 60-38C114 16 84 5 47 9"/></svg><b>${score}</b><span>out of ${max}</span></span>`,

  dialog(title, body) { const d = document.getElementById('dialog'); d.innerHTML = String(h`<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" class="btn quiet" data-act="close">Close</button></div>${body}`); if (!d.open) d.showModal(); },
  close() { const d = document.getElementById('dialog'); if (d.open) d.close(); },
  toast(message) { const t = document.getElementById('toast'); t.textContent = message; t.classList.add('show'); clearTimeout(UI.timer); UI.timer = setTimeout(() => t.classList.remove('show'), 4000); },
  // Sample files (/files/...) do not exist in the prototype; real links open normally
  file: m => /^https?:\/\//i.test(m.file_url) ? h`<a href="${m.file_url}" target="_blank" rel="noopener noreferrer">${m.file_name}</a>` : h`<button type="button" class="as-link" data-act="sample-file" data-id="${m.material_id}">${m.file_name}</button>`,
  download(name, rows) {
    const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};
const Pages = {}, Actions = {}, Forms = {};
