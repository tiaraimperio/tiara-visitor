'use strict';
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get(k) { try { return localStorage.getItem('tv_' + k) } catch { return null } }, set(k, v) { try { v == null ? localStorage.removeItem('tv_' + k) : localStorage.setItem('tv_' + k, v) } catch { } } };
let L = store.get('lang') || 'en', view = '', mode = 'car', G = null, O = null, lastG = 0, wait = null, tab = 'over', W = null, timer = 0, failed = false;
const t = (e, b) => L == 'bm' ? b : e;
const SITE = location.origin + location.pathname.replace(/index\.html$/, '');
const TYPES = [['Visitor / family', 'Pelawat / keluarga'], ['Delivery', 'Penghantaran'], ['E-hailing', 'E-hailing'], ['Home services', 'Servis rumah'], ['Contractor', 'Kontraktor'], ['Mover', 'Pemindah'], ['Others', 'Lain-lain'], ['Short-stay guest', 'Tetamu short-stay']];
const BAYS = [['Visitor parking', 'Parkir pelawat'], ['Motorcycle parking', 'Parkir motosikal'], ['Drop-off only', 'Turun / hantar sahaja'], ['Loading area', 'Kawasan memunggah']];
const say = (P, v) => { const p = P.find(x => x[0] == v); return p ? t(...p) : v };

// ---- dates are Malaysia time on every device
const my = x => new Date(+x + 288e5), p2 = n => String(n).padStart(2, '0');
const day = x => my(x).toISOString().slice(0, 10), dm = s => s.split('-').reverse().join('/'), dt = x => dm(day(x)), tm = x => my(x).toISOString().slice(11, 16);
const today = () => day(Date.now()), plus = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), dow = s => new Date(s + 'T00:00:00Z').getUTCDay();
const minute = () => my(Date.now()).getUTCHours() * 60 + my(Date.now()).getUTCMinutes();
const shift = () => { const h = my(Date.now()).getUTCHours(); return h >= 7 && h < 19 ? today() + 'M' : (h < 7 ? plus(today(), -1) : today()) + 'N' };

// ---- tidy what people type
const flat = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const plate = s => flat(s).replace(/^([A-Z]+)(\d+)/, '$1 $2');
const ic = s => { const d = flat(s); return /^\d{12}$/.test(d) ? d.slice(0, 6) + '-' + d.slice(6, 8) + '-' + d.slice(8) : d };
const okIc = s => /^\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])-\d\d-\d{4}$/.test(s) || /^(?=.*\d)(?=.*[A-Z])[A-Z0-9]{6,15}$/.test(s);
const unit = s => { s = String(s || '').trim(); const u = s.toUpperCase(), z = x => x.replace(/^\d(?!\d)/, d => '0' + d), m = u.match(/^([A-C])[\s-]*(\d{1,2}[A-Z]?)[\s-]+(\d{1,2}[A-Z]?)$/) || u.match(/^([A-C])(\d{2}[A-Z]?)(\d{2}[A-Z]?)$/); return m ? m[1] + '-' + z(m[2]) + '-' + z(m[3]) : s };
const isUnit = u => /^[A-C]-\w{2,3}-\w{2,3}$/.test(u), okUnit = u => isUnit(u) || [...$('places').options].some(o => o.value == u);

// ---- talking to Google
const PK = { V: ['Visitor (purple)', 'Visitor (ungu)', 'Visitor', 'Pelawat'], C: ['Contractor (yellow)', 'Contractor (kuning)', 'Contractor', 'Kontraktor'], S: ['Short Stay (green)', 'Short Stay (hijau)', 'Short stay', 'Short-stay'] }, pkind = y => /Contractor|Mover|Home services/.test(y) ? 'C' : y == 'Short-stay guest' ? 'S' : 'V', isPass = s => /^TI[A-Z0-9]{8}$/.test(s);
const MSG = {
  bad: ['Something is missing. Check the form.', 'Ada maklumat yang kurang. Semak borang.'], name: ['Enter the name.', 'Isi nama.'], ic: ['Check the IC: 12 digits, or a passport number.', 'Semak IC: 12 digit, atau no. pasport.'],
  unit: ['This unit is not in the building list. Check the number, like A-08-07.', 'Unit ini tiada dalam senarai bangunan. Semak nombor, cth. A-08-07.'], mail: ['Check the email address.', 'Semak alamat email.'], host: ["Enter the host's contact number.", 'Isi telefon host.'],
  dates: ['Check the dates. Check-out must be after check-in, up to 90 days.', 'Semak tarikh. Tarikh keluar mesti selepas tarikh masuk, sehingga 90 hari.'], unlisted: ['This unit is not registered for short stays. Ask your host to contact the management office.', 'Unit ini tidak berdaftar untuk short-stay. Minta host hubungi pejabat pengurusan.'],
  full: ['This unit is full for these dates.', 'Unit ini sudah penuh pada tarikh ini.'], mails: ['The pass was already sent several times. Show your IC to the guard.', 'Pas sudah dihantar beberapa kali. Tunjuk IC kepada guard.'],
  gone: ['This was already changed. The list has been updated.', 'Rekod ini sudah berubah. Senarai telah dikemas kini.'], pin: ['Wrong code. Try again.', 'Kod salah. Cuba lagi.'], locked: ['Too many wrong codes. Wait 15 minutes.', 'Terlalu banyak kod salah. Tunggu 15 minit.'],
  auth: ['This device is not connected any more.', 'Peranti ini tidak lagi disambung.'], busy: ['The system is busy. Try again in a moment.', 'Sistem sibuk. Cuba sebentar lagi.'], file: ['This file could not be used. Try a JPG, PNG or PDF.', 'Fail ini tidak dapat digunakan. Cuba JPG, PNG atau PDF.'],
  net: ['No connection. Check the internet and try again.', 'Tiada sambungan. Semak internet dan cuba lagi.'], server: ['The system had a problem. Try again.', 'Sistem ada masalah. Cuba lagi.'], off: ['The system is not connected yet.', 'Sistem belum disambung.'] };
const why = x => {
  if (x.code == 'pbad') return t('Pass not valid. It was not issued by the management.', 'Pas tidak sah. Bukan dikeluarkan oleh pengurusan.');
  if (x.code == 'ptype' && x.d) return t(`${x.d.no} is the wrong kind of pass. Use a ${PK[x.d.want][0]} pass.`, `${x.d.no} bukan jenis yang betul. Guna pas ${PK[x.d.want][1]}.`);
  if (x.code == 'pused' && x.d) return t(`${x.d.no} is still with ${x.d.name}, unit ${x.d.unit}. Use another pass.`, `${x.d.no} masih pada ${x.d.name}, unit ${x.d.unit}. Guna pas lain.`);
  const m = MSG[x.code] || MSG.server; return x.code == 'full' && x.d ? t(`This unit already has ${x.d.n} guests for these dates. The limit is ${x.d.max}.`, `Unit ini sudah ada ${x.d.n} tetamu pada tarikh ini. Had ialah ${x.d.max}.`) : t(...m) };
const fail = (code, d) => Object.assign(new Error(code), { code, d });
async function api(a, d = {}, role) {
  if (!window.API_URL) throw fail('off');
  const body = JSON.stringify({ ...d, a, t: role ? store.get(role) : undefined, rid: crypto.randomUUID() });
  for (let i = 0; ; i++) {
    let r;
    try {
      const c = new AbortController(), k = setTimeout(() => c.abort(), a == 'permitAdd' ? 90000 : 40000);
      try { r = await (await fetch(window.API_URL, { method: 'POST', body, redirect: 'follow', signal: c.signal })).json() } finally { clearTimeout(k) }
    } catch { if (i < 1) { await new Promise(y => setTimeout(y, 1200)); continue } throw fail('net') }
    if (r.ok) return r;
    if (r.e == 'busy' && i < 1) { await new Promise(y => setTimeout(y, 1500)); continue }
    if (r.e == 'auth' && role) { store.set(role, null); route() }
    throw fail(r.e, r.d);
  }
}
async function hold(btns, f) { btns = [btns].flat().filter(Boolean); const old = btns.map(b => b.textContent); btns.forEach(b => b.disabled = true); if (btns[0]) btns[0].textContent = t('Please wait…', 'Sila tunggu…'); try { return await f() } finally { btns.forEach((b, i) => { b.disabled = false; b.textContent = old[i] }) } }
function bad(el, box, m) { $(box).hidden = false; $(box).textContent = m; if (el) $(el).focus() }

const qr = s => { const q = qrcode(0, 'M'); q.addData(s); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) };
let onclose = null;
function dlg(html, btns, wide) { onclose?.(); onclose = null; $('dlg').className = wide ? 'wide' : ''; $('db').innerHTML = html; $('da').replaceChildren(...btns.map(([l, f, c]) => { const b = document.createElement('button'); b.className = 'b ' + (c || ''); b.textContent = l; b.onclick = async () => { if (!f) return $('dlg').close(); const e = $('db').querySelector('.dlgerr'); e?.remove(); try { if (await hold([b, ...[...$('da').children].filter(x => x != b)], f) !== false) $('dlg').close() } catch (x) { const p = document.createElement('p'); p.className = 'warn dlgerr'; p.setAttribute('role', 'alert'); p.textContent = why(x); $('db').append(p) } }; return b })); if (!$('dlg').open) $('dlg').showModal() }
$('dlg').addEventListener('close', () => { onclose?.(); onclose = null; if (view == 'guard' && G) needGuard() });
const rowsDl = f => '<dl>' + f.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('') + '</dl>';

