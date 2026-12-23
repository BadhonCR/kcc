const CONFIG = Object.freeze({
  API_URL: 'PASTE_WEB_APP_URL_HERE', // এখানে আপনার Apps Script Web App URL (.../exec) বসান
  CENTER_NAME: 'কাঞ্চন কোচিং সেন্টার',
  PHONE: '01745-230995',
  ADDRESS: 'সেনপাড়া, রংপুর (সেনপাড়া সরকারি প্রাথমিক বিদ্যালয় সংলগ্ন)'
});

// সব HTML পেজের সাথে সামঞ্জস্য রাখার জন্য গ্লোবাল রেফারেন্স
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

// Public read
const apiGet = action =>
  request_(`${CONFIG.API_URL}?action=${encodeURIComponent(action)}`);

// text/plain avoids a CORS preflight
const apiPost = (action, payload = {}) => request_(CONFIG.API_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify({ ...payload, action })
});
