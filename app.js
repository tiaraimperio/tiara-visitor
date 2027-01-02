'use strict';
// A phone can hold an older page for some minutes after an update. Never run on a page of another version: fetch the right one.
const VER = '20270102-1100';
if (document.querySelector('meta[name=ver]')?.content != VER && !location.search.includes('u=' + VER)) { location.replace(location.pathname + '?u=' + VER + location.hash); throw Error('updating') }
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get(k) { try { return localStorage.getItem('tv_' + k) } catch { return null } }, set(k, v) { try { v == null ? localStorage.removeItem('tv_' + k) : localStorage.setItem('tv_' + k, v) } catch { } } };
const tongue = { get() { try { return sessionStorage.getItem('tv_lang') } catch { return null } }, set(v) { try { sessionStorage.setItem('tv_lang', v) } catch { } } };
let L = tongue.get() || 'en', view = '', mode = 'car', G = null, O = null, lastG = 0, wait = null, tab = 'over', W = null, timer = 0, failed = false;
const t = (e, b) => L == 'bm' ? b : e;
const SITE = location.origin + location.pathname.replace(/(index|office)\.html$/, ''), OFFICE = /office\.html$/.test(location.pathname); // office.html is the same app with its own home-screen icon
const TYPES = [['Visitor / family', 'Pelawat / keluarga'], ['Delivery', 'Penghantaran'], ['E-hailing', 'E-hailing'], ['Home services', 'Servis rumah'], ['Contractor', 'Kontraktor'], ['Mover', 'Pemindah'], ['Others', 'Lain-lain'], ['Short-stay guest', 'Tetamu short-stay'], ['Airbnb guest', 'Tetamu Airbnb']];
const BAYS = [['Visitor parking', 'Parkir pelawat'], ['Motorcycle parking', 'Parkir motosikal'], ['Drop-off only', 'Turun / hantar sahaja'], ['Loading area', 'Kawasan memunggah']];
const STAYS = [['Family / friend', 'Keluarga / kawan'], ['Tenant', 'Penyewa'], ['Short-stay booking', 'Tempahan short stay']];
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
const PK = { V: ['Visitor (purple)', 'Visitor (ungu)', 'Visitor', 'Pelawat'], C: ['Contractor (yellow)', 'Contractor (kuning)', 'Contractor', 'Kontraktor'], S: ['Short Stay (green)', 'Short Stay (hijau)', 'Short stay', 'Short-stay'] }, pkind = y => /Contractor|Mover|Home services/.test(y) ? 'C' : /Short-stay|Airbnb/.test(y) ? 'S' : 'V', isPass = s => /^TI[A-Z0-9]{8}$/.test(s);
const MSG = {
  bad: ['Something is missing. Check the form.', 'Ada maklumat yang kurang. Semak borang.'], name: ['Enter the name.', 'Isi nama.'], ic: ['Check the IC: 12 digits, or a passport number.', 'Semak IC: 12 digit, atau no. pasport.'],
  unit: ['This unit is not in the building list. Check the number, like A-08-07.', 'Unit ini tiada dalam senarai bangunan. Semak nombor, cth. A-08-07.'], mail: ['Check the email address.', 'Semak alamat email.'], book: ['Enter the last 5 characters of your booking ID.', 'Isi 5 aksara terakhir Booking ID.'],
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
  const body = JSON.stringify({ ...d, a, ver: role ? VER : undefined, t: role ? store.get(role) : undefined, rid: crypto.randomUUID() });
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
$('dlg').addEventListener('close', () => { onclose?.(); onclose = null; if (view == 'guard' && G) { if (held) { if (held.acts == acts) { G = held.r; drawG() } else G.c = ''; held = null } needGuard() } });
const rowsDl = f => '<dl>' + f.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('') + '</dl>';

// ---- language
function lang() {
  document.documentElement.lang = L == 'bm' ? 'ms' : 'en'; document.querySelectorAll('[data-bm]').forEach(e => { e.dataset.en ??= e.textContent; e.textContent = L == 'bm' ? e.dataset.bm : e.dataset.en });
  $('lang').textContent = t('BM', 'EN'); $('lang').setAttribute('aria-label', t('Tukar ke Bahasa Melayu', 'Switch to English'));
  for (const [i, P] of [['e-stay', [['', t('Choose…', 'Pilih…')], ['Family / friend', t('Staying with family or friends', 'Tinggal dengan keluarga atau kawan')], ['Tenant', t('Tenant of the unit', 'Penyewa unit')], ['Short-stay booking', t('On a booking (Airbnb, short stay)', 'Dengan tempahan (Airbnb, short stay)')]]], ['w-stay', [['', t('Choose…', 'Pilih…')], ['no', t('No, I am only visiting', 'Tidak, melawat sahaja')], ['Family / friend', t('Yes, with family or friends', 'Ya, dengan keluarga atau kawan')], ['Tenant', t('Yes, I am a tenant', 'Ya, saya penyewa')], ['Short-stay booking', t('Yes, on a booking (Airbnb, Booking.com…)', 'Ya, dengan tempahan (Airbnb, Booking.com…)')]]]]) { const v = $(i).value; $(i).innerHTML = P.map(x => `<option value="${x[0]}">${x[1]}</option>`).join(''); $(i).value = v }
  for (const [i, P] of [['w-type', TYPES.slice(0, 7)], ['e-type', TYPES.slice(0, 8)], ['e-bay', BAYS]]) { const v = $(i).value; $(i).innerHTML = P.map(x => `<option value="${x[0]}">${t(...x)}</option>`).join(''); if (v) $(i).value = v }
  $('g-s').options[0].text = t('Day shift', 'Shift siang'); $('g-s').options[1].text = t('Night shift', 'Shift malam'); $('e-night').options[0].text = t('No', 'Tidak'); $('e-night').options[1].text = t('Yes', 'Ya');
  { const v = $('hs-st').value; $('hs-st').innerHTML = [['', t('Everyone', 'Semua')], ['left', t('Left', 'Sudah keluar')], ['in', t('Still inside', 'Masih di dalam')], ['no', t('Refused', 'Ditolak')]].map(x => `<option value="${x[0]}">${x[1]}</option>`).join(''); $('hs-st').value = v } $('hs-quick').innerHTML = [[0, t('Today', 'Hari ini')], [1, t('Yesterday', 'Semalam')], [7, t('7 days', '7 hari')], [30, t('30 days', '30 hari')]].map(x => `<button type="button" class="b" data-hq="${x[0]}">${x[1]}</button>`).join(''); drawH();
  const ph = { 'hs-q': ['Plate, name, unit, phone or last 4 of IC', 'Plat, nama, unit, telefon atau 4 digit IC'], find: ['Plate, name, unit or code', 'Plat, nama, unit atau kod'], pq: ['Check a unit, e.g. A-08-07', 'Semak unit, cth. A-08-07'], 'o-q': ['Search', 'Cari'], 'o-hn': ['Host name', 'Nama host'], 'o-hm': ['Host email', 'Email host'], 'wl-k': ['Plate, unit or IC', 'Plat, unit atau IC'], 'wl-m': ['Instruction to guard', 'Arahan kepada guard'], 'g-n': ['Name', 'Nama'], 'au-n': ['Note (optional)', 'Nota (tidak wajib)'] }; for (const k in ph) $(k).placeholder = t(...ph[k]);
  const NAV = { view3d: 'M12 2l9 5v10l-9 5-9-5V7zM12 4.3L6.1 7.6 12 10.9l5.9-3.3zM5 9.3v6.5l6 3.3v-6.5zM19 9.3l-6 3.3v6.5l6-3.3z', over: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', permits: 'M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z', log: 'M3 4h3v3H3zM8 4h13v3H8zM3 10.5h3v3H3zM8 10.5h13v3H8zM3 17h3v3H3zM8 17h13v3H8z', stay: 'M2 5h3v8h17v7h-3v-3H5v3H2zM11 7h7a4 4 0 0 1 4 4v1H11zM7.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5', passes: 'M2 5h20v14H2zM4 7v10h8V7zM14 8v2h6V8zM14 12v2h6v-2zM6 9h4v4H6z', watch: 'M12 2l11 19H1zM11 9v6h2V9zM11 16.5v2h2v-2z', setup: 'M10 2h4l.6 3 2 .9 2.7-1.5 2.3 3-2 2.2v2.8l2 2.2-2.3 3-2.7-1.5-2 .9-.6 3h-4l-.6-3-2-.9-2.7 1.5-2.3-3 2-2.2V9.6l-2-2.2 2.3-3L7.4 5.900l2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7' };
  $('ot').innerHTML = [['over', 'Overview', 'Ringkasan'], ['permits', 'Permits', 'Permit'], ['log', 'Visitor log', 'Log'], ['stay', 'Short stay', 'Short-stay'], ['view3d', '3D view', 'Paparan 3D'], ['passes', 'Passes', 'Pas'], ['watch', 'Watch list', 'Perhatian'], ['setup', 'Set up', 'Tetapan']].map(x => `<button data-t="${x[0]}" aria-pressed="${x[0] == tab}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV[x[0]]}" fill="currentColor" fill-rule="evenodd"/></svg><span>${t(x[1], x[2])}</span></button>`).join('');
}
$('lang').onclick = () => { L = L == 'en' ? 'bm' : 'en'; tongue.set(L); lang(); paint() };
function paint() { if (view == 'guard' && G) drawG(); if (view == 'office' && O) drawO(); if (view == 'walk-in') drawW(); if (view == 'signin') signin(); pbtn() }

// ---- which screen
function route() {
  const h = location.hash.slice(1) || (OFFICE ? 'office' : ''); if (OFFICE != (h == 'office')) return location.replace(OFFICE ? './#' + h : 'office.html#office'); let v = ['walk-in', 'short-stay', 'guard', 'office', 'poster'].includes(h) ? h : h.startsWith('h-') ? 'host' : 'walk-in';
  if (v == 'guard' && !store.get('guard') && !store.get('office') || v == 'office' && !store.get('office')) { signin.role = v; v = 'signin' }
  view = v; for (const s of document.querySelectorAll('main>section')) s.hidden = s.id != 'v-' + v; $('bye').hidden = v != 'office'; document.body.classList.toggle('of', v == 'office' || v == 'guard'); bar(''); scrollTo(0, 0); clearTimeout(timer);
  if ($('dlg').open) $('dlg').close();
  if (v == 'signin') signin(); if (v == 'guard') { loadG(); setTimeout(() => qrReader().catch(() => { }), 800); setTimeout(() => { if (view == 'guard') ocrEngine().catch(() => { }) }, 1500) } if (v == 'office') { loadO(); loadW() } if (v == 'walk-in') { drawW(); poll() } if (v == 'host') host(h.slice(2)); if (v == 'poster') $('pqr').innerHTML = qr(SITE);
  if (v == 'short-stay') { $('h-from').min = plus(today(), -1); $('h-from').value ||= today(); $('h-to').min = plus(today(), 1) }
}
function bar(m, b, f) { $('bar').hidden = !m; $('bart').textContent = m; $('barb').hidden = !b; if (b) { $('barb').textContent = b; $('barb').onclick = f } }

// ---- sign in (office PIN, or one-time code for the guard tablet)
function signin() { const g = signin.role == 'guard'; $('lt').textContent = g ? t('Connect this device', 'Sambung peranti ini') : t('Office sign-in', 'Log masuk pejabat'); $('lh').textContent = g ? t('Ask the office for a connection code (Office, Set up). You only do this once on this device.', 'Minta kod sambungan daripada pejabat (Office, Tetapan). Buat sekali sahaja pada peranti ini.') : t('This device stays signed in until you sign out.', 'Peranti ini kekal login sehingga anda log keluar.'); $('ll').textContent = g ? t('8-digit code', 'Kod 8 digit') : t('Office PIN', 'PIN pejabat'); $('l-code').type = g ? 'text' : 'password' }
$('lf').onsubmit = async e => { e.preventDefault(); const r = signin.role, c = $('l-code').value.trim(); $('lerr').hidden = true; if (!c) return $('l-code').focus(); try { const x = await hold(e.submitter, () => api(r == 'guard' ? 'pair' : 'login', { code: c, pin: c })); store.set(r, x.token); if (r == 'guard') store.set('duty', null); $('l-code').value = ''; route() } catch (x) { bad('l-code', 'lerr', why(x)) } };
$('bye').onclick = () => { store.set('office', null); O = W = null; route() };

// ---- visitor on foot
const isMail = m => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m);
const mine = () => { try { return JSON.parse(store.get('mine')) } catch { return null } };
let veh = ''; // does the visitor have a vehicle? everyone gets a pass by email; with a vehicle the guard also gives a car pass
const askVeh = v => { veh = v; $('w-yes').setAttribute('aria-pressed', v == 'yes'); $('w-no').setAttribute('aria-pressed', v == 'no'); $('w-lp').hidden = v != 'yes' };
$('w-yes').onclick = () => { askVeh('yes'); $('w-plate').focus() }; $('w-no').onclick = () => askVeh('no');
const wStays = () => /Visitor|Others/.test($('w-type').value), wAsk = () => { $('w-ls').hidden = !wStays(); $('w-go').hidden = !wStays() || $('w-stay').value != 'Short-stay booking' };
$('w-type').addEventListener('change', wAsk); $('w-stay').onchange = wAsk;
$('wf').onsubmit = async e => {
  e.preventDefault(); $('werr').hidden = true; const d = { name: $('w-name').value.trim(), ic: ic($('w-ic').value), tel: $('w-tel').value.trim(), mail: $('w-mail').value.trim(), plate: veh == 'yes' ? $('w-plate').value.trim() : '', unit: unit($('w-unit').value), type: $('w-type').value, stay: wStays() ? $('w-stay').value : 'no' };
  if (!d.name) return bad('w-name', 'werr', t('Enter your full name.', 'Isi nama penuh.')); if (!okIc(d.ic)) return bad('w-ic', 'werr', t(...MSG.ic)); if (!d.tel) return bad('w-tel', 'werr', t('Enter your contact number.', 'Isi no. telefon.')); if (d.mail ? !isMail(d.mail) : !['Delivery', 'E-hailing'].includes(d.type)) return bad('w-mail', 'werr', t('Check the email address. The pass is sent there.', 'Semak alamat email. Pas dihantar ke situ.')); if (!veh) return bad('w-yes', 'werr', t('Tell us if you have a vehicle.', 'Pilih sama ada anda ada kenderaan.')); if (veh == 'yes' && !flat(d.plate)) return bad('w-plate', 'werr', t('Enter the vehicle number.', 'Isi no. plat.')); if (!okUnit(d.unit)) return bad('w-unit', 'werr', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!d.stay) return bad('w-stay', 'werr', t('Tell us if you are staying overnight.', 'Pilih sama ada anda akan bermalam.')); if (d.stay == 'Short-stay booking') return bad(null, 'werr', t('Please use the stay form above.', 'Sila guna borang menginap di atas.')); if (!$('w-ok').checked) return bad('w-ok', 'werr', t('Please tick the agreement.', 'Sila tanda persetujuan.'));
  try { const r = await hold(e.submitter, () => api('walk', d)); store.set('mine', JSON.stringify({ key: r.key, no: r.no, st: 'Waiting', at: Date.now(), car: veh == 'yes' })); e.target.reset(); askVeh(''); wAsk(); drawW(); poll() } catch (x) { bad({ unit: 'w-unit', ic: 'w-ic', name: 'w-name', mail: 'w-mail' }[x.code], 'werr', why(x)) }
};
const VERIFY = () => t('Show this pass to the guard every time you enter, for verification.', 'Tunjuk pas ini kepada guard setiap kali masuk untuk pengesahan.');
function drawW() {
  let m = mine(); if (m && Date.now() - m.at > 432e5) { store.set('mine', null); m = null } $('wf').hidden = !!m; $('wd').hidden = !m; if (!m) return;
  const again = `<button class="b" id="again">${t('Register another visitor', 'Daftar pelawat lain')}</button>`;
  $('wd').innerHTML = (m.st == 'Waiting' ? `<h2>${t('Show this to the guard', 'Tunjuk kepada guard')}</h2><div class="big">Q${esc(m.no)}</div><p>${t('Have your IC ready. The guard will confirm with the unit. This page updates by itself.', 'Sediakan IC. Guard akan sahkan dengan unit. Skrin ini dikemas kini sendiri.')}</p>${m.car ? `<p><b>${t('Your pass comes by email. The guard also gives you a car pass for your dashboard.', 'Pas anda dihantar melalui email. Guard juga akan beri pas kereta untuk dashboard.')}</b></p>` : ''}` : m.st == 'Inside' ? `<h2>${t('You may go in', 'Anda boleh masuk')}</h2><div class="pass"><div class="qr">${qr(m.code)}</div><div>${t('Visitor code', 'Kod pelawat')}<strong>${esc(m.code)}</strong></div></div><p><b>${VERIFY()}</b></p>${m.pass ? `<p class="pk p${m.pass[0]}">${t('Your car pass: ', 'Pas kereta anda: ')}<b>${esc(m.pass)}</b><br>${t('Keep it on your dashboard. Give it back when you leave.', 'Letak di dashboard. Pulangkan semasa keluar.')}</p>` : ''}<p>${t('Show it again when you leave.', 'Tunjuk sekali lagi bila keluar.')}</p>` : m.st == 'Refused' ? `<h2>${t('Entry was not approved', 'Kemasukan tidak diluluskan')}</h2><p>${t('Please speak to the guard.', 'Sila berjumpa guard.')}</p>` : m.st == 'Expired' ? `<h2>${t('This registration has expired', 'Pendaftaran ini sudah luput')}</h2><p>${t('Please register again at the guard house.', 'Sila daftar semula di pos guard.')}</p>` : `<h2>${t('Thank you for visiting', 'Terima kasih')}</h2>${m.code ? `<p>${t('Coming back today? Use the same pass.', 'Datang semula hari ini? Guna pas yang sama.')}</p><div class="pass"><div class="qr">${qr(m.code)}</div><div>${t('Visitor code', 'Kod pelawat')}<strong>${esc(m.code)}</strong></div></div><p><b>${VERIFY()}</b></p>` : ''}`) + again;
  $('again').onclick = () => { store.set('mine', null); drawW() };
}
async function poll() { clearTimeout(timer); const m = mine(); if (view != 'walk-in' || !m || !['Waiting', 'Inside'].includes(m.st)) return; if (!document.hidden) try { const r = await api('walkStatus', { key: m.key }); const now = mine(); if (now?.key == m.key && (r.st != m.st)) { store.set('mine', JSON.stringify({ ...m, st: r.st, code: r.code, car: r.car ?? m.car, pass: r.pass })); drawW() } } catch { } timer = setTimeout(poll, mine()?.st == 'Inside' ? 60000 : 8000) }

// ---- short-stay guest
const heads = () => { const o = $('h-people').value; $('h-people').innerHTML = '<option value="">–</option>' + Array.from({ length: +$('h-size').value }, (_, i) => `<option>${i + 1}</option>`).join(''); $('h-people').value = o ? Math.min(o, $('h-size').value) : '' }; $('h-size').onchange = heads; heads();
const insideN = S => S.reduce((n, s) => n + s.in, 0);
$('sf').onsubmit = async e => {
  e.preventDefault(); $('herr').hidden = true; const v = i => $('h-' + i).value.trim(), d = { unit: unit(v('unit')), size: v('size'), people: v('people'), name: v('name'), ic: ic(v('ic')), plate: v('plate'), mail: v('mail'), book: v('book').toUpperCase(), from: v('from'), to: v('to') };
  if (!isUnit(d.unit)) return bad('h-unit', 'herr', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!d.people) return bad('h-people', 'herr', t('Choose how many people are staying.', 'Pilih berapa orang yang menginap.')); if (!d.name) return bad('h-name', 'herr', t('Enter your full name.', 'Isi nama penuh.')); if (!okIc(d.ic)) return bad('h-ic', 'herr', t(...MSG.ic)); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.mail)) return bad('h-mail', 'herr', t('Check the email address. The pass is sent there.', 'Semak alamat email. Pas dihantar ke situ.')); if (!/^[A-Z0-9]{5}$/.test(d.book)) return bad('h-book', 'herr', t(...MSG.book)); if (!d.from || !d.to || d.to <= d.from) return bad('h-to', 'herr', t('Check-out must be after check-in.', 'Tarikh keluar mesti selepas tarikh masuk.')); if (!$('h-ok').checked) return bad('h-ok', 'herr', t('Please tick the agreement.', 'Sila tanda persetujuan.'));
  try { sent(await hold(e.submitter, () => api('stay', d)), d) } catch (x) { bad({ unit: 'h-unit', full: 'h-unit', unlisted: 'h-unit', ic: 'h-ic', mail: 'h-mail', book: 'h-book', dates: 'h-to' }[x.code], 'herr', why(x)) }
};
function sent(r, d) {
  $('sf').hidden = true; const b = $('sd'); b.hidden = false; b.className = 'stackv';
  b.innerHTML = r.sent ? `<h2>${t('Check your email', 'Semak email anda')}</h2><p>${t('Your pass was sent to ', 'Pas anda dihantar ke ')}<b style="overflow-wrap:anywhere">${esc(r.mail)}</b>. ${t('If it is not there in a few minutes, look in the spam folder.', 'Kalau tiada dalam beberapa minit, semak folder spam.')}</p>` : r.code ? `<h2>${t('Keep this pass', 'Simpan pas ini')}</h2><p>${t('We could not send the email. Take a screenshot of this page and show it to the guard.', 'Email tidak dapat dihantar. Ambil screenshot skrin ini dan tunjuk kepada guard.')}</p><div class="pass"><div class="qr">${qr(r.code)}</div><div>${t('Pass code', 'Kod pas')}<strong>${esc(r.code)}</strong>${esc(d.unit)}<br>${t('until', 'hingga')} ${dm(d.to)}, 12:00</div></div>` : `<h2>${t('The email was not sent', 'Email tidak dihantar')}</h2><p>${t('Try again later, or show your IC to the guard.', 'Cuba sebentar lagi, atau tunjuk IC kepada guard.')}</p>`;
  if (r.key && !r.code) b.insertAdjacentHTML('beforeend', `<form id="fx" class="stackv" novalidate><label><b>${t('Wrong email? Type the correct one', 'Email salah? Taip yang betul')}</b><input id="fx-mail" type="email" maxlength="120"></label><p class="warn" id="fxe" role="alert" hidden></p><button class="b">${t('Send again', 'Hantar semula')}</button></form>`);
  b.insertAdjacentHTML('beforeend', `<button class="b p" id="more">${t('Register another group', 'Daftar kumpulan lain')}</button>`);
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
let fullG = 0, acts = 0, held = null; // acts: saves made on this phone; held: a newer list kept aside while a record is open
// every 4 seconds: has anything changed? The lists come only when it has, or once a minute to be sure.
async function loadG(beat) {
  clearTimeout(timer); if (view != 'guard') return;
  if (!document.hidden) try { const quick = beat === true && G?.c && Date.now() - fullG < 60000, was = acts, r = await api(quick ? 'beat' : 'gstate', quick ? { c: G.c } : {}, store.get('guard') ? 'guard' : 'office'); lastG = Date.now(); if (failed) bar(''); failed = false; if (r.same) $('fresh').textContent = t('Updated ', 'Dikemas kini ') + tm(lastG); else if (was != acts) { if (G) G.c = ''; else G = r } else if ($('dlg').open && G && beat === true) { held = { r, acts }; G.c = r.c; G.queue = r.queue; fullG = lastG; ring() } else { G = r; held = null; fullG = lastG; bar(''); if (view == 'guard') { drawG(); needGuard(); ring() } } } catch (x) { if (view != 'guard') return; failed = true; bar(lastG ? t('Not updated since ', 'Tidak dikemas kini sejak ') + tm(lastG) + '. ' + why(x) : why(x), t('Try again', 'Cuba lagi'), () => loadG()) }
  if (view == 'guard') { clearTimeout(timer); timer = setTimeout(() => loadG(true), failed ? 8000 : 4000) }
}
// someone registered by QR: say so wherever the guard is on the screen. What is typed in New entry stays.
const rung = new Set; let snd = null;
addEventListener('pointerdown', () => { try { snd ||= new AudioContext; if (snd.state == 'suspended') snd.resume() } catch { } });
function ring() {
  const N = G.queue.filter(w => !rung.has(w.key)); G.queue.forEach(w => rung.add(w.key));
  if (N.length) {
    navigator.vibrate?.([200, 100, 200]); try { if (snd?.state == 'running') [0, .22].forEach((d, i) => { const o = snd.createOscillator(), g = snd.createGain(); o.frequency.value = i ? 1180 : 880; g.gain.setValueAtTime(.25, snd.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, snd.currentTime + d + .2); o.connect(g).connect(snd.destination); o.start(snd.currentTime + d); o.stop(snd.currentTime + d + .2) }) } catch { }
    const w = N[N.length - 1]; $('ring').dataset.k = w.key; $('ringt').innerHTML = `<b>${t('New visitor waiting', 'Pelawat baharu menunggu')}</b><br>Q${esc(w.no)} · ${esc(w.unit)} · ${esc(w.name)}`; $('ringb').textContent = t('Show', 'Tunjuk'); $('ring').hidden = false;
  }
  if (!G.queue.some(w => w.key == $('ring').dataset.k)) $('ring').hidden = true;
}
$('ringb').onclick = () => { $('ring').hidden = true; $('wq').scrollIntoView({ block: 'start' }) };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (view == 'guard') loadG(); if (view == 'walk-in') poll(); if (view == 'office' && !$('dlg').open) { loadO(); loadW() } update() } });
const Gapi = (a, d) => api(a, { ...d, by: by().name }, store.get('guard') ? 'guard' : 'office');
async function act(a, d) { try { acts++; const r = await Gapi(a, d); acts++; return r } catch (x) { if (x.code == 'gone') loadG(); throw x } }
const hello = g => { const n = G.inside.length + insideN(G.stays); if (!n) return false; dlg(`<h2>${t('Hello ', 'Hai ')}${esc(g)}</h2><p>${t(`${n} visitors are still recorded as inside.`, `${n} pelawat masih direkod di dalam.`)} ${G.inside.filter(late).length ? t('Check the ones in red first.', 'Semak yang merah dahulu.') : ''}</p>`, [[t('OK', 'OK'), null, 'p']]); return true };
const duty = g => { store.set('duty', JSON.stringify({ name: g, shift: shift() })); drawG() };
function needGuard() { if ($('dlg').open) return; if (G.me) { const d = by(); if (d.name != G.me || d.shift != shift()) { duty(G.me); hello(G.me) } } else if (by().shift != shift()) swap(true) }
function swap(must, all) { const now = shift().endsWith('M') ? 'Day' : 'Night'; all ||= !G.guards.some(g => g.s == now); dlg(`<h2>${t('Who is on duty?', 'Siapa bertugas?')}</h2><p>${t('Tap your name. Every entry carries this name until the next shift.', 'Tekan nama anda. Setiap rekod guna nama ini sehingga shift seterusnya.')}</p>`, [...G.guards.filter(g => all || g.s == now).map(g => [g.n, () => { duty(g.n); if (must && hello(g.n)) return false }, g.n == by().name ? 'p' : '']), ...(all || G.guards.every(g => g.s == now) ? [] : [[t('Someone from the other shift', 'Guard dari shift lain'), () => { swap(must, true); return false }]]), ...(must ? [] : [[t('Cancel', 'Batal')]])]) }
$('swap').onclick = () => G && swap();
const span2 = ms => { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + t(' d ', ' hari ') + h % 24 + t(' h', ' jam') : h ? h + t(' h ', ' jam ') + m % 60 + ' min' : m + ' min' }, dur = r => span2((r.out || Date.now()) - r.at);
const late = r => !r.night && day(r.at) < today();
const over = s => today() > s.to || today() == s.to && minute() >= 720, soon = s => today() < s.from, dead = s => s.st != 'Active', done = s => s.st == 'Checked out';
const sst = s => done(s) ? t('Checked out', 'Sudah check out') : dead(s) ? t('Pass cancelled', 'Pas dibatalkan') : over(s) ? s.inside ? t('Not left, pass ended', 'Belum keluar, pas tamat') : t('Stay ended', 'Penginapan tamat') : !s.ok ? t('Waiting for ID check', 'Menunggu semakan IC') : s.inside ? s.n > 1 ? t(`${s.in} of ${s.n} inside`, `${s.in} daripada ${s.n} di dalam`) : t('Inside', 'Di dalam') : t('Out for now', 'Keluar sekejap');
const hit = (o, q) => { q = flat(q); return !q || [o.name, o.plate, o.unit, o.code, o.card, ...(o.cards || [])].some(x => flat(x).includes(q)) };
const covers = p => p.from <= today() && today() <= p.to && !(p.to > p.from && dow(today()) == 0), span = p => dm(p.from) + (p.to > p.from ? ' – ' + dm(p.to) : '');
const none = (en, bm) => `<p class="mut">${!$('find').value.trim() && en ? t(en, bm) : t('No one matches your search.', 'Tiada padanan dengan carian.')}</p>`;
const pline = (p, o) => `<div class="item gi"><span class="ic kd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z" fill="currentColor" fill-rule="evenodd"/></svg></span><div><b style="font-size:19px">${esc(p.unit)}</b> <span class="tag">${t('Has permit', 'Ada permit')}</span><br><span class="mut">${o || p.to > p.from ? t('For ', 'Untuk ') + span(p) + ' · ' : ''}${t('added ', 'dimasukkan ')}${day(p.at) == today() ? '' : dt(p.at) + ' '}${tm(p.at)}</span></div><button class="b ${o ? '' : 'p'}" data-p="${esc(p.id)}">${t('View permit', 'Lihat permit')}</button></div>`;
function drawG() {
  const n = my(Date.now()).getUTCHours(); $('who').textContent = t('On duty: ', 'Bertugas: ') + (by().name || '—') + ' · ' + (n >= 7 && n < 19 ? t('morning shift 7am–7pm', 'shift pagi 7am–7pm') : t('night shift 7pm–7am', 'shift malam 7pm–7am')); $('swap').hidden = !!G.me; clock(); $('fresh').textContent = t('Updated ', 'Dikemas kini ') + tm(lastG);
  const car = mode == 'car'; $('m-car').setAttribute('aria-pressed', car); $('m-walk').setAttribute('aria-pressed', !car); $('snap').className = car ? '' : 'one'; for (const i of ['cap-pl', 'l-plate', 'l-bay']) $(i).hidden = !car; const gb = $('go').firstElementChild; if (!gb.disabled) gb.textContent = car && G.passes ? t('Scan pass', 'Imbas pas') : t('Let in', 'Benarkan masuk'); advise();
  $('wq').innerHTML = G.queue.length ? `<div class="cd"><h2 style="margin-bottom:10px">${t('Walk-ins waiting', 'Pelawat QR menunggu')}</h2>${G.queue.map(w => `<div class="item gi">${icon(kind(w))}<div><b>Q${esc(w.no)} · ${esc(w.unit)}</b><br>${esc(w.name)}<br>${w.plate ? `<span class="plate">${esc(w.plate)}</span>` : `<span class="mut">${t('On foot', 'Jalan kaki')}</span>`}</div><button class="b p" data-q="${esc(w.key)}">${t('Check ID', 'Semak IC')}</button></div>`).join('')}</div>` : `<div class="cd"><h2>${t('Walk-ins waiting', 'Pelawat QR menunggu')}</h2><p class="mut" style="margin-top:6px">${t('No one is waiting.', 'Tiada yang menunggu.')}</p></div>`;
  const f = $('find').value; $('cnt').textContent = G.inside.length + insideN(G.stays);
  $('inside').innerHTML = G.inside.filter(r => hit(r, f)).sort((a, b) => late(b) - late(a) || b.at - a.at).map(r => `<div class="item gi">${icon(kind(r))}<div class="tapd" data-d="${esc(r.code)}">${r.plate ? `<span class="plate">${esc(r.plate)}</span> ` : ''}<b>${esc(r.unit)}</b><br>${esc(r.name)}<br><span class="${late(r) ? 'late' : 'mut'}">${late(r) ? t('Overstayed, in since ', 'Lebih masa, masuk ') + dt(r.at) + ' ' : t('in since ', 'masuk ')}${tm(r.at)} · <b data-since="${+r.at}">${dur(r)}</b> · ${esc(r.code)}</span>${r.card ? '<br><span class="tag">' + t('Pass ', 'Pas ') + esc(r.card) + '</span>' : ''}</div><div class="row"><button class="b" data-d="${esc(r.code)}">${t('Details', 'Butiran')}</button><button class="b" data-out="${esc(r.code)}">${t('Check out', 'Keluar')}</button></div></div>`).join('') || none('No visitors inside now.', 'Tiada pelawat di dalam sekarang.');
  $('stg').innerHTML = G.stays.filter(s => (s.inside || s.cards?.length || !dead(s) && !over(s)) && hit(s, f)).sort((a, b) => (over(b) || dead(b)) - (over(a) || dead(a)) || b.inside - a.inside || a.from.localeCompare(b.from)).map(s => `<div class="item gi">${icon('s')}<div>${s.plate ? `<span class="plate">${esc(s.plate)}</span> ` : ''}<b>${esc(s.unit)}</b><br>${esc(s.name)}${s.n > 1 ? ' · ' + t(s.n + ' people', s.n + ' orang') : ''}<br><span class="${over(s) || dead(s) ? 'late' : 'mut'}">${sst(s)} · ${soon(s) ? t('from ', 'mulai ') + dm(s.from) : t('until ', 'hingga ') + dm(s.to)} · ${esc(s.code)}</span>${s.cards?.length ? '<br><span class="tag">' + t('Pass ', 'Pas ') + esc(s.cards.join(', ')) + '</span>' : ''}</div><div class="row"><button class="b ${s.ok && !s.inside && !soon(s) ? 'p' : ''}" data-g="${esc(s.code)}">${(dead(s) || over(s)) && !s.inside ? t('View', 'Lihat') : soon(s) ? t('View', 'Lihat') : !s.ok ? t('Check ID', 'Semak IC') : s.inside ? s.in < s.n ? t('In / Out', 'Masuk / Keluar') : t('Out for now', 'Keluar sekejap') : t('In', 'Masuk')}</button>${s.ok ? `<button class="b" data-ge="${esc(s.code)}">${t('Check out', 'Check out')}</button>` : ''}</div></div>`).join('') || none('No guests have registered a stay. Short-stay guests entered by a guard are under Inside now.', 'Tiada tetamu yang daftar menginap. Tetamu short-stay yang guard masukkan ada dalam Masih di dalam.');
  const pn = G.permits.filter(covers).length, ins = G.inside.length + insideN(G.stays);
  $('gn').innerHTML = [['new', t('New entry', 'Kemasukan'), 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', 0], ['wait', t('Waiting', 'Menunggu'), 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M11 6v7l5 3 1-1.7-4-2.3V6z', G.queue.length], ['scan', t('Scan pass', 'Imbas pas'), 'M3 3h7v7H3zM5 5v3h3V5zM14 3h7v7h-7zM16 5v3h3V5zM3 14h7v7H3zM5 16v3h3v-3zM14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z', 0], ['in', t('Inside', 'Di dalam'), KIND[0][3], ins], ['permit', t('Permits', 'Permit'), 'M5 2h10l4 4v16H5zM8 9v2h8V9zM8 13v2h8v-2zM8 17v2h5v-2z', pn], ['hist', t('History', 'Sejarah'), 'M12 3a9 9 0 1 1-8.5 6l1.9.7A7 7 0 1 0 12 5v3L7.5 4 12 0zM11 8h2v4.5l3.2 2-1 1.6L11 13.6z', 0], ['stay', t('Short stay', 'Short-stay'), 'M2 5h3v8h17v7h-3v-3H5v3H2zM11 7h7a4 4 0 0 1 4 4v1H11zM7.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5', 0]].map(x => `<button data-go="${x[0]}" class="${x[0] == 'scan' ? 'sc' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x[2]}" fill="currentColor" fill-rule="evenodd"/></svg><span>${x[1]}</span>${x[3] ? `<i>${x[3]}</i>` : ''}</button>`).join('');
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
// overnight visitors: why they stay decides the category
const stays = () => /Visitor|Others|Short-stay/.test($('e-type').value);
function stayQ(from) {
  const ty = $('e-type'), ni = $('e-night'), st = $('e-stay'), S = TYPES[7][0], V = TYPES[0][0];
  if (from == 'type' && ty.value == S) ni.value = '1';
  if (from == 'type' && ty.value != S && st.value == STAYS[2][0]) { ni.value = ''; st.value = '' }
  if (from == 'night' && !ni.value) { st.value = ''; if (ty.value == S) ty.value = V }
  if (from == 'stay' && st.value == STAYS[2][0]) ty.value = S;
  if (from == 'stay' && st.value && st.value != STAYS[2][0] && ty.value == S) ty.value = V;
  $('l-stay').hidden = !(ni.value && stays()); if ($('l-stay').hidden) st.value = ''; advise();
}
const visiting = () => { $('e-type').value = TYPES[0][0]; $('e-night').value = ''; $('e-stay').value = ''; stayQ() };
$('e-type').addEventListener('change', () => stayQ('type')); $('e-night').addEventListener('change', () => stayQ('night')); $('e-stay').addEventListener('change', () => stayQ('stay'));
function clear() { $('ef').reset(); setTimeout(stayQ); wait = null; $('err').hidden = true; for (const k of ['id', 'pl']) { seq[k]++; $('s-' + k).textContent = '' } $('pic-pl').innerHTML = picPl }
const form = () => ({ key: wait || undefined, name: $('e-name').value.trim(), ic: ic($('e-ic').value), plate: mode == 'car' ? $('e-plate').value : '', unit: unit($('e-unit').value), tel: $('e-tel').value.trim(), type: $('e-type').value, bay: mode == 'car' ? $('e-bay').value : '', mail: $('e-mail').value.trim(), night: !!$('e-night').value, stay: $('e-stay').value, rem: $('e-rem').value.trim() });
function take(w) { $('ring').hidden = true; clear(); mode = w.plate ? 'car' : 'walk'; wait = w.key; $('e-plate').value = plate(w.plate || ''); $('e-name').value = w.name; $('e-ic').value = w.ic; $('e-tel').value = w.tel; $('e-mail').value = w.mail || ''; $('e-unit').value = w.unit; $('e-type').value = w.type; $('e-night').value = w.stay ? '1' : ''; $('e-stay').value = w.stay || ''; drawG(); setTimeout(stayQ); $('s-id').textContent = t('From QR. Compare with the IC.', 'Dari QR. Banding dengan IC.'); $('gd').scrollIntoView() }
async function enter(d) { const r = await act('enter', d); if (r.v.st == 'Inside') G.inside.push(r.v); G.queue = G.queue.filter(q => q.key != d.key); clear(); drawG(); show(r.v, true, r) }
$('ef').onsubmit = async e => { e.preventDefault(); $('err').hidden = true; const d = form(); if (!d.name) return bad('e-name', 'err', t('Enter the visitor’s name.', 'Isi nama pelawat.')); if (!okIc(d.ic)) return bad('e-ic', 'err', t(...MSG.ic)); if (mode == 'car' && !flat(d.plate)) return bad('e-plate', 'err', t('Enter the vehicle number.', 'Isi no. plat.')); if (!okUnit(d.unit)) return bad('e-unit', 'err', t('Enter the unit like A-08-07.', 'Isi unit seperti A-08-07.')); if (!$('l-stay').hidden && !d.stay) return bad('e-stay', 'err', t('Ask why they are staying the night.', 'Tanya kenapa mereka bermalam.')); if (!$('e-ok').checked) return bad('e-ok', 'err', t('Confirm with the resident first.', 'Sahkan dengan penghuni dahulu.')); if (d.mail && !isMail(d.mail)) return bad('e-mail', 'err', t(...MSG.mail)); if (mode == 'car' && G.passes) return givePass(d); try { await hold([e.submitter, $('refuse')], () => enter(d)) } catch (x) { bad({ unit: 'e-unit', ic: 'e-ic', name: 'e-name', mail: 'e-mail' }[x.code], 'err', why(x)) } };
$('refuse').onclick = () => { const d = form(); if (!d.name && !flat(d.plate)) return bad('e-name', 'err', t('Enter a name or plate first.', 'Isi nama atau plat dahulu.')); dlg(`<h2>${t('Why is entry refused?', 'Kenapa ditolak?')}</h2><label><b>${t('Reason', 'Sebab')}</b><select id="why">${[['Resident not reachable', 'Penghuni tidak dapat dihubungi'], ['Resident did not agree', 'Penghuni tidak benarkan'], ['Would not show ID', 'Enggan tunjuk IC'], ['On watch list', 'Dalam senarai perhatian'], ['Other', 'Lain-lain']].map(x => `<option value="${x[0]}">${t(...x)}</option>`).join('')}</select></label>`, [[t('Refuse entry', 'Tolak kemasukan'), async () => { await enter({ ...d, refuse: true, rem: [$('why').value, d.rem].filter(Boolean).join('. ') }); return false }, 'r'], [t('Cancel', 'Batal')]]) };
// ---- physical pass: scanned before it is handed over
const passBanner = (c, h, p) => `<div class="pv ${c}"><b>${h}</b><span>${p}</span></div>`;
// which colour of pass to hand over, said before the scan: on the entry form and again on the camera screen
const TIP = {
  V: ['Give a PURPLE pass', 'Beri pas UNGU', 'V: visitors, family, friends, deliveries', 'V: pelawat, keluarga, kawan, penghantaran'],
  C: ['Give a YELLOW pass', 'Beri pas KUNING', 'C: contractors, movers, home services', 'C: kontraktor, pemindah, servis rumah'],
  S: ['Give a GREEN pass', 'Beri pas HIJAU', 'S: only guests sleeping here on a booking (Airbnb, short stay)', 'S: hanya tetamu yang bermalam dengan tempahan (Airbnb, short stay)']
};
const tip = (k, plus = '') => `<div class="pk p${k} tip"><i aria-hidden="true">${k}</i><div><b>${t(TIP[k][0], TIP[k][1])}</b><span>${t(TIP[k][2], TIP[k][3])}${plus}</span></div></div>`;
function advise() {
  const k = pkind($('e-type').value); $('adv').innerHTML = mode != 'car' || !G?.passes ? '' : tip(k) + (k == 'S' ? `<p class="advq">${t('Only visiting, not sleeping here on a booking?', 'Datang melawat sahaja, bukan bermalam dengan tempahan?')} <button type="button" class="b" id="adv-v">${t('Change to Visitor', 'Tukar kepada Pelawat')}</button></p>` : '');
  if ($('adv-v')) $('adv-v').onclick = visiting;
}
function givePass(d) {
  const k = pkind(d.type), finish = async pass => { try { await enter({ ...d, pass }); return true } catch (x) { if (['pbad', 'ptype', 'pused', 'net', 'busy', 'server'].includes(x.code)) throw x; $('dlg').close(); bad({ unit: 'e-unit', ic: 'e-ic', name: 'e-name', mail: 'e-mail' }[x.code], 'err', why(x)) } };
  passCam(t('Scan the pass to give', 'Imbas pas yang akan diberi'), tip(k), finish, [...(k == 'S' ? [[t('Only visiting: give purple', 'Melawat sahaja: beri ungu'), () => { visiting(); Object.assign(d, { type: TYPES[0][0], night: false, stay: '' }); setTimeout(() => givePass(d)); return false }]] : []), [t('Let in without a pass', 'Benarkan masuk tanpa pas'), async () => { d.rem = [d.rem, 'No pass given'].filter(Boolean).join('. '); await finish(''); return false }]], k);
  Gapi('check', d).catch(x => { const f = { unit: 'e-unit', ic: 'e-ic', name: 'e-name' }[x.code]; if (f && $('pcam')) { $('dlg').close(); bad(f, 'err', why(x)) } });
}
// camera for the pass QR; on(code) throws to keep scanning
function passCam(title, note, on, more, kind) {
  dlg(`<h2>${title}</h2>${note}<div class="live qrv"><video id="pcam" playsinline muted></video><i></i></div><p id="pst" class="lst" role="status">${t('Hold the pass QR in the frame.', 'Halakan QR pas dalam bingkai.')}</p>`, [...more, [t('Cancel', 'Batal')]], true);
  let busy = false; const stop = qrCam($('pcam'), async c => {
    if (busy) return; const st = $('pst'); st.className = 'lst'; if (!isPass(c)) { st.className = 'lst late'; st.textContent = t('This is not a Tiara Imperio pass.', 'Ini bukan pas Tiara Imperio.'); return }
    busy = true; navigator.vibrate?.(60); st.textContent = t('Checking the pass…', 'Menyemak pas…'); const p = await known(c), box = $('pcam')?.parentElement; if (!box) return;
    if (p && p.type != kind && p.st != 'Cancelled') { st.className = 'lst late'; st.textContent = why({ code: 'ptype', d: { no: p.no, want: kind } }); busy = false; return }
    const ok = p?.st == 'Free'; if (ok) { box.hidden = true; box.insertAdjacentHTML('afterend', `<div id="pok">${passBanner('ok', t('Pass ', 'Pas ') + esc(p.no), t('Genuine pass. Saving the record…', 'Pas sah. Menyimpan rekod…'))}</div>`); st.textContent = ''; for (const b of $('da').children) b.disabled = true }
    try { await on(c); if (p) markGiven(p.no) } catch (x) { $('pok')?.remove(); if ($('pst')) { box.hidden = false; for (const b of $('da').children) b.disabled = false; $('pst').className = 'lst late'; $('pst').textContent = why(x) } } finally { busy = false }
  }, () => { $('pst').className = 'lst late'; $('pst').textContent = t('The camera is not available. Allow camera access for this site.', 'Kamera tidak tersedia. Benarkan akses kamera untuk laman ini.') }); onclose = stop;
}
// QR reader: ZXing (WebAssembly) is quick and copes with blur, tilt and glare; jsQR is the spare
let reader;
const qrReader = () => reader ||= (async () => {
  if (window.jsQR) return;
  try { await script('lib/zx/reader.js'); await ZXingWASM.prepareZXingModule({ overrides: { locateFile: f => 'lib/zx/' + f }, fireImmediately: true }) } catch { window.ZXingWASM = null; await script('lib/jsQR.js') }
})().catch(x => { reader = null; throw x });
const readQR = async im => window.jsQR ? jsQR(im.data, im.width, im.height, { inversionAttempts: 'dontInvert' })?.data : (await ZXingWASM.readBarcodes(im, { formats: ['QRCode'], tryHarder: true, tryInvert: false, maxNumberOfSymbols: 1 }))[0]?.text;
function qrCam(v, hit, dead) {
  let live = true, stream = null; (async () => {
    try {
      const ready = qrReader(), m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (!live) return m.getTracks().forEach(x => x.stop()); stream = m; v.srcObject = m; await v.play();
      const tr = m.getVideoTracks()[0]; if (tr.getCapabilities?.().focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { });
      await ready; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let last = '', when = 0, n = 0;
      const look = async () => {
        if (!live) return;
        if (v.videoWidth) try {
          // the middle at full detail, then the whole picture, in turn
          const W = v.videoWidth, H = v.videoHeight, mid = n++ % 2 == 0, w = mid ? Math.min(W, H) * .8 : W, h = mid ? w : H, s = Math.min(1, (mid ? 720 : 1280) / Math.max(w, h)); c.width = w * s; c.height = h * s; x.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height);
          const d = (await readQR(x.getImageData(0, 0, c.width, c.height)))?.trim(); if (live && d && (d != last || Date.now() - when > 2500)) { last = d; when = Date.now(); hit(d) }
        } catch { }
        setTimeout(look, window.jsQR ? 60 : 15)
      }; look();
    } catch { if (live) dead() }
  })(); return () => { live = false; stream?.getTracks().forEach(x => x.stop()) };
}
// the phone knows the prints (hashes) of our passes, so a pass is recognised without waiting for Google
async function known(c) { try { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c.toUpperCase()))), h = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 16); return G?.pk?.find(p => p.h == h) } catch { } }
const markGiven = no => { const p = G?.pk?.find(x => x.no == no); if (p) { p.st = 'Out'; p.at = Date.now(); delete p.plate; p.ref = (G.inside.find(x => x.card == no) || G.stays.find(x => x.cards?.includes(no)))?.code } };
// the emailed pass of a visitor
async function codeLook(c) {
  $('cams').className = 'mut'; $('cams').textContent = t('Checking the pass…', 'Menyemak pas…'); const li = G.inside.find(x => x.code == c), lg = !li && (G.gone || []).filter(x => x.code == c).pop(); let r; try { r = li ? { v: li, again: li.night || dt(li.at) == dt(Date.now()) } : lg ? { v: lg, again: true } : await Gapi('code', { code: c }) } catch (x) { if ($('cams')) { $('cams').className = 'warn'; $('cams').textContent = why(x) } return }
  if (!$('cams')) return; const v = r.v; if (!v) { $('cams').className = 'warn'; $('cams').textContent = c + ': ' + t('no active pass with this code.', 'tiada pas aktif dengan kod ini.'); return }
  const live = G.inside.find(x => x.code == c), w = watch(v.plate, v.unit, v.ic), who = rowsDl([[t('Name', 'Nama'), v.name], ['Unit', v.unit], [t('NRIC / passport', 'IC / pasport'), v.ic], [t('Type', 'Jenis'), say(TYPES, v.type)], ...(v.plate ? [[t('Vehicle', 'Kenderaan'), v.plate]] : []), ...(live?.card ? [[t('Car pass', 'Pas kereta'), live.card]] : []), [t('Last in', 'Masuk terakhir'), dt(v.at) + ' ' + tm(v.at)], ...(v.out ? [[t('Last out', 'Keluar terakhir'), dt(v.out) + ' ' + tm(v.out)]] : [])]);
  const head = `<h2>${t('Visitor pass', 'Pas pelawat')} ${esc(c)}</h2>${w.length ? `<p class="warn">${esc(w.map(x => t('Watch list: ', 'Senarai perhatian: ') + x).join(' '))}</p>` : ''}`, inn = async (x = {}) => { const n = await act('again', { code: c, ...x }); G.inside = G.inside.filter(x => x.code != c); G.inside.push(n.v); drawG() };
  if (!r.again && !live) return dlg(head + passBanner('end', t('This pass has ended', 'Pas ini dah tamat'), t('The visitor must register again.', 'Pelawat perlu daftar semula.')) + who, [[t('Close', 'Tutup'), null, 'p']]);
  dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), live ? t('Recorded as inside now.', 'Direkod masih di dalam.') : t('Compare the name and last 4 digits with the IC.', 'Banding nama dan 4 digit akhir dengan IC.')) + who, live ? [[t('Leaving now', 'Keluar sekarang'), async () => { if (live.plate || live.card) { setTimeout(() => leave(live)); return false } await act('out', { code: c }); G.inside = G.inside.filter(x => x != live); drawG() }, 'p'], ...(r.again ? [[t('Coming in again', 'Masuk semula'), () => inn()]] : []), [t('Close', 'Tutup')]] : v.plate && G.passes ? [[t('With the car: scan pass', 'Dengan kereta: imbas pas'), () => { const k = pkind(v.type); setTimeout(() => passCam(t('Scan the pass to give', 'Imbas pas yang akan diberi'), tip(k), async pass => { await inn({ pass }); show(G.inside.find(x => x.code == c), true) }, [], k)); return false }, 'p'], [t('On foot, let in', 'Jalan kaki, benarkan masuk'), () => inn({ foot: true })], [t('Close', 'Tutup')]] : [[t('ID matches, let in', 'IC sepadan, benarkan masuk'), () => inn(), 'p'], [t('Close', 'Tutup')]]);
}
// any pass, any time: whose is it, and is that person still inside?
async function localPass(c) {
  const k = await known(c); if (!k) return; if (k.st == 'Free') return { st: 'free', no: k.no, type: k.type }; if (k.st != 'Out') return;
  const v = G.inside.find(x => x.code == k.ref && x.card == k.no), s = G.stays.find(x => x.code == k.ref && x.cards?.includes(k.no) && !dead(x) && !over(x));
  if (v) return { st: 'out', no: k.no, type: k.type, name: v.name, unit: v.unit, plate: v.plate, at: k.at || v.at, v }; if (s && k.plate != null) return { st: 'out', no: k.no, type: k.type, name: s.name, unit: s.unit, plate: k.plate, at: k.at || s.first, s: s.code };
}
async function passLook(c) {
  const p = await localPass(c) || await Gapi('pass', { pass: c }), back = async () => { await act('passBack', { no: p.no }); loadG() }, head = `<h2>${t('Pass ', 'Pas ')}${esc(p.no || '')}</h2>`;
  if (p.st == 'bad') return dlg(passBanner('no', t('Pass not valid', 'Pas tidak sah'), p.no ? t(`${p.no} was cancelled by the office.`, `${p.no} telah dibatalkan oleh pejabat.`) : t('Not issued by the management. Do not accept it.', 'Bukan dikeluarkan oleh pengurusan. Jangan terima.')), [[t('Close', 'Tutup'), null, 'p']]);
  if (p.st == 'free') return dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), t('It is not with any visitor now.', 'Tiada pada mana-mana pelawat sekarang.')), [[t('Close', 'Tutup'), null, 'p']]);
  const who = rowsDl([[t('Name', 'Nama'), p.name], ['Unit', p.unit], [t('Type', 'Jenis'), t(PK[p.type][2], PK[p.type][3])], [t('Vehicle', 'Kenderaan'), p.plate || '—'], [t('Given', 'Diberi'), dt(p.at) + ' ' + tm(p.at)], ...(p.v?.out ? [[t('Left', 'Keluar'), dt(p.v.out) + ' ' + tm(p.v.out)]] : [])]);
  if (p.st == 'ended') return dlg(head + passBanner('end', t('This pass has ended', 'Pas ini dah tamat'), t('The visitor has checked out. Take the pass back.', 'Pelawat sudah direkod keluar. Ambil semula pas ini.')) + who, [[t('Pass taken back', 'Pas sudah diambil'), async () => { await back() }, 'p'], [t('Close', 'Tutup')]]);
  if (p.v) { const r = G.inside.find(x => x.code == p.v.code) || p.v; return dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), t('The visitor is still inside.', 'Pelawat masih di dalam.')) + who, [[t('Check out', 'Rekod keluar'), () => { setTimeout(() => leave(r)); return false }, 'p'], [t('Close', 'Tutup')]]) }
  const s = G.stays.find(x => x.code == p.s); dlg(head + passBanner('ok', t('Genuine pass', 'Pas sah'), s?.inside ? t('Short-stay guest, inside now.', 'Tetamu short-stay, di dalam sekarang.') : t('Short-stay guest, out at the moment.', 'Tetamu short-stay, sedang keluar.')) + (s ? who.replace('</dl>', `<dt>${t('Leaves on', 'Tarikh keluar')}</dt><dd>${dm(s.to)}</dd></dl>`) : who), [...(s ? [[t('Open guest', 'Buka tetamu'), () => { setTimeout(() => stay(s)); return false }, 'p']] : []), [t('Pass taken back', 'Pas sudah diambil'), async () => { await back() }], [t('Close', 'Tutup')]]);
}
const stat = r => ({ Inside: t('Inside', 'Di dalam'), Left: t('Left', 'Keluar'), Refused: t('Refused', 'Ditolak') })[r.st] || (r.st.startsWith('Left,') ? t('Left, time not recorded', 'Keluar, masa tidak direkod') : r.st);
function show(r, isNew, x = {}) { dlg((r.st == 'Refused' ? `<h2>${t('Entry refused', 'Kemasukan ditolak')}</h2>` : `<h2>${isNew ? t('Let in', 'Dibenarkan masuk') : t('Visitor record', 'Rekod pelawat')}</h2>${r.card && isNew ? passBanner('ok', t('Pass ', 'Pas ') + esc(r.card), t('Genuine pass. Give it to the visitor for the dashboard.', 'Pas sah. Beri kepada pelawat untuk dashboard.')) : ''}${x.sent != null ? passBanner(x.sent ? 'ok' : 'end', x.sent ? t('Pass emailed to ', 'Pas dihantar ke ') + esc(x.mail) : t('The email was not sent', 'Email tidak dihantar'), x.sent ? t('The visitor shows it every time they enter.', 'Pelawat tunjuk pas ini setiap kali masuk.') : t('Ask the visitor to take a photo of the code below.', 'Minta pelawat ambil gambar kod di bawah.')) : ''}<div class="pass"><div class="qr">${qr(r.code)}</div><div>${t('Visitor code', 'Kod pelawat')}<strong>${esc(r.code)}</strong>${r.night ? t('Overnight allowed', 'Dibenarkan bermalam') : t('Valid until ', 'Sah hingga ') + dt(r.at) + ' 23:59'}</div></div>`) + rowsDl([['Unit', r.unit || '—'], [t('Visitor', 'Pelawat'), r.name], [t('NRIC / passport', 'IC / pasport'), r.ic || '—'], [t('Contact', 'Telefon'), r.tel || '—'], [t('Type', 'Jenis'), say(TYPES, r.type)], [t('Vehicle', 'Kenderaan'), r.plate || t('On foot', 'Jalan kaki')], ...(r.bay ? [[t('Parking bay', 'Petak parkir'), say(BAYS, r.bay)]] : []), [t('Overnight', 'Bermalam'), r.night ? t('Yes', 'Ya') + (r.stay ? ', ' + say(STAYS, r.stay) : '') : t('No', 'Tidak')], ...(r.card ? [[t('Pass no.', 'No. pas'), r.card]] : []), [t('Source', 'Sumber'), r.src], [t('Remark', 'Catatan'), r.rem || '—'], [t('In', 'Masuk'), dt(r.at) + ' ' + tm(r.at) + ', ' + r.by], ...(r.st == 'Inside' ? [] : [['Status', stat(r)]]), ...(r.out ? [[t('Out', 'Keluar'), dt(r.out) + ' ' + tm(r.out) + ', ' + r.close], [t('Time inside', 'Tempoh di dalam'), dur(r)]] : [])]), [[t('Done', 'Selesai'), null, 'p'], ...(view == 'office' && r.code && r.st != 'Refused' ? [[t('Change category', 'Tukar kategori'), () => { setTimeout(() => retype(r)); return false }]] : [])]) }
// everything the guard may know about a visitor who is inside
function detail(r) {
  const w = watch(r.plate, r.unit, r.ic), tel = String(r.tel || '').replace(/[^\d+]/g, '');
  dlg(`<h2>${t('Visitor details', 'Butiran pelawat')}</h2>${w.length ? `<p class="warn">${esc(w.map(x => t('Watch list: ', 'Senarai perhatian: ') + x).join(' '))}</p>` : ''}${rowsDl([[t('Name', 'Nama'), r.name], ['Unit', r.unit], [t('Type', 'Jenis'), say(TYPES, r.type)], [t('Vehicle', 'Kenderaan'), r.plate || t('On foot', 'Jalan kaki')], [t('Car pass', 'Pas kereta'), r.card || t('None', 'Tiada')], [t('Parking bay', 'Petak parkir'), r.plate && r.bay ? say(BAYS, r.bay) : '—'], [t('NRIC / passport', 'IC / pasport'), r.ic], [t('Contact', 'Telefon'), r.tel || '—'], [t('Time in', 'Masa masuk'), dt(r.at) + ' ' + tm(r.at)], [t('Time inside', 'Tempoh di dalam'), dur(r)], [t('Overnight', 'Bermalam'), r.night ? t('Yes', 'Ya') + (r.stay ? ', ' + say(STAYS, r.stay) : '') : t('No', 'Tidak')], [t('Visitor code', 'Kod pelawat'), r.code], [t('Let in by', 'Dibenarkan oleh'), r.by || '—'], ...(r.rem ? [[t('Remark', 'Catatan'), r.rem]] : [])])}${tel ? `<p style="margin-top:14px"><a class="b" href="tel:${esc(tel)}">${t('Call visitor', 'Telefon pelawat')}</a></p>` : ''}`, [[t('Close', 'Tutup'), null, 'p'], [t('Change category', 'Tukar kategori'), () => { setTimeout(() => retype(r)); return false }], [t('Check out', 'Keluar'), () => { setTimeout(() => leave(r)); return false }]]);
}
// ---- guard: who came and who has left
let H = null, Hk = '';
async function loadH(n) {
  if (n != null) { $('hs-to').value = plus(today(), n == 1 ? -1 : 0); $('hs-from').value = plus(today(), n > 1 ? 1 - n : -n); if (n > 1) $('hs-time').value = '' }
  const from = $('hs-from').value, to = $('hs-to').value; if (!from || !to) return; const k = Hk = from + to; H = null; $('hs-list').innerHTML = ''; $('hs-n').textContent = t('Loading…', 'Memuatkan…');
  try { const r = await Gapi('history', { from, to }); if (k != Hk) return; H = r.rows; drawH() } catch (x) { if (k == Hk) $('hs-n').textContent = x.code == 'dates' ? t('Choose at most 31 days.', 'Pilih tidak lebih 31 hari.') : why(x) }
}
const gone = r => r.st.startsWith('Left');
function drawH() {
  if (!H) return; const q = flat($('hs-q').value), st = $('hs-st').value, tm1 = $('hs-time').value, one = $('hs-from').value, T = tm1 ? Date.parse(one + 'T' + tm1 + ':00+08:00') : 0;
  // with a time: everyone who was inside then, on the first day chosen. An exit that was not recorded stays in the list.
  const A = H.filter(r => (!q || [r.name, r.plate, r.unit, r.code, r.card, r.tel, (r.ic || '').slice(-4)].some(x => flat(x || '').includes(q))) && (!st || (st == 'left' ? gone(r) : st == 'in' ? r.st == 'Inside' : r.st == 'Refused')) && (!T || r.st != 'Refused' && r.at < T + 6e4 && (!r.out || r.out >= T)));
  $('hs-n').textContent = (T ? t(`Inside on ${dm(one)} at ${tm1}: `, `Di dalam pada ${dm(one)} jam ${tm1}: `) : (one == $('hs-to').value ? dm(one) : dm(one) + ' – ' + dm($('hs-to').value)) + t(', found: ', ', dijumpai: ')) + A.length + (A.length > 100 ? t('. First 100 shown, search to narrow.', '. 100 pertama ditunjuk, cari untuk kecilkan.') : '');
  $('hs-list').innerHTML = A.slice(0, 100).map(r => `<div class="item gi">${icon(kind(r))}<div class="tapd" data-h="${H.indexOf(r)}">${r.plate ? `<span class="plate">${esc(r.plate)}</span> ` : ''}<b>${esc(r.unit)}</b><br>${esc(r.name)}${r.n > 1 ? ' · ' + t(r.n + ' people', r.n + ' orang') : ''}<br><span class="mut">${t('in ', 'masuk ')}${dt(r.at)} ${tm(r.at)}${r.out ? ` · ${t('out ', 'keluar ')}${day(r.out) == day(r.at) ? '' : dt(r.out) + ' '}${tm(r.out)}` : ''}</span>${r.out ? '' : ` · <b class="${r.st == 'Inside' ? '' : 'late'}">${esc(stat(r))}</b>`}</div><button class="b" data-h="${H.indexOf(r)}">${t('Details', 'Butiran')}</button></div>`).join('');
}
function past(r) {
  const tel = String(r.tel || '').replace(/[^0-9+]/g, '');
  dlg(`<h2>${t('Visitor record', 'Rekod pelawat')}</h2>${rowsDl([[t('Name', 'Nama'), r.name], [t('NRIC / passport', 'IC / pasport'), r.ic || '—'], [t('Contact', 'Telefon'), r.tel || '—'], ['Unit', r.unit], [t('Type', 'Jenis'), say(TYPES, r.type)], ...(r.n > 1 ? [[t('People', 'Bilangan orang'), String(r.n)]] : []), [t('Vehicle', 'Kenderaan'), r.plate || t('On foot', 'Jalan kaki')], [t('Car pass', 'Pas kereta'), r.card || t('None', 'Tiada')], [t('Time in', 'Masa masuk'), dt(r.at) + ' ' + tm(r.at)], [t('Time out', 'Masa keluar'), r.out ? dt(r.out) + ' ' + tm(r.out) : stat(r)], ...(r.out ? [[t('Time inside', 'Tempoh di dalam'), dur(r)]] : []), [t('Let in by', 'Dibenarkan oleh'), r.by || '—'], ...(r.close ? [[t('Checked out by', 'Direkod keluar oleh'), r.close]] : []), [t('Visitor code', 'Kod pelawat'), r.code], ...(r.rem ? [[t('Remark', 'Catatan'), r.rem]] : [])])}<p class="mut" style="margin-top:12px">${t('For the full IC number, ask the management office.', 'Untuk no. IC penuh, minta pejabat pengurusan.')}</p>`, [[t('Close', 'Tutup'), null, 'p']]);
}
$('s-hist').addEventListener('click', e => { const b = e.target.closest('[data-hq],[data-h]'); if (!b) return; if (b.dataset.hq) loadH(+b.dataset.hq); else past(H[+b.dataset.h]) });
$('hs-from').onchange = $('hs-to').onchange = () => loadH(); $('hs-time').onchange = $('hs-st').onchange = $('hs-q').oninput = drawH;
function retype(r) {
  const P = [...TYPES].sort((a, b) => (b[0] == 'Airbnb guest') - (a[0] == 'Airbnb guest'));
  dlg(`<h2>${t('Change category', 'Tukar kategori')}</h2><p><b>${esc(r.name)}</b>, ${esc(r.unit)}<br>${t('Now: ', 'Sekarang: ')}<b>${esc(say(TYPES, r.type))}</b></p>`, [...P.filter(x => x[0] != r.type).map(x => [t(...x), async () => { if (view == 'office') { await api('fixType', { code: r.code, at: +r.at, type: x[0] }, 'office'); await loadO(); loadA(); return } const n = await act('retype', { code: r.code, type: x[0] }); Object.assign(r, n.v); const k = G.inside.find(y => y.code == r.code); if (k) Object.assign(k, n.v); drawG(); setTimeout(() => detail(r)); return false }, x[0] == 'Airbnb guest' ? 'p' : '']), [t('Cancel', 'Batal')]]);
}
// ---- office: units list; its wording comes with the data after the office signs in
let AU = null, AX = null; const AR = ['C', 'S', 'N'], AC = { C: 'hi', S: 'md', N: 'lo' }, ax = (k, n = 0) => t(AX[k][0], AX[k][1]).replace('#', n), aput = r => { AU = r.units; AX = r.txt; drawA() };
async function loadA() { if (view != 'office' || !['stay', 'view3d'].includes(tab)) return; if (tab == 'view3d') open3(); try { aput(await api('units', {}, 'office')) } catch (x) { if (!AU) $('aun').innerHTML = `<p class="warn">${esc(why(x))}</p>` } }
const AWHY = u => [u.by == 'office' ? ax('office') : '', u.said ? ax('said', u.said) : '', !u.said && u.typed ? ax('typed') : '', u.nights >= 3 ? ax('nights', u.nights) : ''].filter(Boolean).join(' · ');
function drawA() {
  draw3();
  if (!AU) { $('aun').innerHTML = `<p class="mut">${t('Loading…', 'Memuatkan…')}</p>`; return }
  const n = (s, b = '') => AU.filter(u => u.st == s && u.unit.startsWith(b)).length;
  $('aun').innerHTML = `<h2>${ax('title')}</h2><p class="mut" style="margin:6px 0 14px">${ax('sub')}</p><div class="aus">${['C', 'S'].map(s => `<div><b>${n(s)}</b><span>${ax(s)}</span><small>${t('Block A', 'Blok A')}: ${n(s, 'A')}<br>${t('Block B', 'Blok B')}: ${n(s, 'B')}</small></div>`).join('')}</div>` + ([...AU].sort((a, b) => b.fresh - a.fresh || AR.indexOf(a.st) - AR.indexOf(b.st) || a.unit.localeCompare(b.unit)).map(u => `<div class="item"><div><b>${esc(u.unit)}</b> <em class="tg ${AC[u.st]}">${ax(u.st)}</em>${u.fresh ? ` <em class="tg hi">${ax('fresh')}</em>` : ''}<br><span class="mut">${esc([AWHY(u), u.last ? t('last ', 'terakhir ') + dt(u.last) : '', u.note].filter(Boolean).join(' · '))}</span></div><button class="b" data-au="${esc(u.unit)}">${t('Open', 'Buka')}</button></div>`).join('') || `<p class="mut">${ax('none')}</p>`);
}
// ---- office: the building in 3D, fetched only when its tab is first opened
let M3 = null, M3w = null, sel3 = ''; const C3 = { C: '#dc2626', S: '#e0a100', I: '#0d8a72' }, on3 = { C: true, S: true, I: false };
async function open3() {
  if (M3) return M3.wake(), draw3(); if (M3w) return M3w; $('b3i').textContent = t('Loading the 3D model…', 'Memuatkan model 3D…');
  M3w = (async () => { try { await script('lib/b3-three.js'); await script('lib/b3-orbit.js'); await script('lib/b3-view.js?v=' + VER); M3 = B3($('b3c')); M3.onpick(id => info3(id)); M3.onitem(i => infoL(i)); M3.level(''); M3.wake(); draw3(); info3('') } catch (x) { console.error(x); $('b3i').textContent = t('The 3D model could not open. Check the internet, or this device does not support 3D.', 'Model 3D tidak dapat dibuka. Semak internet, atau peranti ini tidak menyokong 3D.') } M3w = null })();
  return M3w;
}
const in3 = () => { const m = {}; if (O) { O.log.filter(r => r.st == 'Inside').forEach(r => (m[r.unit] = m[r.unit] || []).push(r.name)); O.stays.filter(s => s.inside).forEach(s => (m[s.unit] = m[s.unit] || []).push(s.name + (s.n > 1 ? ' (' + (s.in || s.n) + ')' : ''))) } return m };
function draw3() {
  if (view != 'office' || tab != 'view3d' || !M3) return;
  $('b3m').innerHTML = LAY3.map(x => `<button type="button" class="b" data-l3="${x[0]}" aria-pressed="${x[0] == L3}">${t(x[1], x[2])}</button>`).join('');
  $('b3q').placeholder = L3 == 'unit' ? 'A-20-06' : t('Search', 'Cari'); if (L3 != 'unit') return drawL3(); $('b3x').hidden = true;
  const I = in3(), A = AU || [], n = k => k == 'I' ? Object.keys(I).length : A.filter(u => u.st == k).length, c = {};
  if (on3.I) Object.keys(I).forEach(u => c[u] = C3.I); ['S', 'C'].forEach(k => on3[k] && A.filter(u => u.st == k).forEach(u => c[u.unit] = C3[k]));
  const key = JSON.stringify(c); if (key != draw3.k) { draw3.k = key; M3.paint(c, A.filter(u => on3[u.st] && c[u.unit]).map(u => u.unit)) }
  $('b3t').textContent = AX ? ax('title') + ': ' + (n('C') + n('S')) : '';
  $('b3k').innerHTML = [...(AX ? [['C', ax('C')], ['S', ax('S')]] : []), ['I', t('Visitors inside', 'Ada pelawat')]].map(x => `<button type="button" class="b k3" data-k3="${x[0]}" aria-pressed="${on3[x[0]]}"><i style="background:${C3[x[0]]}"></i>${x[1]} (${n(x[0])})</button>`).join('');
  const v = $('b3l').value; $('b3l').innerHTML = `<option value="">${t('All levels', 'Semua tingkat')}</option>` + M3.levels.map(l => { const k = Object.keys(c).filter(u => u.split('-')[1] == l.n).length; return `<option value="${l.v}">${t('Level ', 'Tingkat ')}${l.n}${k ? ' · ' + k : ''}</option>` }).join(''); $('b3l').value = v;
  const out = Object.keys(c).filter(u => !M3.has(u)).sort(); $('b3o').textContent = out.length ? t('Not in the model (level 5): ', 'Tiada dalam model (tingkat 5): ') + out.join(', ') : '';
  info3(sel3);
}
// ---- other layers of the model. Their data comes from Google after sign-in and is never in this public code.
const LAY3 = [['unit', 'Units', 'Unit'], ['clock', 'Clocking', 'Clocking'], ['fire', 'Fire alarm', 'Penggera api'], ['card', 'Access card', 'Kad akses'], ['cctv', 'CCTV', 'CCTV']];
const LV3 = ['LG', 'G', 'M', 'P1', 'P2', 'P3', 'P4', 'L5', ...Array.from({ length: 27 }, (_, i) => 'L' + (i + 6)), 'Roof A', 'Roof B', 'C1', 'C2', 'C3', 'C4'];
const lvn = l => l == 'LG' ? t('Block C, lower ground', 'Blok C, LG') : l == 'G' ? t('Ground', 'Aras bawah') : l[0] == 'C' ? t('Block C, floor ', 'Blok C, tingkat ') + l[1] : l[0] == 'R' ? t('Roof, Block ', 'Bumbung, Blok ') + l[5] : l[0] == 'L' ? t('Level ', 'Tingkat ') + l.slice(1) + (l == 'L14' ? ' (13A)' : l == 'L24' ? ' (23A)' : '') : t('Level ', 'Aras ') + l;
let L3 = 'unit', D3 = null, I3 = {}, off3 = {}, bad3 = false, vis3 = [];
const CAT3 = {
  clock: [['A', 'Block A', 'Blok A', '#c2410c'], ['B', 'Block B', 'Blok B', '#1d4ed8'], ['R', 'Rooftop', 'Bumbung', '#7e22ce'], ['F', 'Level 5', 'Tingkat 5', '#0f766e'], ['P', 'Level M–P4', 'Aras M–P4', '#a16207'], ['G', 'Ground', 'Aras bawah', '#be123c']],
  fire: [['bg', 'Breakglass', 'Breakglass', '#d97706', /^Breakglass/], ['sd', 'Smoke / heat', 'Asap / haba', '#dc2626', /Detector/], ['ab', 'Alarm bell', 'Loceng', '#9333ea', /^Alarm/], ['ic', 'Intercom', 'Interkom', '#2563eb', /^Fireman/], ['wt', 'Pumps / water', 'Pam / air', '#0d9488', /Pump|Flow|Valve|Water/], ['ot', 'Other', 'Lain-lain', '#64748b', /./]],
  card: [['s', 'Staircase', 'Tangga', '#0f766e'], ['l', 'Lift lobby', 'Lobi lif', '#7e22ce'], ['g', 'Barrier gate', 'Palang', '#c2410c']],
  cctv: [['b', 'Driveway and gates', 'Jalan dan palang', '#2563eb'], ['d', 'Stairs and lobby', 'Tangga dan lobi', '#7e22ce'], ['l', 'Inside lifts', 'Dalam lif', '#c2410c']] };