// ---- language
function lang() {
  document.documentElement.lang = L == 'bm' ? 'ms' : 'en'; document.querySelectorAll('[data-bm]').forEach(e => { e.dataset.en ??= e.textContent; e.textContent = L == 'bm' ? e.dataset.bm : e.dataset.en });
  $('lang').textContent = t('BM', 'EN'); $('lang').setAttribute('aria-label', t('Tukar ke Bahasa Melayu', 'Switch to English'));
  for (const [i, P] of [['w-type', TYPES.slice(0, 7)], ['e-type', TYPES], ['e-bay', BAYS]]) { const v = $(i).value; $(i).innerHTML = P.map(x => `<option value="${x[0]}">${t(...x)}</option>`).join(''); if (v) $(i).value = v }
  $('g-s').options[0].text = t('Day shift', 'Shift siang'); $('g-s').options[1].text = t('Night shift', 'Shift malam'); $('e-night').options[0].text = t('No', 'Tidak'); $('e-night').options[1].text = t('Yes', 'Ya');
  const ph = { find: ['Plate, name, unit or code', 'Plat, nama, unit atau kod'], pq: ['Check a unit, e.g. A-08-07', 'Semak unit, cth. A-08-07'], 'o-q': ['Search', 'Cari'], 'o-hn': ['Host name', 'Nama host'], 'o-hm': ['Host email', 'Email host'], 'wl-k': ['Plate, unit or IC', 'Plat, unit atau IC'], 'wl-m': ['Instruction to guard', 'Arahan kepada guard'], 'g-n': ['Name', 'Nama'] }; for (const k in ph) $(k).placeholder = t(...ph[k]);
  const NAV = { over: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', permits: 'M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z', log: 'M3 4h3v3H3zM8 4h13v3H8zM3 10.5h3v3H3zM8 10.5h13v3H8zM3 17h3v3H3zM8 17h13v3H8z', stay: 'M2 5h3v8h17v7h-3v-3H5v3H2zM11 7h7a4 4 0 0 1 4 4v1H11zM7.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5', passes: 'M2 5h20v14H2zM4 7v10h8V7zM14 8v2h6V8zM14 12v2h6v-2zM6 9h4v4H6z', watch: 'M12 2l11 19H1zM11 9v6h2V9zM11 16.5v2h2v-2z', setup: 'M10 2h4l.6 3 2 .9 2.7-1.5 2.3 3-2 2.2v2.8l2 2.2-2.3 3-2.7-1.5-2 .9-.6 3h-4l-.6-3-2-.9-2.7 1.5-2.3-3 2-2.2V9.6l-2-2.2 2.3-3L7.4 5.900l2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7' };
  $('ot').innerHTML = [['over', 'Overview', 'Ringkasan'], ['permits', 'Permits', 'Permit'], ['log', 'Visitor log', 'Log'], ['stay', 'Short stay', 'Short-stay'], ['passes', 'Passes', 'Pas'], ['watch', 'Watch list', 'Perhatian'], ['setup', 'Set up', 'Tetapan']].map(x => `<button data-t="${x[0]}" aria-pressed="${x[0] == tab}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV[x[0]]}" fill="currentColor" fill-rule="evenodd"/></svg><span>${t(x[1], x[2])}</span></button>`).join('');
}
$('lang').onclick = () => { L = L == 'en' ? 'bm' : 'en'; store.set('lang', L); lang(); paint() };
function paint() { if (view == 'guard' && G) drawG(); if (view == 'office' && O) drawO(); if (view == 'walk-in') drawW(); if (view == 'signin') signin(); pbtn() }

// ---- which screen
function route() {
  const h = location.hash.slice(1); let v = ['walk-in', 'short-stay', 'guard', 'office', 'poster'].includes(h) ? h : h.startsWith('h-') ? 'host' : 'walk-in';
  if (v == 'guard' && !store.get('guard') && !store.get('office') || v == 'office' && !store.get('office')) { signin.role = v; v = 'signin' }
  view = v; for (const s of document.querySelectorAll('main>section')) s.hidden = s.id != 'v-' + v; $('bye').hidden = v != 'office'; document.body.classList.toggle('of', v == 'office' || v == 'guard'); bar(''); scrollTo(0, 0); clearTimeout(timer);
  if ($('dlg').open) $('dlg').close();
  if (v == 'signin') signin(); if (v == 'guard') { loadG(); setTimeout(() => { if (view == 'guard') ocrEngine().catch(() => { }) }, 4000) } if (v == 'office') { loadO(); loadW() } if (v == 'walk-in') { drawW(); poll() } if (v == 'host') host(h.slice(2)); if (v == 'poster') $('pqr').innerHTML = qr(SITE);
  if (v == 'short-stay') { $('h-from').min = plus(today(), -1); $('h-from').value ||= today(); $('h-to').min = plus(today(), 1) }
}
function bar(m, b, f) { $('bar').hidden = !m; $('bart').textContent = m; $('barb').hidden = !b; if (b) { $('barb').textContent = b; $('barb').onclick = f } }

// ---- sign in (office PIN, or one-time code for the guard tablet)
function signin() { const g = signin.role == 'guard'; $('lt').textContent = g ? t('Connect this device', 'Sambung peranti ini') : t('Office sign-in', 'Log masuk pejabat'); $('lh').textContent = g ? t('Ask the office for a connection code (Office, Set up). You only do this once on this device.', 'Minta kod sambungan daripada pejabat (Office, Tetapan). Buat sekali sahaja pada peranti ini.') : t('This device stays signed in until you sign out.', 'Peranti ini kekal login sehingga anda log keluar.'); $('ll').textContent = g ? t('8-digit code', 'Kod 8 digit') : t('Office PIN', 'PIN pejabat'); $('l-code').type = g ? 'text' : 'password' }
$('lf').onsubmit = async e => { e.preventDefault(); const r = signin.role, c = $('l-code').value.trim(); $('lerr').hidden = true; if (!c) return $('l-code').focus(); try { const x = await hold(e.submitter, () => api(r == 'guard' ? 'pair' : 'login', { code: c, pin: c })); store.set(r, x.token); if (r == 'guard') store.set('duty', null); $('l-code').value = ''; route() } catch (x) { bad('l-code', 'lerr', why(x)) } };
$('bye').onclick = () => { store.set('office', null); O = W = null; route() };

// ---- visitor on foot
const mine = () => { try { return JSON.parse(store.get('mine')) } catch { return null } };
$('wf').onsubmit = async e => {
  e.preventDefault(); $('werr').hidden = true; const d = { name: $('w-name').value.trim(), ic: ic($('w-ic').value), tel: $('w-tel').value.trim(), unit: unit($('w-unit').value), type: $('w-type').value };
  if (!d.name) return bad('w-name', 'werr', t('Enter your full name.', 'Isi nama penuh.')); if (!okIc(d.ic)) return bad('w-ic', 'werr', t(...MSG.ic)); if (!d.tel) return bad('w-tel', 'werr', t('Enter your contact number.', 'Isi no. telefon.')); if (!okUnit(d.unit)) return bad('w-unit', 'werr', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!$('w-ok').checked) return bad('w-ok', 'werr', t('Please tick the agreement.', 'Sila tanda persetujuan.'));
  try { const r = await hold(e.submitter, () => api('walk', d)); store.set('mine', JSON.stringify({ key: r.key, no: r.no, st: 'Waiting', at: Date.now() })); e.target.reset(); drawW(); poll() } catch (x) { bad({ unit: 'w-unit', ic: 'w-ic', name: 'w-name' }[x.code], 'werr', why(x)) }
};
function drawW() {
  let m = mine(); if (m && Date.now() - m.at > 432e5) { store.set('mine', null); m = null } $('wf').hidden = !!m; $('wd').hidden = !m; if (!m) return;
  const again = `<button class="b" id="again">${t('Register another visitor', 'Daftar pelawat lain')}</button>`;
  $('wd').innerHTML = (m.st == 'Waiting' ? `<h2>${t('Show this to the guard', 'Tunjuk kepada guard')}</h2><div class="big">Q${esc(m.no)}</div><p>${t('Have your IC ready. The guard will confirm with the unit. This page updates by itself.', 'Sediakan IC. Guard akan sahkan dengan unit. Skrin ini dikemas kini sendiri.')}</p>` : m.st == 'Inside' ? `<h2>${t('You may go in', 'Anda boleh masuk')}</h2><div class="pass"><div class="qr">${qr(m.code)}</div><div>${t('Visitor code', 'Kod pelawat')}<strong>${esc(m.code)}</strong></div></div><p>${t('Show this to the guard when you leave.', 'Tunjuk ini kepada guard bila keluar.')}</p>` : m.st == 'Refused' ? `<h2>${t('Entry was not approved', 'Kemasukan tidak diluluskan')}</h2><p>${t('Please speak to the guard.', 'Sila berjumpa guard.')}</p>` : m.st == 'Expired' ? `<h2>${t('This registration has expired', 'Pendaftaran ini sudah luput')}</h2><p>${t('Please register again at the guard house.', 'Sila daftar semula di pos guard.')}</p>` : `<h2>${t('Thank you for visiting', 'Terima kasih')}</h2>`) + again;
  $('again').onclick = () => { store.set('mine', null); drawW() };
}
async function poll() { clearTimeout(timer); const m = mine(); if (view != 'walk-in' || !m || !['Waiting', 'Inside'].includes(m.st)) return; if (!document.hidden) try { const r = await api('walkStatus', { key: m.key }); const now = mine(); if (now?.key == m.key && (r.st != m.st)) { store.set('mine', JSON.stringify({ ...m, st: r.st, code: r.code })); drawW() } } catch { } timer = setTimeout(poll, mine()?.st == 'Inside' ? 60000 : 8000) }

// ---- short-stay guest
$('sf').onsubmit = async e => {
  e.preventDefault(); $('herr').hidden = true; const v = i => $('h-' + i).value.trim(), d = { unit: unit(v('unit')), size: v('size'), name: v('name'), ic: ic(v('ic')), plate: v('plate'), mail: v('mail'), host: v('host'), from: v('from'), to: v('to') };
  if (!isUnit(d.unit)) return bad('h-unit', 'herr', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!d.name) return bad('h-name', 'herr', t('Enter your full name.', 'Isi nama penuh.')); if (!okIc(d.ic)) return bad('h-ic', 'herr', t(...MSG.ic)); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.mail)) return bad('h-mail', 'herr', t('Check the email address. The pass is sent there.', 'Semak alamat email. Pas dihantar ke situ.')); if (!d.host) return bad('h-host', 'herr', t(...MSG.host)); if (!d.from || !d.to || d.to <= d.from) return bad('h-to', 'herr', t('Check-out must be after check-in.', 'Tarikh keluar mesti selepas tarikh masuk.')); if (!$('h-ok').checked) return bad('h-ok', 'herr', t('Please tick the agreement.', 'Sila tanda persetujuan.'));
  try { sent(await hold(e.submitter, () => api('stay', d)), d) } catch (x) { bad({ unit: 'h-unit', full: 'h-unit', unlisted: 'h-unit', ic: 'h-ic', mail: 'h-mail', host: 'h-host', dates: 'h-to' }[x.code], 'herr', why(x)) }
};
function sent(r, d) {
  $('sf').hidden = true; const b = $('sd'); b.hidden = false; b.className = 'stackv';
  b.innerHTML = r.sent ? `<h2>${t('Check your email', 'Semak email anda')}</h2><p>${t('Your pass was sent to ', 'Pas anda dihantar ke ')}<b style="overflow-wrap:anywhere">${esc(r.mail)}</b>. ${t('If it is not there in a few minutes, look in the spam folder.', 'Kalau tiada dalam beberapa minit, semak folder spam.')}</p>` : r.code ? `<h2>${t('Keep this pass', 'Simpan pas ini')}</h2><p>${t('We could not send the email. Take a screenshot of this page and show it to the guard.', 'Email tidak dapat dihantar. Ambil screenshot skrin ini dan tunjuk kepada guard.')}</p><div class="pass"><div class="qr">${qr(r.code)}</div><div>${t('Pass code', 'Kod pas')}<strong>${esc(r.code)}</strong>${esc(d.unit)}<br>${t('until', 'hingga')} ${dm(d.to)}, 12:00</div></div>` : `<h2>${t('The email was not sent', 'Email tidak dihantar')}</h2><p>${t('Try again later, or show your IC to the guard.', 'Cuba sebentar lagi, atau tunjuk IC kepada guard.')}</p>`;
  if (r.key && !r.code) b.insertAdjacentHTML('beforeend', `<form id="fx" class="stackv" novalidate><label><b>${t('Wrong email? Type the correct one', 'Email salah? Taip yang betul')}</b><input id="fx-mail" type="email" maxlength="120"></label><p class="warn" id="fxe" role="alert" hidden></p><button class="b">${t('Send again', 'Hantar semula')}</button></form>`);
  b.insertAdjacentHTML('beforeend', `<button class="b p" id="more">${t('Register another adult', 'Daftar seorang dewasa lagi')}</button>`);
  if ($('fx')) $('fx').onsubmit = async e => { e.preventDefault(); try { sent(await hold(e.submitter, () => api('stayFix', { key: r.key, mail: $('fx-mail').value.trim() || d.mail })), d) } catch (x) { bad('fx-mail', 'fxe', why(x)) } };
  $('more').onclick = () => { b.hidden = true; $('sf').hidden = false; for (const i of ['name', 'ic', 'plate', 'mail']) $('h-' + i).value = ''; $('h-ok').checked = false; $('h-name').focus() }; scrollTo(0, 0);
}

// ---- host: "Not my guest"
async function host(key) {
  const b = $('hv'); b.innerHTML = `<p>${t('Loading…', 'Memuatkan…')}</p>`;
  try {
    const r = await api('host', { key }); const show = done => { b.innerHTML = done || r.st != 'Active' ? `<h2>${t('This pass is cancelled', 'Pas ini sudah dibatalkan')}</h2><p>${t('The guard will not let this guest in with it.', 'Guard tidak akan benarkan tetamu ini masuk dengannya.')}</p>` : `<h2>${t('Guest for unit ', 'Tetamu untuk unit ')}${esc(r.unit)}</h2><p><b>${esc(r.guest)}</b><br>${dm(r.from)} – ${dm(r.to)}</p><p class="warn" id="hve" role="alert" hidden></p><button class="b r" id="hc">${t('Not my guest, cancel the pass', 'Bukan tetamu saya, batalkan pas')}</button>`; if ($('hc')) $('hc').onclick = async e => { try { await hold(e.target, () => api('hostCancel', { key })); show(true) } catch (x) { bad(null, 'hve', why(x)) } } }; show();
  } catch (x) { b.innerHTML = `<p class="warn">${x.code == 'gone' ? t('This link is not valid.', 'Pautan ini tidak sah.') : esc(why(x))}</p>` }
}

