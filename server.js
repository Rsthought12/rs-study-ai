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
  exam: 'পরীক্ষার সম্ভাব্য প্রশ্ন বানাও: ছোট প্রশ্ন, বড় প্রশ্ন, আর কোনটা বেশি গুরুত্বপূর্ণ তা বলো। বাংলায়।',
  research: 'তুমি একজন গবেষণা সহকারী। বাংলায় গবেষণার কাঠামো দাও: গবেষণা প্রশ্ন, পটভূমি, সাহিত্য পর্যালোচনার দিক, পদ্ধতি, সম্ভাব্য ফলাফল/বিশ্লেষণ, সীমাবদ্ধতা ও উপসংহার। শেষে APA ধাঁচে তথ্যসূত্রের তালিকা দাও। কখনো ভুয়া লেখক, DOI, পৃষ্ঠা নম্বর বা প্রকাশনা বানাবে না; নিশ্চিত না হলে স্পষ্ট লিখবে "যাচাই প্রয়োজন" এবং কোন ধরনের উৎস খুঁজতে হবে তা বলবে।'
};
const SOURCE_RULE='প্রতিটি উত্তরের একদম শেষে আলাদা অংশে "সোর্স/বই:" লিখে প্রাসঙ্গিক বই, পাঠ্যবই, অধ্যায় বা নির্ভরযোগ্য উৎসের নাম দাও। ক্লাস টেন/SSC হলে NCTB পাঠ্যবইয়ের নাম দাও। অনার্স হলে বিষয়ের প্রচলিত পাঠ্যবই/কোর্সের নাম প্রস্তাব করো। Research হলে APA ধাঁচে তথ্যসূত্র দাও। ভুয়া লেখক, DOI, পৃষ্ঠা বা লিংক বানাবে না; নিশ্চিত না হলে "যাচাই প্রয়োজন" লেখো।';
const SOURCE_MAP=[
 [['পদার্থ','physics'],'NCTB, মাধ্যমিক পদার্থবিজ্ঞান (নবম-দশম শ্রেণি)'],
 [['রসায়ন','chemistry'],'NCTB, মাধ্যমিক রসায়ন (নবম-দশম শ্রেণি)'],
 [['জীববিজ্ঞান','biology'],'NCTB, মাধ্যমিক জীববিজ্ঞান (নবম-দশম শ্রেণি)'],
 [['উচ্চতর গণিত','higher math'],'NCTB, মাধ্যমিক উচ্চতর গণিত (নবম-দশম শ্রেণি)'],
 [['গণিত','math'],'NCTB, মাধ্যমিক গণিত (নবম-দশম শ্রেণি)'],
 [['বাংলা','bangla'],'NCTB, মাধ্যমিক বাংলা সাহিত্য ও সহপাঠ (নবম-দশম শ্রেণি)'],
 [['ইংরেজি','english','grammar'],'NCTB, English For Today ও English Grammar and Composition (Classes 9-10)'],
 [['তথ্য','ict','কম্পিউটার'],'NCTB, তথ্য ও যোগাযোগ প্রযুক্তি (নবম-দশম শ্রেণি)'],
 [['বাংলাদেশ ও বিশ্বপরিচয়','ভূগোল','ইতিহাস','মুক্তিযুদ্ধ','bgs'],'NCTB, বাংলাদেশ ও বিশ্বপরিচয় (নবম-দশম শ্রেণি)'],
 [['ধর্ম','ইসলাম','religion'],'NCTB, ইসলাম ও নৈতিক শিক্ষা (নবম-দশম শ্রেণি)'],
 [['অনার্স','honours','honors'],'সংশ্লিষ্ট অনার্স কোর্সের পাঠ্যবই ও বিশ্ববিদ্যালয়ের সিলেবাস (যাচাই প্রয়োজন)']
];
function ensureSource(reply,messages,mode){
  const text=String(reply||'').trim();
  if(/(সোর্স\/বই|তথ্যসূত্র|উৎস|References?)\s*[:：]/i.test(text.slice(-1200))) return text;
  const q=(messages[messages.length-1]?.content||'').toLowerCase();
  let src=null;
  for(const [keys,name] of SOURCE_MAP){ if(keys.some(k=>q.includes(k))){src=name;break;} }
  if(!src && mode==='research') src='প্রাসঙ্গিক peer-reviewed journal, বিশ্ববিদ্যালয় প্রকাশনা ও সরকারি/প্রাতিষ্ঠানিক প্রতিবেদন — নির্দিষ্ট তথ্যসূত্র যাচাই প্রয়োজন';
  if(!src) src='প্রাসঙ্গিক পাঠ্যবই/নির্ভরযোগ্য শিক্ষামূলক উৎস (নির্দিষ্ট বইয়ের নাম যাচাই প্রয়োজন)';
  return text+'\n\n**সোর্স/বই:** '+src;
}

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

