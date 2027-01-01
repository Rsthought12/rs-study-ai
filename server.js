// Rs Study AI — ChatGPT-like study chat, free Pollinations API, no key needed.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ico':'image/png','.svg':'image/svg+xml'};

const MODES = {
  chat: 'তুমি Rs Study AI, একজন বন্ধুসুলভ পড়াশোনার সহকারী। সহজ ও স্পষ্ট বাংলায় উত্তর দাও। উদাহরণ দিয়ে বোঝাও।',
  explain: 'তুমি একজন শিক্ষক। বিষয়টা সহজ বাংলায় ধাপে ধাপে বুঝিয়ে দাও, বাস্তব উদাহরণ দাও, শেষে ছোট সারাংশ দাও।',
  note: 'পরীক্ষার জন্য সুন্দর note বানাও: শিরোনাম, মূল পয়েন্ট bullet-এ, গুরুত্বপূর্ণ সংজ্ঞা, শেষে মনে রাখার টিপস। বাংলায়।',
  mcq: 'বিষয় থেকে ১০টা MCQ বানাও, প্রতিটায় ৪টা option (ক খ গ ঘ), শেষে উত্তরমালা দাও। বাংলায়।',
  summary: 'লেখাটার সংক্ষিপ্ত সারাংশ দাও বাংলায়: মূল কথা, গুরুত্বপূর্ণ পয়েন্ট, উপসংহার।',
  exam: 'পরীক্ষার সম্ভাব্য প্রশ্ন বানাও: ছোট প্রশ্ন, বড় প্রশ্ন, আর কোনটা বেশি গুরুত্বপূর্ণ তা বলো। বাংলায়।'
};

async function tryPollinations(prompt, model) {
  const url = 'https://text.pollinations.ai/' + encodeURIComponent(prompt.slice(-6000)) + '?model=' + model;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 45000);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'RsStudyAI/2.0' } });
    if (!r.ok) throw new Error('api ' + r.status);
    const txt = (await r.text()).trim();
    if (txt.length < 2 || /Free limit reached/i.test(txt)) throw new Error('limit');
    return txt;
  } finally { clearTimeout(t); }
}
async function tryLLM7(messages, sys) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 45000);
  try { const r = await fetch('https://api.llm7.io/v1/chat/completions', { method:'POST', signal: ctl.signal,
      headers:{'Content-Type':'application/json'}, body: JSON.stringify({ model:'default',
      messages:[{role:'system',content:sys},...messages] }) });
    if (!r.ok) throw new Error('llm7 ' + r.status);
    const d = await r.json(); const txt = (d.choices?.[0]?.message?.content||'').trim();
    if (txt.length < 2) throw new Error('empty'); return txt;
  } finally { clearTimeout(t); }
}
async function askAI(messages, mode) {
  const sys = MODES[mode] || MODES.chat;
  const prompt = sys + '\n\n' + messages.map(m => (m.role === 'user' ? 'ছাত্র: ' : 'AI: ') + m.content).join('\n') + '\nAI:';
  let lastErr;
  for (const attempt of [
    () => tryPollinations(prompt, 'openai'),
    () => tryLLM7(messages, sys),
    () => tryPollinations(prompt, 'mistral'),
    () => tryPollinations(prompt, 'openai-fast'),
  ]) { try { return await attempt(); } catch(e){ lastErr=e; } }
  throw lastErr || new Error('all failed');
}

function fallback(messages, mode) {
  const last = messages[messages.length - 1]?.content || '';
  return 'দুঃখিত ভাই, এখন AI server ব্যস্ত/সাড়া দিচ্ছে না। একটু পরে আবার চেষ্টা করুন।\n\nআপনার প্রশ্ন: "' + last.slice(0, 200) + '"\n\nটিপস: প্রশ্নটা ছোট করে, বিষয়ের নামসহ আবার লিখুন — যেমন "ভূগোল: নদী কাকে বলে সহজে বোঝাও"।';
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (c, o) => { res.writeHead(c, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(o)); };
  if (u.pathname === '/api/health') return json(200, { ok: true, app: 'Rs Study AI', engine: 'free-chain', quality:'premium', version:2, modes: Object.keys(MODES) });
  if (u.pathname === '/api/chat' && req.method === 'POST') {
    let body = ''; req.on('data', d => { body += d; if (body.length > 200000) req.destroy(); });
    req.on('end', async () => {
      try {
        const { messages, mode } = JSON.parse(body || '{}');
        if (!Array.isArray(messages) || !messages.length) return json(400, { error: 'প্রশ্ন লিখুন' });
        const clean = messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 4000) }));
        try { const reply = await askAI(clean, mode); return json(200, { reply }); }
        catch (e) { return json(200, { reply: fallback(clean, mode), fallback: true }); }
      } catch (e) { return json(400, { error: 'ভুল অনুরোধ' }); }
    });
    return;
  }
  let f = u.pathname === '/' ? '/index.html' : u.pathname;
  if (f === '/favicon.ico') f = '/logo.png';
  const fp = path.join(PUB, path.normalize(f));
  if (!fp.startsWith(PUB) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream'});
  fs.createReadStream(fp).pipe(res);
});
server.listen(PORT, () => console.log('Rs Study AI on ' + PORT));