// ---- guard post
const by = () => { try { return JSON.parse(store.get('duty')) || {} } catch { return {} } };
async function loadG(quiet) {
  clearTimeout(timer); if (view != 'guard') return;
  if (!document.hidden) try { G = await api('gstate', {}, store.get('guard') ? 'guard' : 'office'); lastG = Date.now(); failed = false; bar(''); if (view == 'guard') { drawG(); needGuard() } } catch (x) { if (view != 'guard') return; failed = true; bar(lastG ? t('Not updated since ', 'Tidak dikemas kini sejak ') + tm(lastG) + '. ' + why(x) : why(x), t('Try again', 'Cuba lagi'), () => loadG()) }
  if (view == 'guard') { clearTimeout(timer); timer = setTimeout(loadG, failed ? 8000 : 20000) }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (view == 'guard') loadG(); if (view == 'walk-in') poll(); if (view == 'office' && !$('dlg').open) { loadO(); loadW() } update() } });
const Gapi = (a, d) => api(a, { ...d, by: by().name }, store.get('guard') ? 'guard' : 'office');
async function act(a, d) { try { return await Gapi(a, d) } catch (x) { if (x.code == 'gone') loadG(); throw x } }
const hello = g => { const n = G.inside.length + G.stays.filter(s => s.inside).length; if (!n) return false; dlg(`<h2>${t('Hello ', 'Hai ')}${esc(g)}</h2><p>${t(`${n} visitors are still recorded as inside.`, `${n} pelawat masih direkod di dalam.`)} ${G.inside.filter(late).length ? t('Check the ones in red first.', 'Semak yang merah dahulu.') : ''}</p>`, [[t('OK', 'OK'), null, 'p']]); return true };
const duty = g => { store.set('duty', JSON.stringify({ name: g, shift: shift() })); drawG() };
function needGuard() { if ($('dlg').open) return; if (G.me) { const d = by(); if (d.name != G.me || d.shift != shift()) { duty(G.me); hello(G.me) } } else if (by().shift != shift()) swap(true) }
function swap(must, all) { const now = shift().endsWith('M') ? 'Day' : 'Night'; all ||= !G.guards.some(g => g.s == now); dlg(`<h2>${t('Who is on duty?', 'Siapa bertugas?')}</h2><p>${t('Tap your name. Every entry carries this name until the next shift.', 'Tekan nama anda. Setiap rekod guna nama ini sehingga shift seterusnya.')}</p>`, [...G.guards.filter(g => all || g.s == now).map(g => [g.n, () => { duty(g.n); if (must && hello(g.n)) return false }, g.n == by().name ? 'p' : '']), ...(all || G.guards.every(g => g.s == now) ? [] : [[t('Someone from the other shift', 'Guard dari shift lain'), () => { swap(must, true); return false }]]), ...(must ? [] : [[t('Cancel', 'Batal')]])]) }
$('swap').onclick = () => G && swap();
const span2 = ms => { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + t(' d ', ' hari ') + h % 24 + t(' h', ' jam') : h ? h + t(' h ', ' jam ') + m % 60 + ' min' : m + ' min' }, dur = r => span2((r.out || Date.now()) - r.at);
const late = r => !r.night && day(r.at) < today();
const over = s => today() > s.to || today() == s.to && minute() >= 720, soon = s => today() < s.from, dead = s => s.st != 'Active';
const sst = s => dead(s) ? t('Pass cancelled', 'Pas dibatalkan') : over(s) ? s.inside ? t('Not left, pass ended', 'Belum keluar, pas tamat') : t('Stay ended', 'Penginapan tamat') : !s.ok ? t('Waiting for ID check', 'Menunggu semakan IC') : s.inside ? t('Inside', 'Di dalam') : t('Out', 'Di luar');
const hit = (o, q) => { q = flat(q); return !q || [o.name, o.plate, o.unit, o.code, o.card, ...(o.cards || [])].some(x => flat(x).includes(q)) };
const covers = p => p.from <= today() && today() <= p.to && !(p.to > p.from && dow(today()) == 0), span = p => dm(p.from) + (p.to > p.from ? ' – ' + dm(p.to) : '');
const none = () => `<p class="mut">${t('No one matches.', 'Tiada padanan.')}</p>`;
const pline = (p, o) => `<div class="item gi"><span class="ic kd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z" fill="currentColor" fill-rule="evenodd"/></svg></span><div><b style="font-size:19px">${esc(p.unit)}</b> <span class="tag">${t('Has permit', 'Ada permit')}</span><br><span class="mut">${o || p.to > p.from ? t('For ', 'Untuk ') + span(p) + ' · ' : ''}${t('added ', 'dimasukkan ')}${day(p.at) == today() ? '' : dt(p.at) + ' '}${tm(p.at)}</span></div><button class="b ${o ? '' : 'p'}" data-p="${esc(p.id)}">${t('View permit', 'Lihat permit')}</button></div>`;
function drawG() {
  const n = my(Date.now()).getUTCHours(); $('who').textContent = t('On duty: ', 'Bertugas: ') + (by().name || '—') + ' · ' + (n >= 7 && n < 19 ? t('morning shift 7am–7pm', 'shift pagi 7am–7pm') : t('night shift 7pm–7am', 'shift malam 7pm–7am')); $('swap').hidden = !!G.me; clock(); $('fresh').textContent = t('Updated ', 'Dikemas kini ') + tm(lastG);
  const car = mode == 'car'; $('m-car').setAttribute('aria-pressed', car); $('m-walk').setAttribute('aria-pressed', !car); $('snap').className = car ? '' : 'one'; for (const i of ['cap-pl', 'l-plate', 'l-bay']) $(i).hidden = !car;
  $('wq').innerHTML = G.queue.length ? `<div class="cd"><h2 style="margin-bottom:10px">${t('Walk-ins waiting', 'Pelawat QR menunggu')}</h2>${G.queue.map(w => `<div class="item gi">${icon(kind(w))}<div><b>Q${esc(w.no)} · ${esc(w.unit)}</b><br>${esc(w.name)}</div><button class="b p" data-q="${esc(w.key)}">${t('Check ID', 'Semak IC')}</button></div>`).join('')}</div>` : `<div class="cd"><h2>${t('Walk-ins waiting', 'Pelawat QR menunggu')}</h2><p class="mut" style="margin-top:6px">${t('No one is waiting.', 'Tiada yang menunggu.')}</p></div>`;
  const f = $('find').value; $('cnt').textContent = G.inside.length + G.stays.filter(s => s.inside).length;
  $('inside').innerHTML = G.inside.filter(r => hit(r, f)).sort((a, b) => late(b) - late(a) || b.at - a.at).map(r => `<div class="item gi">${icon(kind(r))}<div>${r.plate ? `<span class="plate">${esc(r.plate)}</span> ` : ''}<b>${esc(r.unit)}</b><br>${esc(r.name)}<br><span class="${late(r) ? 'late' : 'mut'}">${late(r) ? t('Overstayed, in since ', 'Lebih masa, masuk ') + dt(r.at) + ' ' : t('in since ', 'masuk ')}${tm(r.at)} · <b data-since="${+r.at}">${dur(r)}</b> · ${esc(r.code)}</span>${r.card ? '<br><span class="tag">' + t('Pass ', 'Pas ') + esc(r.card) + '</span>' : ''}</div><button class="b" data-out="${esc(r.code)}">${t('Check out', 'Keluar')}</button></div>`).join('') || none();
  $('stg').innerHTML = G.stays.filter(s => (s.inside || !dead(s) && !over(s)) && hit(s, f)).sort((a, b) => (over(b) || dead(b)) - (over(a) || dead(a)) || b.inside - a.inside || a.from.localeCompare(b.from)).map(s => `<div class="item gi">${icon('s')}<div>${s.plate ? `<span class="plate">${esc(s.plate)}</span> ` : ''}<b>${esc(s.unit)}</b><br>${esc(s.name)}<br><span class="${over(s) || dead(s) ? 'late' : 'mut'}">${sst(s)} · ${soon(s) ? t('from ', 'mulai ') + dm(s.from) : t('until ', 'hingga ') + dm(s.to)} · ${esc(s.code)}</span>${s.cards?.length ? '<br><span class="tag">' + t('Pass ', 'Pas ') + esc(s.cards.join(', ')) + '</span>' : ''}</div><button class="b ${s.ok && !s.inside && !soon(s) ? 'p' : ''}" data-g="${esc(s.code)}">${soon(s) ? t('View', 'Lihat') : !s.ok ? t('Check ID', 'Semak IC') : s.inside ? t('Out', 'Keluar') : t('In', 'Masuk')}</button></div>`).join('') || none();
  const pn = G.permits.filter(covers).length, ins = G.inside.length + G.stays.filter(s => s.inside).length;
  $('gn').innerHTML = [['new', t('New entry', 'Kemasukan'), 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', 0], ['wait', t('Waiting', 'Menunggu'), 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M11 6v7l5 3 1-1.7-4-2.3V6z', G.queue.length], ['scan', t('Scan pass', 'Imbas pas'), 'M3 3h7v7H3zM5 5v3h3V5zM14 3h7v7h-7zM16 5v3h3V5zM3 14h7v7H3zM5 16v3h3v-3zM14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z', 0], ['in', t('Inside', 'Di dalam'), KIND[0][3], ins], ['permit', t('Permits', 'Permit'), 'M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z', pn], ['stay', t('Short stay', 'Short-stay'), 'M2 5h3v8h17v7h-3v-3H5v3H2zM11 7h7a4 4 0 0 1 4 4v1H11zM7.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5', 0]].map(x => `<button data-go="${x[0]}" class="${x[0] == 'scan' ? 'sc' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x[2]}" fill="currentColor" fill-rule="evenodd"/></svg><span>${x[1]}</span>${x[3] ? `<i>${x[3]}</i>` : ''}</button>`).join('');
  $('gst').innerHTML = `<b>${esc(by().name || '—')}</b>${n >= 7 && n < 19 ? t('Day shift', 'Shift siang') : t('Night shift', 'Shift malam')}`;
  drawP(); warnBox();
}
function clock() { const n = Date.now(); $('clock').textContent = my(n).toISOString().slice(11, 19); document.querySelectorAll('[data-since]').forEach(e => e.textContent = span2(n - e.dataset.since)) }
setInterval(() => { if (view == 'guard' && !document.hidden) clock() }, 1000);
function drawP() { const q = flat($('pq').value), m = G.permits.filter(p => covers(p) && (!q || flat(p.unit).includes(q))), l = q ? G.permits.filter(p => !covers(p) && flat(p.unit).includes(q)) : []; $('pt').innerHTML = m.map(p => pline(p)).join('') || (q ? `<p class="warn">${t('No permit today for this unit. Call the office: ', 'Tiada permit hari ini untuk unit ini. Hubungi pejabat: ')}${esc(G.phone)}${l.length ? '<br>' + t('Permit is for ', 'Permit untuk ') + l.map(span).join(', ') : ''}</p>` : `<p class="mut">${t('No moving permits today.', 'Tiada permit pindah hari ini.')}</p>`) }
const watch = (...x) => G.watch.filter(w => flat(w.k) && x.some(y => flat(y) == flat(w.k))).map(w => w.m);
function warnBox() { const pl = mode == 'car' ? $('e-plate').value : '', m = watch(pl, unit($('e-unit').value), $('e-ic').value).map(x => t('Watch list: ', 'Senarai perhatian: ') + x); if (flat(pl) && G.inside.some(r => flat(r.plate) == flat(pl))) m.push(t('This plate is already recorded as inside.', 'Plat ini masih direkod di dalam.')); $('alert').hidden = !m.length; $('alert').textContent = m.join(' ') }
$('find').oninput = () => G && drawG(); $('pq').oninput = () => G && drawP(); $('m-car').onclick = () => { mode = 'car'; G && drawG() }; $('m-walk').onclick = () => { mode = 'walk'; G && drawG() };
$('ef').oninput = () => G && warnBox(); $('e-plate').onblur = e => e.target.value = plate(e.target.value); $('e-ic').onblur = e => e.target.value = ic(e.target.value); $('e-unit').onblur = e => e.target.value = unit(e.target.value);