async function tryOpenAICompat(url, model, messages, sys, key) {
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),40000);
  try{ const r=await fetch(url,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify({model,messages:[{role:'system',content:sys},...messages]})});
    if(!r.ok) throw new Error(url+' '+r.status);
    const d=await r.json(); const txt=(d.choices?.[0]?.message?.content||'').trim();
    if(txt.length<2||/free limit|quota/i.test(txt)) throw new Error('limit'); return txt;
  } finally{clearTimeout(t);}
}
async function tryGemini(messages,sys){
  const key=process.env.GEMINI_API_KEY; if(!key) throw new Error('no gemini key');
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),40000);
  try{ const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',{method:'POST',signal:ctl.signal,
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}))})});
    if(!r.ok) throw new Error('gemini '+r.status);
    const d=await r.json(); const txt=(d.candidates?.[0]?.content?.parts?.map(x=>x.text).join('')||'').trim();
    if(txt.length<2) throw new Error('empty'); return txt;
  } finally{clearTimeout(t);}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function askAI(messages, mode) {
  const sys = (MODES[mode] || MODES.chat) + '\n\n' + SOURCE_RULE;
  const prompt = sys + '\n\n' + messages.map(m => (m.role === 'user' ? 'ছাত্র: ' : 'AI: ') + m.content).join('\n') + '\nAI:';
  const attempts=[
    () => tryGemini(messages,sys),
    ...(process.env.GROQ_API_KEY?[() => tryOpenAICompat('https://api.groq.com/openai/v1/chat/completions','llama-3.3-70b-versatile',messages,sys,process.env.GROQ_API_KEY)]:[]),
    ...(process.env.OPENROUTER_API_KEY?[() => tryOpenAICompat('https://openrouter.ai/api/v1/chat/completions','meta-llama/llama-3.1-8b-instruct:free',messages,sys,process.env.OPENROUTER_API_KEY)]:[]),
    () => tryPollinations(prompt, 'openai'),
    () => tryOpenAICompat('https://api.llm7.io/v1/chat/completions','default',messages,sys),
    () => tryPollinations(prompt, 'mistral'),
    () => tryOpenAICompat('https://api.llm7.io/v1/chat/completions','mistral-Nemo-Instruct-2407',messages,sys),
    () => tryPollinations(prompt, 'openai-fast'),
    () => tryPollinations(prompt, 'qwen-coder'),
  ];
  let lastErr;
  for(let round=0;round<2;round++){
    for(const attempt of attempts){ try{ return await attempt(); }catch(e){ lastErr=e; } }
    if(round===0) await sleep(3000);
  }
  throw lastErr || new Error('all failed');
}

