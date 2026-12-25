const CONFIG = Object.freeze({
  API_URL: 'https://script.google.com/macros/s/AKfycbxZEimVZUlbCIkTinQiv8fvtKfPd98_kFukUHrxmXCLUTPPS_Qk0jpkKQtvF79p_BBx/exec',
  CENTER_NAME: 'কাঞ্চন কোচিং সেন্টার',
  PHONE: '01745-230995',
  ADDRESS: 'সেনপাড়া, রংপুর (সেনপাড়া সরকারি প্রাথমিক বিদ্যালয় সংলগ্ন)'
});

// Global references for compatibility with all pages
window.CONFIG = CONFIG;
window.API_URL = CONFIG.API_URL;

async function request_(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error('সার্ভারে সংযোগ করা যায়নি');
  const json = await res.json();
  if (json.ok === false || json.status === 'error') {
    throw new Error(json.error || json.message || 'অজানা ত্রুটি');
  }
  return json.data !== undefined ? json.data : json;
}

// Public read: ping | notices | batches
const apiGet = action =>
  request_(`${CONFIG.API_URL}?action=${encodeURIComponent(action)}`);

// আগের তথ্য সঙ্গে সঙ্গে দেখায়, তারপর নতুন তথ্য এলে বদলে দেয়
async function apiCached(action, paint) {
  const key = 'kc_pub_' + action;
  let old = null;
  try { old = localStorage.getItem(key); if (old) paint(JSON.parse(old)); } catch {}
  try {
    const data = await apiGet(action), text = JSON.stringify(data);
    if (text === old) return;
    paint(data);
    try { localStorage.setItem(key, text); } catch {}
  } catch (e) { if (!old) throw e; }
}

// text/plain avoids a CORS preflight
const apiPost = (action, payload = {}) => request_(CONFIG.API_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify({ ...payload, action })
});