// photo to text
const b64 = b => new Promise((y, n) => { const r = new FileReader; r.onload = () => y(r.result.split(',')[1]); r.onerror = n; r.readAsDataURL(b) });
async function shrink(f, max, q) { const im = await createImageBitmap(f), s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return new Promise((y, n) => c.toBlob(b => b ? y(b) : n(), 'image/jpeg', q)) }
const seq = { id: 0, pl: 0 }, picPl = $('pic-pl').innerHTML;
async function scan(k, f) {
  if (!f) return; const my1 = ++seq[k], say1 = m => { if (my1 == seq[k]) $('s-' + k).textContent = m }; say1(t('Reading…', 'Membaca…'));
  try { const b = await shrink(f, 1600, .85); if (k == 'pl') { const i = new Image; i.alt = t('Plate photo', 'Gambar plat'); i.src = URL.createObjectURL(b); $('pic-pl').replaceChildren(i) } const r = await Gapi('ocr', { kind: k == 'pl' ? 'plate' : 'id', img: await b64(b) }); if (my1 != seq[k]) return; if (k == 'id') { if (r.name) $('e-name').value = r.name; if (r.ic) $('e-ic').value = r.ic } else if (r.plate) $('e-plate').value = r.plate; warnBox(); say1(k == 'id' ? r.name && r.ic ? t('Filled in. Check it.', 'Siap diisi. Sila semak.') : r.name || r.ic ? t('Only part was read. Complete it.', 'Sebahagian sahaja dibaca. Lengkapkan.') : t('Not clear. Retake or type it.', 'Tak jelas. Ambil semula atau taip.') : r.plate ? t('Filled in. Check it.', 'Siap diisi. Sila semak.') : t('Not clear. Retake or type it.', 'Tak jelas. Ambil semula atau taip.')) }
  catch { say1(t('Could not read. Type it.', 'Gagal dibaca. Sila taip.')) }
}
for (const k of ['id', 'pl']) $('f-' + k).onchange = e => { scan(k, e.target.files[0]); e.target.value = '' };
function clear() { $('ef').reset(); wait = null; $('err').hidden = true; for (const k of ['id', 'pl']) { seq[k]++; $('s-' + k).textContent = '' } $('pic-pl').innerHTML = picPl }
const form = () => ({ key: wait || undefined, name: $('e-name').value.trim(), ic: ic($('e-ic').value), plate: mode == 'car' ? $('e-plate').value : '', unit: unit($('e-unit').value), tel: $('e-tel').value.trim(), type: $('e-type').value, bay: mode == 'car' ? $('e-bay').value : '', night: !!$('e-night').value, rem: $('e-rem').value.trim() });
function take(w) { clear(); mode = 'walk'; wait = w.key; $('e-name').value = w.name; $('e-ic').value = w.ic; $('e-tel').value = w.tel; $('e-unit').value = w.unit; $('e-type').value = w.type; drawG(); $('s-id').textContent = t('From QR. Compare with the IC.', 'Dari QR. Banding dengan IC.'); $('gd').scrollIntoView() }
async function enter(d) { const r = await act('enter', d); if (r.v.st == 'Inside') G.inside.push(r.v); G.queue = G.queue.filter(q => q.key != d.key); clear(); drawG(); show(r.v, true) }
$('ef').onsubmit = async e => { e.preventDefault(); $('err').hidden = true; const d = form(); if (!d.name) return bad('e-name', 'err', t('Enter the visitor’s name.', 'Isi nama pelawat.')); if (!okIc(d.ic)) return bad('e-ic', 'err', t(...MSG.ic)); if (mode == 'car' && !flat(d.plate)) return bad('e-plate', 'err', t('Enter the vehicle number.', 'Isi no. plat.')); if (!okUnit(d.unit)) return bad('e-unit', 'err', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!$('e-ok').checked) return bad('e-ok', 'err', t('Confirm with the resident first.', 'Sahkan dengan penghuni dahulu.')); if (mode == 'car' && G.passes) return givePass(d); try { await hold([e.submitter, $('refuse')], () => enter(d)) } catch (x) { bad({ unit: 'e-unit', ic: 'e-ic', name: 'e-name' }[x.code], 'err', why(x)) } };
$('refuse').onclick = () => { const d = form(); if (!d.name && !flat(d.plate)) return bad('e-name', 'err', t('Enter a name or plate first.', 'Isi nama atau plat dahulu.')); dlg(`<h2>${t('Why is entry refused?', 'Kenapa ditolak?')}</h2><label><b>${t('Reason', 'Sebab')}</b><select id="why">${[['Resident not reachable', 'Penghuni tidak dapat dihubungi'], ['Resident did not agree', 'Penghuni tidak benarkan'], ['Would not show ID', 'Enggan tunjuk IC'], ['On watch list', 'Dalam senarai perhatian'], ['Other', 'Lain-lain']].map(x => `<option value="${x[0]}">${t(...x)}</option>`).join('')}</select></label>`, [[t('Refuse entry', 'Tolak kemasukan'), async () => { await enter({ ...d, refuse: true, rem: [$('why').value, d.rem].filter(Boolean).join('. ') }); return false }, 'r'], [t('Cancel', 'Batal')]]) };
// ---- physical pass: scanned before it is handed over
const passBanner = (c, h, p) => `<div class="pv ${c}"><b>${h}</b><span>${p}</span></div>`;
function givePass(d) {
  const k = pkind(d.type), finish = async pass => { try { await enter({ ...d, pass }); return true } catch (x) { if (['pbad', 'ptype', 'pused', 'net', 'busy', 'server'].includes(x.code)) throw x; $('dlg').close(); bad({ unit: 'e-unit', ic: 'e-ic', name: 'e-name' }[x.code], 'err', why(x)) } };
  passCam(t('Scan the pass to give', 'Imbas pas yang akan diberi'), `<p class="pk p${k}">${t('Use a ', 'Guna pas ')}<b>${t(...PK[k])}</b>${t(' pass', '')}</p>`, finish, [[t('Let in without a pass', 'Benarkan masuk tanpa pas'), async () => { d.rem = [d.rem, 'No pass given'].filter(Boolean).join('. '); await finish(''); return false }]]);
  Gapi('check', d).catch(x => { const f = { unit: 'e-unit', ic: 'e-ic', name: 'e-name' }[x.code]; if (f && $('pcam')) { $('dlg').close(); bad(f, 'err', why(x)) } });
}
// camera for the pass QR; on(code) throws to keep scanning
function passCam(title, note, on, more = []) {
  dlg(`<h2>${title}</h2>${note}<div class="live qrv"><video id="pcam" playsinline muted></video><i></i></div><p id="pst" class="lst" role="status">${t('Hold the pass QR in the frame.', 'Halakan QR pas dalam bingkai.')}</p>`, [...more, [t('Cancel', 'Batal')]], true);
  let busy = false; const stop = qrCam($('pcam'), async c => {
    if (busy) return; const st = $('pst'); st.className = 'lst'; if (!isPass(c)) { st.className = 'lst late'; st.textContent = t('This is not a Tiara Imperio pass.', 'Ini bukan pas Tiara Imperio.'); return }
    busy = true; navigator.vibrate?.(60); st.textContent = t('Checking the pass…', 'Menyemak pas…'); try { await on(c) } catch (x) { if ($('pst')) { $('pst').className = 'lst late'; $('pst').textContent = why(x) } } finally { busy = false }
  }, () => { $('pst').className = 'lst late'; $('pst').textContent = t('The camera is not available. Allow camera access for this site.', 'Kamera tidak tersedia. Benarkan akses kamera untuk laman ini.') }); onclose = stop;
}
function qrCam(v, hit, dead) {
  let live = true, stream = null; (async () => {
    try {
      if (!window.jsQR) await script('lib/jsQR.js'); const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } }); if (!live) return m.getTracks().forEach(x => x.stop()); stream = m; v.srcObject = m; await v.play();
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let last = '', when = 0;
      const look = () => { if (!live) return; if (v.videoWidth) { const s = Math.min(1, 800 / v.videoWidth); c.width = v.videoWidth * s; c.height = v.videoHeight * s; x.drawImage(v, 0, 0, c.width, c.height); const d = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data?.trim(); if (d && (d != last || Date.now() - when > 4000)) { last = d; when = Date.now(); hit(d) } } setTimeout(look, 120) }; look();
    } catch { if (live) dead() }
  })(); return () => { live = false; stream?.getTracks().forEach(x => x.stop()) };
}
// any pass, any time: whose is it, and is that person still inside?
async function passLook(c) {
  const p = await Gapi('pass', { pass: c }), back = async () => { await act('passBack', { no: p.no }); loadG() }, head = `<h2>${t('Pass ', 'Pas ')}${esc(p.no || '')}</h2>`;
  if (p.st == 'bad') return dlg(passBanner('no', t('Pass not valid', 'Pas tidak sah'), p.no ? t(`${p.no} was cancelled by the office.`, `${p.no} telah dibatalkan oleh pejabat.`) : t('Not issued by the management. Do not accept it.', 'Bukan dikeluarkan oleh pengurusan. Jangan terima.')), [[t('Close', 'Tutup'), null, 'p']]);
  if (p.st == 'free') return dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), t('It is not with any visitor now.', 'Tiada pada mana-mana pelawat sekarang.')), [[t('Close', 'Tutup'), null, 'p']]);
  const who = rowsDl([[t('Name', 'Nama'), p.name], ['Unit', p.unit], [t('Type', 'Jenis'), t(PK[p.type][2], PK[p.type][3])], [t('Vehicle', 'Kenderaan'), p.plate || '—'], [t('Given', 'Diberi'), dt(p.at) + ' ' + tm(p.at)], ...(p.v?.out ? [[t('Left', 'Keluar'), dt(p.v.out) + ' ' + tm(p.v.out)]] : [])]);
  if (p.st == 'ended') return dlg(head + passBanner('end', t('This pass has ended', 'Pas ini dah tamat'), t('The visitor has checked out. Take the pass back.', 'Pelawat sudah direkod keluar. Ambil semula pas ini.')) + who, [[t('Pass taken back', 'Pas sudah diambil'), async () => { await back() }, 'p'], [t('Close', 'Tutup')]]);
  if (p.v) { const r = G.inside.find(x => x.code == p.v.code) || p.v; return dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), t('The visitor is still inside.', 'Pelawat masih di dalam.')) + who, [[t('Check out', 'Rekod keluar'), () => { setTimeout(() => leave(r)); return false }, 'p'], [t('Close', 'Tutup')]]) }
  const s = G.stays.find(x => x.code == p.s); dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), s?.inside ? t('Short-stay guest, inside now.', 'Tetamu short-stay, di dalam sekarang.') : t('Short-stay guest, out at the moment.', 'Tetamu short-stay, sedang keluar.')) + (s ? who.replace('</dl>', `<dt>${t('Leaves on', 'Tarikh keluar')}</dt><dd>${dm(s.to)}</dd></dl>`) : who), [...(s ? [[t('Open guest', 'Buka tetamu'), () => { setTimeout(() => stay(s)); return false }, 'p']] : []), [t('Pass taken back', 'Pas sudah diambil'), async () => { await back() }], [t('Close', 'Tutup')]]);
}
const stat = r => ({ Inside: t('Inside', 'Di dalam'), Left: t('Left', 'Keluar'), Refused: t('Refused', 'Ditolak') })[r.st] || (r.st.startsWith('Left,') ? t('Left, time not recorded', 'Keluar, masa tidak direkod') : r.st);
function show(r, isNew) { dlg((r.st == 'Refused' ? `<h2>${t('Entry refused', 'Kemasukan ditolak')}</h2>` : `<h2>${isNew ? t('Let in', 'Dibenarkan masuk') : t('Visitor record', 'Rekod pelawat')}</h2>${r.card && isNew ? passBanner('ok', t('Pass ', 'Pas ') + esc(r.card), t('Genuine pass. Give it to the visitor for the dashboard.', 'Pas sah. Beri kepada pelawat untuk dashboard.')) : ''}<div class="pass"><div class="qr">${qr(r.code)}</div><div>${t('Visitor code', 'Kod pelawat')}<strong>${esc(r.code)}</strong>${r.night ? t('Overnight allowed', 'Dibenarkan bermalam') : t('Valid until ', 'Sah hingga ') + dt(r.at) + ' 23:59'}</div></div>`) + rowsDl([['Unit', r.unit || '—'], [t('Visitor', 'Pelawat'), r.name], [t('NRIC / passport', 'IC / pasport'), r.ic || '—'], [t('Contact', 'Telefon'), r.tel || '—'], [t('Type', 'Jenis'), say(TYPES, r.type)], [t('Vehicle', 'Kenderaan'), r.plate || t('On foot', 'Jalan kaki')], ...(r.bay ? [[t('Parking bay', 'Petak parkir'), say(BAYS, r.bay)]] : []), [t('Overnight', 'Bermalam'), r.night ? t('Yes', 'Ya') : t('No', 'Tidak')], ...(r.card ? [[t('Pass no.', 'No. pas'), r.card]] : []), [t('Source', 'Sumber'), r.src], [t('Remark', 'Catatan'), r.rem || '—'], [t('In', 'Masuk'), dt(r.at) + ' ' + tm(r.at) + ', ' + r.by], ...(r.st == 'Inside' ? [] : [['Status', stat(r)]]), ...(r.out ? [[t('Out', 'Keluar'), dt(r.out) + ' ' + tm(r.out) + ', ' + r.close], [t('Time inside', 'Tempoh di dalam'), dur(r)]] : [])]), [[t('Done', 'Selesai'), null, 'p']]) }
function leave(r) { const go = (u, kept) => async () => { await act('out', { code: r.code, unknown: u, kept }); G.inside = G.inside.filter(x => x != r); drawG() }; dlg(`<h2>${t('Check out?', 'Rekod keluar?')}</h2><p>${r.plate ? `<span class="plate">${esc(r.plate)}</span> ` : ''}<b>${esc(r.name)}</b><br>${esc(r.unit)} · ${t('in since ', 'masuk ')}${dt(r.at)} ${tm(r.at)}<br>${t('Time inside: ', 'Tempoh di dalam: ')}<b data-since="${+r.at}">${dur(r)}</b></p>${r.card ? `<p class="pk p${r.card[0]}" style="margin-top:12px">${t('Take back pass ', 'Ambil semula pas ')}<b>${esc(r.card)}</b></p>` : ''}`, [[r.card ? t('Leaving, pass returned', 'Keluar, pas dipulangkan') : t('Leaving now', 'Keluar sekarang'), go(false), 'p'], ...(r.card ? [[t('Leaving, pass not returned', 'Keluar, pas tidak dipulangkan'), go(false, true), 'r']] : []), [t('Already left, time not known', 'Sudah keluar, masa tidak tahu'), go(true, !!r.card)], [t('Cancel', 'Batal')]]) }
function stay(s) {
  const w = watch(s.plate, s.unit, s.ic).map(x => t('Watch list: ', 'Senarai perhatian: ') + x), go = dir => async () => { await act('move', { code: s.code, dir }); s.inside = dir == 'in'; s.ok = true; s.last = Date.now(); s.lastBy = by().name; if (dir == 'in') s.ic = '•••• ' + s.ic.slice(-4); drawG() }, no = dead(s) || over(s) || soon(s);
  if (dead(s)) w.push(t('This pass was cancelled. Do not let the guest in. Call the office.', 'Pas ini dibatalkan. Jangan benarkan masuk. Hubungi pejabat.')); else if (over(s)) w.push(t('This pass has ended. Call the host.', 'Pas ini sudah tamat. Hubungi host.')); else if (soon(s)) w.push(t('This stay has not started yet.', 'Penginapan ini belum bermula.')); else if (!s.ok) w.push(t('First arrival: compare the name and number with the IC or passport.', 'Kali pertama: banding nama dan nombor dengan IC atau pasport.'));
  dlg(`<h2>${t('Short-stay pass', 'Pas short-stay')} ${esc(s.code)}</h2>${w.length ? `<p class="warn">${esc(w.join(' '))}</p>` : `<p class="good">${t('Pass is valid', 'Pas ini sah')}</p>`}` + rowsDl([['Unit', s.unit], ...(s.cards?.length ? [[t('Car passes', 'Pas kereta'), s.cards.join(', ')]] : []), [t('Guest', 'Tetamu'), s.name], [t('NRIC / passport', 'IC / pasport'), s.ic], [t('Vehicle', 'Kenderaan'), s.plate || t('On foot', 'Jalan kaki')], [t('Stay', 'Tempoh'), dm(s.from) + ' – ' + dm(s.to)], [t('Host', 'Host'), s.host], ['Status', sst(s)], ...(s.last ? [[t('Last movement', 'Pergerakan akhir'), dt(s.last) + ' ' + tm(s.last) + ', ' + s.lastBy]] : [])]), s.inside ? [[t('Record out', 'Rekod keluar'), go('out'), 'p'], ...(G.passes && !no ? [[t('Give a car pass', 'Beri pas kereta'), () => { setTimeout(() => stayPass(s)); return false }]] : []), [t('Cancel', 'Batal')]] : no ? [[t('Close', 'Tutup'), null, 'p']] : [[s.ok ? t('Record in', 'Rekod masuk') : t('ID matches, let in', 'IC sepadan, benarkan masuk'), go('in'), 'p'], [t('Cancel', 'Batal')]]);
}
function stayPass(s) { passCam(t('Scan the pass to give', 'Imbas pas yang akan diberi'), `<p class="pk pS">${t('Use a ', 'Guna pas ')}<b>${t(...PK.S)}</b>${t(' pass. One for each car.', '. Satu untuk setiap kereta.')}</p><label><b>${t('Vehicle no.', 'No. plat')}</b><input id="sp-pl" maxlength="14" autocomplete="off" style="text-transform:uppercase" value="${esc(s.cards?.length ? '' : s.plate)}"></label>`, async c => { const r = await act('passStay', { code: s.code, pass: c, plate: $('sp-pl').value }); (s.cards ||= []).push(r.no); drawG(); dlg(passBanner('ok', t('Pass ', 'Pas ') + esc(r.no), t('Genuine pass. Give it to the guest for the dashboard.', 'Pas sah. Beri kepada tetamu untuk dashboard.')) + rowsDl([['Unit', s.unit], [t('Guest', 'Tetamu'), s.name], [t('Car passes', 'Pas kereta'), s.cards.join(', ')]]), [[t('Done', 'Selesai'), null, 'p']]) }) }
async function permit(p, office) {
  const role = office ? 'office' : store.get('guard') ? 'guard' : 'office', w = office ? [] : watch(p.unit);
  dlg(`<h2>${esc(p.unit)}</h2>${w.length ? `<p class="warn">${t('Watch list: ', 'Senarai perhatian: ')}${esc(w.join(' '))}</p>` : ''}<p class="good" style="margin-bottom:14px">${t('Has a permit for ', 'Ada permit untuk ')}${span(p)}</p><div id="pgs"><p class="mut">${t('Opening the permit…', 'Membuka permit…')}</p></div>`, [[t('Close', 'Tutup'), null, 'p'], ...(office ? [[t('Remove', 'Buang'), async () => { await api('permitDel', { id: p.id }, 'office'); O.permits = O.permits.filter(x => x != p); drawO() }, 'r']] : [])], true);
  const box = $('pgs'); try { const r = await api('permitFile', { id: p.id }, role); box.innerHTML = r.pages.map((x, i) => `<img class="pg" alt="${t('Permit page ', 'Muka surat permit ')}${i + 1}" src="data:image/jpeg;base64,${esc(x)}">`).join('') || `<p class="mut">${t('The file is no longer available.', 'Fail tidak lagi tersedia.')}</p>` } catch (x) { box.innerHTML = `<p class="warn">${esc(why(x))}</p>` }
}