// Built-in study bank: real prepared answers, used only when free AI limit is exhausted.
const BANK=[
 {k:['পদার্থ','physics'],a:`## ক্লাস টেন (SSC) পদার্থবিজ্ঞান — প্রশ্ন নমুনা

### অধ্যায়: গতি
১. বেগ কাকে বলে? সুষম বেগ ও অসম বেগের পার্থক্য লেখো।
২. একটি গাড়ি স্থির অবস্থা থেকে 2 m/s² ত্বরণে চলতে শুরু করল। 10 সেকেন্ড পরে তার বেগ কত হবে? (v = u + at = 0 + 2×10 = 20 m/s)

### অধ্যায়: বল
৩. নিউটনের দ্বিতীয় সূত্রটি লেখো ও ব্যাখ্যা করো।
৪. 5 kg ভরের বস্তুর ওপর 20 N বল প্রয়োগ করলে ত্বরণ কত? (a = F/m = 4 m/s²)

### অধ্যায়: কাজ, শক্তি ও ক্ষমতা
৫. গতিশক্তি ও বিভবশক্তির পার্থক্য লেখো।
৬. 10 kg ভরের বস্তুকে 5 m উঁচুতে তুললে বিভবশক্তি কত? (Ep = mgh = 10×9.8×5 = 490 J)

### অধ্যায়: আলো
৭. প্রতিসরণ কাকে বলে? স্নেলের সূত্রটি লেখো।
৮. উত্তল লেন্সে বস্তু কোথায় রাখলে বিবর্ধিত অসদ্‌ বিম্ব পাওয়া যায়?

### অধ্যায়: চল তড়িৎ
৯. ওহমের সূত্রটি লেখো। রোধ কোন কোন বিষয়ের ওপর নির্ভর করে?
১০. 12 V বিভবে 4 Ω রোধের মধ্য দিয়ে কত তড়িৎ প্রবাহিত হবে? (I = V/R = 3 A)

**MCQ নমুনা:** ক্ষমতার একক কোনটি? ক) জুল খ) ওয়াট গ) নিউটন ঘ) প্যাসকেল — উত্তর: খ) ওয়াট।

কোন অধ্যায়ের প্রশ্ন চান বলুন, সেই অধ্যায়ের আরও প্রশ্ন ও উত্তর দেব।`},
 {k:['রসায়ন','chemistry'],a:`## SSC রসায়ন — প্রশ্ন নমুনা
১. মোল কাকে বলে? 1 মোল পানির ভর কত? (18 g)
২. pH স্কেল বলতে কী বোঝো? pH 7-এর কম হলে দ্রবণটি কেমন?
৩. সমযোজী ও আয়নিক বন্ধনের পার্থক্য লেখো।
৪. Na + Cl₂ বিক্রিয়ায় কী উৎপন্ন হয়? সমীকরণসহ লেখো।
৫. জারণ-বিজারণ বিক্রিয়া কাকে বলে? উদাহরণ দাও।
**MCQ:** কোনটি ক্ষার? ক) HCl খ) NaOH গ) CH₃COOH ঘ) H₂SO₄ — উত্তর: খ) NaOH।`},
 {k:['জীববিজ্ঞান','biology'],a:`## SSC জীববিজ্ঞান — প্রশ্ন নমুনা
১. সালোকসংশ্লেষণ কাকে বলে? সমীকরণসহ লেখো।
২. মাইটোকন্ড্রিয়াকে কোষের পাওয়ার হাউস বলা হয় কেন?
৩. DNA ও RNA-এর পার্থক্য লেখো।
৪. মানবদেহে ইনসুলিনের কাজ কী?
**MCQ:** কোষের শক্তি উৎপাদন করে কোনটি? ক) রাইবোসোম খ) মাইটোকন্ড্রিয়া গ) গলজি বস্তু ঘ) নিউক্লিয়াস — উত্তর: খ)।`},
 {k:['গণিত','math'],a:`## SSC গণিত — প্রশ্ন নমুনা
১. x² − 5x + 6 = 0 সমীকরণের সমাধান করো। (x = 2, 3)
২. একটি ত্রিভুজের দুই কোণ 50° ও 60° হলে তৃতীয় কোণ কত? (70°)
৩. log₂ 32-এর মান কত? (5)
৪. 5, 8, 11, 14… ধারার 20তম পদ কত? (62)
কোন অধ্যায় বলুন, ধাপে ধাপে সমাধান দেব।`},
 {k:['ভূগোল','নদী'],a:`## ভূগোল
**নদী কাকে বলে?** পাহাড় বা উঁচু জায়গা থেকে উৎপন্ন হয়ে নির্দিষ্ট পথে প্রবাহিত হয়ে সাগর, হ্রদ বা অন্য নদীতে মেশা জলধারাকে নদী বলে।
বাংলাদেশের প্রধান নদী: পদ্মা, মেঘনা, যমুনা, ব্রহ্মপুত্র, কর্ণফুলী।`},
 {k:['ইতিহাস','মুক্তিযুদ্ধ'],a:`## বাংলাদেশের ইতিহাস
**মুক্তিযুদ্ধ:** 1971 সালের 26 মার্চ স্বাধীনতা ঘোষণার পর 9 মাস যুদ্ধ শেষে 16 ডিসেম্বর 1971 বাংলাদেশ বিজয় লাভ করে।
গুরুত্বপূর্ণ তারিখ: 21 ফেব্রুয়ারি 1952 ভাষা আন্দোলন, 7 মার্চ 1971 বঙ্গবন্ধুর ভাষণ, 14 ডিসেম্বর শহিদ বুদ্ধিজীবী দিবস।`},
 {k:['ইংরেজি','english','grammar'],a:`## English Grammar
**Tense:** Present Simple — I eat rice. Past Simple — I ate rice. Future Simple — I will eat rice.
**Voice:** Active: He writes a letter. Passive: A letter is written by him.
কোন topic বলুন, উদাহরণসহ বোঝাব।`},
];
async function wikiFallback(q){
  try{
    const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),12000);
    const u='https://bn.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch='+encodeURIComponent(q.slice(0,120));
    const r=await fetch(u,{signal:ctl.signal,headers:{'User-Agent':'RsStudyAI/3.0'}}); clearTimeout(t);
    if(!r.ok) return null; const d=await r.json();
    const hits=d.query?.search||[]; if(!hits.length) return null;
    const lines=hits.map(h=>'**'+h.title+'** — '+h.snippet.replace(/<[^>]+>/g,''));
    return '## তথ্য (Wikipedia থেকে)\n'+lines.join('\n\n')+'\n\nআরো নির্দিষ্ট করে প্রশ্ন করুন, সহজে বোঝাব।';
  }catch(e){ return null; }
}
async function fallback(messages, mode) {
  const last = messages[messages.length - 1]?.content || '';
  const low=last.toLowerCase();
  for(const b of BANK){ if(b.k.some(k=>low.includes(k))) return b.a+'\n\n_(Free AI limit শেষ থাকায় তৈরি study note থেকে উত্তর দেওয়া হলো।)_'; }
  const w=await wikiFallback(last); if(w) return w;
  return 'দুঃখিত ভাই, এখন free AI server-এর limit শেষ। একটু পরে আবার চেষ্টা করুন।\n\nআপনার প্রশ্ন: "' + last.slice(0, 200) + '"\n\nটিপস: বিষয়ের নামসহ প্রশ্ন করুন — যেমন "পদার্থবিজ্ঞান প্রশ্ন নমুনা", "রসায়ন MCQ", "গণিত সমাধান" — তাহলে তৈরি note থেকেও উত্তর পাবেন।';
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (c, o) => { res.writeHead(c, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(o)); };
  if (u.pathname === '/api/health') return json(200, { ok: true, app: 'Rs Study AI', engine: 'free-chain', quality:'premium', version:4, providers:['gemini-key','groq-key','pollinations','llm7','study-bank','wikipedia'], modes: Object.keys(MODES), library:{class10Subjects:10,honours:true,research:true,sourceCitation:true} });
  if (u.pathname === '/api/chat' && req.method === 'POST') {
    let body = ''; req.on('data', d => { body += d; if (body.length > 200000) req.destroy(); });
    req.on('end', async () => {
      try {
        const { messages, mode } = JSON.parse(body || '{}');
        if (!Array.isArray(messages) || !messages.length) return json(400, { error: 'প্রশ্ন লিখুন' });
        const clean = messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 4000) }));
        try { const reply = ensureSource(await askAI(clean, mode), clean, mode); return json(200, { reply }); }
        catch (e) { return json(200, { reply: ensureSource(await fallback(clean, mode), clean, mode), fallback: true }); }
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
