// ============================================================
//  المكان الوحيد اللي فيه رابط الباك اند (Railway)، من غير / في الآخر.
//  لو غيّرت دومين الباك اند، غيّره هنا بس.
//  للتجربة المحلية: سيبه فاضي ('') وهيروح لنفس السيرفر.
// ============================================================
window.API_BASE = 'https://chancellor-concert-liverpool-taxation.trycloudflare.com';

window.apiRequest = async function apiRequest(path, options = {}) {
  const { method = 'GET', body, session, admin } = options;
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (session) headers['x-session-token'] = session;
  if (admin) headers['x-admin-token'] = admin;

  const base = String(window.API_BASE || '').replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `خطأ ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
};