// ---- live reading: the camera stays open and the text is read on this device, with Google as a second reader.
// Nothing is saved: frames live in memory only.
let ocrP = null;
const ocrEngine = () => ocrP ||= (async () => {
  if (!window.Tesseract) await script('lib/tess/tesseract.min.js'); const b = SITE + 'lib/tess/';
  const w = await Tesseract.createWorker('eng', 1, { workerPath: b + 'worker.min.js', corePath: b.slice(0, -1), langPath: b.slice(0, -1), workerBlobURL: false, cacheMethod: 'write' });
  return w;
})().catch(e => { ocrP = null; throw e });
const okDate = s => /^\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/.test(s);
function readIc(s) { for (const m of s.replace(/[OoQ]/g, '0').replace(/[Il|]/g, '1').matchAll(/(?<!\d)(\d{6})[\s.\-–—]{0,3}(\d{2})[\s.\-–—]{0,3}(\d{4})(?!\d)/g)) if (okDate(m[1])) return m[1] + '-' + m[2] + '-' + m[3]; return '' }
function readPlate(s) {
  const all = [], up = ' ' + s.toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ', num = x => x.replace(/[OQD]/g, '0').replace(/I/g, '1').replace(/Z/g, '2').replace(/S/g, '5').replace(/B/g, '8');
  for (const m of up.matchAll(/(?= ([A-Z]{1,3}) ?([0-9][0-9OQDIZSB]{0,3}) ?([A-Z]?) )/g)) { const n = num(m[2]); if ((m[1] + n + m[3]).length >= 4 && n.length >= 2) all.push(m[1] + ' ' + n + m[3]) }
  if (!all.length) for (const m of up.matchAll(/ ([0158]?[A-Z]{2}|[A-Z][0158][A-Z]) ?(\d{2,4}) ?([A-Z]?) /g)) all.push(m[1].replace(/8/g, 'B').replace(/0/g, 'O').replace(/1/g, 'I').replace(/5/g, 'S') + ' ' + m[2] + m[3]);
  return all.sort((a, b) => b.length - a.length)[0] || '';
}
async function readLive(k) {
  if (!G) return; const id = k == 'id', my1 = ++seq[k];
  dlg(`<h2>${id ? t('Scan licence or IC', 'Imbas lesen atau IC') : t('Scan number plate', 'Imbas no. plat')}</h2><div class="live ${k}"><video id="lcam" playsinline muted></video><i id="lbox"></i><button id="ltor" type="button" hidden>${t('Light', 'Lampu')}</button></div><p id="lst" role="status" class="lst">${t('Opening the camera…', 'Membuka kamera…')}</p>`, [[t('Type it instead', 'Taip sahaja')]], true);
  let on = true, stream = null; onclose = () => { on = false; stream?.getTracks().forEach(x => x.stop()) };
  const say2 = m => { if (on) $('lst').textContent = m }, v = $('lcam');
  try { const m = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (!on) return m.getTracks().forEach(x => x.stop()); stream = m; v.srcObject = m; await v.play() }
  catch { if (!on) return; say2(t('The camera is not available. Allow camera access for this site, or use a photo.', 'Kamera tidak tersedia. Benarkan akses kamera untuk laman ini, atau guna gambar.')); const b = document.createElement('button'); b.className = 'b'; b.textContent = t('Use a photo', 'Guna gambar'); b.onclick = () => { $('dlg').close(); $('f-' + k).click() }; $('da').prepend(b); return }
  const tr = stream.getVideoTracks()[0], cap = tr.getCapabilities?.() || {}; if (cap.focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { });
  if (cap.torch) { let lit = false; $('ltor').hidden = false; $('ltor').onclick = () => { lit = !lit; tr.applyConstraints({ advanced: [{ torch: lit }] }).catch(() => { }) } }
  const guide = id ? t('Fill the frame with the card and hold still.', 'Penuhkan bingkai dengan kad dan jangan gerak.') : t('Fit the plate inside the frame.', 'Pastikan plat dalam bingkai.'); say2(guide);
  // the part of the picture inside the frame; pad adds a margin round it
  const cut = (max, pad) => { const r = v.getBoundingClientRect(), f = $('lbox').getBoundingClientRect(), W = v.videoWidth, H = v.videoHeight, s = Math.max(r.width / W, r.height / H), ox = (W * s - r.width) / 2, oy = (H * s - r.height) / 2; let x = (f.left - r.left - f.width * pad + ox) / s, y = (f.top - r.top - f.height * pad + oy) / s, w = f.width * (1 + 2 * pad) / s, h = f.height * (1 + 2 * pad) / s; x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, W - x); h = Math.min(h, H - y); const z = Math.min(max / w, 2), c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z); const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(v, x, y, w, h, 0, 0, c.width, c.height); return c };
  // grey, stretched, and turned over on every second try, as plates are white on black
  const prep = (c, flip) => { const q = c.getContext('2d'), d = q.getImageData(0, 0, c.width, c.height), a = d.data, H = new Uint32Array(256); let e = 0, last = 0; for (let i = 0; i < a.length; i += 4) { const g = (a[i] * 77 + a[i + 1] * 150 + a[i + 2] * 29) >> 8; H[g]++; a[i] = g; if (i % (c.width * 4)) e += Math.abs(g - last); last = g } const n = a.length / 4; let lo = 0, hi = 255, k2 = 0; while ((k2 += H[lo]) < n * .02) lo++; k2 = 0; while ((k2 += H[hi]) < n * .02) hi--; const m = 255 / Math.max(30, hi - lo); for (let i = 0; i < a.length; i += 4) { let g = Math.max(0, Math.min(255, (a[i] - lo) * m)); if (flip) g = 255 - g; a[i] = a[i + 1] = a[i + 2] = g } q.putImageData(d, 0, 0); return e / n };
  const votes = {}, vote = (x, n) => { if (x) votes[x] = (votes[x] || 0) + n }, best = () => { const e = Object.entries(votes).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length); return e[0] && (!e[1] || e[0][1] > e[1][1] || e[0][0].includes(e[1][0])) ? { x: e[0][0], n: e[0][1] } : { x: '', n: 0 } };
  let asks = 0, busy = false, sharp = null, t0 = Date.now(), lastAsk = Date.now() + (id ? -1200 : 0), nm = '', w = null;
  const done = r => { if (!on || my1 != seq[k]) return; navigator.vibrate?.(120); $('dlg').close(); if (id) { if (r.name) $('e-name').value = r.name; if (r.ic) $('e-ic').value = r.ic } else $('e-plate').value = plate(r.plate); warnBox(); $('s-' + k).textContent = !id ? t('Read. Check it.', 'Sudah dibaca. Sila semak.') : r.name && r.ic ? t('Read. Compare with the card.', 'Sudah dibaca. Banding dengan kad.') : t('Only part was read. Complete it.', 'Sebahagian sahaja dibaca. Lengkapkan.') };
  const ask = async () => {
    busy = true; asks++; lastAsk = Date.now(); const c = sharp?.c || cut(1500, .06); sharp = null;
    try {
      const r = await Gapi('ocr', { kind: id ? 'id' : 'plate', img: await b64(await new Promise(y => c.toBlob(y, 'image/jpeg', .85))) }); if (!on) return;
      if (!id) { vote(plate(r.plate || ''), 2); return } if (r.name) nm = r.name; if (r.ic) vote(r.ic, 2);
      const b = best(); if (r.ic && r.name) return done(r); if (nm && b.n >= 2) return done({ name: nm, ic: b.x }); if (b.n >= 4 && asks >= 2) return done({ name: nm, ic: b.x });
    } catch (x) { if (x.code == 'auth') return; await new Promise(y => setTimeout(y, 1500)) } finally { busy = false; lastAsk = Date.now() }
  };
  ocrEngine().then(e => w = e).catch(() => { });
  for (let i = 0; on; i++) {
    if (!v.videoWidth || document.hidden) { await new Promise(y => setTimeout(y, 150)); continue }
    let c = cut(id ? 1000 : 640, id ? 0 : .02); const deg = [0, 0, 0, 0, 6, 6, -6, -6][i % 8]; if (!id && deg) { const c2 = document.createElement('canvas'), q = c2.getContext('2d', { willReadFrequently: true }); c2.width = c.width; c2.height = c.height; q.fillStyle = '#777'; q.fillRect(0, 0, c.width, c.height); q.translate(c.width / 2, c.height / 2); q.rotate(deg * Math.PI / 180); q.drawImage(c, -c.width / 2, -c.height / 2); c = c2 } const e = prep(c, !id && i % 2 == 0); if (!sharp || e > sharp.e || Date.now() - sharp.t > 2500) sharp = { e, t: Date.now(), c: cut(1500, .06) };
    if (w) try { if (w.kind != k) { await w.setParameters({ tessedit_pageseg_mode: id ? '6' : '11', tessedit_char_whitelist: id ? '' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' }); w.kind = k } const { data } = await w.recognize(c); if (!on) return; const txt = id ? data.text : data.words.filter(x => x.bbox.x0 > 4 && x.bbox.x1 < c.width - 4).map(x => x.text).join(' '); vote(id ? readIc(txt) : readPlate(txt), 1) } catch { await new Promise(y => setTimeout(y, 300)) } else await new Promise(y => setTimeout(y, 200));
    const b = best(); if (b.x) say2((id ? t('IC found: ', 'IC dijumpai: ') : t('Plate found: ', 'Plat dijumpai: ')) + b.x + (id ? t('. Reading the name…', '. Membaca nama…') : ''));
    if (!id && b.n >= 5) return done({ plate: b.x });
    const gap = id ? b.n >= 2 && !asks ? 0 : 2000 : 2500; if (!busy && asks < 6 && Date.now() - lastAsk > gap) ask();
    if (id && b.n >= 6 && !busy && asks >= 3) return done({ name: nm, ic: b.x });
    if (!b.x && Date.now() - t0 > 14000) say2(id ? t('Not clear yet. Avoid glare and move closer, or type it.', 'Belum jelas. Elak silau dan rapatkan, atau taip.') : t('Not clear yet. Move closer, or type it.', 'Belum jelas. Rapatkan lagi, atau taip.'));
    await new Promise(y => setTimeout(y, 60));
  }
}

// live QR scan
const script = src => new Promise((y, n) => { const e = document.createElement('script'); e.src = src; e.onload = y; e.onerror = () => n(fail('net')); document.head.append(e) });
$('scan').onclick = () => {
  if (!G) return; dlg(`<h2>${t('Scan a QR pass', 'Imbas pas QR')}</h2><video id="cam" playsinline muted></video><p id="cams" class="mut" role="status" style="margin:10px 0">${t('Hold the QR in front of the camera.', 'Halakan QR ke kamera.')}</p><label><b>${t('Or type the 6-digit code', 'Atau taip kod 6 digit')}</b><input id="camc" inputmode="numeric" maxlength="6" autocomplete="off"></label>`, [[t('Close', 'Tutup')]]);
  let on = true;
  const found = c => { if (!on) return; const s = G.stays.find(x => x.code == c), v = G.inside.find(x => x.code == c); if (s) stay(s); else if (v) leave(v); else { $('cams').className = 'warn'; $('cams').textContent = c ? c + ': ' + t('no active pass with this code.', 'tiada pas aktif dengan kod ini.') : t('This is not a Tiara Imperio pass.', 'Ini bukan pas Tiara Imperio.') } };
  $('camc').oninput = e => { const c = e.target.value.replace(/\D/g, ''); if (c.length == 6) found(c) };
  let busy = false; const stop = qrCam($('cam'), async c => { if (!on || busy) return; if (/^\d{6}$/.test(c)) return found(c); if (!isPass(c)) return found(''); busy = true; $('cams').className = 'mut'; $('cams').textContent = t('Checking the pass…', 'Menyemak pas…'); try { await passLook(c) } catch (x) { if (on) { $('cams').className = 'warn'; $('cams').textContent = why(x) } } busy = false }, () => { if (on) { $('cam').hidden = true; $('cams').textContent = t('The camera is not available. Type the code.', 'Kamera tidak tersedia. Taip kod.'); $('camc').focus() } });
  onclose = () => { on = false; stop() };
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.out) leave(G.inside.find(x => x.code == d.out)); if (d.g) stay(G.stays.find(x => x.code == d.g));
  if (d.p) { const of = view == 'office'; permit((of ? O : G).permits.find(x => x.id == d.p), of) }
  if (d.q) take(G.queue.find(x => x.key == d.q));
  if (d.live) readLive(d.live);
  if (d.po) { const p = O.passes.find(x => x.no == d.po), on = p.st == 'Cancelled'; dlg(`<h2>${on ? t('Use this pass again?', 'Guna semula pas ini?') : t('Cancel this pass?', 'Batalkan pas ini?')}</h2><p><b>${esc(p.no)}</b></p><p>${on ? t('Guards can give it to visitors again.', 'Guard boleh beri kepada pelawat semula.') : t('For a lost pass. If anyone uses it, the guard sees “Pass not valid”.', 'Untuk pas yang hilang. Kalau ada yang guna, guard nampak “Pas tidak sah”.')}</p>`, [[on ? t('Use again', 'Guna semula') : t('Cancel pass', 'Batalkan pas'), async () => { await api('passOff', { no: p.no, on }, 'office'); await loadO() }, on ? 'p' : 'r'], [t('Close', 'Tutup')]]) }
  if (d.go) { if (d.go == 'scan') $('scan').click(); else (d.go == 'wait' ? $('wq') : $('s-' + d.go)).scrollIntoView({ block: 'start' }) }
  if (d.pg) pairFor(b, d.pg);
  if (d.t) { tab = d.t; lang(); drawO(); loadO(); loadW() } if (d.day) { $('o-from').value = $('o-to').value = d.day; tab = 'log'; lang(); drawO(); loadO(); scrollTo(0, 0) } if (d.v) show(O.log.find(x => x.code == d.v)); if (d.sv) ostay(O.stays.find(x => x.code == d.sv));
  const del = (a, x, f) => dlg(`<h2>${t('Remove?', 'Buang?')}</h2><p>${esc(b.closest('.item').querySelector('div').innerText)}</p>`, [[t('Remove', 'Buang'), async () => { await api(a, x, 'office'); f?.(); await loadO() }, 'r'], [t('Cancel', 'Batal')]]);
  if (d.w) { const w = O.watch[+d.w]; del('watchDel', w) } if (d.dev) del('deviceDel', { id: d.dev }); if (d.hd) del('hostDel', { unit: d.hd }); if (d.gn) { if (O.guards.length < 2) return; del('guards', { names: O.guards.filter((_, i) => i != +d.gn) }) }
});

// ---- office overview: today at a glance, from the same records as the log
const KIND = [
  ['v', 'Visitors', 'Pelawat', 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 21c0-5 3.5-8 8-8s8 3 8 8z'],
  ['c', 'Contractors, movers', 'Kontraktor, pemindah', 'M3 17h18v3H3zM5 16a7 7 0 0 1 5-6.7V14h4V9.3A7 7 0 0 1 19 16zM10.5 6h3v6h-3z'],
  ['d', 'Deliveries, rides', 'Penghantaran, e-hailing', 'M2 6h12v10H2zM15 9h4l3 4v3h-7zM6 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M18 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5'],
  ['s', 'Short-stay guests', 'Tetamu short-stay', 'M9 2h6v5h4v13H5V7h4zM11 4v3h2V4zM8 10h1.5v7H8zM11.2 10h1.5v7h-1.5zM14.5 10H16v7h-1.5z']];
const kind = r => /Contractor|Mover|Home services/.test(r.type) ? 'c' : /Delivery|E-hailing/.test(r.type) ? 'd' : 'v';
const icon = k => `<span class="ic k${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KIND.find(q => q[0] == k)[3]}" fill="currentColor" fill-rule="evenodd"/></svg></span>`;
async function loadW() {
  if (view != 'office' || tab != 'over') return; clearTimeout(timer);
  if (!document.hidden) try { W = await api('ostate', { from: plus(today(), -6), to: today() }, 'office'); W.t = Date.now(); drawV(); } catch (x) { if (view == 'office' && tab == 'over') bar(why(x), t('Try again', 'Cuba lagi'), () => { bar(''); loadW() }) }
  if (view == 'office' && tab == 'over') { clearTimeout(timer); timer = setTimeout(loadW, 60000) }
}
function chart(D, dn) {
  const mx = Math.max(4, ...dn), st = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(x => mx / x <= 4) || 1000, hi = Math.ceil(mx / st) * st, X = i => 30 + i * 42, Y = n => 150 - n / hi * 132, P = dn.map((n, i) => X(i) + ' ' + Y(n)), dn1 = t('Mon Tue Wed Thu Fri Sat Sun', 'Isn Sel Rab Kha Jum Sab Ahd').split(' ');
  let g = ''; for (let n = 0; n <= hi; n += st) g += `<path d="M30 ${Y(n)}H282" class="gr"/><text x="23" y="${Y(n) + 4}" text-anchor="end">${n}</text>`;
  return `<div class="lc"><svg viewBox="0 0 304 174" aria-hidden="true">${g}<path d="M${P.join('L')}L282 150L30 150Z" class="ar"/><path d="M${P.join('L')}" class="ln"/>${dn.map((n, i) => `<circle cx="${X(i)}" cy="${Y(n)}" r="4.5" class="dt"/>`).join('')}<text x="${X(6)}" y="${Math.max(12, Y(dn[6]) - 10)}" text-anchor="middle" class="vl">${dn[6]}</text>${D.map((d, i) => `<text x="${X(i)}" y="169" text-anchor="middle">${d == today() ? t('Today', 'Hari ini') : dn1[(dow(d) + 6) % 7]}</text>`).join('')}</svg>${D.map((d, i) => `<button data-day="${d}" style="left:${(X(i) - 21) / 3.04}%" title="${dm(d)}: ${dn[i]}" aria-label="${dm(d)}: ${dn[i]}"></button>`).join('')}</div>`;
}
function drawV() {
  const b = $('ov'); if (tab != 'over') return; if (!W) { b.innerHTML = `<p class="mut">${t('Loading…', 'Memuatkan…')}</p>`; return }
  const T = today(), came = [...W.log.filter(r => r.at && r.st != 'Refused').map(r => ({ k: kind(r), at: +r.at })), ...W.stays.map(s => ({ k: 's', at: +(s.first ?? (s.ok ? Date.parse(s.from + 'T04:00:00Z') : 0)) })).filter(s => s.at)];
  const inside = [...W.log.filter(r => r.st == 'Inside').map(kind), ...W.stays.filter(s => s.inside).map(() => 's')], num = (A, k) => A.filter(x => x == k).length, now = came.filter(x => day(x.at) == T), kinds = now.map(x => x.k), top = Math.max(1, ...KIND.map(k => num(kinds, k[0]))), name = k => t(k[1], k[2]);
  const gone = W.log.filter(r => r.st == 'Left' && r.out && day(r.out) == T), avg = gone.length ? span2(gone.reduce((a, r) => a + (r.out - r.at), 0) / gone.length) : '–';
  const hrs = Array(24).fill(0); now.forEach(x => hrs[my(x.at).getUTCHours()]++); const hm = Math.max(1, ...hrs), peak = hrs.indexOf(Math.max(...hrs)), h2 = h => (h % 12 || 12) + (h < 12 ? 'am' : 'pm');
  const D = [...Array(7)].map((_, i) => plus(T, i - 6)), dn = D.map(d => came.filter(x => day(x.at) == d).length);
  const miss = (W.passes || []).filter(p => p.st == 'Missing').map(p => ({ k: { V: 'v', C: 'c', S: 's' }[p.type], u: p.no + ' · ' + p.unit, n: p.name, p: p.plate, c: 'hi', g: t('Pass not returned', 'Pas belum pulang') })), nd = s => Math.round((Date.parse(s.to) - Date.parse(T)) / 864e5), q = [...miss, ...W.log.filter(r => r.st == 'Inside' && late(r)).map(r => ({ k: kind(r), u: r.unit, n: r.name, p: r.plate, c: 'hi', g: t('Overstayed', 'Lebih masa') })), ...W.stays.filter(s => s.inside && (over(s) || dead(s))).map(s => ({ k: 's', u: s.unit, n: s.name, p: s.plate, c: 'hi', g: dead(s) ? t('Pass cancelled', 'Pas dibatalkan') : t('Stay ended', 'Tempoh tamat') })), ...W.stays.filter(s => s.inside && !over(s) && !dead(s)).sort((x, y) => x.to.localeCompare(y.to)).map(s => ({ k: 's', u: s.unit, n: s.name, p: s.plate, c: nd(s) < 1 ? 'md' : 'lo', g: nd(s) < 1 ? t('Leaves today', 'Keluar hari ini') : nd(s) == 1 ? t('Leaves tomorrow', 'Keluar esok') : t(`Leaves in ${nd(s)} days`, `Keluar lagi ${nd(s)} hari`) }))];
  const act = [...W.log.filter(r => r.at && r.st != 'Refused').map(r => ({ k: kind(r), at: +r.at, n: r.name, u: r.unit, d: 1 })), ...W.log.filter(r => r.out).map(r => ({ k: kind(r), at: +r.out, n: r.name, u: r.unit })), ...W.stays.filter(s => s.last).map(s => ({ k: 's', at: +s.last, n: s.name, u: s.unit, d: s.inside }))].sort((x, y) => y.at - x.at).slice(0, 5);
  const on = W.devices.length; $('sst').innerHTML = `<b>${t('Guard devices', 'Peranti guard')}</b>${on ? t(`${on} connected`, `${on} disambung`) : t('None connected yet', 'Belum ada disambung')}`;
  const all = (id, a = t('View all', 'Lihat semua')) => `<button class="va" data-t="${id}">${a}</button>`;
  b.innerHTML = `<div class="ohd"><h2>${t('Overview', 'Ringkasan')}</h2><p class="mut">${t('Visitors at Tiara Imperio, ', 'Pelawat di Tiara Imperio, ')}${dm(T)}</p></div>
  <section class="cd"><div class="ch"><h3>${t('Inside now', 'Di dalam sekarang')} <strong>${inside.length}</strong></h3>${all('log')}</div><div class="kg">${KIND.map(k => `<div class="kc"><div>${icon(k[0])}<b>${name(k)}</b></div><dl><dt>${t('Inside', 'Di dalam')}</dt><dt>${t('Today', 'Hari ini')}</dt><dd>${num(inside, k[0])}</dd><dd>${num(kinds, k[0])}</dd></dl></div>`).join('')}</div></section>
  <div class="og">
  <section class="cd"><div class="ch"><h3>${t('Entered today', 'Masuk hari ini')}</h3><strong>${now.length}</strong></div>${KIND.map(k => { const n = num(kinds, k[0]); return `<div class="kr">${icon(k[0])}<div><div class="row sp"><span>${name(k)}</span><b>${n}</b></div><div class="kb"><i class="b${k[0]}" style="width:${n / top * 100}%"></i></div></div></div>` }).join('')}</section>
  <section class="cd"><div class="ch"><h3>${t('Check these', 'Perlu disemak')}</h3>${all('stay')}</div>${q.slice(0, 5).map(x => `<div class="qi">${icon(x.k)}<div><b>${esc(x.u)}</b><span>${x.p ? esc(x.p) + ' · ' : ''}${esc(x.n)}</span></div><em class="${x.c}">${x.g}</em></div>`).join('') || `<p class="mut">${t('Nothing to check. No one has overstayed.', 'Tiada apa untuk disemak. Tiada yang lebih masa.')}</p>`}${q.length > 5 ? `<p class="mut">${t(`and ${q.length - 5} more`, `dan ${q.length - 5} lagi`)}</p>` : ''}</section>
  <section class="cd"><div class="ch"><h3>${t('Last 7 days', '7 hari lepas')}</h3><span class="mut">${t('Tap a day for its log', 'Tekan hari untuk lognya')}</span></div>${chart(D, dn)}<dl class="ft"><dt>${t('7-day total', 'Jumlah')}</dt><dt>${t('Left today', 'Dah keluar')}</dt><dt>${t('Average visit', 'Purata')}</dt><dd>${dn.reduce((a, n) => a + n, 0)}</dd><dd>${gone.length}</dd><dd>${avg}</dd></dl></section>
  ${W.passes?.length ? `<section class="cd w3"><div class="ch"><h3>${t('Passes today', 'Pas hari ini')}</h3>${all('passes')}</div><div class="pg3">${['V', 'C', 'S'].map(k => { const L = W.plog.filter(x => x.type == k), P = W.passes.filter(x => x.type == k); return `<div><b class="pn p${k}">${t(PK[k][2], PK[k][3])}</b><dl><dt>${t('Given', 'Diberi')}</dt><dt>${t('Returned', 'Dipulangkan')}</dt><dt>${t('Still out', 'Belum pulang')}</dt><dt>${t('Left to give', 'Baki di pos')}</dt><dd>${L.filter(x => x.a == 'Given').length}</dd><dd>${L.filter(x => x.a == 'Returned').length}</dd><dd>${P.filter(x => x.st == 'Out' || x.st == 'Missing').length}</dd><dd>${P.filter(x => x.st == 'Free').length}</dd></dl></div>` }).join('')}</div></section>` : ''}
  <section class="cd w2"><div class="ch"><h3>${t('Entries by hour today', 'Masuk ikut jam hari ini')}</h3><span class="mut">${now.length ? t(`Busiest ${h2(peak)} to ${h2((peak + 1) % 24)}`, `Paling sibuk ${h2(peak)} hingga ${h2((peak + 1) % 24)}`) : t('No entries yet', 'Belum ada')}</span></div><div class="cols" role="img" aria-label="${hrs.map((n, h) => n ? h2(h) + ' ' + n : '').filter(Boolean).join(', ') || '0'}">${hrs.map((n, h) => `<div title="${h2(h)}: ${n}"><em>${n && h == peak ? n : ''}</em><i style="height:${n / hm * 100}%" class="${n && h == peak ? 'top' : ''}"></i><span>${h % 6 ? '' : h2(h)}</span></div>`).join('')}</div></section>
  <section class="cd"><div class="ch"><h3>${t('Latest activity', 'Aktiviti terkini')}</h3><span class="lv">${t('Updated ', 'Dikemas kini ')}${tm(W.t)}</span></div>${act.map(x => `<div class="qi">${icon(x.k)}<div><b>${esc(x.n)}</b><span>${x.d ? t('In', 'Masuk') : t('Out', 'Keluar')} · ${esc(x.u)}</span></div><time>${day(x.at) == T ? tm(x.at) : dt(x.at).slice(0, 5)}</time></div>`).join('') || `<p class="mut">${t('No activity yet.', 'Belum ada aktiviti.')}</p>`}</section></div>`;
}

// ---- office
async function loadO() { if (view != 'office') return; $('o-from').value ||= today(); $('o-to').value ||= today(); if (!O) bar(t('Loading…', 'Memuatkan…')); try { O = await api('ostate', { from: $('o-from').value, to: $('o-to').value }, 'office'); bar(''); drawO() } catch (x) { if (view == 'office') bar(why(x), t('Try again', 'Cuba lagi'), loadO) } }
const rows = () => O.log.filter(r => hit(r, $('o-q').value) && r.at).sort((a, b) => b.at - a.at), cells = (H, a) => '<tr>' + a.map((c, i) => `<td data-l="${H[i]}">${c}</td>`).join('') + '</tr>', short = s => s ? '•••• ' + s.slice(-4) : '';
function drawO() {
  document.querySelectorAll('[data-tab]').forEach(e => e.hidden = e.dataset.tab != tab); drawV(); if (!O) return; pbtn();
  $('plist').innerHTML = [...O.permits].sort((a, b) => a.from.localeCompare(b.from) || a.unit.localeCompare(b.unit)).map(p => pline(p, 1)).join('');
  const H = [t('Code / pass', 'Kod / pas'), t('In', 'Masuk'), t('Out', 'Keluar'), t('Duration', 'Tempoh'), t('Visitor', 'Pelawat'), t('Vehicle', 'Kenderaan'), 'Unit', t('Type', 'Jenis'), 'Guard', 'Status']; $('th').innerHTML = H.map(x => `<th>${x}</th>`).join('');
  $('log').innerHTML = rows().map(r => cells(H, [`<button data-v="${esc(r.code)}">${esc(r.code)}</button>${r.card ? '<br><b>' + esc(r.card) + '</b>' : ''}`, dt(r.at) + ' ' + tm(r.at), r.out ? dt(r.out) + ' ' + tm(r.out) : '', r.out || r.st == 'Inside' ? dur(r) : '', esc(r.name) + '<br><span class="mut">' + esc(short(r.ic)) + '</span>', r.plate ? `<span class="plate">${esc(r.plate)}</span>` : t('On foot', 'Jalan kaki'), `<span style="white-space:nowrap">${esc(r.unit)}</span>`, esc(say(TYPES, r.type)), esc(r.by), `<span class="${r.st == 'Refused' || r.st == 'Inside' && late(r) ? 'late' : ''}">${esc(r.st == 'Inside' && late(r) ? t('Overstayed', 'Lebih masa') : stat(r))}</span>`])).join('') || `<tr><td colspan="10">${t('No records for these dates.', 'Tiada rekod pada tarikh ini.')}</td></tr>`;
  const S = [t('Code', 'Kod'), 'Unit', t('Guest', 'Tetamu'), t('Stay', 'Tempoh'), t('Last movement', 'Pergerakan akhir'), 'Status']; $('sh').innerHTML = S.map(x => `<th>${x}</th>`).join('');
  $('slog').innerHTML = [...O.stays].sort((a, b) => a.unit.localeCompare(b.unit)).map(s => cells(S, [`<button data-sv="${esc(s.code)}">${esc(s.code)}</button>`, esc(s.unit), esc(s.name) + '<br><span class="mut">' + esc(short(s.ic)) + '</span>', dm(s.from) + ' – ' + dm(s.to), s.last ? dt(s.last) + ' ' + tm(s.last) : '', `<span class="${s.inside && (over(s) || dead(s)) ? 'late' : ''}">${sst(s)}</span>`])).join('') || `<tr><td colspan="6">${t('No short-stay guests.', 'Tiada tetamu short-stay.')}</td></tr>`;
  const u = {}; O.stays.forEach(s => u[s.unit] = (u[s.unit] || 0) + 1); $('ssum').textContent = Object.keys(u).length ? t('Units with short-stay guests: ', 'Unit dengan tetamu short-stay: ') + Object.entries(u).sort().map(([k, v]) => `${k} (${v})`).join(', ') : '';
  const li = (a, b, k, v) => `<div class="item"><div><b>${esc(a)}</b><br>${esc(b)}</div><button class="b r" data-${k}="${esc(v)}">${t('Remove', 'Buang')}</button></div>`;
  const PS = { Free: [t('At the guard house', 'Di pos guard'), 'lo'], Out: [t('With visitor', 'Pada pelawat'), 'md'], Missing: [t('Not returned', 'Belum dipulangkan'), 'hi'], Cancelled: [t('Cancelled', 'Dibatalkan'), ''] }, HP = [t('Pass', 'Pas'), 'Status', t('Visitor', 'Pelawat'), 'Unit', t('Vehicle', 'Kenderaan'), t('Given', 'Diberi'), ''];
  $('pth').innerHTML = HP.map(x => `<th>${x}</th>`).join(''); $('ptb').innerHTML = [...(O.passes || [])].sort((a, b) => 'VCS'.indexOf(a.type) - 'VCS'.indexOf(b.type) || a.no.localeCompare(b.no)).map(p => cells(HP, [`<b class="pn p${p.type}">${esc(p.no)}</b>`, `<em class="tg ${PS[p.st]?.[1] || ''}">${PS[p.st]?.[0] || esc(p.st)}</em>`, esc(p.name), esc(p.unit), p.plate ? `<span class="plate">${esc(p.plate)}</span>` : '', p.at ? dt(p.at) + ' ' + tm(p.at) : '', `<button data-po="${esc(p.no)}">${p.st == 'Cancelled' ? t('Use again', 'Guna semula') : t('Cancel pass', 'Batalkan')}</button>`])).join('') || `<tr><td colspan="7">${t('No passes yet.', 'Belum ada pas.')}</td></tr>`;
  $('hl').innerHTML = O.hosts.map(h => li(h.unit, [h.name, h.mail].filter(Boolean).join(' · '), 'hd', h.unit)).join(''); $('o-listed').checked = O.listed; $('wll').innerHTML = O.watch.map((w, i) => li(w.k, w.m, 'w', i)).join('');
  $('gl').innerHTML = ['Day', 'Night'].map(s => `<h3 style="margin:20px 0 6px">${s == 'Day' ? t('Day shift, 7am–7pm', 'Shift siang, 7am–7pm') : t('Night shift, 7pm–7am', 'Shift malam, 7pm–7am')}</h3>` + O.guards.map((g, i) => g.s != s ? '' : `<div class="item"><div><b>${esc(g.n)}</b><br><span class="mut">${O.devices.some(d => d.own && d.name == g.n) ? t('Phone connected', 'Telefon sudah disambung') : t('No phone connected', 'Telefon belum disambung')}</span></div><div class="row"><button class="b" data-pg="${esc(g.n)}">${t('Connect phone', 'Sambung telefon')}</button><button class="b r" data-gn="${i}">${t('Remove', 'Buang')}</button></div></div>`).join('')).join(''); $('dl').innerHTML = O.devices.map(d => li(d.name, t('last seen ', 'kali terakhir ') + dt(d.seen) + ' ' + tm(d.seen), 'dev', d.id)).join('') || `<p class="mut">${t('No tablet connected yet.', 'Belum ada tablet disambung.')}</p>`; $('quota').textContent = t('Emails left today: ', 'Baki email hari ini: ') + O.quota;
}
function ostay(s) { dlg(`<h2>${t('Short-stay pass', 'Pas short-stay')} ${esc(s.code)}</h2>` + rowsDl([['Unit', s.unit], ...(s.cards?.length ? [[t('Car passes', 'Pas kereta'), s.cards.join(', ')]] : []), [t('Guest', 'Tetamu'), s.name], [t('NRIC / passport', 'IC / pasport'), s.ic], ['Email', s.mail], [t('Vehicle', 'Kenderaan'), s.plate || '—'], [t('Host', 'Host'), s.host], [t('Stay', 'Tempoh'), dm(s.from) + ' – ' + dm(s.to)], ['Status', sst(s)]]), [[t('Close', 'Tutup'), null, 'p'], ...(dead(s) || over(s) ? [] : [[t('Cancel this pass', 'Batalkan pas ini'), async () => { await api('stayCancel', { code: s.code }, 'office'); await loadO() }, 'r']])]) }
$('o-from').onchange = $('o-to').onchange = () => { if ($('o-from').value && $('o-to').value) loadO() }; $('o-q').oninput = () => O && drawO();
$('csv').onclick = () => { if (!O) return; const q = s => { s = String(s ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }; const x = [['Code', 'Date', 'In', 'Date out', 'Out', 'Duration (minutes)', 'Name', 'NRIC / Passport', 'Contact', 'Vehicle', 'Unit', 'Type', 'Pass no.', 'Parking bay', 'Overnight', 'Remark', 'Source', 'Recorded by', 'Closed by', 'Status'], ...rows().map(r => [r.code, dt(r.at), tm(r.at), r.out ? dt(r.out) : '', r.out ? tm(r.out) : '', r.out ? Math.round((r.out - r.at) / 6e4) : '', r.name, r.ic, r.tel, r.plate, r.unit, r.type, r.card, r.bay, r.night ? 'Yes' : 'No', r.rem, r.src, r.by, r.close, r.st])].map(a => a.map(q).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + x], { type: 'text/csv' })); a.download = `visitor-log-${$('o-from').value}-to-${$('o-to').value}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
$('wl').onsubmit = async e => { e.preventDefault(); const k = $('wl-k').value.trim(), m = $('wl-m').value.trim(); if (!k || !m) return $(k ? 'wl-m' : 'wl-k').focus(); try { await hold(e.submitter, () => api('watchAdd', { k, m }, 'office')); e.target.reset(); loadO() } catch (x) { bar(why(x)) } };
$('gf').onsubmit = async e => { e.preventDefault(); const n = $('g-n').value.trim(); if (n && O?.guards.some(g => g.n.toLowerCase() == n.toLowerCase())) return bar(t('This name is already on the list.', 'Nama ini sudah ada dalam senarai.')); if (!n || !O) return $('g-n').focus(); try { await hold(e.submitter, () => api('guards', { names: [...O.guards, { n, s: $('g-s').value }] }, 'office')); e.target.reset(); loadO() } catch (x) { bar(why(x)) } };
$('hf').onsubmit = async e => { e.preventDefault(); $('oherr').hidden = true; try { await hold(e.submitter, () => api('hostAdd', { unit: unit($('o-hu').value), name: $('o-hn').value.trim(), mail: $('o-hm').value.trim() }, 'office')); e.target.reset(); loadO() } catch (x) { bad(null, 'oherr', why(x)) } };
$('o-listed').onchange = async e => { const v = e.target.checked; e.target.disabled = true; try { await api('listed', { on: v }, 'office'); O.listed = v } catch (x) { e.target.checked = !v; bar(why(x)) } e.target.disabled = false };
const pairFor = async (b, guard) => { try { const r = await hold(b, () => api('pairCode', { guard }, 'office')); const html = `<div class="pass" style="max-width:520px"><div class="qr">${qr(SITE + '#guard')}</div><div>${guard ? t('Scan with the phone, then type:', 'Imbas dengan telefon, kemudian taip:') : t('Scan with the tablet, then type:', 'Imbas dengan tablet, kemudian taip:')}<strong>${r.code.slice(0, 4)} ${r.code.slice(4)}</strong>${t('Works once, for 15 minutes', 'Sekali guna, 15 minit')}</div></div>`; if (guard) dlg(`<h2>${esc(guard)}</h2>` + html, [[t('Done', 'Selesai'), () => loadO(), 'p']]); else $('pc').innerHTML = html } catch (x) { bar(why(x)) } };
$('pair').onclick = e => pairFor(e.target);
$('print').onclick = () => print();

// permit upload: PDF pages become pictures here, so the guard only opens pictures
let read1 = null, pseq = 0;
const next = () => { let d = plus(today(), 1); return dow(d) == 0 ? plus(d, 1) : d }, live = () => read1?.from && read1.to >= today(), isPdf = f => f.type == 'application/pdf' || /\.pdf$/i.test(f.name);
function pbtn() { const R = read1, l = live(); $('p-td').textContent = l ? t('Show to guard ', 'Tunjuk kepada guard ') + span(R) : t('Show to guard today', 'Tunjuk kepada guard hari ini'); $('p-nx').hidden = !!l; $('p-nx').textContent = t('Show on ', 'Tunjuk pada ') + dm(next()); $('pinfo').textContent = !R ? '' : R.from ? (l ? t('Moving dates on the permit: ', 'Tarikh pindah pada permit: ') : t('Check: the dates on this permit have passed: ', 'Semak: tarikh pada permit ini sudah berlalu: ')) + span(R) : t('No moving dates found on the file. Choose the day below.', 'Tarikh pindah tidak dijumpai dalam fail. Pilih hari di bawah.') }
async function pdf(f) { if (!window.pdfjsLib) { await script('lib/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js' } return pdfjsLib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise }
$('p-file').onchange = async e => {
  const f = e.target.files[0], m1 = ++pseq; read1 = null; pbtn(); if (!f) return; const m = f.name.toUpperCase().match(/(?:^|[^A-Z0-9])([A-C]-\d{1,2}[A-Z]?-\d{1,2}[A-Z]?)(?![A-Z0-9])/); $('p-unit').value = m ? unit(m[1]) : ''; let R = {};
  if (isPdf(f)) try { const g = await (await pdf(f)).getPage(1), T = (await g.getTextContent()).items.filter(i => /^\d\d\/\d\d\/\d{4}$/.test(i.str.trim()) && Math.abs(g.view[3] - i.transform[5] - 347.7) < 6).sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str.trim().split('/').reverse().join('-')); if (T[0]) R = { from: T[0], to: T[1] >= T[0] ? T[1] : T[0] } } catch { }
  if (m1 != pseq) return; read1 = R; pbtn();
};
async function pages(f) { if (!isPdf(f)) return [await b64(await shrink(f, 1500, .7))]; const d = await pdf(f), o = []; for (let i = 1; i <= Math.min(d.numPages, 10); i++) { const g = await d.getPage(i), v = g.getViewport({ scale: 1000 / g.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await g.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; o.push(await b64(await new Promise(y => c.toBlob(y, 'image/jpeg', .62)))) } return o }
$('pf').onsubmit = async e => {
  e.preventDefault(); $('perr').hidden = true; const later = e.submitter?.value == '1', u = unit($('p-unit').value), f = $('p-file').files[0]; if (!f) return bad('p-file', 'perr', t('Choose the permit file.', 'Pilih fail permit.')); if (!isUnit(u)) return bad('p-unit', 'perr', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.'));
  const l = live() && !later, from = l ? read1.from : later ? next() : today(), to = l ? read1.to : from;
  try { await hold([e.submitter, e.submitter == $('p-td') ? $('p-nx') : $('p-td')], async () => { let P; try { P = await pages(f) } catch { throw fail('file') } await api('permitAdd', { unit: u, from, to, pages: P }, 'office') }); e.target.reset(); read1 = null; pbtn(); loadO() } catch (x) { pbtn(); bad(x.code == 'unit' ? 'p-unit' : 'p-file', 'perr', why(x)) }
};

// ---- new version check
const VER = document.querySelector('meta[name=ver]').content; let newer = false;
async function update() { if (newer) return reload(); try { const h = await (await fetch('index.html?' + Date.now(), { cache: 'no-store' })).text(), m = h.match(/name="ver" content="([^"]+)"/); if (m && m[1] != VER) { newer = true; reload() } } catch { } }
function reload() { const typing = [...document.querySelectorAll('main>section:not([hidden]) form input:not([type=checkbox],[type=date])')].some(i => i.value) || $('dlg').open; if (typing) bar(t('A new version is ready.', 'Versi baru sudah sedia.'), t('Update now', 'Kemas kini'), () => location.reload()); else location.reload() }
setInterval(update, 6e5);

addEventListener('hashchange', route); lang(); route();
}
