// لوحة التحكم: كل الجلسات، الحالة والعدّادات، وحظر/فصل.
// التوكن في sessionStorage، ولو مش موجود بتروح لصفحة الدخول.

const ADMIN_KEY = 'stickerbot.admin';
const $ = (id) => document.getElementById(id);
const adminToken = () => sessionStorage.getItem(ADMIN_KEY) || '';

function when(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'لسه';
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
}

function stateOf(session) {
  if (session.blocked) return { dot: 'bad', text: 'موقوف' };
  if (session.connection === 'open') return { dot: 'ok', text: 'متصل' };
  if (!session.registered) return { dot: 'warn', text: 'لسه بيتربط' };
  if (session.connection === 'connecting' || session.connection === 'starting') {
    return { dot: 'warn', text: 'بيتصل...' };
  }
  return { dot: 'warn', text: 'واقف' };
}

function sessionRow(session) {
  const { dot, text } = stateOf(session);

  const li = document.createElement('li');
  li.className = 'session';

  const top = document.createElement('div');
  top.className = 'srow';

  const light = document.createElement('span');
  light.className = `dot ${dot}`;

  const number = document.createElement('span');
  number.className = 'snum';
  number.dir = 'ltr';
  number.textContent = session.number;

  const state = document.createElement('span');
  state.className = 'sstate';
  state.textContent = text;

  top.append(light, number, state);

  const meta = document.createElement('div');
  meta.className = 'smeta';
  meta.textContent =
    `ستيكر ${session.stickerCount} · رسايل ${session.messageCount} · آخر نشاط ${when(session.lastSeenAt)}` +
    (session.pairedAt ? ` · اتربط ${when(session.pairedAt)}` : '');

  const actions = document.createElement('div');
  actions.className = 'row';

  const blockBtn = document.createElement('button');
  blockBtn.type = 'button';
  blockBtn.className = 'btn tiny ghost';
  blockBtn.textContent = session.blocked ? 'إلغاء الحظر' : 'حظر';
  blockBtn.addEventListener('click', () => setBlocked(session, !session.blocked, blockBtn));

  const dropBtn = document.createElement('button');
  dropBtn.type = 'button';
  dropBtn.className = 'btn tiny ghost danger-text';
  dropBtn.textContent = 'فصل';
  dropBtn.addEventListener('click', () => disconnect(session, dropBtn));

  actions.append(blockBtn, dropBtn);
  li.append(top, meta, actions);
  return li;
}

function render(sessions, running, maxSessions) {
  const list = $('sessionsList');
  list.innerHTML = '';

  if (!sessions.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'لسه محدش ربط. أول ما رقم يربط، هيظهر هنا.';
    list.append(li);
    $('sessionCount').textContent = '0';
    return;
  }

  for (const session of sessions) list.append(sessionRow(session));
  $('sessionCount').textContent = String(sessions.length);
  $('dashHint').textContent =
    `بيتحدث لوحده كل ٥ ثواني. شغالين دلوقتي ${running} من ${maxSessions}.`;
}

let refreshing = false;

async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const result = await window.apiRequest('/api/admin/sessions', { admin: adminToken() });
    render(result.sessions, result.running, result.maxSessions);
  } catch (err) {
    if (err.status === 401) {
      sessionStorage.removeItem(ADMIN_KEY);
      window.location.href = '/login-john';
      return;
    }
    $('dashHint').textContent = err.message;
  } finally {
    refreshing = false;
  }
}

async function setBlocked(session, blocked, button) {
  const question = blocked
    ? `هتوقف البوت عن الرقم ${session.number}. البوت مش هيرد على أي رسالة منه. تمام؟`
    : `هترجع البوت يشتغل على الرقم ${session.number}. تمام؟`;
  if (!window.confirm(question)) return;

  button.disabled = true;
  try {
    await window.apiRequest(blocked ? '/api/admin/block' : '/api/admin/unblock', {
      method: 'POST',
      admin: adminToken(),
      body: { number: session.number },
    });
    await refresh();
  } catch (err) {
    window.alert(err.message);
    button.disabled = false;
  }
}

async function disconnect(session, button) {
  const sure = window.confirm(
    `هتفصل الرقم ${session.number} وتسمح له يربط من الأول بكود جديد. تمام؟`,
  );
  if (!sure) return;

  button.disabled = true;
  try {
    await window.apiRequest('/api/admin/disconnect', {
      method: 'POST',
      admin: adminToken(),
      body: { number: session.number },
    });
    await refresh();
  } catch (err) {
    window.alert(err.message);
    button.disabled = false;
  }
}

function boot() {
  if (!adminToken()) {
    window.location.href = '/login-john';
    return;
  }

  $('refreshBtn').addEventListener('click', () => refresh());
  $('adminLogout').addEventListener('click', async () => {
    try {
      await window.apiRequest('/api/admin/logout', { method: 'POST', admin: adminToken() });
    } catch {
      /* التوكن ممكن يكون انتهى خلاص */
    }
    sessionStorage.removeItem(ADMIN_KEY);
    window.location.href = '/login-john';
  });

  refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 5000);
}

boot();
