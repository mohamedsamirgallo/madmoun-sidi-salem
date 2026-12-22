/* مضمون سيدي سالم */
const API_MODE = (typeof window !== 'undefined' && !!window.MADMOUN_API);
const LS_ADMIN = 'madmoun_admin_v1';
const LS_P = 'madmoun_products_v1', LS_J = 'madmoun_jobs_v1', LS_F = 'madmoun_found_v1', LS_A = 'madmoun_ads_v1', LS_S = 'madmoun_shops_v1';
const S = { tab: 'products', q: '', products: [], jobs: [], found: [], ads: [], shops: [], seedsP: [], seedsJ: [], seedsF: [], seedsA: [], seedsS: [], ready: false };
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s == null ? '' : s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s\-()+]/g, '').toLowerCase();
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function fmtDate(iso) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso);
  return `${Number(m[3])} ${AR_MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}
const money = (n) => Number(n).toLocaleString('en-US') + ' ج.م';
const PH_COLORS = [[168,38],[196,44],[28,52],[210,34],[150,42],[340,38],[262,34],[12,50]];
function thumb(p) {
  if (p.image) return `<img src="${esc(p.image)}" alt="">`;
  let h = 0; for (const ch of String(p.id)) h += ch.charCodeAt(0);
  const [hue, sat] = PH_COLORS[h % PH_COLORS.length];
  const c1 = `hsl(${hue} ${sat}% 88%)`, c2 = `hsl(${hue} ${sat}% 70%)`;
  const gid = 'g' + String(p.id).replace(/[^a-zA-Z0-9]/g, '');
  return `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <rect width="200" height="200" fill="url(#${gid})"/>
    <g fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M62 78h76l-9 64a11 11 0 0 1-11 9H82a11 11 0 0 1-11-9z"/>
      <path d="M81 78v-9a19 19 0 0 1 38 0v9"/>
    </g>
  </svg>`;
}
const sellerKey = (p) => encodeURIComponent(p.seller + '|' + p.phone);
// رقم محمد الرسمي — كل أزرار واتساب في الموقع بتفتح عليه
/* ===================== إعدادات الموقع ===================== */
// رقم التواصل الرئيسي — بيتغيّر من هنا وبس.
// اكتبه بأي شكل: 01017661195 أو +201017661195 أو 00201017661195
// الموقع بيظبطه لوحده لشكل wa.me/201017661195.
// (أرقام المحلات/البائعين بتيجي من بيانات كل عنصر، وبتتظبط بنفس الطريقة.)
const CONFIG = {
  contactPhone: '01028782439',
  countryCode: '20'
};

// بياخد أي شكل من الرقم ويرجّعه دولي بدون + (مثال: 01017661195 -> 201017661195)
function normalizePhone(raw) {
  let d = String(raw == null ? '' : raw).replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  const cc = CONFIG.countryCode;
  if (d.startsWith(cc) && d.length === cc.length + 10) return d;  // دولي أصلاً
  d = d.replace(/^0+/, '');
  if (d.length === 10) return cc + d;
  return d;
}

// لينك واتساب لأي رقم — لو مفيش رقم بيرجع لرقم التواصل
const wa = (phone, text) => {
  const n = normalizePhone(phone) || normalizePhone(CONFIG.contactPhone);
  return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
};

// أي لينك في الصفحة معلّم بـ data-wa-contact بياخد رقم التواصل من CONFIG
function syncContactLinks() {
  const n = normalizePhone(CONFIG.contactPhone);
  document.querySelectorAll('[data-wa-contact]').forEach((a) => {
    const t = a.getAttribute('data-wa-text') || '';
    a.setAttribute('href', 'https://wa.me/' + n + (t ? '?text=' + encodeURIComponent(t) : ''));
  });
}

function removedMap() { try { return JSON.parse(localStorage.getItem(LS_RM) || '{}'); } catch (e) { return {}; } }
function isRemoved(kind, id) { const r = removedMap(); return (r[kind] || []).map(String).includes(String(id)); }
function hideItem(kind, id) {
  const r = removedMap(); r[kind] = [...new Set([...(r[kind] || []).map(String), String(id)])];
  try { localStorage.setItem(LS_RM, JSON.stringify(r)); } catch (e) {}
}
function rebuild() {
  S.products = readLS(LS_P).concat(S.seedsP).filter(x => !isRemoved('products', x.id));
  S.jobs = readLS(LS_J).concat(S.seedsJ).filter(x => !isRemoved('jobs', x.id));
  S.found = readLS(LS_F).concat(S.seedsF).filter(x => !isRemoved('found', x.id));
  S.ads = readLS(LS_A).concat(S.seedsA).filter(x => !isRemoved('ads', x.id));
  S.shops = readLS(LS_S).concat(S.seedsS).filter(x => !isRemoved('shops', x.id));
}
const CODE_PREFIX = { products: 'P', jobs: 'J', found: 'F', ads: 'A', shops: 'S' };
const CODE_BASE = { products: 100, jobs: 200, found: 300, ads: 400, shops: 0 };
function listOf(kind) {
  return kind === 'products' ? S.products : kind === 'jobs' ? S.jobs : kind === 'found' ? S.found
    : kind === 'ads' ? S.ads : S.shops;
}
function nextCode(kind) {
  const nums = listOf(kind).map(x => { const m = String(x.code || '').match(/(\d+)/); return m ? Number(m[1]) : 0; });
  const max = Math.max(CODE_BASE[kind], 0, ...nums);
  const n = max + 1;
  return CODE_PREFIX[kind] + '-' + (kind === 'shops' ? String(n).padStart(3, '0') : String(n));
}
function codeChip(x) { return x && x.code ? `<span class="pcode">${esc(x.code)}</span>` : ''; }

function delBtn(kind, id) {
  if (!isAdmin()) return '';
  return `<button class="del" data-del="${kind}" data-id="${esc(id)}" type="button">حذف</button>`;
}
async function apiGet(u, o) { const r = await fetch(u, o); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }
async function loadFromApi() {
  const d = await apiGet('/api/data');
  S.seedsP = d.products || []; S.seedsJ = d.jobs || []; S.seedsF = d.found || [];
  S.seedsA = d.ads || []; S.seedsS = d.shops || [];
  S.products = S.seedsP.slice(); S.jobs = S.seedsJ.slice(); S.found = S.seedsF.slice();
  S.ads = S.seedsA.slice(); S.shops = S.seedsS.slice();
}
async function persist(kind, item) {
  if (API_MODE) {
    try {
      const r = await fetch('/api/add', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, item }) });
      if (!r.ok) { toast('مش مسموح — سجّل دخول الأول'); return false; }
      await loadFromApi(); return true;
    } catch (e) { toast('مش عارف أحفظ، جرّب تاني'); return false; }
  }
  const store = STORE[kind]; const mine = readLS(store); mine.unshift(item);
  if (!writeLS(store, mine)) return false;
  rebuild(); return true;
}
async function removeItem(kind, id) {
  if (API_MODE) {
    try {
      const r = await fetch('/api/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, id }) });
      if (!r.ok) { toast('مش مسموح'); return; }
      await loadFromApi();
    } catch (e) { toast('مش عارف أحذف، جرّب تاني'); return; }
  } else {
    hideItem(kind, id);
    const store = STORE[kind];
    if (store) writeLS(store, readLS(store).filter(x => String(x.id) !== String(id)));
    rebuild();
  }
  renderHome(); toast('تم الحذف');
}

function isAdmin() { if (API_MODE) return !!S.admin; try { return localStorage.getItem(LS_ADMIN) === '1'; } catch (e) { return false; } }
function syncAdmin() {
  const on = isAdmin();
  document.body.classList.toggle('is-admin', on);
  const b = $('adminBtn');
  if (b) {
    b.textContent = on ? 'خروج من الإدارة' : 'دخول الإدارة';
    if (!API_MODE) b.style.display = 'none';
  }
}
function adminSheet() {
  if (API_MODE) {
    if (isAdmin()) {
      fetch('/api/logout').then(() => { S.admin = false; syncAdmin(); toast('خرجت من الإدارة'); });
      return;
    }
    openSheet(`
      <h3>دخول الإدارة</h3>
      <div class="sub">اسم المستخدم والباسورد بتاع محمد</div>
      <div class="field"><label>اسم المستخدم</label><input id="admUser" autocomplete="username"></div>
      <div class="field"><label>الباسورد</label><input id="admPass" type="password" autocomplete="current-password"></div>
      <div class="rowbtns">
        <button class="btn green" id="admGo">دخول</button>
        <button class="btn ghost" id="admCancel">إلغاء</button>
      </div>`);
    $('admCancel').addEventListener('click', closeSheet);
    $('admGo').addEventListener('click', async () => {
      try {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ username: $('admUser').value.trim(), password: $('admPass').value }) });
        const d = await r.json();
        if (r.ok && d.ok) { S.admin = true; syncAdmin(); closeSheet(); renderHome(); toast('أهلاً يا محمد — زرار الإضافة ظهر'); }
        else toast('بيانات الدخول غلط');
      } catch (e) { toast('مش عارف أدخل، جرّب تاني'); }
    });
    return;
  }
  toast('الإدارة على السيرفر — استخدم صفحة الدخول');
}

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2400);
}

function readLS(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function writeLS(key, arr) {
  try { localStorage.setItem(key, JSON.stringify(arr)); return true; }
  catch (e) { toast('المساحة على الجهاز امتلت — جرّب صورة أصغر'); return false; }
}

async function boot() {
  if (API_MODE) {
    try { await loadFromApi(); try { const me = await apiGet('/api/me'); S.admin = !!me.admin; } catch (e) {} }
    catch (e) { S.products = []; S.jobs = []; S.found = []; S.ads = []; S.shops = []; }
  } else {
    try {
      const r = await fetch('data.json', { cache: 'no-store' });
      const d = await r.json();
      S.seedsP = d.products || []; S.seedsJ = d.jobs || []; S.seedsF = d.found || []; S.seedsA = d.ads || []; S.seedsS = d.shops || [];
    } catch (e) { S.seedsP = []; S.seedsJ = []; S.seedsF = []; S.seedsA = []; S.seedsS = []; }
    rebuild();
  }
  S.ready = true;
  try {
    const qp = new URLSearchParams(location.search).get('q');
    if (qp) { S.q = qp; const el = document.getElementById('q'); if (el) el.value = qp; }
  } catch (e) {}
  syncAdmin();
  render();
}

function stats() {
  $('statProducts').textContent = S.products.length;
  $('statSellers').textContent = new Set(S.products.map(p => p.seller + '|' + p.phone)).size;
  $('statJobs').textContent = S.jobs.length;
  $('statFound').textContent = S.found.length;
  $('statAds').textContent = S.ads.length;
  $('statShops').textContent = S.shops.length;
}

function matchProduct(p) {
  const q = norm(S.q); if (!q) return true;
  return [p.code, p.name, p.seller, p.phone, p.desc].some(v => norm(v).includes(q));
}
function matchShop(x) {
  const q = norm(S.q); if (!q) return true;
  return [x.code, x.name, x.address, x.phone].some(v => norm(v).includes(q));
}
function matchAd(a) {
  const q = norm(S.q); if (!q) return true;
  return [a.code, a.shop, a.desc, a.phone].some(v => norm(v).includes(q));
}
function matchFound(f) {
  const q = norm(S.q); if (!q) return true;
  return [f.code, f.title, f.place, f.desc, f.phone].some(v => norm(v).includes(q));
}
function matchJob(j) {
  const q = norm(S.q); if (!q) return true;
  return [j.code, j.title, j.place, j.details, j.phone].some(v => norm(v).includes(q));
}

function productCard(p) {
  const img = thumb(p);
  return `<article class="card">
    <a class="thumb" href="#/p/${encodeURIComponent(p.id)}">${img}</a>
    <div class="body">
      <a class="pname" href="#/p/${encodeURIComponent(p.id)}">${esc(p.name)}</a>
      ${codeChip(p)}
      <a class="pmeta" href="#/s/${sellerKey(p)}">${esc(p.seller)}</a>
      <div class="pmeta" style="direction:ltr;text-align:start">${esc(p.phone)}</div>
      ${p.price != null && p.price !== '' ? `<div class="price">${money(p.price)}</div>` : ''}
      <div class="actions">
        ${delBtn('products', p.id)}
        <a class="btn wa" href="${wa(p.phone, 'السلام عليكم، شفت منتج «' + p.name + '» على مضمون سيدي سالم وعايز أستفسر')}" target="_blank" rel="noopener">كلّم البائع</a>
      </div>
    </div>
  </article>`;
}

function jobCard(j) {
  return `<article class="job">
    <h3>${esc(j.title)} ${codeChip(j)}</h3>
    <div class="place">${esc(j.place)}</div>
    <p class="det">${esc(j.details)}</p>
    <div class="foot">
      ${delBtn('jobs', j.id)}
      <a class="btn wa" href="${wa(j.phone, 'السلام عليكم، بخصوص وظيفة «' + j.title + '» اللي شفتها على مضمون سيدي سالم')}" target="_blank" rel="noopener">كلّم صاحب الشغل</a>
      <span class="date">${esc(fmtDate(j.date))}</span>
    </div>
  </article>`;
}

function shopCard(x) {
  return `<article class="lostcard">
    <div class="lc-img">${thumb(x)}</div>
    <div class="lc-body">
      <span class="kbadge found">محل</span>
      <h3>${esc(x.name)} ${codeChip(x)}</h3>
      <div class="place" style="font-size:12.5px;color:var(--green-d);font-weight:700">${esc(x.address)}</div>
      ${delBtn('shops', x.id)}
      ${x.phone ? `<div class="pmeta" style="direction:ltr;text-align:start">${esc(x.phone)}</div>
      <a class="btn wa" href="${wa(x.phone, 'السلام عليكم، وصلت لمحل «' + x.name + '» على مضمون سيدي سالم')}" target="_blank" rel="noopener">كلّم المحل</a>`
      : `<div class="pmeta">من غير رقم تواصل</div>`}
    </div>
  </article>`;
}

function adCard(a) {
  return `<article class="adcard">
    <div class="adimg">${thumb(a)}</div>
    <div class="adbody">
      <span class="adlabel">مساحة إعلانية</span>
      <h3>${esc(a.shop)} ${codeChip(a)}</h3>
      ${a.desc ? `<div class="d">${esc(a.desc)}</div>` : ''}
      ${delBtn('ads', a.id)}
      <a class="btn wa" href="${wa(a.phone, 'السلام عليكم، شفت إعلان «' + a.shop + '» على مضمون سيدي سالم')}" target="_blank" rel="noopener">كلّم المحل</a>
    </div>
  </article>`;
}

function foundCard(f) {
  const isFound = f.type === 'found';
  return `<article class="lostcard">
    <div class="lc-img">${thumb(f)}</div>
    <div class="lc-body">
      <span class="kbadge ${isFound ? 'found' : 'lost'}">${isFound ? 'لقيت' : 'ضاع'}</span>
      <h3>${esc(f.title)} ${codeChip(f)}</h3>
      <div class="place" style="font-size:12.5px;color:var(--green-d);font-weight:700">${esc(f.place)}</div>
      ${f.desc ? `<div class="pmeta">${esc(f.desc)}</div>` : ''}
      <div class="pmeta">${esc(fmtDate(f.date))}</div>
      ${delBtn('found', f.id)}
      <a class="btn wa" href="${wa(f.phone, 'السلام عليكم، بخصوص «' + f.title + '» على مضمون سيدي سالم')}" target="_blank" rel="noopener">كلّم صاحب الحاجة</a>
    </div>
  </article>`;
}

function renderHome() {
  $('tabs').style.display = 'flex';
  const listP = S.products.filter(matchProduct);
  const listJ = S.jobs.filter(matchJob);
  let html = '';
  if (S.tab === 'products') {
    html += `<h2 class="sec">المنتجات <small>— اضغط على المنتج تشوف تفاصيله</small></h2>`;
    html += listP.length ? `<div class="grid">${listP.map(productCard).join('')}</div>`
      : `<div class="empty">مفيش حاجة هنا لسه.</div>`;
  } else if (S.tab === 'jobs') {
    html += `<h2 class="sec">وظايف متاحة <small>— كلّم صاحب الشغل على واتساب</small></h2>`;
    html += listJ.length ? listJ.map(jobCard).join('')
      : `<div class="empty">مفيش حاجة هنا لسه.</div>`;
  } else if (S.tab === 'shops') {
    const listS = S.shops.filter(matchShop);
    html += `<h2 class="sec">محلات سيدي سالم <small>— العنوان ورقم التواصل</small></h2>`;
    html += listS.length ? listS.map(shopCard).join('')
      : `<div class="empty">مفيش حاجة هنا لسه.</div>`;
  } else if (S.tab === 'ads') {
    const listA = S.ads.filter(matchAd);
    html += `<h2 class="sec">إعلانات المحلات <small>— مساحة إعلانية للمحلات اللي عايزة تظهر هنا</small></h2>`;
    html += listA.length ? listA.map(adCard).join('')
      : `<div class="empty">مفيش حاجة هنا لسه.</div>`;
  } else {
    const listF = S.found.filter(matchFound);
    html += `<h2 class="sec">مفقودات <small>— ضاع أو لقيت حاجة؟ اكتبها هنا</small></h2>`;
    html += listF.length ? listF.map(foundCard).join('')
      : `<div class="empty">مفيش حاجة هنا لسه.</div>`;
  }
  app.innerHTML = html;
  stats();
}

function renderProduct(id) {
  $('tabs').style.display = 'none';
  const p = S.products.find(x => String(x.id) === String(id));
  if (!p) { app.innerHTML = `<div class="empty">المنتج مش موجود.</div>`; return; }
  const img = thumb(p);
  const others = S.products.filter(x => x.seller === p.seller && x.phone === p.phone && x.id !== p.id).slice(0, 4);
  app.innerHTML = `
    <a class="back" href="#/">‹ رجوع للمنتجات</a>
    <div class="phead">
      <div class="big">${img}</div>
      <h3>${esc(p.name)} ${codeChip(p)}</h3>
      ${p.price != null && p.price !== '' ? `<div class="price">${money(p.price)}</div>` : ''}
      ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
      <div class="rowbtns">
        <a class="btn wa" href="${wa(p.phone, 'السلام عليكم، شفت منتج «' + p.name + '» على مضمون سيدي سالم وعايز أستفسر')}" target="_blank" rel="noopener">كلّم البائع</a>
        <button class="btn ghost" id="shareBtn">شارك المنتج</button>
      </div>
    </div>
    <div class="seller">
      <div class="avatar">${esc(String(p.seller).trim().charAt(0))}</div>
      <div class="info">
        <b>${esc(p.seller)}</b>
        <span>${S.products.filter(x => x.seller === p.seller && x.phone === p.phone).length} منتج معروض</span>
        <div style="margin-top:5px"><span class="phonechip">${esc(p.phone)}</span></div>
      </div>
      <a class="btn ghost" style="width:auto;min-width:0" href="#/s/${sellerKey(p)}">منتجاته</a>
    </div>
    ${others.length ? `<h2 class="sec">منتجات تانية من نفس البائع</h2><div class="grid">${others.map(productCard).join('')}</div>` : ''}
    <div class="note">الأرقام دي بتاعة أصحابها — كلّمهم على واتساب.</div>`;
  $('shareBtn').addEventListener('click', () => shareIt(p.name, p.id));
}

function renderSeller(key) {
  $('tabs').style.display = 'none';
  const dec = decodeURIComponent(key || '');
  const [name, phone] = dec.split('|');
  const list = S.products.filter(p => p.seller === name && p.phone === phone);
  if (!list.length) { app.innerHTML = `<div class="empty">البائع مش موجود.</div>`; return; }
  app.innerHTML = `
    <a class="back" href="#/">‹ رجوع للمنتجات</a>
    <div class="seller" style="margin-top:12px">
      <div class="avatar">${esc(String(name).trim().charAt(0))}</div>
      <div class="info">
        <b>${esc(name)}</b>
        <span>${list.length} منتج معروض</span>
        <div style="margin-top:5px"><span class="phonechip">${esc(phone)}</span></div>
      </div>
    </div>
    <div class="rowbtns">
      <a class="btn wa" href="${wa(phone, 'السلام عليكم، وصلت لصفحتك على مضمون سيدي سالم وعايز أستفسر')}" target="_blank" rel="noopener">كلّم البائع</a>
    </div>
    <h2 class="sec">منتجاته</h2>
    <div class="grid">${list.map(productCard).join('')}</div>`;
}

function renderAbout() {
  $('tabs').style.display = 'none';
  app.innerHTML = `
    <a class="back" href="#/">‹ رجوع</a>
    <div class="phead">
      <h3>عن الموقع</h3>
      <p class="desc">«مضمون سيدي سالم» مكان واحد يعرض فيه أهل سيدي سالم منتجاتهم ووظايفهم، وأي حد يدوّر يلاقي صاحب المنتج ويكلّمه على واتساب على طول.</p>
      <p class="desc">الموقع من عمل <b>MOHAMED SAMIR GALLO</b>.</p>
    </div>
    <div class="note">
      كل اللي بيتضاف هنا بيتحفظ على السيرفر وبيظهر لكل الناس اللي بتفتح الموقع.
      الإضافة والحذف لصاحب الموقع بس بعد تسجيل الدخول.
    </div>`;
}

function shareIt(name, id) {
  const url = location.origin + location.pathname + '#/p/' + encodeURIComponent(id);
  const data = { title: 'مضمون سيدي سالم', text: name + ' — على مضمون سيدي سالم', url };
  if (navigator.share) { navigator.share(data).catch(() => {}); return; }
  if (navigator.clipboard) { navigator.clipboard.writeText(url).then(() => toast('تم نسخ اللينك'), () => toast(url)); return; }
  toast(url);
}

function route() {
  const h = (location.hash || '').replace(/^#/, '');
  const parts = h.split('/').filter(Boolean);
  window.scrollTo(0, 0);
  if (!S.ready) return;
  if (parts[0] === 'p') return renderProduct(parts[1]);
  if (parts[0] === 's') return renderSeller(parts[1]);
  if (parts[0] === 'tab' && parts[1]) { S.tab = parts[1]; syncTabs(); renderHome(); return; }
  if (parts[0] === 'about') return renderAbout();
  renderHome();
  stats();
}

function render() { route(); stats(); }

/* ---------- إضافة ---------- */
function openSheet(html) {
  $('sheet').innerHTML = html;
  $('modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('modal').classList.remove('open');
  document.body.style.overflow = '';
  $('sheet').innerHTML = '';
}

let pickedImage = null;

function addProductSheet() {
  pickedImage = null;
  openSheet(`
    <h3>أضف منتج</h3>
    <div class="sub">المنتج هيظهر في الصفحة الرئيسية على طول</div>
    <div class="field">
      <label>صورة المنتج (اختياري)</label>
      <div class="imgpick" id="pick">اضغط لاختيار صورة من الكاميرا أو المعرض</div>
      <input type="file" id="file" accept="image/*" style="display:none">
    </div>
    <div class="field"><label>كود العنصر</label><input id="fCode" value="${nextCode('products')}" placeholder="P-101"><div class="hint">الكود اللي الناس هتسأل بيه. تقدر تغيّره.</div></div>
    <div class="field"><label>اسم المنتج *</label><input id="fName" placeholder="مثال: شنطة كروشيه"></div>
    <div class="field"><label>اسم البائع *</label><input id="fSeller" placeholder="اسمك أو اسم الصفحة"></div>
    <div class="field"><label>رقم البائع (واتساب) *</label><input id="fPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx"></div>
    <div class="field"><label>السعر (اختياري)</label><input id="fPrice" type="number" inputmode="numeric" placeholder="سيبه فاضي لو مش عايز تحدد سعر"><div class="hint">لو سيبته فاضي، الكارت هيظهر من غير سعر.</div></div>
    <div class="field"><label>تفاصيل قصيرة</label><textarea id="fDesc" placeholder="اللون، المقاس، التوصيل..."></textarea></div>
    <div class="rowbtns">
      <button class="btn green" id="saveP">حفظ المنتج</button>
      <button class="btn ghost" id="cancelP">إلغاء</button>
    </div>`);

  $('pick').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    shrinkImage(f, (dataUrl) => {
      pickedImage = dataUrl;
      const el = $('pick'); el.classList.add('has'); el.innerHTML = `<img src="${dataUrl}" alt="">`;
    });
  });
  $('cancelP').addEventListener('click', closeSheet);
  $('saveP').addEventListener('click', saveProduct);
}

async function saveProduct() {
  const name = $('fName').value.trim();
  const seller = $('fSeller').value.trim();
  const phone = $('fPhone').value.trim().replace(/\s/g, '');
  const priceRaw = $('fPrice').value.trim();
  const desc = $('fDesc').value.trim();
  if (!name) return toast('اكتب اسم المنتج');
  if (!seller) return toast('اكتب اسم البائع');
  if (phone.replace(/\D/g, '').length < 8) return toast('اكتب رقم تليفون صحيح');
  const item = {
    id: 'u' + Date.now(), code: ($('fCode').value.trim() || nextCode('products')), name, seller, phone,
    price: priceRaw === '' ? null : Number(priceRaw),
    desc, image: pickedImage || null, emoji: '🛍️'
  };
  if (!(await persist('products', item))) return;
  closeSheet(); S.tab = 'products'; syncTabs();
  location.hash = ''; renderHome(); toast('تم إضافة المنتج ✓');
}

function addJobSheet() {
  openSheet(`
    <h3>أضف وظيفة</h3>
    <div class="sub">الوظيفة هتظهر في قسم «وظايف» على طول</div>
    <div class="field"><label>كود العنصر</label><input id="jCode" value="${nextCode('jobs')}"><div class="hint">تقدر تغيّره.</div></div>
    <div class="field"><label>اسم الشغل *</label><input id="jTitle" placeholder="مثال: عامل في محل موبايلات"></div>
    <div class="field"><label>المكان *</label><input id="jPlace" placeholder="سيدي سالم - شارع ..."></div>
    <div class="field"><label>تفاصيل قصيرة</label><textarea id="jDet" placeholder="المواعيد، الأجر، المطلوب..."></textarea></div>
    <div class="field"><label>رقم صاحب الشغل (واتساب) *</label><input id="jPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx"></div>
    <div class="rowbtns">
      <button class="btn green" id="saveJ">حفظ الوظيفة</button>
      <button class="btn ghost" id="cancelJ">إلغاء</button>
    </div>`);
  $('cancelJ').addEventListener('click', closeSheet);
  $('saveJ').addEventListener('click', saveJob);
}

async function saveJob() {
  const title = $('jTitle').value.trim();
  const place = $('jPlace').value.trim();
  const details = $('jDet').value.trim();
  const phone = $('jPhone').value.trim().replace(/\s/g, '');
  if (!title) return toast('اكتب اسم الشغل');
  if (!place) return toast('اكتب المكان');
  if (phone.replace(/\D/g, '').length < 8) return toast('اكتب رقم تليفون صحيح');
  const item = { id: 'uj' + Date.now(), code: ($('jCode').value.trim() || nextCode('jobs')), title, place, details, phone, date: new Date().toISOString().slice(0, 10) };
  if (!(await persist('jobs', item))) return;
  closeSheet(); S.tab = 'jobs'; syncTabs();
  location.hash = ''; renderHome(); toast('تم إضافة الوظيفة ✓');
}

let foundType = 'lost';
function addFoundSheet() {
  pickedImage = null; foundType = 'lost';
  openSheet(`
    <h3>أضف مفقودات</h3>
    <div class="sub">ضاع منك حاجة أو لقيت حاجة؟ اكتبها تظهر على طول</div>
    <div class="seg" id="seg">
      <button data-t="lost" class="on">ضاع مني</button>
      <button data-t="found">لقيت حاجة</button>
    </div>
    <div class="field">
      <label>صورة (اختياري)</label>
      <div class="imgpick" id="pick">اضغط لاختيار صورة من الكاميرا أو المعرض</div>
      <input type="file" id="file" accept="image/*" style="display:none">
    </div>
    <div class="field"><label>كود العنصر</label><input id="nCode" value="${nextCode('found')}"><div class="hint">تقدر تغيّره.</div></div>
    <div class="field"><label>اسم الحاجة *</label><input id="nTitle" placeholder="مثال: شنطة سودا / مفتاح"></div>
    <div class="field"><label>المكان *</label><input id="nPlace" placeholder="سيدي سالم - شارع ..."></div>
    <div class="field"><label>وصف قصير</label><textarea id="nDesc" placeholder="شكلها إيه؟ فيها إيه؟"></textarea></div>
    <div class="field"><label>رقم التواصل (واتساب) *</label><input id="nPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx"></div>
    <div class="rowbtns">
      <button class="btn green" id="saveN">حفظ</button>
      <button class="btn ghost" id="cancelN">إلغاء</button>
    </div>`);
  $('seg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    foundType = b.dataset.t;
    document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x.dataset.t === foundType));
  });
  $('pick').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    shrinkImage(f, (dataUrl) => {
      pickedImage = dataUrl;
      const el = $('pick'); el.classList.add('has'); el.innerHTML = `<img src="${dataUrl}" alt="">`;
    });
  });
  $('cancelN').addEventListener('click', closeSheet);
  $('saveN').addEventListener('click', saveFound);
}

async function saveFound() {
  const title = $('nTitle').value.trim();
  const place = $('nPlace').value.trim();
  const desc = $('nDesc').value.trim();
  const phone = $('nPhone').value.trim().replace(/\s/g, '');
  if (!title) return toast('اكتب اسم الحاجة');
  if (!place) return toast('اكتب المكان');
  if (phone.replace(/\D/g, '').length < 8) return toast('اكتب رقم تليفون صحيح');
  const item = { id: 'uf' + Date.now(), code: ($('nCode').value.trim() || nextCode('found')), type: foundType, title, place, desc, phone, image: pickedImage || null, date: new Date().toISOString().slice(0, 10) };
  if (!(await persist('found', item))) return;
  closeSheet(); S.tab = 'found'; syncTabs();
  location.hash = ''; renderHome(); toast('تم الحفظ ✓');
}

function addShopSheet() {
  pickedImage = null;
  openSheet(`
    <h3>أضف محل</h3>
    <div class="sub">المحل يظهر في قسم «محلات» بالاسم والعنوان</div>
    <div class="field">
      <label>صورة المحل (اختياري)</label>
      <div class="imgpick" id="pick">اضغط لاختيار صورة من الكاميرا أو المعرض</div>
      <input type="file" id="file" accept="image/*" style="display:none">
    </div>
    <div class="field"><label>كود العنصر</label><input id="sCode" value="${nextCode('shops')}"><div class="hint">تقدر تغيّره.</div></div>
    <div class="field"><label>اسم المحل *</label><input id="sName" placeholder="اسم المحل"></div>
    <div class="field"><label>العنوان *</label><input id="sAddr" placeholder="سيدي سالم - شارع ..."></div>
    <div class="field"><label>رقم التواصل (اختياري)</label><input id="sPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx"></div>
    <div class="rowbtns">
      <button class="btn green" id="saveS">حفظ المحل</button>
      <button class="btn ghost" id="cancelS">إلغاء</button>
    </div>`);
  $('pick').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    shrinkImage(f, (dataUrl) => {
      pickedImage = dataUrl;
      const el = $('pick'); el.classList.add('has'); el.innerHTML = `<img src="${dataUrl}" alt="">`;
    });
  });
  $('cancelS').addEventListener('click', closeSheet);
  $('saveS').addEventListener('click', saveShop);
}

async function saveShop() {
  const name = $('sName').value.trim();
  const address = $('sAddr').value.trim();
  const phone = $('sPhone').value.trim().replace(/\s/g, '');
  if (!name) return toast('اكتب اسم المحل');
  if (!address) return toast('اكتب العنوان');
  const item = { id: 'us' + Date.now(), code: ($('sCode').value.trim() || nextCode('shops')), name, address, phone, image: pickedImage || null };
  if (!(await persist('shops', item))) return;
  closeSheet(); S.tab = 'shops'; syncTabs();
  location.hash = ''; renderHome(); toast('تم إضافة المحل ✓');
}

function addAdSheet() {
  pickedImage = null;
  openSheet(`
    <h3>أضف إعلان محل</h3>
    <div class="sub">مساحة إعلانية للمحلات — الإعلان يظهر في قسم «إعلانات»</div>
    <div class="field">
      <label>صورة الإعلان (اختياري)</label>
      <div class="imgpick" id="pick">اضغط لاختيار صورة من الكاميرا أو المعرض</div>
      <input type="file" id="file" accept="image/*" style="display:none">
    </div>
    <div class="field"><label>كود العنصر</label><input id="aCode" value="${nextCode('ads')}"><div class="hint">تقدر تغيّره.</div></div>
    <div class="field"><label>اسم المحل *</label><input id="aShop" placeholder="اسم المحل"></div>
    <div class="field"><label>وصف سطر واحد</label><input id="aDesc" placeholder="بتقدم إيه؟"></div>
    <div class="field"><label>رقم التواصل (واتساب) *</label><input id="aPhone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx"></div>
    <div class="rowbtns">
      <button class="btn green" id="saveA">حفظ الإعلان</button>
      <button class="btn ghost" id="cancelA">إلغاء</button>
    </div>`);
  $('pick').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    shrinkImage(f, (dataUrl) => {
      pickedImage = dataUrl;
      const el = $('pick'); el.classList.add('has'); el.innerHTML = `<img src="${dataUrl}" alt="">`;
    });
  });
  $('cancelA').addEventListener('click', closeSheet);
  $('saveA').addEventListener('click', saveAd);
}

async function saveAd() {
  const shop = $('aShop').value.trim();
  const desc = $('aDesc').value.trim();
  const phone = $('aPhone').value.trim().replace(/\s/g, '');
  if (!shop) return toast('اكتب اسم المحل');
  if (phone.replace(/\D/g, '').length < 8) return toast('اكتب رقم تليفون صحيح');
  const item = { id: 'ua' + Date.now(), code: ($('aCode').value.trim() || nextCode('ads')), shop, desc, phone, image: pickedImage || null, date: new Date().toISOString().slice(0, 10) };
  if (!(await persist('ads', item))) return;
  closeSheet(); S.tab = 'ads'; syncTabs();
  location.hash = ''; renderHome(); toast('تم إضافة الإعلان ✓');
}

function shrinkImage(file, cb) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 900, scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => cb(reader.result);
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

/* ---------- tabs & fab ---------- */
function syncTabs() {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === S.tab));
}
document.getElementById('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('.tab'); if (!b) return;
  S.tab = b.dataset.tab; syncTabs();
  if (location.hash) location.hash = ''; else renderHome();
});
document.getElementById('q').addEventListener('input', (e) => { S.q = e.target.value; if (!location.hash) renderHome(); });
document.getElementById('fab').addEventListener('click', () => {
  if (S.tab === 'jobs') return addJobSheet();
  if (S.tab === 'found') return addFoundSheet();
  if (S.tab === 'ads') return addAdSheet();
  if (S.tab === 'shops') return addShopSheet();
  addProductSheet();
});
document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeSheet(); });
document.getElementById('adminBtn').addEventListener('click', adminSheet);
document.getElementById('app').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  e.preventDefault();
  const kind = b.dataset.del, id = b.dataset.id;
  if (!confirm('متأكد إنك عايز تحذف ده؟ مفيش رجوع.')) return;
  removeItem(kind, id);
});
window.addEventListener('hashchange', route);
syncContactLinks();
boot();

// shrink-on-scroll hero — desktop with a precise pointer only.
// On phones the hero is a still image: no scroll listener, no transforms,
// so scrolling stays smooth.
(function(){
  const hdr = document.querySelector('.topbar.has-cover');
  if (!hdr) return;
  const mq = window.matchMedia('(max-width:820px), (pointer:coarse)');
  const RANGE = 220;
  let ticking = false, last = -1, on = false;
  function apply(){
    ticking = false;
    const p = Math.min(1, Math.max(0, window.scrollY / RANGE));
    if (Math.abs(p - last) < 0.008) return;
    last = p;
    hdr.style.setProperty('--p', p.toFixed(3));
  }
  function onScroll(){ if (!ticking) { ticking = true; requestAnimationFrame(apply); } }
  function enable(){
    if (on) return;
    on = true;
    window.addEventListener('scroll', onScroll, {passive:true});
    apply();
  }
  function disable(){
    if (!on) return;
    on = false;
    window.removeEventListener('scroll', onScroll);
    last = -1;
    hdr.style.setProperty('--p','0');
  }
  function sync(){ mq.matches ? disable() : enable(); }
  if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
  sync();
})();
