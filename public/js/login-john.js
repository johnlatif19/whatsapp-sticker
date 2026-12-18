// صفحة دخول المطور: بتبعت الاسم والباسورد، ولو صح بتحفظ توكن الأدمن
// في sessionStorage (بيتقفل مع التاب) وبتروح على اللوحة.

const ADMIN_KEY = 'stickerbot.admin';
const $ = (id) => document.getElementById(id);

const form = $('loginForm');
const button = $('loginBtn');
const error = $('loginError');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  error.hidden = true;
  button.disabled = true;
  button.textContent = 'بيدخل...';

  try {
    const result = await window.apiRequest('/api/admin/login', {
      method: 'POST',
      body: {
        username: $('username').value.trim(),
        password: $('password').value,
      },
    });
    sessionStorage.setItem(ADMIN_KEY, result.token);
    window.location.href = '/dashboard';
  } catch (err) {
    error.textContent = err.message;
    error.hidden = false;
    button.disabled = false;
    button.textContent = 'دخول';
  }
});
