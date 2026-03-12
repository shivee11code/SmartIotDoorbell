/* ================================================================
   SMART IOT DOORBELL — app.js
   Pure frontend · localStorage persistence · No dummy data
   ================================================================ */

   'use strict';

   /* ── STORAGE KEYS ── */
   const KEYS = {
     user:      'db_user',
     loggedin:  'db_loggedin',
     pendingEmail: 'db_pending_email',
     profiles:  'db_profiles',
     selProfile:'db_selected_profile',
     visitors:  'db_visitors',
     selVisitor:'db_selected_visitor',
     notifs:    'db_notifications',
     dnd:       'db_dnd',
     theme:     'db_theme',
   };
   
   /* ── HELPERS ── */
   function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
   
   function now() {
     const d = new Date();
     return {
       iso:   d.toISOString(),
       date:  d.toISOString().split('T')[0],
       time:  d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
       label: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) + ' – ' +
              d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
     };
   }
   
   function fmtDate(iso) {
     if (!iso) return '';
     return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
   }
   
   function get(key)    { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
   function set(key, v) { localStorage.setItem(key, JSON.stringify(v)); }
   
   /* ── TOAST ── */
   let toastTimer;
   function showToast(msg, type = '') {
     let el = document.getElementById('toast');
     if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
     el.textContent = msg;
     el.className = type;
     clearTimeout(toastTimer);
     el.classList.add('show');
     toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
   }
   
   /* ── CLOCK ── */
   function startClock(id) {
     const el = document.getElementById(id);
     if (!el) return;
     const tick = () => el.textContent = new Date().toLocaleTimeString();
     tick(); setInterval(tick, 1000);
   }
   
   /* ── DEFAULT AVATAR ── */
   const DEFAULT_PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%231e293b'/%3E%3Ccircle cx='50' cy='37' r='20' fill='%23334155'/%3E%3Cellipse cx='50' cy='88' rx='34' ry='24' fill='%23334155'/%3E%3C/svg%3E";
   
   /* ================================================================
      THEME
      ================================================================ */
   function applyTheme() {
     const theme = get(KEYS.theme) || 'dark';
     document.body.classList.toggle('light', theme === 'light');
     const toggle = document.getElementById('theme-toggle');
     if (toggle) toggle.classList.toggle('on', theme === 'light');
   }
   
   function toggleTheme() {
     const cur = get(KEYS.theme) || 'dark';
     const next = cur === 'dark' ? 'light' : 'dark';
     set(KEYS.theme, next);
     applyTheme();
     showToast(next === 'light' ? 'Light mode on' : 'Dark mode on');
   }
   
   /* ================================================================
      AUTHENTICATION
      ================================================================ */
   function signup() {
     const name     = document.getElementById('name')?.value.trim();
     const email    = document.getElementById('email')?.value.trim();
     const phone    = document.getElementById('phone')?.value.trim();
     const password = document.getElementById('password')?.value;
     const confirm  = document.getElementById('confirmPassword')?.value;
   
     if (!name || !email || !password) { showToast('Please fill all required fields', 'error'); return; }
     if (!/\S+@\S+\.\S+/.test(email))  { showToast('Enter a valid email address', 'error'); return; }
     if (confirm !== undefined && password !== confirm) { showToast('Passwords do not match', 'error'); return; }
   
     set(KEYS.user, { id: genId(), name, email, phone: phone || '', password, photo: '' });
     set(KEYS.pendingEmail, email);
     showToast('Account created — check your email!', 'success');
     setTimeout(() => window.location.href = 'verify.html', 1100);
   }
   
   function verifyOTP() {
     const otp = document.getElementById('otp')?.value.trim();
     if (otp === '1234') {
       set(KEYS.loggedin, true);
       showToast('Email verified!', 'success');
       setTimeout(() => window.location.href = 'index.html', 1000);
     } else {
       showToast('Wrong OTP. Hint: 1234', 'error');
       document.getElementById('otp').value = '';
       document.getElementById('otp').focus();
     }
   }
   
   function login() {
     const email    = document.getElementById('email')?.value.trim();
     const password = document.getElementById('password')?.value;
     const user     = get(KEYS.user);
   
     if (!user)                                      { showToast('No account found — please sign up', 'error'); return; }
     if (user.email !== email || user.password !== password) { showToast('Invalid email or password', 'error'); return; }
   
     set(KEYS.loggedin, true);
     showToast('Welcome back, ' + user.name + '!', 'success');
     setTimeout(() => window.location.href = 'profile.html', 900);
   }
   
   function logout() {
     localStorage.removeItem(KEYS.loggedin);
     localStorage.removeItem(KEYS.selProfile);
     showToast('Logged out');
     setTimeout(() => window.location.href = 'index.html', 700);
   }
   
   /* ================================================================
      PROFILE SELECTION
      ================================================================ */
   const EMOJIS = ['👤','🧑','👩','👨','🧒','👧','🧔','👱','🧓','👴'];
   
   function getProfiles() { return get(KEYS.profiles) || []; }
   
   function loadProfiles() {
     const container = document.getElementById('profiles');
     if (!container) return;
     const profiles = getProfiles();
     container.innerHTML = '';
   
     profiles.forEach((p, i) => {
       const card = document.createElement('div');
       card.className = 'profile-card';
       card.style.animationDelay = (i * 0.07) + 's';
       card.innerHTML = `
         <div class="profile-avatar">${p.emoji}</div>
         <div class="p-name">${escHtml(p.name)}</div>
         <button class="profile-del" onclick="event.stopPropagation();deleteProfile('${p.id}')">Remove</button>
       `;
       card.addEventListener('click', () => { set(KEYS.selProfile, p); window.location.href = 'dashboard.html'; });
       container.appendChild(card);
     });
   
     const add = document.createElement('div');
     add.className = 'add-profile-card';
     add.innerHTML = `<span class="plus">＋</span><span>Add Profile</span>`;
     add.onclick = () => openModal('add-profile-modal');
     container.appendChild(add);
   }
   
   function addProfile() {
     const nameEl = document.getElementById('new-profile-name');
     const name = nameEl?.value.trim();
     if (!name) { showToast('Enter a profile name', 'error'); return; }
     const profiles = getProfiles();
     profiles.push({ id: genId(), name, emoji: EMOJIS[profiles.length % EMOJIS.length] });
     set(KEYS.profiles, profiles);
     closeModal('add-profile-modal');
     nameEl.value = '';
     loadProfiles();
     showToast('"' + name + '" added', 'success');
   }
   
   function deleteProfile(id) {
     const profiles = getProfiles().filter(p => p.id !== id);
     set(KEYS.profiles, profiles);
     loadProfiles();
     showToast('Profile removed');
   }
   
   /* ================================================================
      VISITOR LOG
      ================================================================ */
   function getVisitors() { return get(KEYS.visitors) || []; }
   
   function addVisitor(name, photo, status) {
     const visitors = getVisitors();
     const t = now();
   
     // Check for existing visitor with same name (case-insensitive)
     const existing = visitors.find(v => v.name.toLowerCase() === name.toLowerCase());
   
     if (existing) {
       existing.history.unshift({ date: t.date, time: t.time, label: t.label });
       existing.date = t.date;
       existing.time = t.time;
       if (photo) existing.photo = photo;
       set(KEYS.visitors, visitors);
       addNotification('🔔', `Returning visitor: ${name}`, t.label);
       return existing;
     } else {
       const v = {
         id: genId(), name,
         photo: photo || DEFAULT_PHOTO,
         status: status || 'unknown',
         date: t.date, time: t.time,
         history: [{ date: t.date, time: t.time, label: t.label }],
       };
       visitors.unshift(v);
       set(KEYS.visitors, visitors);
       addNotification('📸', `Visitor captured: ${name}`, t.label);
       return v;
     }
   }
   
   /* ================================================================
      DASHBOARD
      ================================================================ */
   let dashState = { tab: 'all', search: '', date: '' };
   
   function loadDashboard() {
     const container = document.getElementById('visitorList');
     if (!container) return;
   
     let visitors = getVisitors();
   
     if (dashState.tab === 'known')    visitors = visitors.filter(v => v.status === 'known');
     if (dashState.tab === 'unknown')  visitors = visitors.filter(v => v.status !== 'known');
     if (dashState.search) visitors = visitors.filter(v => v.name.toLowerCase().includes(dashState.search.toLowerCase()));
     if (dashState.date)   visitors = visitors.filter(v => v.date === dashState.date);
   
     const countEl = document.getElementById('visitor-count');
     if (countEl) countEl.textContent = visitors.length + (visitors.length === 1 ? ' visitor' : ' visitors');
   
     container.innerHTML = '';
   
     if (visitors.length === 0) {
       container.innerHTML = `
         <div class="empty-state">
           <div class="empty-icon">🔔</div>
           <h3>No visitors yet</h3>
           <p>USE LIVE FEED TO CAPTURE YOUR FIRST VISITOR</p>
         </div>`;
       return;
     }
   
     visitors.forEach((v, i) => {
       const sc = v.status === 'known' ? 'var(--green)' : v.status === 'delivery' ? 'var(--blue)' : 'var(--yellow)';
       const sb = v.status === 'known' ? 'status-known' : v.status === 'delivery' ? 'status-delivery' : 'status-unknown';
       const sl = v.status === 'known' ? 'Known' : v.status === 'delivery' ? 'Delivery' : 'Unknown';
       const ph = v.photo ? `<img src="${v.photo}" alt="${escHtml(v.name)}">` : '👤';
   
       const row = document.createElement('div');
       row.className = 'visitor-row';
       row.style.cssText = `animation-delay:${i*0.04}s; --status-color:${sc};`;
       row.innerHTML = `
         <div class="visitor-photo">${ph}</div>
         <div class="visitor-info">
           <div class="visitor-name">${escHtml(v.name)}</div>
           <div class="visitor-meta">
             <span>📅 ${fmtDate(v.date)}</span>
             <span>🕐 ${v.time}</span>
             <span>📋 ${v.history.length} visit${v.history.length !== 1 ? 's' : ''}</span>
           </div>
         </div>
         <div class="visitor-actions">
           <span class="status-badge ${sb}">${sl}</span>
         </div>`;
       row.addEventListener('click', () => openVisitorProfile(v));
       container.appendChild(row);
     });
   }
   
   function searchVisitor() {
     dashState.search = document.getElementById('search')?.value || '';
     loadDashboard();
   }
   
   function filterDate() {
     dashState.date = document.getElementById('dateFilter')?.value || '';
     const clearBtn = document.getElementById('clear-date');
     if (clearBtn) clearBtn.style.display = dashState.date ? 'block' : 'none';
     loadDashboard();
   }
   
   function clearDateFilter() {
     dashState.date = '';
     const df = document.getElementById('dateFilter');
     if (df) df.value = '';
     const clearBtn = document.getElementById('clear-date');
     if (clearBtn) clearBtn.style.display = 'none';
     loadDashboard();
   }
   
   function setTab(tab) {
     dashState.tab = tab;
     document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
     loadDashboard();
   }
   
   function openVisitorProfile(v) {
     set(KEYS.selVisitor, v);
     window.location.href = 'visitor.html';
   }
   
   function loadHeaderAvatar() {
     const el = document.getElementById('header-avatar');
     if (!el) return;
     const user = get(KEYS.user);
     if (user?.photo) {
       el.innerHTML = `<img src="${user.photo}" alt="">`;
     } else if (user?.name) {
       el.textContent = user.name[0].toUpperCase();
     }
   }
   
   /* ================================================================
      SETTINGS SIDEBAR
      ================================================================ */
   function openSidebar() {
     document.getElementById('settings-sidebar')?.classList.add('open');
     document.getElementById('sidebar-overlay')?.classList.add('open');
     // Sync toggles
     const dnd = get(KEYS.dnd);
     const dndEl = document.getElementById('dnd-toggle');
     if (dndEl) dndEl.classList.toggle('on', !!dnd);
     const themeEl = document.getElementById('theme-toggle');
     if (themeEl) themeEl.classList.toggle('on', get(KEYS.theme) === 'light');
   }
   
   function closeSidebar() {
     document.getElementById('settings-sidebar')?.classList.remove('open');
     document.getElementById('sidebar-overlay')?.classList.remove('open');
   }
   
   function toggleDoNotDisturb() {
     const cur = get(KEYS.dnd);
     set(KEYS.dnd, !cur);
     const el = document.getElementById('dnd-toggle');
     if (el) el.classList.toggle('on', !cur);
     showToast(!cur ? 'Do Not Disturb ON' : 'Do Not Disturb OFF');
   }
   
   /* ================================================================
      NOTIFICATIONS
      ================================================================ */
   function getNotifs() { return get(KEYS.notifs) || []; }
   
   function addNotification(icon, msg, time) {
     if (get(KEYS.dnd)) return;
     const notifs = getNotifs();
     notifs.unshift({ id: genId(), icon, msg, time, read: false });
     if (notifs.length > 50) notifs.pop();
     set(KEYS.notifs, notifs);
     updateNotifBadge();
   }
   
   function updateNotifBadge() {
     const badge = document.getElementById('notif-badge');
     if (!badge) return;
     const unread = getNotifs().filter(n => !n.read).length;
     badge.textContent = unread > 9 ? '9+' : unread;
     badge.style.display = unread > 0 ? 'flex' : 'none';
   }
   
   function toggleNotifPanel() {
     const panel = document.getElementById('notif-panel');
     if (!panel) return;
     const isOpen = panel.classList.toggle('open');
     if (isOpen) loadNotifications();
   }
   
   function loadNotifications() {
     const list = document.getElementById('notif-list');
     if (!list) return;
     const notifs = getNotifs();
   
     if (notifs.length === 0) {
       list.innerHTML = '<div class="notif-empty">NO NOTIFICATIONS</div>';
       return;
     }
   
     list.innerHTML = notifs.map(n => `
       <div class="notif-item ${n.read ? '' : 'unread'}">
         ${!n.read ? '' : ''}
         <div class="notif-icon">${n.icon}</div>
         <div class="notif-content">
           <div class="notif-msg">${escHtml(n.msg)}</div>
           <div class="notif-time">${n.time}</div>
         </div>
       </div>`).join('');
   }
   
   function markAllRead() {
     const notifs = getNotifs().map(n => ({ ...n, read: true }));
     set(KEYS.notifs, notifs);
     updateNotifBadge();
     loadNotifications();
     showToast('All notifications read');
   }
   
   /* ================================================================
      LIVE FEED & CAPTURE
      ================================================================ */
   let mediaStream = null;
   
   function startCamera() {
     const video = document.getElementById('video');
     const noSig = document.getElementById('no-signal');
     if (!video) return;
   
     navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
       .then(stream => {
         mediaStream = stream;
         video.srcObject = stream;
         video.style.display = 'block';
         if (noSig) noSig.style.display = 'none';
         startClock('live-clock');
       })
       .catch(err => {
         console.error(err);
         showToast('Camera access denied or unavailable', 'error');
       });
   }
   
   function stopCamera() {
     mediaStream?.getTracks().forEach(t => t.stop());
     mediaStream = null;
   }
   
   function captureVisitor() {
     const video  = document.getElementById('video');
     const canvas = document.getElementById('canvas');
     if (!video?.srcObject) { showToast('Camera not active', 'error'); return; }
   
     canvas.width  = video.videoWidth  || 640;
     canvas.height = video.videoHeight || 480;
     canvas.getContext('2d').drawImage(video, 0, 0);
     const photo = canvas.toDataURL('image/jpeg', 0.85);
   
     document.getElementById('capture-preview').src = photo;
     document.getElementById('capture-modal').dataset.photo = photo;
     document.getElementById('capture-name').value = '';
     document.getElementById('capture-status').value = 'unknown';
     openModal('capture-modal');
   }
   
   function saveCapturedVisitor() {
     const modal  = document.getElementById('capture-modal');
     const name   = document.getElementById('capture-name').value.trim() || 'Unknown Visitor';
     const status = document.getElementById('capture-status').value;
     const photo  = modal?.dataset.photo;
     addVisitor(name, photo, status);
     closeModal('capture-modal');
     showToast('"' + name + '" saved to visitor log', 'success');
   }
   
   function backToDashboard() { stopCamera(); window.location.href = 'dashboard.html'; }
   function openLive() { window.location.href = 'livefeed.html'; }
   
   /* ================================================================
      VISITOR PROFILE PAGE
      ================================================================ */
   function loadVisitorProfilePage() {
     const v = get(KEYS.selVisitor);
     if (!v) { window.location.href = 'dashboard.html'; return; }
   
     setText('vp-name', v.name);
     setText('vp-time', fmtDate(v.date) + ' · ' + v.time);
     setText('edit-name', null, v.name); // input
   
     const nameEl = document.getElementById('edit-name');
     if (nameEl) nameEl.value = v.name;
   
     const statusEl = document.getElementById('vp-status');
     if (statusEl) {
       const sb = v.status === 'known' ? 'status-known' : v.status === 'delivery' ? 'status-delivery' : 'status-unknown';
       const sl = v.status === 'known' ? 'Known' : v.status === 'delivery' ? 'Delivery' : 'Unknown';
       statusEl.className = 'status-badge ' + sb;
       statusEl.textContent = sl;
     }
   
     const photoEl = document.getElementById('vp-photo');
     if (photoEl) {
       photoEl.innerHTML = v.photo && v.photo !== DEFAULT_PHOTO
         ? `<img src="${v.photo}" alt="">`
         : '👤';
     }
   
     loadVisitorHistory(v);
   }
   
   function loadVisitorHistory(v) {
     const el = document.getElementById('vp-history');
     if (!el) return;
     const history = v.history || [{ date: v.date, time: v.time, label: fmtDate(v.date) + ' – ' + v.time }];
     el.innerHTML = history.map((h, i) => `
       <div class="history-item" style="animation-delay:${i*0.05}s">
         <div class="h-dot"></div>
         <div>
           <div class="h-date">${h.label || (fmtDate(h.date) + ' – ' + h.time)}</div>
           <div class="h-time">${h.time}</div>
         </div>
       </div>`).join('');
   }
   
   function saveVisitor() {
     const v = get(KEYS.selVisitor);
     if (!v) return;
     const newName = document.getElementById('edit-name')?.value.trim();
     if (!newName) { showToast('Name cannot be empty', 'error'); return; }
   
     const file = document.getElementById('photo-upload')?.files?.[0];
     if (file) {
       const reader = new FileReader();
       reader.onload = () => { v.name = newName; v.photo = reader.result; _persistVisitor(v); };
       reader.readAsDataURL(file);
     } else {
       v.name = newName;
       _persistVisitor(v);
     }
   }
   
   function _persistVisitor(updated) {
     let visitors = getVisitors().map(v => v.id === updated.id ? updated : v);
     set(KEYS.visitors, visitors);
     set(KEYS.selVisitor, updated);
     addNotification('✏️', `Visitor updated: ${updated.name}`, now().label);
     showToast('Visitor updated!', 'success');
     loadVisitorProfilePage();
   }
   
   function deleteVisitor() {
     const v = get(KEYS.selVisitor);
     if (!v) return;
     if (!confirm(`Delete visitor "${v.name}"? This cannot be undone.`)) return;
     set(KEYS.visitors, getVisitors().filter(x => x.id !== v.id));
     addNotification('🗑️', `Visitor deleted: ${v.name}`, now().label);
     showToast('Visitor deleted');
     setTimeout(() => window.location.href = 'dashboard.html', 700);
   }
   
   function triggerVisitorPhotoUpload() { document.getElementById('photo-upload')?.click(); }
   
   function previewVisitorPhoto() {
     const file = document.getElementById('photo-upload')?.files?.[0];
     if (!file) return;
     const reader = new FileReader();
     reader.onload = () => {
       const el = document.getElementById('vp-photo');
       if (el) el.innerHTML = `<img src="${reader.result}" alt="">`;
     };
     reader.readAsDataURL(file);
   }
   
   /* ================================================================
      USER PROFILE PAGE
      ================================================================ */
   function loadUserProfilePage() {
     const user = get(KEYS.user);
     if (!user) return;
     const nameEl  = document.getElementById('profileName');
     const phoneEl = document.getElementById('profilePhone');
     const emailEl = document.getElementById('profileEmail');
     const photoEl = document.getElementById('up-photo');
     if (nameEl)  nameEl.value  = user.name  || '';
     if (phoneEl) phoneEl.value = user.phone || '';
     if (emailEl) emailEl.value = user.email || '';
     if (photoEl) photoEl.innerHTML = user.photo ? `<img src="${user.photo}" alt="">` : (user.name?.[0]?.toUpperCase() || '?');
   }
   
   function saveProfile() {
     const user = get(KEYS.user) || {};
     user.name  = document.getElementById('profileName')?.value.trim()  || user.name;
     user.phone = document.getElementById('profilePhone')?.value.trim() || '';
     set(KEYS.user, user);
     showToast('Profile saved!', 'success');
   }
   
   function triggerProfilePhotoUpload() { document.getElementById('profilePhotoInput')?.click(); }
   
   function changeProfilePhoto() {
     const file = document.getElementById('profilePhotoInput')?.files?.[0];
     if (!file) return;
     const reader = new FileReader();
     reader.onload = () => {
       const user = get(KEYS.user) || {};
       user.photo = reader.result;
       set(KEYS.user, user);
       const el = document.getElementById('up-photo');
       if (el) el.innerHTML = `<img src="${reader.result}" alt="">`;
       showToast('Photo updated!', 'success');
     };
     reader.readAsDataURL(file);
   }
   
   /* ================================================================
      MODAL HELPERS
      ================================================================ */
   function openModal(id) {
     const el = document.getElementById(id);
     if (el) { el.classList.add('open'); el.style.display = 'flex'; }
   }
   function closeModal(id) {
     const el = document.getElementById(id);
     if (el) { el.classList.remove('open'); el.style.display = 'none'; }
   }
   
   /* ================================================================
      MISC HELPERS
      ================================================================ */
   function escHtml(s) {
     return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
   }
   function setText(id, text, val) {
     const el = document.getElementById(id);
     if (!el) return;
     if (val !== undefined && el.tagName === 'INPUT') el.value = val;
     else if (text !== null) el.textContent = text;
   }
   
   /* ================================================================
      INIT — runs on every page load
      ================================================================ */
   document.addEventListener('DOMContentLoaded', () => {
     applyTheme();
     loadHeaderAvatar();
     updateNotifBadge();
   
     const page = document.body.dataset.page;
   
     // Sidebar tab listeners
     document.querySelectorAll('.tab[data-tab]').forEach(btn => {
       btn.addEventListener('click', () => setTab(btn.dataset.tab));
     });
   
     // Close notification panel when clicking outside
     document.addEventListener('click', e => {
       const panel = document.getElementById('notif-panel');
       const btn   = document.getElementById('notif-btn');
       if (panel?.classList.contains('open') && !panel.contains(e.target) && !btn?.contains(e.target)) {
         panel.classList.remove('open');
       }
     });
   
     // Enter key on modals
     document.getElementById('new-profile-name')?.addEventListener('keydown', e => {
       if (e.key === 'Enter') addProfile();
     });
     document.getElementById('capture-name')?.addEventListener('keydown', e => {
       if (e.key === 'Enter') saveCapturedVisitor();
     });
   
     // Page-specific init
     switch (page) {
       case 'profile':      loadProfiles(); break;
       case 'dashboard':    loadDashboard(); break;
       case 'visitor':      loadVisitorProfilePage(); break;
       case 'userprofile':  loadUserProfilePage(); break;
       case 'livefeed':     startCamera(); break;
       case 'verify': {
         const emailEl = document.getElementById('verify-email');
         if (emailEl) emailEl.textContent = get(KEYS.pendingEmail) || 'your email';
         break;
       }
     }
   });