const CONFIG = Object.freeze({
  API_URL: 'PASTE_WEB_APP_URL_HERE', // .../exec
  CENTER_NAME: 'কাঞ্চন কোচিং সেন্টার',
  PHONE: '01745-230995',
  ADDRESS: 'সেনপাড়া, রংপুর'
});

async function request_(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error('সার্ভারে সংযোগ করা যায়নি');
  const json = await res.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

// Public read: ping | notices | batches
const apiGet = action =>
  request_(`${CONFIG.API_URL}?action=${encodeURIComponent(action)}`);

// text/plain avoids a CORS preflight
const apiPost = (action, payload = {}) => request_(CONFIG.API_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify({ ...payload, action })
});