function items3(k) {
  const C = CAT3[k], col = x => C.find(c => c[0] == x)[3];
  if (k == 'clock') return D3.clock.map(x => ({ k: x[0][0], lv: x[1], at: [[x[3], x[4]]], c: col(x[0][0]), lab: x[0] + (/[AB]/.test(x[0]) ? ' ' + x[1] : ''), no: x[0], name: x[2] }));
  if (k == 'cctv') return D3.cctv.map(x => ({ k: x[3], lv: 'G', at: [[x[1], x[2]]], c: col(x[3]), name: x[0] }));
  if (k == 'card') return [...D3.doors.map(([lv, no, p]) => { const s = p[0] == 'S' || p == 'LINK', b = /B$/.test(no) ? 'B' : 'A'; return { k: s ? 's' : 'l', lv, at: [D3.dp[p]], c: col(s ? 's' : 'l'), lab: no, h: 3.2, no, door: true, two: !s, b, name: p == 'LINK' ? 'Link bridge, Block C' : p[0] == 'S' ? 'STR.' + p.slice(1) : `Lift lobby ${b}, door ${p.slice(-1)}` } }), ...D3.gates.map(g => ({ k: 'g', lv: 'G', at: [[g[1], g[2]]], c: col('g'), lab: g[0].split(' ').map(w => w[0]).join('').toUpperCase().replace('RAVO', 'OUT'), h: 2.8, no: '', name: g[0] }))];
  const OF = { bg: [-1.3, .9], sd: [0, .9], ab: [1.3, .9], ic: [-1.3, -.9], wt: [0, -.9], ot: [1.3, -.9] }, seen = {}; let main = false;
  return D3.fire.map(f => { const c = C.find(x => x[4].test(f[0]))[0], sys = f[0].startsWith('System'); let lab, dx = OF[c][0], dy = OF[c][1]; if (f[5]) { if (sys) { if (!main) { lab = t('Main panel', 'Panel utama'); main = true; dy = 5 } } else { const q = f[4] + f[1], n = seen[q] = (seen[q] ?? -1) + 1; lab = f[3].split(' - ')[0]; dx = (f[1] == 'B' ? 1 : -1) * (6 + n * 11) } } return { k: c, lv: f[4], at: f[7].map(p => [p[1], p[2], dx, dy]), c: f[5] ? '#dc2626' : col(c), lab, no: f[2] || '', name: f[3], sys: f[0], b: f[1], bad: !!f[5], rough: /Aras sahaja|Anggaran/.test(f[6]), place: f[7].map(p => p[0]).join(', ') } });
}
async function lay3(k) {
  if (!M3 || k == L3) return; sel3 = ''; $('b3l').value = ''; $('b3q').value = ''; bad3 = false;
  if (k != 'unit' && !D3) { $('b3i').textContent = t('Loading…', 'Memuatkan…'); try { D3 = (await api('b3', {}, 'office')).d } catch (x) { $('b3i').innerHTML = `<p class="warn">${esc(why(x))}</p>`; return } }
  L3 = k; draw3.k = ''; if (k == 'unit') { M3.layer(null); draw3(); info3('') } else draw3();
}
function drawL3() {
  const k = L3, all = I3[k + L] ||= items3(k), l = $('b3l').value, q = $('b3q').value.trim().toLowerCase();
  const key = [k, l, q, bad3, L, JSON.stringify(off3)].join('|');
  if (key != draw3.k) {
    draw3.k = key; vis3 = all.filter(i => !off3[k + i.k] && (!bad3 || i.bad) && (!q || (/^\d+b?$/.test(q) ? String(i.no).toLowerCase() == q : [i.no, i.name, i.sys, i.b, i.place].join(' ').toLowerCase().includes(q))));
    const line = k == 'clock' ? ['A', 'B'].flatMap(b => { const s = vis3.filter(i => i.k == b).reverse(); return s.slice(1).map((x, n) => [s[n], x]) }) : [];
    M3.layer({ name: k, items: vis3, lines: line, walls: k == 'clock', spread: k == 'card' || k == 'cctv', c: k == 'fire', dot: k == 'cctv' ? 1.3 : .62 });
    const show = vis3.filter(i => !l || i.lv == l); infoL();
    $('b3x').hidden = !(l || q || bad3 || k == 'cctv'); $('b3x').innerHTML = show.slice(0, 200).map(i => `<button type="button" data-i3="${vis3.indexOf(i)}">${i.no ? `<b>${esc(i.no)}</b> ` : ''}${esc(i.name)}${i.sys ? ` <span class="mut">${esc(i.sys)}</span>` : ''}${i.bad ? ` <em class="tg hi">${t('Fault', 'Rosak')}</em>` : ''}</button>`).join('') || `<p class="mut" style="padding:10px 14px">${t('Nothing matches.', 'Tiada yang sepadan.')}</p>`;
  }
  $('b3t').textContent = { clock: t(`${all.length} clocking points (draft)`, `${all.length} titik clocking (draf)`), fire: t(`Fire alarm panel, status from photos on ${D3.fireDate}, not live`, `Panel penggera api, status dari gambar ${D3.fireDate}, bukan live`), card: t(`${all.filter(i => i.door).length} card doors and ${all.filter(i => !i.door).length} barrier gates`, `${all.filter(i => i.door).length} pintu kad dan ${all.filter(i => !i.door).length} palang`), cctv: t(`${all.length} cameras on the ground level`, `${all.length} kamera di aras bawah`) }[k];
  $('b3k').innerHTML = CAT3[k].map(c => `<button type="button" class="b k3" data-c3="${k + c[0]}" aria-pressed="${!off3[k + c[0]]}"><i style="background:${c[3]}"></i>${t(c[1], c[2])} (${all.filter(i => i.k == c[0]).length})</button>`).join('') + (k == 'fire' ? `<button type="button" class="b" data-bad3="1" aria-pressed="${bad3}">${t('Faults only', 'Rosak sahaja')} (${all.filter(i => i.bad).length})</button>` : '');
  const have = new Set(all.map(i => i.lv)); $('b3l').innerHTML = `<option value="">${t('All levels', 'Semua tingkat')}</option>` + LV3.filter(x => have.has(x)).map(x => `<option value="${x}">${lvn(x)}</option>`).join(''); $('b3l').value = l;
  $('b3o').textContent = { clock: t('Places outside the two zigzag routes are proposals. Confirm on site.', 'Lokasi selain dua laluan zigzag adalah cadangan. Sahkan di tapak.'), fire: t('Matched to the panel diagram. Some positions are approximate.', 'Dipadankan dengan rajah panel. Sebahagian kedudukan adalah anggaran.'), card: t('From the as-built drawings. Some positions are approximate. Later upgrades are not shown.', 'Dari pelan as-built. Sebahagian kedudukan adalah anggaran. Perubahan selepas itu tiada.'), cctv: t(D3.camNote[0], D3.camNote[1]) }[k];
}
function infoL(i) {
  if (!i) { $('b3i').innerHTML = `<span class="mut">${t('Turn with one finger, pinch to zoom, tap a point.', 'Pusing dengan satu jari, cubit untuk zoom, tekan titik.')}</span>`; return }
  const more = i.door ? (i.two ? t('Double door', 'Pintu berkembar') : t('Single door', 'Pintu tunggal')) + ' · ' + t('controller ', 'controller ') + i.no + ' · ' + t('card to enter, push button and break glass to exit', 'kad untuk masuk, butang dan break glass untuk keluar') : i.k == 'g' && L3 == 'card' ? t('Automatic barrier gate', 'Palang automatik') : L3 == 'cctv' ? (i.k == 'b' ? t('Bullet camera', 'Kamera bullet') : t('Dome camera', 'Kamera dome')) : i.sys ? [i.sys + (i.b != '-' ? ' ' + i.b : ''), i.place, i.rough ? t('approximate spot', 'kedudukan anggaran') : ''].filter(Boolean).join(' · ') : '';
  $('b3i').innerHTML = `<b style="font-size:20px">${esc([i.no, i.name].filter(Boolean).join(' · '))}</b>${i.bad ? ` <em class="tg hi">${t('Fault lamp on', 'Lampu fault menyala')}</em>` : ''}<br>${lvn(i.lv)}${more ? `<br><span class="mut">${esc(more)}</span>` : ''}`;
}
function info3(id) {
  sel3 = id; const d = id && M3?.about(id); if (!d) { $('b3i').innerHTML = `<span class="mut">${t('Turn with one finger, pinch to zoom, tap a unit.', 'Pusing dengan satu jari, cubit untuk zoom, tekan unit.')}</span>`; return }
  const u = (AU || []).find(x => x.unit == id), I = in3()[id] || [];
  $('b3i').innerHTML = `<div class="item" style="border:0;padding:0"><div><b style="font-size:20px">${esc(id)}</b> ${u ? `<em class="tg ${AC[u.st]}">${ax(u.st)}</em>` : ''} <span class="mut">${d.two ? t('2 bedroom', '2 bilik') : t('studio / 1 bedroom', 'studio / 1 bilik')}</span>${u ? `<br>${esc([AWHY(u), u.last ? t('last ', 'terakhir ') + dt(u.last) : ''].filter(Boolean).join(' · '))}` : ''}${I.length ? `<br><b>${t('Inside now: ', 'Di dalam sekarang: ')}</b>${esc(I.join(', '))}` : ''}<br><span class="mut">${t('Above ', 'Atas ')}${d.up || '–'} · ${t('below ', 'bawah ')}${d.dn || '–'} · ${t('nearest stairs ', 'tangga terdekat ')}${d.stairs}${d.guess ? '. ' + t('Position on this floor is an estimate.', 'Kedudukan di tingkat ini anggaran.') : ''}</span></div>${u ? `<button class="b" data-a3="${esc(id)}">${t('Open', 'Buka')}</button>` : ''}</div>`;
}
$('b3w').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !M3) return; const d = b.dataset; if (d.l3) return lay3(d.l3); if (d.c3) { off3[d.c3] = !off3[d.c3]; draw3() } if (d.bad3) { bad3 = !bad3; draw3() } if (d.i3) { const i = vis3[+d.i3]; M3.mark(i); infoL(i); return } if (d.k3) { on3[d.k3] = !on3[d.k3]; draw3() } if (d.v3) M3.turn(d.v3); if (d.a3) unitA(AU.find(u => u.unit == d.a3)); if (b.id == 'b3b') { const on = b.getAttribute('aria-pressed') != 'true'; b.setAttribute('aria-pressed', on); M3.body(on) } });
$('b3l').onchange = () => { if (M3) { M3.level($('b3l').value); L3 == 'unit' ? info3('') : draw3() } };
$('b3q').oninput = () => { if (!M3) return; if (L3 != 'unit') return draw3(); const v = unit($('b3q').value), d = M3.find(v); if (d) { if ($('b3l').value) $('b3l').value = 'L' + d.n; info3(v) } else if ($('b3q').value.trim()) $('b3i').textContent = t('No match yet. Type the whole unit, such as A-20-06.', 'Belum jumpa. Taip unit penuh, contoh A-20-06.'); else info3('') };
function unitA(u) {
  const set = st => async () => aput(await api('unitSet', { unit: u.unit, st, note: $('au-note').value.trim() }, 'office'));
  dlg(`<h2>${esc(u.unit)}</h2><p><em class="tg ${AC[u.st]}">${ax(u.st)}</em> ${esc(AWHY(u))}</p><label style="margin:14px 0;display:block"><b>${t('Note', 'Nota')}</b><input id="au-note" maxlength="200" autocomplete="off" value="${esc(u.note)}"></label>${u.ev.length ? `<h3 style="margin:0 0 6px;font-size:17px">${t('Guests', 'Tetamu')}</h3>${u.ev.map(e => `<p style="padding:8px 0;border-top:1px solid var(--line)"><b>${dt(e.at)}</b> ${esc(e.name)}${e.n > 1 ? ' · ' + t(e.n + ' people', e.n + ' orang') : ''}<br><span class="mut">${ax('h_' + e.how)}</span></p>`).join('')}` : ''}`, [...AR.map(s => [ax(s), set(s), s == u.st ? 'p' : '']), ...(u.by == 'office' ? [[t('Clear office decision', 'Padam keputusan pejabat'), set('')]] : []), [t('Close', 'Tutup')]]);
}
$('aun').addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (b) unitA(AU.find(u => u.unit == b.dataset.au)) });
$('auf').onsubmit = async e => { e.preventDefault(); $('auerr').hidden = true; try { await hold(e.submitter, async () => { aput(await api('unitSet', { unit: unit($('au-u').value), st: 'S', note: $('au-n').value.trim() }, 'office')) }); e.target.reset() } catch (x) { bad('au-u', 'auerr', why(x)) } };
function leave(r) { const go = (u, kept) => async () => { await act('out', { code: r.code, unknown: u, kept }); G.inside = G.inside.filter(x => x != r); drawG() }; dlg(`<h2>${t('Check out?', 'Rekod keluar?')}</h2><p>${r.plate ? `<span class="plate">${esc(r.plate)}</span> ` : ''}<b>${esc(r.name)}</b><br>${esc(r.unit)} · ${t('in since ', 'masuk ')}${dt(r.at)} ${tm(r.at)}<br>${t('Time inside: ', 'Tempoh di dalam: ')}<b data-since="${+r.at}">${dur(r)}</b></p>${r.card ? `<p class="pk p${r.card[0]}" style="margin-top:12px">${t('Take back pass ', 'Ambil semula pas ')}<b>${esc(r.card)}</b></p>` : ''}`, [[r.card ? t('Leaving, pass returned', 'Keluar, pas dipulangkan') : t('Leaving now', 'Keluar sekarang'), go(false), 'p'], ...(r.card ? [[t('Leaving, pass not returned', 'Keluar, pas tidak dipulangkan'), go(false, true), 'r']] : []), [t('Already left, time not known', 'Sudah keluar, masa tidak tahu'), go(true, !!r.card)], [t('Cancel', 'Batal')]]) }
// the guest leaves for good: "Out" is only for going out and coming back
function stayEnd(s) {
  dlg(`<h2>${t('Check out?', 'Check out?')}</h2><p><b>${esc(s.name)}</b>, ${esc(s.unit)}<br>${s.inside ? t(`${s.in} of ${s.n} still recorded inside. All will be recorded out.`, `${s.in} daripada ${s.n} masih direkod di dalam. Semua akan direkod keluar.`) + '<br>' : ''}${t('The stay ends now and the emailed pass stops working.', 'Penginapan tamat sekarang dan pas email tidak boleh digunakan lagi.')}</p>${s.cards?.length ? `<p style="margin-top:12px"><b>${t('Tick each car pass you got back', 'Tanda setiap pas kereta yang sudah dipulangkan')}</b></p>${s.cards.map(c => `<label class="chk"><input type="checkbox" class="gotp" value="${esc(c)}"><span class="pn pS">${esc(c)}</span></label>`).join('')}<p class="mut">${t('A pass left unticked is recorded as not returned.', 'Pas yang tidak ditanda direkod sebagai belum dipulangkan.')}</p>` : ''}`, [[t('Check out', 'Check out'), async () => { await act('stayEnd', { code: s.code, got: [...document.querySelectorAll('.gotp:checked')].map(x => x.value) }); if (s.st == 'Active') s.st = 'Checked out'; s.inside = false; s.in = 0; s.cards = []; s.last = Date.now(); s.lastBy = by().name; drawG(); loadG() }, 'p'], [t('Cancel', 'Batal')]]);
}
function stay(s) {
  const end = s.ok && !done(s) && (!dead(s) || s.inside || s.cards?.length) ? [[t('Check out, stay ended', 'Check out, tamat menginap'), () => { setTimeout(() => stayEnd(s)); return false }]] : [];
  const w = watch(s.plate, s.unit, s.ic).map(x => t('Watch list: ', 'Senarai perhatian: ') + x), go = (dir, n = 1) => async () => { const r = await act('move', { code: s.code, dir, n }); s.in = r.in ?? (dir == 'in' ? s.in + n : s.in - n); s.inside = s.in > 0; s.ok = true; s.last = Date.now(); s.lastBy = by().name; if (dir == 'in') s.ic = '•••• ' + s.ic.slice(-4); drawG() }, room = s.n - s.in, pick = dir => { const m = dir == 'in' ? room : s.in; if (m == 1) return go(dir)(); setTimeout(() => dlg(`<h2>${dir == 'in' ? t('How many are coming in?', 'Berapa orang masuk?') : t('How many are leaving?', 'Berapa orang keluar?')}</h2><p>${esc(s.name)}, ${esc(s.unit)}<br>${t(`${s.in} of ${s.n} inside now`, `${s.in} daripada ${s.n} di dalam sekarang`)}</p>`, [...Array.from({ length: m }, (_, i) => [String(i + 1), go(dir, i + 1), 'p']), [t('Cancel', 'Batal')]])); return false }, no = dead(s) || over(s) || soon(s);
  if (done(s)) w.push(t('This guest has checked out. The pass has ended.', 'Tetamu ini sudah check out. Pas ini sudah tamat.')); else if (dead(s)) w.push(t('This pass was cancelled. Do not let the guest in. Call the office.', 'Pas ini dibatalkan. Jangan benarkan masuk. Hubungi pejabat.')); else if (over(s)) w.push(t('This pass has ended. Call the office.', 'Pas ini sudah tamat. Hubungi pejabat.')); else if (soon(s)) w.push(t('This stay has not started yet.', 'Penginapan ini belum bermula.')); else if (!s.ok) w.push(t('First arrival: compare the name and number with the IC or passport of the person who registered.', 'Kali pertama: banding nama dan nombor dengan IC atau pasport orang yang mendaftar.'));
  dlg(`<h2>${t('Short-stay pass', 'Pas short-stay')} ${esc(s.code)}</h2>${w.length ? `<p class="warn">${esc(w.join(' '))}</p>` : `<p class="good">${t('Pass is valid', 'Pas ini sah')}</p>`}` + rowsDl([['Unit', s.unit], ...(s.cards?.length ? [[t('Car passes', 'Pas kereta'), s.cards.join(', ')]] : []), [t('Guest', 'Tetamu'), s.name], [t('People', 'Bilangan orang'), s.n > 1 ? t(`${s.n}, ${s.in} inside now`, `${s.n}, ${s.in} di dalam sekarang`) : '1'], [t('NRIC / passport', 'IC / pasport'), s.ic], [t('Vehicle', 'Kenderaan'), s.plate || t('On foot', 'Jalan kaki')], [t('Stay', 'Tempoh'), dm(s.from) + ' – ' + dm(s.to)], ['Booking ID', s.book || '—'], ['Status', sst(s)], ...(s.last ? [[t('Last movement', 'Pergerakan akhir'), dt(s.last) + ' ' + tm(s.last) + ', ' + s.lastBy]] : [])]), done(s) ? [[t('Close', 'Tutup'), null, 'p']] : s.inside ? [...(room && !no ? [[t('Coming in', 'Masuk'), () => pick('in'), 'p']] : []), [t('Going out for now', 'Keluar sekejap'), () => pick('out'), room && !no ? '' : 'p'], ...(G.passes && !no ? [[t('Give a car pass', 'Beri pas kereta'), () => { setTimeout(() => stayPass(s)); return false }]] : []), ...end, [t('Cancel', 'Batal')]] : no ? [...end, [t('Close', 'Tutup'), null, 'p']] : [[s.ok ? t('Record in', 'Rekod masuk') : t('ID matches, let in', 'IC sepadan, benarkan masuk'), () => pick('in'), 'p'], ...end, [t('Cancel', 'Batal')]]);
}
function stayPass(s) { passCam(t('Scan the pass to give', 'Imbas pas yang akan diberi'), `${tip('S', t('. One for each car.', '. Satu untuk setiap kereta.'))}<label><b>${t('Vehicle no.', 'No. plat')}</b><input id="sp-pl" maxlength="14" autocomplete="off" style="text-transform:uppercase" value="${esc(s.cards?.length ? '' : s.plate)}"></label>`, async c => { const r = await act('passStay', { code: s.code, pass: c, plate: $('sp-pl').value }); (s.cards ||= []).push(r.no); drawG(); dlg(passBanner('ok', t('Pass ', 'Pas ') + esc(r.no), t('Genuine pass. Give it to the guest for the dashboard.', 'Pas sah. Beri kepada tetamu untuk dashboard.')) + rowsDl([['Unit', s.unit], [t('Guest', 'Tetamu'), s.name], [t('Car passes', 'Pas kereta'), s.cards.join(', ')]]), [[t('Done', 'Selesai'), null, 'p']]) }, [], 'S') }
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
  const c = document.createElement('canvas'); c.width = 200; c.height = 60; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 200, 60); q.fillStyle = '#000'; q.font = '700 34px sans-serif'; q.fillText('AB 12', 30, 42); await w.recognize(c).catch(() => { }); // the first read is the slow one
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
function readName(s) {
  const L = s.toUpperCase().split(/\r?\n/).map(x => x.replace(/[^A-Z0-9@'\/.\- ]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const stop = /\b(LESEN|MEMANDU|DRIVING|LICEN[CS]E|MALAYSIA|KAD|PENGENALAN|IDENTITY|CARD|MYKAD|WARGANEGARA|NATIONALITY|KELAS|CLASS|TEMPOH|VALIDITY|ALAMAT|ADDRESS|JALAN|JLN|LORONG|TAMAN|KAMPUNG|KG|BANDAR|BLOK|BLOCK|NO|LOT|LELAKI|PEREMPUAN|ISLAM|SELANGOR|JOHOR|KEDAH|KELANTAN|MELAKA|PAHANG|PERAK|PERLIS|SABAH|SARAWAK|TERENGGANU|PUTRAJAYA|KUALA|LUMPUR|PASSPORT|PASPORT|JPJ|PENGARAH|KETUA|MSIA|COMPETENT|CDL|PDL|LDL|GDL|PSV|NAME|NAMA)\b/;
  const good = l => /^[A-Z][A-Z@'\/.\- ]+$/.test(l) && l.length >= 5 && !stop.test(l);
  const c = L.map((l, i) => ({ l: l, i: i })).filter(o => good(o.l));
  const kin = /\b(BIN|BINTI|BT|BTE|A\/L|A\/P|ANAK)\b/;
  const pick = c.find(o => kin.test(o.l) && o.l.split(' ').length > 1) || c.find(o => o.l.split(' ').length > 1);
  let name = pick ? pick.l : '';
  if (pick && L[pick.i + 1] && good(L[pick.i + 1])) name += ' ' + L[pick.i + 1];
  if (pick && kin.test(pick.l.split(' ')[0]) && L[pick.i - 1] && good(L[pick.i - 1])) name = L[pick.i - 1] + ' ' + pick.l;
  return kin.test(name) && !/(^| )[A-Z] [A-Z]( |$)/.test(name) ? name.slice(0, 80) : ''; // only a name with BIN, A/L and so on is sure enough without Google
}
async function readLive(k) {
  if (!G) return; const id = k == 'id', my1 = ++seq[k];
  dlg(`<h2>${id ? t('Scan licence or IC', 'Imbas lesen atau IC') : t('Scan number plate', 'Imbas no. plat')}</h2><div class="live ${k}"><video id="lcam" playsinline muted></video><i id="lbox"></i><button id="ltor" type="button" hidden>${t('Light', 'Lampu')}</button></div><p id="lst" role="status" class="lst">${t('Opening the camera…', 'Membuka kamera…')}</p><button type="button" id="luse" class="b p" hidden></button>`, [[t('Type it instead', 'Taip sahaja')]], true);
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
  const send = async c => Gapi('ocr', { kind: id ? 'id' : 'plate', img: await b64(await new Promise(y => c.toBlob(y, 'image/jpeg', .8))) });
  // the IC number is enough to close the camera; the name is filled in behind, unless the guard has typed it
  const later = async (no, frames) => {
    const mine = () => my1 == seq[k] && view == 'guard' && $('e-ic').value == no, st = $('s-' + k), was = $('e-name').value; st.textContent = t('IC number read. Reading the name…', 'No. IC dibaca. Membaca nama…');
    const give = n => { if (!mine()) return; if (n && $('e-name').value == was) $('e-name').value = n; warnBox(); st.textContent = $('e-name').value ? t('Read. Compare with the card.', 'Sudah dibaca. Banding dengan kad.') : t('Type the name from the card.', 'Taip nama dari kad.') };
    if (waiting) { const r = await waiting; if (r?.name) return give(r.name) }
    for (const c of frames) { if (!mine()) return; try { const r = await send(c); if (r.name) return give(r.name) } catch { } } give('')
  };
  const done = r => { if (!on || my1 != seq[k]) return; navigator.vibrate?.(120); const c = id && !r.name ? [sharp?.c || cut(1300, .06)] : []; if (id && !r.name && spare) c.push(spare); $('dlg').close(); if (id) { $('e-ic').value = r.ic; if (r.name) $('e-name').value = r.name } else $('e-plate').value = plate(r.plate); warnBox(); $('s-' + k).textContent = !id ? t('Read. Check it.', 'Sudah dibaca. Sila semak.') : t('Read. Compare with the card.', 'Sudah dibaca. Banding dengan kad.'); if (id && !r.name) later(r.ic, c) };
  let waiting = null, spare = null; const names = {};
  const ask = async () => {
    busy = true; asks++; lastAsk = Date.now(); const c = sharp?.c || cut(1300, .06); spare = c; sharp = null; waiting = send(c).catch(x => { bad = x; return null }); let bad = null;
    try {
      const r = await waiting; if (!on) return; if (!r) { if (bad?.code != 'auth') await new Promise(y => setTimeout(y, 1500)); return }
      if (!id) { vote(plate(r.plate || ''), 2); return } if (r.name) nm = r.name; if (r.ic) vote(r.ic, 2);
      const b = best(); if (b.n >= 2) done({ name: nm, ic: b.x });
    } finally { busy = false; waiting = null; lastAsk = Date.now() }
  };
  ocrEngine().then(e => w = e).catch(() => { });
  for (let i = 0; on; i++) {
    if (!v.videoWidth || document.hidden) { await new Promise(y => setTimeout(y, 150)); continue }
    // white on black first, straight; tilted and black on white only when that finds nothing
    const deg = i < 5 ? 0 : [0, 7, -7][i % 3], flip = !id && i % 4 != 3; let c = cut(id ? 1000 : 520, id ? 0 : .02); if (!id && deg) { const c2 = document.createElement('canvas'), q = c2.getContext('2d', { willReadFrequently: true }); c2.width = c.width; c2.height = c.height; q.fillStyle = '#777'; q.fillRect(0, 0, c.width, c.height); q.translate(c.width / 2, c.height / 2); q.rotate(deg * Math.PI / 180); q.drawImage(c, -c.width / 2, -c.height / 2); c = c2 } const e = prep(c, flip); if (!sharp || e > sharp.e || Date.now() - sharp.t > 2500) sharp = { e, t: Date.now(), c: cut(1300, .06) };
    if (w) try { if (w.kind != k) { await w.setParameters({ tessedit_pageseg_mode: id ? '6' : '11', tessedit_char_whitelist: id ? '' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' }); w.kind = k } const { data } = await w.recognize(c); if (!on) return; const txt = id ? data.text : data.words.filter(x => x.bbox.x0 > 4 && x.bbox.x1 < c.width - 4).map(x => x.text).join(' '); const got = id ? readIc(txt) : readPlate(txt); vote(got, !id && got && data.confidence > 82 ? 2 : 1); if (id) { const n = readName(txt); if (n) { names[n] = (names[n] || 0) + 1; if (names[n] >= 2) nm = n } } } catch { await new Promise(y => setTimeout(y, 300)) } else await new Promise(y => setTimeout(y, 200));
    const b = best(); if (b.x) { say2(t('Found. Hold still, or tap to use it.', 'Dijumpai. Jangan gerak, atau tekan untuk guna.')); const u = $('luse'); u.hidden = false; u.textContent = t('Use ', 'Guna ') + b.x; u.onclick = () => done(id ? { name: nm, ic: b.x } : { plate: b.x }) }
    if (b.n >= (id ? 2 : 3)) return done(id ? { name: nm, ic: b.x } : { plate: b.x });
    if (!busy && asks < 6 && Date.now() - lastAsk > (id ? 2000 : asks ? 2500 : 1200)) ask();
    if (!b.x && Date.now() - t0 > 14000) say2(id ? t('Not clear yet. Avoid glare and move closer, or type it.', 'Belum jelas. Elak silau dan rapatkan, atau taip.') : t('Not clear yet. Move closer, or type it.', 'Belum jelas. Rapatkan lagi, atau taip.'));
    await new Promise(y => setTimeout(y, 60));
  }
}

// live QR scan
const script = src => new Promise((y, n) => { const e = document.createElement('script'); e.src = src; e.onload = y; e.onerror = () => n(fail('net')); document.head.append(e) });
$('scan').onclick = () => {
  if (!G) return; dlg(`<h2>${t('Scan a QR pass', 'Imbas pas QR')}</h2><video id="cam" playsinline muted></video><p id="cams" class="mut" role="status" style="margin:10px 0">${t('Hold the QR in front of the camera.', 'Halakan QR ke kamera.')}</p><label><b>${t('Or type the 6-digit code', 'Atau taip kod 6 digit')}</b><input id="camc" inputmode="numeric" maxlength="6" autocomplete="off"></label>`, [[t('Close', 'Tutup')]]);
  let on = true;
  const found = c => { if (!on) return; const s = G.stays.find(x => x.code == c), v = G.inside.find(x => x.code == c); if (s) return stay(s); if (c) return codeLook(c); { $('cams').className = 'warn'; $('cams').textContent = c ? c + ': ' + t('no active pass with this code.', 'tiada pas aktif dengan kod ini.') : t('This is not a Tiara Imperio pass.', 'Ini bukan pas Tiara Imperio.') } };
  $('camc').oninput = e => { const c = e.target.value.replace(/\D/g, ''); if (c.length == 6) found(c) };
  let busy = false; const stop = qrCam($('cam'), async c => { if (!on || busy) return; if (/^\d{6}$/.test(c)) return found(c); if (!isPass(c)) return found(''); busy = true; $('cams').className = 'mut'; $('cams').textContent = t('Checking the pass…', 'Menyemak pas…'); try { await passLook(c) } catch (x) { if (on) { $('cams').className = 'warn'; $('cams').textContent = why(x) } } busy = false }, () => { if (on) { $('cam').hidden = true; $('cams').textContent = t('The camera is not available. Type the code.', 'Kamera tidak tersedia. Taip kod.'); $('camc').focus() } });
  onclose = () => { on = false; stop() };
};
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-d]'); if (!b) return; const d = b.dataset;
  if (d.out) leave(G.inside.find(x => x.code == d.out)); if (d.d) { const r = G.inside.find(x => x.code == d.d); if (r) detail(r) } if (d.g) stay(G.stays.find(x => x.code == d.g)); if (d.ge) stayEnd(G.stays.find(x => x.code == d.ge));
  if (d.p) { const of = view == 'office'; permit((of ? O : G).permits.find(x => x.id == d.p), of) }
  if (d.q) take(G.queue.find(x => x.key == d.q));
  if (d.live) readLive(d.live);
  if (d.po) { const p = O.passes.find(x => x.no == d.po), on = p.st == 'Cancelled'; dlg(`<h2>${on ? t('Use this pass again?', 'Guna semula pas ini?') : t('Cancel this pass?', 'Batalkan pas ini?')}</h2><p><b>${esc(p.no)}</b></p><p>${on ? t('Guards can give it to visitors again.', 'Guard boleh beri kepada pelawat semula.') : t('For a lost pass. If anyone uses it, the guard sees “Pass not valid”.', 'Untuk pas yang hilang. Kalau ada yang guna, guard nampak “Pas tidak sah”.')}</p>`, [[on ? t('Use again', 'Guna semula') : t('Cancel pass', 'Batalkan pas'), async () => { await api('passOff', { no: p.no, on }, 'office'); await loadO() }, on ? 'p' : 'r'], [t('Close', 'Tutup')]]) }
  if (d.go) { if (d.go == 'hist' && !H) loadH(0); if (d.go == 'scan') $('scan').click(); else (d.go == 'wait' ? $('wq') : $('s-' + d.go)).scrollIntoView({ block: 'start' }) }
  if (d.pg) pairFor(b, d.pg);
  if (d.t) { tab = d.t; lang(); drawO(); loadO(); loadW(); loadA() } if (d.day) { $('o-from').value = $('o-to').value = d.day; tab = 'log'; lang(); drawO(); loadO(); scrollTo(0, 0) } if (d.v) show(O.log.find(x => x.code == d.v)); if (d.sv) ostay(O.stays.find(x => x.code == d.sv));
  const del = (a, x, f) => dlg(`<h2>${t('Remove?', 'Buang?')}</h2><p>${esc(b.closest('.item').querySelector('div').innerText)}</p>`, [[t('Remove', 'Buang'), async () => { await api(a, x, 'office'); f?.(); await loadO() }, 'r'], [t('Cancel', 'Batal')]]);
  if (d.w) { const w = O.watch[+d.w]; del('watchDel', w) } if (d.dev) del('deviceDel', { id: d.dev }); if (d.hd) del('hostDel', { unit: d.hd }); if (d.gn) { if (O.guards.length < 2) return; del('guards', { names: O.guards.filter((_, i) => i != +d.gn) }) }
});

// ---- office overview: today at a glance, from the same records as the log
const KIND = [
  ['v', 'Visitors', 'Pelawat', 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 21c0-5 3.5-8 8-8s8 3 8 8z'],
  ['c', 'Contractors, movers', 'Kontraktor, pemindah', 'M3 17h18v3H3zM5 16a7 7 0 0 1 5-6.7V14h4V9.3A7 7 0 0 1 19 16zM10.5 6h3v6h-3z'],
  ['d', 'Deliveries, rides', 'Penghantaran, e-hailing', 'M2 6h12v10H2zM15 9h4l3 4v3h-7zM6 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M18 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5'],
  ['s', 'Short-stay guests', 'Tetamu short-stay', 'M9 2h6v5h4v13H5V7h4zM11 4v3h2V4zM8 10h1.5v7H8zM11.2 10h1.5v7h-1.5zM14.5 10H16v7h-1.5z']];
const kind = r => /Contractor|Mover|Home services/.test(r.type) ? 'c' : /Delivery|E-hailing/.test(r.type) ? 'd' : /Short-stay|Airbnb/.test(r.type) ? 's' : 'v';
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
  const T = today(), came = [...W.log.filter(r => r.at && r.st != 'Refused').map(r => ({ k: kind(r), at: +r.at })), ...W.stays.flatMap(s => Array(s.n).fill(s)).map(s => ({ k: 's', at: +(s.first ?? (s.ok ? Date.parse(s.from + 'T04:00:00Z') : 0)) })).filter(s => s.at)];
  const inside = [...W.log.filter(r => r.st == 'Inside').map(kind), ...W.stays.flatMap(s => Array(s.in).fill('s'))], num = (A, k) => A.filter(x => x == k).length, now = came.filter(x => day(x.at) == T), kinds = now.map(x => x.k), top = Math.max(1, ...KIND.map(k => num(kinds, k[0]))), name = k => t(k[1], k[2]);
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
// which version of the app a guard phone last used
const devV = d => `<b style="color:var(--${d.v == VER ? 'ok' : 'bad'})">${d.v == VER ? t('Up to date', 'Versi terkini') : t('Not updated yet', 'Belum dikemas kini')}</b> · ${t('last seen ', 'kali terakhir ')}${dt(d.seen)} ${tm(d.seen)}`;
function drawO() {
  document.querySelectorAll('[data-tab]').forEach(e => e.hidden = e.dataset.tab != tab); drawV(); if (!O) return; pbtn();
  $('plist').innerHTML = [...O.permits].sort((a, b) => a.from.localeCompare(b.from) || a.unit.localeCompare(b.unit)).map(p => pline(p, 1)).join('');
  const H = [t('Code / pass', 'Kod / pas'), t('In', 'Masuk'), t('Out', 'Keluar'), t('Duration', 'Tempoh'), t('Visitor', 'Pelawat'), t('Vehicle', 'Kenderaan'), 'Unit', t('Type', 'Jenis'), 'Guard', 'Status']; $('th').innerHTML = H.map(x => `<th>${x}</th>`).join('');
  $('log').innerHTML = rows().map(r => cells(H, [`<button data-v="${esc(r.code)}">${esc(r.code)}</button>${r.card ? '<br><b>' + esc(r.card) + '</b>' : ''}`, dt(r.at) + ' ' + tm(r.at), r.out ? dt(r.out) + ' ' + tm(r.out) : '', r.out || r.st == 'Inside' ? dur(r) : '', esc(r.name) + '<br><span class="mut">' + esc(short(r.ic)) + '</span>', r.plate ? `<span class="plate">${esc(r.plate)}</span>` : t('On foot', 'Jalan kaki'), `<span style="white-space:nowrap">${esc(r.unit)}</span>`, esc(say(TYPES, r.type)), esc(r.by), `<span class="${r.st == 'Refused' || r.st == 'Inside' && late(r) ? 'late' : ''}">${esc(r.st == 'Inside' && late(r) ? t('Overstayed', 'Lebih masa') : stat(r))}</span>`])).join('') || `<tr><td colspan="10">${t('No records for these dates.', 'Tiada rekod pada tarikh ini.')}</td></tr>`;
  const S = [t('Code', 'Kod'), 'Unit', t('Guest', 'Tetamu'), t('Stay', 'Tempoh'), t('Last movement', 'Pergerakan akhir'), 'Status']; $('sh').innerHTML = S.map(x => `<th>${x}</th>`).join('');
  // guests who filled in the stay form, and the ones a guard keyed in as short stay or Airbnb
  const G2 = O.log.filter(r => r.at && r.st != 'Refused' && kind(r) == 's');
  $('slog').innerHTML = [...O.stays.map(s => [s.unit, cells(S, [`<button data-sv="${esc(s.code)}">${esc(s.code)}</button>`, esc(s.unit), esc(s.name) + (s.n > 1 ? ' · ' + t(s.n + ' people', s.n + ' orang') : '') + '<br><span class="mut">' + esc(short(s.ic)) + '</span>', dm(s.from) + ' – ' + dm(s.to), s.last ? dt(s.last) + ' ' + tm(s.last) : '', `<span class="${s.inside && (over(s) || dead(s)) ? 'late' : ''}">${sst(s)}</span>`])]),
    ...G2.map(r => [r.unit, cells(S, [`<button data-v="${esc(r.code)}">${esc(r.code)}</button>${r.card ? '<br><b>' + esc(r.card) + '</b>' : ''}`, esc(r.unit), esc(r.name) + '<br><span class="mut">' + esc(short(r.ic)) + '</span>', esc(say(TYPES, r.type)) + '<br><span class="mut">' + t('Entered by guard, no stay dates', 'Dimasukkan guard, tiada tarikh menginap') + '</span>', dt(r.out || r.at) + ' ' + tm(r.out || r.at), `<span class="${r.st == 'Inside' && late(r) ? 'late' : ''}">${esc(r.st == 'Inside' && late(r) ? t('Overstayed', 'Lebih masa') : stat(r))}</span>`])])].sort((a, b) => a[0].localeCompare(b[0])).map(x => x[1]).join('') || `<tr><td colspan="6">${t('No short-stay guests.', 'Tiada tetamu short-stay.')}</td></tr>`;
  const u = {}; O.stays.forEach(s => u[s.unit] = (u[s.unit] || 0) + s.n); G2.forEach(r => u[r.unit] = (u[r.unit] || 0) + 1); const un = Object.keys(u).length; $('ssum').textContent = un ? t(`${un} unit${un > 1 ? 's' : ''} with short-stay guests: `, `${un} unit dengan tetamu short-stay: `) + Object.entries(u).sort().map(([k, v]) => `${k} (${v})`).join(', ') : '';
  drawA(); if (tab == 'view3d') open3();
  const li = (a, b, k, v) => `<div class="item"><div><b>${esc(a)}</b><br>${esc(b)}</div><button class="b r" data-${k}="${esc(v)}">${t('Remove', 'Buang')}</button></div>`;
  const PS = { Free: [t('At the guard house', 'Di pos guard'), 'lo'], Out: [t('With visitor', 'Pada pelawat'), 'md'], Missing: [t('Not returned', 'Belum dipulangkan'), 'hi'], Cancelled: [t('Cancelled', 'Dibatalkan'), ''] }, HP = [t('Pass', 'Pas'), 'Status', t('Visitor', 'Pelawat'), 'Unit', t('Vehicle', 'Kenderaan'), t('Given', 'Diberi'), ''];
  $('pth').innerHTML = HP.map(x => `<th>${x}</th>`).join(''); $('ptb').innerHTML = [...(O.passes || [])].sort((a, b) => 'VCS'.indexOf(a.type) - 'VCS'.indexOf(b.type) || a.no.localeCompare(b.no)).map(p => cells(HP, [`<b class="pn p${p.type}">${esc(p.no)}</b>`, `<em class="tg ${PS[p.st]?.[1] || ''}">${PS[p.st]?.[0] || esc(p.st)}</em>`, esc(p.name), esc(p.unit), p.plate ? `<span class="plate">${esc(p.plate)}</span>` : '', p.at ? dt(p.at) + ' ' + tm(p.at) : '', `<button data-po="${esc(p.no)}">${p.st == 'Cancelled' ? t('Use again', 'Guna semula') : t('Cancel pass', 'Batalkan')}</button>`])).join('') || `<tr><td colspan="7">${t('No passes yet.', 'Belum ada pas.')}</td></tr>`;
  $('hl').innerHTML = O.hosts.map(h => li(h.unit, [h.name, h.mail].filter(Boolean).join(' · '), 'hd', h.unit)).join(''); $('o-listed').checked = O.listed; $('wll').innerHTML = O.watch.map((w, i) => li(w.k, w.m, 'w', i)).join('');
  $('gl').innerHTML = ['Day', 'Night'].map(s => `<h3 style="margin:20px 0 6px">${s == 'Day' ? t('Day shift, 7am–7pm', 'Shift siang, 7am–7pm') : t('Night shift, 7pm–7am', 'Shift malam, 7pm–7am')}</h3>` + O.guards.map((g, i) => g.s != s ? '' : `<div class="item"><div><b>${esc(g.n)}</b><br><span class="mut">${O.devices.filter(d => d.own && d.name == g.n).map(d => devV(d)).join('<br>') || t('No phone connected', 'Telefon belum disambung')}</span></div><div class="row"><button class="b" data-pg="${esc(g.n)}">${t('Connect phone', 'Sambung telefon')}</button><button class="b r" data-gn="${i}">${t('Remove', 'Buang')}</button></div></div>`).join('')).join(''); $('dl').innerHTML = O.devices.map(d => li(d.name, `${d.v == VER ? t('Up to date', 'Versi terkini') : t('Not updated yet', 'Belum dikemas kini')} · ` + t('last seen ', 'kali terakhir ') + dt(d.seen) + ' ' + tm(d.seen), 'dev', d.id)).join('') || `<p class="mut">${t('No tablet connected yet.', 'Belum ada tablet disambung.')}</p>`; $('quota').textContent = t('Emails left today: ', 'Baki email hari ini: ') + O.quota;
}
function ostay(s) { dlg(`<h2>${t('Short-stay pass', 'Pas short-stay')} ${esc(s.code)}</h2>` + rowsDl([['Unit', s.unit], ...(s.cards?.length ? [[t('Car passes', 'Pas kereta'), s.cards.join(', ')]] : []), [t('Guest', 'Tetamu'), s.name], [t('People', 'Bilangan orang'), String(s.n)], [t('NRIC / passport', 'IC / pasport'), s.ic], ['Email', s.mail], [t('Vehicle', 'Kenderaan'), s.plate || '—'], ['Booking ID', s.book || '—'], [t('Stay', 'Tempoh'), dm(s.from) + ' – ' + dm(s.to)], ['Status', sst(s)]]), [[t('Close', 'Tutup'), null, 'p'], ...(dead(s) || over(s) ? [] : [[t('Cancel this pass', 'Batalkan pas ini'), async () => { await api('stayCancel', { code: s.code }, 'office'); await loadO() }, 'r']])]) }
$('o-from').onchange = $('o-to').onchange = () => { if ($('o-from').value && $('o-to').value) loadO() }; $('o-q').oninput = () => O && drawO();
$('csv').onclick = () => { if (!O) return; const q = s => { s = String(s ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }; const x = [['Code', 'Date', 'In', 'Date out', 'Out', 'Duration (minutes)', 'Name', 'NRIC / Passport', 'Contact', 'Vehicle', 'Unit', 'Type', 'Pass no.', 'Parking bay', 'Overnight', 'Staying', 'Remark', 'Source', 'Recorded by', 'Closed by', 'Status'], ...rows().map(r => [r.code, dt(r.at), tm(r.at), r.out ? dt(r.out) : '', r.out ? tm(r.out) : '', r.out ? Math.round((r.out - r.at) / 6e4) : '', r.name, r.ic, r.tel, r.plate, r.unit, r.type, r.card, r.bay, r.night ? 'Yes' : 'No', r.stay, r.rem, r.src, r.by, r.close, r.st])].map(a => a.map(q).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + x], { type: 'text/csv' })); a.download = `visitor-log-${$('o-from').value}-to-${$('o-to').value}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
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
let newer = false;
async function update() { if (newer) return reload(); try { const h = await (await fetch('index.html?' + Date.now(), { cache: 'no-store' })).text(), m = h.match(/name="ver" content="([^"]+)"/); if (m && m[1] != VER) { newer = true; reload() } } catch { } }
function reload() { const typing = [...document.querySelectorAll('main>section:not([hidden]) form input:not([type=checkbox],[type=date])')].some(i => i.value) || $('dlg').open; if (typing) bar(t('A new version is ready.', 'Versi baru sudah sedia.'), t('Update now', 'Kemas kini'), () => location.reload()); else location.reload() }
setInterval(update, 6e5);

addEventListener('hashchange', route); lang(); route();
}
