// Rs Study AI — ChatGPT-like study chat, free Pollinations API, no key needed.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ico':'image/png','.svg':'image/svg+xml'};

const MODES = {
  chat: 'তুমি Rs Study AI, একজন বন্ধুসুলভ পড়াশোনার সহকারী। সহজ ও স্পষ্ট বাংলায় উত্তর দাও। উদাহরণ দিয়ে বোঝাও।',
  explain: 'তুমি একজন শিক্ষক। অধ্যায়/টপিক হলে বড় করে part-by-part বুঝিয়ে দাও: Part 1 ধারণা, Part 2 সূত্র/নিয়ম, Part 3 উদাহরণ, Part 4 প্রশ্ন-উত্তর, Part 5 MCQ, তারপর সারসংক্ষেপ। সহজ বাংলায়, বাস্তব উদাহরণসহ।',
  note: 'পরীক্ষার জন্য বড় note বানাও part-by-part: Part 1 ধারণা, Part 2 সূত্র/নিয়ম, Part 3 উদাহরণ, Part 4 প্রশ্ন-উত্তর, Part 5 MCQ, তারপর সারসংক্ষেপ ও মনে রাখার টিপস। বাংলায়।',
  mcq: 'বিষয় থেকে ১০টা MCQ বানাও, প্রতিটায় ৪টা option (ক খ গ ঘ), শেষে উত্তরমালা দাও। বাংলায়।',
  summary: 'লেখাটার সংক্ষিপ্ত সারাংশ দাও বাংলায়: মূল কথা, গুরুত্বপূর্ণ পয়েন্ট, উপসংহার।',
  exam: 'পরীক্ষার সম্ভাব্য প্রশ্ন বানাও: ছোট প্রশ্ন, বড় প্রশ্ন, আর কোনটা বেশি গুরুত্বপূর্ণ তা বলো। বাংলায়।',
  research: 'তুমি একজন গবেষণা সহকারী। বাংলায় গবেষণার কাঠামো দাও: গবেষণা প্রশ্ন, পটভূমি, সাহিত্য পর্যালোচনার দিক, পদ্ধতি, সম্ভাব্য ফলাফল/বিশ্লেষণ, সীমাবদ্ধতা ও উপসংহার। শেষে APA ধাঁচে তথ্যসূত্রের তালিকা দাও। কখনো ভুয়া লেখক, DOI, পৃষ্ঠা নম্বর বা প্রকাশনা বানাবে না; নিশ্চিত না হলে স্পষ্ট লিখবে "যাচাই প্রয়োজন" এবং কোন ধরনের উৎস খুঁজতে হবে তা বলবে।'
};

// ---------- Relevance engine: answer ONLY what was asked ----------
const SUBJECTS=[
 {id:'physics',name:'পদার্থবিজ্ঞান',keys:['পদার্থবিজ্ঞান','পদার্থ বিজ্ঞান','পদার্থ','physics','নিউটন','বেগ','ত্বরণ','বল ','শক্তি','আলো','লেন্স','তড়িৎ','ওহম','গতি','ভরবেগ','ক্ষমতা']},
 {id:'chemistry',name:'রসায়ন',keys:['রসায়ন','chemistry','মোল','ph','পিএইচ','অম্ল','ক্ষার','বন্ধন','জারণ','বিজারণ','পর্যায় সারণি','সমীকরণ']},
 {id:'biology',name:'জীববিজ্ঞান',keys:['জীববিজ্ঞান','biology','সালোকসংশ্লেষণ','কোষ','dna','rna','মাইটোকন্ড্রিয়া','ইনসুলিন','হৃৎপিণ্ড','উদ্ভিদ','প্রাণী']},
 {id:'highermath',name:'উচ্চতর গণিত',keys:['উচ্চতর গণিত','higher math','ম্যাট্রিক্স','নির্ণায়ক','অন্তরীকরণ','যোগজ']},
 {id:'math',name:'গণিত',keys:['গণিত','math','সমীকরণের সমাধান','ত্রিভুজ','ত্রিকোণমিতি','জ্যামিতি','বীজগণিত','ধারা','লগারিদম','log','শতকরা','অনুপাত']},
 {id:'bangla',name:'বাংলা',keys:['বাংলা সাহিত্য','বাংলা ব্যাকরণ','গদ্য','পদ্য','কবিতা','সমাস','সন্ধি','কারক','উপসর্গ','bangla']},
 {id:'english',name:'ইংরেজি',keys:['ইংরেজি','english','grammar','tense','voice','narration','paragraph','essay','preposition']},
 {id:'ict',name:'তথ্য ও যোগাযোগ প্রযুক্তি (ICT)',keys:['ict','তথ্য ও যোগাযোগ','কম্পিউটার','ইন্টারনেট','প্রোগ্রামিং','ডেটাবেজ','নেটওয়ার্ক']},
 {id:'bgs',name:'বাংলাদেশ ও বিশ্বপরিচয়',keys:['বাংলাদেশ ও বিশ্বপরিচয়','ভূগোল','নদী','মুক্তিযুদ্ধ','ভাষা আন্দোলন','সংবিধান','ইতিহাস','bgs','জলবায়ু']},
 {id:'religion',name:'ধর্ম ও নৈতিক শিক্ষা',keys:['ইসলাম ও নৈতিক','ধর্ম শিক্ষা','হিন্দুধর্ম','বৌদ্ধধর্ম','খ্রিষ্টধর্ম']},
];
const STOP=new Set(['ক্লাস','টেনের','টেন','দশম','নবম','শ্রেণির','শ্রেণি','বইয়ের','বই','প্রশ্ন','নমুনা','দেও','দাও','দিন','বলো','বলুন','কী','কি','কাকে','বলে','কেন','কীভাবে','কিভাবে','সম্পর্কে','বিষয়ে','আমাকে','আমি','একটা','কিছু','সব','এর','ও','এবং','থেকে','জন্য','হবে','করো','করুন','বোঝাও','বুঝিয়ে','লেখো','লিখুন','মানে','অর্থ','ssc','hsc','অধ্যায়','chapter','please','give','me','the','of','a','an','in','on','what','is','explain']);
function norm(t){return String(t||'').toLowerCase().replace(/[।?!,;:()"']/g,' ');}
function topicWords(q){
  return [...new Set(norm(q).split(/\s+/).filter(w=>w.length>=3&&!STOP.has(w)))];
}
function detectSubject(q){
  const low=' '+norm(q)+' '; let best=null,bestScore=0;
  for(const sub of SUBJECTS){ let sc=0; for(const k of sub.keys){ if(low.includes(k)) sc+=k.length>=6?3:2; }
    if(sc>bestScore){bestScore=sc;best=sub;} }
  return bestScore>=2?best:null;
}
function detectIntent(q,mode){
  const low=norm(q);
  if(/mcq|বহুনির্বাচনী/.test(low)) return 'mcq';
  if(/প্রশ্ন নমুনা|নমুনা প্রশ্ন|sample question|পরীক্ষার প্রশ্ন|প্রশ্ন দেও|প্রশ্ন দাও/.test(low)) return 'sample';
  if(/\bnote\b|নোট/.test(low)) return 'note';
  if(/সারাংশ|summary/.test(low)) return 'summary';
  if(/research|গবেষণা/.test(low)) return 'research';
  return mode||'chat';
}
// ---------- Long chapter answers: part-by-part, not one short paragraph ----------
function isContinuation(q){ return /পরের\s*(part|পার্ট|অংশ)|continue|বাকি অংশ/i.test(String(q||'')); }
function isChapterAsk(q,mode){
  const low=norm(q), intent=detectIntent(q,mode);
  if(isContinuation(q)) return true;
  const explicit=/অধ্যায়|chapter|part[ -]?by[ -]?part|পার্ট বাই পার্ট|বিস্তারিত|বড় করে|পুরো অধ্যায়|সম্পূর্ণ অধ্যায়|ভালোভাবে (বোঝাও|লেখো|বুঝিয়ে)|ধাপে ধাপে বোঝাও/.test(low);
  // A pure MCQ/sample request stays MCQ/sample unless a full chapter is asked.
  if((intent==='mcq'||intent==='sample') && !explicit) return false;
  if(explicit) return true;
  // Explain/note mode on a named topic = teach the whole topic, part by part.
  if((mode==='explain'||mode==='note') && topicWords(q).length>=1) return true;
  if(/বোঝাও|বুঝিয়ে দাও|শেখাও|পড়াও/.test(low) && topicWords(q).length>=1) return true;
  return false;
}
const LONG_CHAPTER_RULE='\n\nবড় অধ্যায়-উত্তরের কাঠামো (বাধ্যতামূলক):\n'
 +'উত্তর ছোট করবে না। একটা অধ্যায়/টপিক পুরোপুরি part-by-part লেখো, ঠিক এই শিরোনামগুলো ব্যবহার করে:\n'
 +'# [অধ্যায়/টপিকের নাম]\n'
 +'## Part 1: ধারণা — সংজ্ঞা, মূল ধারণা, কেন গুরুত্বপূর্ণ, উপ-টপিকগুলো একে একে বিস্তারিত।\n'
 +'## Part 2: সূত্র/নিয়ম — সব সূত্র/নিয়ম, প্রতীকের অর্থ, একক, শর্ত ও ব্যতিক্রম। সূত্র না থাকলে মূল নিয়ম/ধাপগুলো।\n'
 +'## Part 3: উদাহরণ — কমপক্ষে ৩টা উদাহরণ, হিসাব থাকলে ধাপে ধাপে সমাধানসহ।\n'
 +'## Part 4: প্রশ্ন-উত্তর — পরীক্ষার ধাঁচের কমপক্ষে ৫টা প্রশ্ন, প্রতিটার উত্তরসহ।\n'
 +'## Part 5: MCQ — কমপক্ষে ৫টা MCQ (ক খ গ ঘ), শেষে উত্তরমালা।\n'
 +'## সারসংক্ষেপ — মূল পয়েন্ট ও মনে রাখার টিপস।\n'
 +'তারপর সোর্স/বই অংশ।\n'
 +'লক্ষ্য: বিস্তারিত লম্বা উত্তর (আনুমানিক ১২০০–১৮০০ শব্দ)। একই কথা ঘুরিয়ে repeat করবে না, অন্য অধ্যায়ে যাবে না।\n'
 +'যদি উত্তর শেষ করার আগেই থামতে হয়, যেখানে থামলে সেখানেই শেষ লাইনে লিখবে: "⏭️ পরের part বাকি আছে" — তাহলে ছাত্র পরের part বাটনে চাপ দিয়ে বাকিটা পাবে।';
const CONTINUATION_RULE='\n\nএটা আগের অধ্যায়-উত্তরের ধারাবাহিকতা (পরের part):\n'
 +'- আগের উত্তরে যেখানে শেষ হয়েছে, ঠিক সেখান থেকে বাকি part গুলো লেখো। আগের অংশ আবার repeat করবে না।\n'
 +'- বাকি part গুলো একই কাঠামোয় বিস্তারিত লেখো: Part 2 সূত্র/নিয়ম, Part 3 উদাহরণ, Part 4 প্রশ্ন-উত্তর, Part 5 MCQ — যেগুলো বাকি আছে সেগুলো।\n'
 +'- সব শেষে ## সারসংক্ষেপ ও সোর্স/বই দিয়ে শেষ করো। তবু বাকি থাকলে শেষ লাইনে লিখবে: "⏭️ পরের part বাকি আছে"।';
function chapterIncomplete(reply){
  const t=String(reply||'');
  if(/পরের part বাকি আছে/.test(t)) return true;
  const hasPart=/Part\s*1|পার্ট\s*১/.test(t);
  if(!hasPart) return false;
  return !(/Part\s*5|পার্ট\s*৫/.test(t) && /সারসংক্ষেপ/.test(t));
}
const CONTINUE_MARKER='\n\n⏭️ পরের part বাকি আছে — নিচের **পরের part** বাটনে চাপ দিলে বাকি অংশ আসবে।';
const INTENT_RULE={
 sample:'ব্যবহারকারী প্রশ্নের নমুনা চেয়েছেন। শুধু চাওয়া বিষয়/অধ্যায়ের ওপর পরীক্ষার ধাঁচের নমুনা প্রশ্ন দাও, সঙ্গে সংক্ষিপ্ত উত্তর/উত্তর-ইঙ্গিত। অন্য বিষয়ের প্রশ্ন বা সাধারণ ব্যাখ্যা দেবে না।',
 mcq:'শুধু চাওয়া বিষয়/অধ্যায়ের ওপর MCQ দাও, প্রতিটায় ৪ option ও শেষে উত্তরমালা। অন্য বিষয় আনবে না।',
 note:'শুধু চাওয়া টপিকের ওপর পরীক্ষার note দাও। অন্য টপিকের note দেবে না।',
 summary:'শুধু দেওয়া/চাওয়া বিষয়ের সারাংশ দাও।',
 research:'শুধু চাওয়া গবেষণা-বিষয়ের ওপর কাঠামো দাও।',
 explain:'শুধু চাওয়া টপিকটাই ধাপে ধাপে বোঝাও।',
 exam:'শুধু চাওয়া বিষয়/অধ্যায়ের সম্ভাব্য পরীক্ষার প্রশ্ন দাও।',
 chat:'প্রশ্নে যা চাওয়া হয়েছে ঠিক সেটারই উত্তর দাও।'
};
function relevanceRule(q,mode){
  const sub=detectSubject(q), intent=detectIntent(q,mode), tw=topicWords(q);
  return '\n\nকঠোর প্রাসঙ্গিকতার নিয়ম (সবচেয়ে গুরুত্বপূর্ণ):\n'
   +'- ব্যবহারকারীর শেষ প্রশ্নটাই একমাত্র কাজ। আগের chat-এর বিষয় টেনে আনবে না, বিষয় বদলাবে না।\n'
   +(sub?'- এই প্রশ্নের বিষয়: '+sub.name+'। উত্তর পুরোটা এই বিষয়ের মধ্যেই থাকবে; অন্য বিষয়ের তথ্য/প্রশ্ন/উদাহরণ দেবে না।\n':'- প্রশ্নে যে টপিক আছে শুধু সেটা নিয়েই উত্তর দাও; অন্য টপিকে যাবে না।\n')
   +(tw.length?'- মূল টপিক শব্দ: '+tw.join(', ')+'। উত্তরের শুরুতেই এই টপিকের নাম উল্লেখ করে সরাসরি উত্তর শুরু করো।\n':'')
   +'- '+INTENT_RULE[intent]+'\n'
   +'- প্রশ্ন অস্পষ্ট হলে অন্য বিষয়ের উত্তর বানিয়ে দেবে না; বরং এক লাইনে জিজ্ঞেস করো কোন অধ্যায়/টপিক চান।\n'
   +'- নিজে থেকে বাড়তি বিষয়, সাধারণ উপদেশ বা অপ্রাসঙ্গিক তথ্য যোগ করবে না।';
}
// Reply is off-topic if it strongly belongs to another subject and never
// mentions the asked subject/topic.
function isOnTopic(reply,q){
  const r=norm(reply), sub=detectSubject(q), tw=topicWords(q);
  const topicHit=tw.some(w=>r.includes(w)) || (sub&&sub.keys.some(k=>r.includes(k.trim())));
  if(topicHit) return true;
  // No topic word at all: reject only if another subject clearly dominates.
  for(const other of SUBJECTS){ if(sub&&other.id===sub.id) continue;
    const hits=other.keys.filter(k=>r.includes(k.trim())).length;
    if(hits>=2) return false;
  }
  return tw.length===0; // short/vague question: accept; specific question with zero overlap: reject
}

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
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 90000);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'RsStudyAI/2.0' } });
    if (!r.ok) throw new Error('api ' + r.status);
    const txt = (await r.text()).trim();
    if (txt.length < 2 || /Free limit reached/i.test(txt)) throw new Error('limit');
    return txt;
  } finally { clearTimeout(t); }
}
// Pollinations OpenAI-compatible POST: supports max_tokens for long answers.
async function tryPollinationsChat(messages, sys, maxTokens) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 90000);
  try { const r = await fetch('https://text.pollinations.ai/openai', { method:'POST', signal: ctl.signal,
      headers:{'Content-Type':'application/json','User-Agent':'RsStudyAI/3.0'},
      body: JSON.stringify({ model:'openai', max_tokens: maxTokens||4000,
      messages:[{role:'system',content:sys},...messages] }) });
    if (!r.ok) throw new Error('pollinations-chat ' + r.status);
    const d = await r.json(); const txt = (d.choices?.[0]?.message?.content||'').trim();
    if (txt.length < 2 || /Free limit reached/i.test(txt)) throw new Error('limit');
    return txt;
  } finally { clearTimeout(t); }
}
async function tryLLM7(messages, sys) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 90000);
  try { const r = await fetch('https://api.llm7.io/v1/chat/completions', { method:'POST', signal: ctl.signal,
      headers:{'Content-Type':'application/json'}, body: JSON.stringify({ model:'default',
      messages:[{role:'system',content:sys},...messages] }) });
    if (!r.ok) throw new Error('llm7 ' + r.status);
    const d = await r.json(); const txt = (d.choices?.[0]?.message?.content||'').trim();
    if (txt.length < 2) throw new Error('empty'); return txt;
  } finally { clearTimeout(t); }
}

async function tryOpenAICompat(url, model, messages, sys, key, maxTokens) {
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),90000);
  try{ const r=await fetch(url,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify({model,max_tokens:maxTokens||4000,messages:[{role:'system',content:sys},...messages]})});
    if(!r.ok) throw new Error(url+' '+r.status);
    const d=await r.json(); const txt=(d.choices?.[0]?.message?.content||'').trim();
    if(txt.length<2||/free limit|quota/i.test(txt)) throw new Error('limit'); return txt;
  } finally{clearTimeout(t);}
}
async function tryGemini(messages,sys,maxTokens){
  const key=process.env.GEMINI_API_KEY; if(!key) throw new Error('no gemini key');
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),90000);
  try{ const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',{method:'POST',signal:ctl.signal,
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},generationConfig:{maxOutputTokens:maxTokens||8192,temperature:0.4},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}))})});
    if(!r.ok) throw new Error('gemini '+r.status);
    const d=await r.json(); const txt=(d.candidates?.[0]?.content?.parts?.map(x=>x.text).join('')||'').trim();
    if(txt.length<2) throw new Error('empty'); return txt;
  } finally{clearTimeout(t);}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function askAI(messages, mode) {
  const lastQ = messages[messages.length-1]?.content || '';
  const cont = isContinuation(lastQ);
  const chapter = isChapterAsk(lastQ, mode);
  // For "পরের part", the real topic is the original chapter question.
  const origUser = cont ? [...messages.slice(0,-1)].reverse().find(m=>m.role==='user' && !isContinuation(m.content)) : null;
  const effectiveQ = (cont && origUser) ? origUser.content : lastQ;
  const intent = detectIntent(effectiveQ, mode);
  const sys = (MODES[intent] || MODES[mode] || MODES.chat)
    + relevanceRule(effectiveQ, mode)
    + (chapter ? LONG_CHAPTER_RULE : '')
    + (cont ? CONTINUATION_RULE : '')
    + '\n\n' + SOURCE_RULE;
  const maxTokens = chapter ? 8192 : 2500;
  // If the new question is self-contained or switches subject, drop old
  // context so the model cannot answer the previous topic instead.
  const prevUser=[...messages.slice(0,-1)].reverse().find(m=>m.role==='user');
  const subNow=detectSubject(lastQ), subPrev=prevUser?detectSubject(prevUser.content):null;
  const followUp=/^(আর|তাহলে|এটা|ওটা|সেটা|এর|ওর|কেন|কীভাবে|উদাহরণ|আরো|আরও|পরের)/.test(lastQ.trim());
  let ctx;
  if(cont){
    const lastAssistant=[...messages.slice(0,-1)].reverse().find(m=>m.role==='assistant');
    ctx=[];
    if(origUser) ctx.push(origUser);
    if(lastAssistant) ctx.push({role:'assistant',content:lastAssistant.content.slice(0,600)+'\n…[আগের অংশ]…\n'+lastAssistant.content.slice(-3000)});
    ctx.push(messages[messages.length-1]);
  } else {
    ctx = (followUp && messages.length>1) ? messages.slice(-4)
            : (subNow && subPrev && subNow.id!==subPrev.id) ? messages.slice(-1)
            : (lastQ.trim().length>=25 ? messages.slice(-1) : messages.slice(-4));
  }
  const prompt = sys + '\n\n' + ctx.map(m => (m.role === 'user' ? 'ছাত্র: ' : 'AI: ') + m.content).join('\n') + '\nAI:';
  const attempts=[
    () => tryGemini(ctx,sys,maxTokens),
    ...(process.env.GROQ_API_KEY?[() => tryOpenAICompat('https://api.groq.com/openai/v1/chat/completions','llama-3.3-70b-versatile',ctx,sys,process.env.GROQ_API_KEY,Math.min(maxTokens,6000))]:[]),
    ...(process.env.OPENROUTER_API_KEY?[() => tryOpenAICompat('https://openrouter.ai/api/v1/chat/completions','meta-llama/llama-3.1-8b-instruct:free',ctx,sys,process.env.OPENROUTER_API_KEY,Math.min(maxTokens,6000))]:[]),
    () => tryPollinationsChat(ctx,sys,Math.min(maxTokens,6000)),
    () => tryOpenAICompat('https://api.llm7.io/v1/chat/completions','default',ctx,sys,null,Math.min(maxTokens,6000)),
    () => tryPollinations(prompt, 'openai'),
    () => tryPollinations(prompt, 'mistral'),
    () => tryOpenAICompat('https://api.llm7.io/v1/chat/completions','mistral-Nemo-Instruct-2407',ctx,sys,null,Math.min(maxTokens,6000)),
    () => tryPollinations(prompt, 'openai-fast'),
    () => tryPollinations(prompt, 'qwen-coder'),
  ];
  let lastErr;
  for(let round=0;round<2;round++){
    for(const attempt of attempts){
      try{ const txt=await attempt();
        if(!isOnTopic(txt,effectiveQ)) throw new Error('off-topic reply rejected');
        // Chapter ask must come back long and part-by-part; a short
        // unstructured reply is rejected so the next provider (or the
        // structured study bank) can do it properly.
        if(chapter && !cont && !/Part\s*1|পার্ট\s*১/.test(txt) && txt.length<3000)
          throw new Error('chapter reply too short/unstructured');
        if(chapter && !cont && txt.length<900)
          throw new Error('chapter reply too short');
        return txt;
      }catch(e){ lastErr=e; }
    }
    if(round===0) await sleep(3000);
  }
  throw lastErr || new Error('all failed');
}

// Built-in study bank: real prepared answers, used only when free AI limit is exhausted.
const BANK=[
 {sub:'physics',topics:['গতি','বল','শক্তি','আলো','তড়িৎ','নিউটন','বেগ','ত্বরণ','কাজ','ক্ষমতা','প্রতিসরণ','প্রতিফলন','ওহম','ভরবেগ','লেন্স'],k:['পদার্থ','physics'],a:`## ক্লাস টেন (SSC) পদার্থবিজ্ঞান — প্রশ্ন নমুনা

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
 {sub:'chemistry',topics:['মোল','ph','পিএইচ','অম্ল','ক্ষার','বন্ধন','জারণ','বিজারণ','পর্যায়','এসিড'],k:['রসায়ন','chemistry'],a:`## SSC রসায়ন — প্রশ্ন নমুনা
১. মোল কাকে বলে? 1 মোল পানির ভর কত? (18 g)
২. pH স্কেল বলতে কী বোঝো? pH 7-এর কম হলে দ্রবণটি কেমন?
৩. সমযোজী ও আয়নিক বন্ধনের পার্থক্য লেখো।
৪. Na + Cl₂ বিক্রিয়ায় কী উৎপন্ন হয়? সমীকরণসহ লেখো।
৫. জারণ-বিজারণ বিক্রিয়া কাকে বলে? উদাহরণ দাও।
**MCQ:** কোনটি ক্ষার? ক) HCl খ) NaOH গ) CH₃COOH ঘ) H₂SO₄ — উত্তর: খ) NaOH।`},
 {sub:'biology',topics:['সালোকসংশ্লেষণ','কোষ','dna','মাইটোকন্ড্রিয়া','ইনসুলিন','শ্বসন','ক্রোমোজোম'],k:['জীববিজ্ঞান','biology'],a:`## SSC জীববিজ্ঞান — প্রশ্ন নমুনা
১. সালোকসংশ্লেষণ কাকে বলে? সমীকরণসহ লেখো।
২. মাইটোকন্ড্রিয়াকে কোষের পাওয়ার হাউস বলা হয় কেন?
৩. DNA ও RNA-এর পার্থক্য লেখো।
৪. মানবদেহে ইনসুলিনের কাজ কী?
**MCQ:** কোষের শক্তি উৎপাদন করে কোনটি? ক) রাইবোসোম খ) মাইটোকন্ড্রিয়া গ) গলজি বস্তু ঘ) নিউক্লিয়াস — উত্তর: খ)।`},
 {sub:'math',topics:['সমীকরণ','ত্রিভুজ','ধারা','log','লগারিদম'],k:['গণিত','math'],a:`## SSC গণিত — প্রশ্ন নমুনা
১. x² − 5x + 6 = 0 সমীকরণের সমাধান করো। (x = 2, 3)
২. একটি ত্রিভুজের দুই কোণ 50° ও 60° হলে তৃতীয় কোণ কত? (70°)
৩. log₂ 32-এর মান কত? (5)
৪. 5, 8, 11, 14… ধারার 20তম পদ কত? (62)
কোন অধ্যায় বলুন, ধাপে ধাপে সমাধান দেব।`},
 {sub:'bgs',topics:['নদী','ভূগোল'],k:['ভূগোল','নদী'],a:`## ভূগোল
**নদী কাকে বলে?** পাহাড় বা উঁচু জায়গা থেকে উৎপন্ন হয়ে নির্দিষ্ট পথে প্রবাহিত হয়ে সাগর, হ্রদ বা অন্য নদীতে মেশা জলধারাকে নদী বলে।
বাংলাদেশের প্রধান নদী: পদ্মা, মেঘনা, যমুনা, ব্রহ্মপুত্র, কর্ণফুলী।`},
 {sub:'bgs',topics:['মুক্তিযুদ্ধ','ইতিহাস','ভাষা আন্দোলন'],k:['ইতিহাস','মুক্তিযুদ্ধ'],a:`## বাংলাদেশের ইতিহাস
**মুক্তিযুদ্ধ:** 1971 সালের 26 মার্চ স্বাধীনতা ঘোষণার পর 9 মাস যুদ্ধ শেষে 16 ডিসেম্বর 1971 বাংলাদেশ বিজয় লাভ করে।
গুরুত্বপূর্ণ তারিখ: 21 ফেব্রুয়ারি 1952 ভাষা আন্দোলন, 7 মার্চ 1971 বঙ্গবন্ধুর ভাষণ, 14 ডিসেম্বর শহিদ বুদ্ধিজীবী দিবস।`},
 {sub:'english',topics:['tense','grammar','voice','ইংরেজি'],k:['ইংরেজি','english','grammar'],a:`## English Grammar
**Tense:** Present Simple — I eat rice. Past Simple — I ate rice. Future Simple — I will eat rice.
**Voice:** Active: He writes a letter. Passive: A letter is written by him.
কোন topic বলুন, উদাহরণসহ বোঝাব।`},
];
// Expanded structured bank: full part-by-part chapter answer, used when a
// chapter/topic is asked and free AI limit is exhausted.
const BANK_LONG={
physics:{title:'পদার্থবিজ্ঞান — গতি, বল, শক্তি, আলো ও চল তড়িৎ',concept:`পদার্থবিজ্ঞান প্রকৃতির নিয়মকে পরিমাপ ও সূত্র দিয়ে ব্যাখ্যা করে। এই অংশের মূল ধারণাগুলো:
- **গতি:** সময়ের সঙ্গে অবস্থানের পরিবর্তন। বেগ হলো নির্দিষ্ট দিকে সরণের হার, ত্বরণ হলো বেগ পরিবর্তনের হার।
- **বল:** যা বস্তুর গতি/আকৃতি বদলাতে পারে। নিউটনের সূত্র তিনটি বল ও গতির সম্পর্ক বলে।
- **কাজ ও শক্তি:** বল প্রয়োগে সরণ হলে কাজ হয়; শক্তি কাজ করার সামর্থ্য। গতিশক্তি গতির জন্য, বিভবশক্তি অবস্থানের জন্য।
- **আলো:** প্রতিফলনে আলো একই মাধ্যমে ফিরে আসে, প্রতিসরণে মাধ্যম বদলে দিক বাঁকে (স্নেলের সূত্র)।
- **চল তড়িৎ:** বিভব পার্থক্যের কারণে আধান প্রবাহিত হয়; ওহমের সূত্র V, I, R-এর সম্পর্ক দেয়।`,
rules:`- গতি: v = u + at; s = ut + ½at²; v² = u² + 2as (u আদিবেগ, v শেষবেগ, a ত্বরণ, t সময়, s সরণ)
- নিউটনের ২য় সূত্র: F = ma (বল = ভর × ত্বরণ); ভরবেগ p = mv
- কাজ: W = Fs; ক্ষমতা: P = W/t; গতিশক্তি: Ek = ½mv²; বিভবশক্তি: Ep = mgh
- স্নেলের সূত্র: sin i / sin r = ধ্রুবক (আপতন কোণ i, প্রতিসরণ কোণ r)
- ওহমের সূত্র: V = IR; রোধ R = ρL/A (দৈর্ঘ্য বাড়লে রোধ বাড়ে, প্রস্থচ্ছেদ বাড়লে কমে)
- একক মনে রাখো: বেগ m/s, ত্বরণ m/s², বল N, কাজ/শক্তি J, ক্ষমতা W, রোধ Ω`,
examples:`১. গাড়ি স্থির থেকে 2 m/s² ত্বরণে 10 s চললে শেষবেগ v = 0 + 2×10 = **20 m/s**; সরণ s = 0 + ½×2×10² = **100 m**।
২. 5 kg বস্তুতে 20 N বল দিলে ত্বরণ a = F/m = 20/5 = **4 m/s²**।
৩. 10 kg বস্তু 5 m তুললে বিভবশক্তি Ep = 10×9.8×5 = **490 J**। 2 s-এ তুললে ক্ষমতা P = 490/2 = **245 W**।
৪. 12 V-এ 4 Ω রোধে তড়িৎ I = V/R = 12/4 = **3 A**।`,
mcq:`১. ক্ষমতার একক কোনটি? ক) জুল খ) ওয়াট গ) নিউটন ঘ) প্যাসকেল
২. ত্বরণের একক কোনটি? ক) m/s খ) m/s² গ) kg·m/s ঘ) N·m
৩. কোনটি ভেক্টর রাশি? ক) ভর খ) তাপমাত্রা গ) বেগ ঘ) সময়
৪. ওহমের সূত্র কোনটি? ক) P=VI খ) V=IR গ) F=ma ঘ) W=Fs
৫. উত্তল লেন্সকে কী বলা হয়? ক) অপসারী খ) অভিসারী গ) সমতল ঘ) কোনোটিই নয়
**উত্তরমালা:** ১-খ, ২-খ, ৩-গ, ৪-খ, ৫-খ`,
summary:`সূত্র মুখস্থের আগে প্রতীক ও একক বোঝো; হিসাবে প্রথমে দেওয়া রাশি লিখে তারপর সূত্র বসাও। গতি-বল-শক্তি একসূত্রে বাঁধা, আলো ও তড়িৎ আলাদা করে অনুশীলন করো।`},
chemistry:{title:'রসায়ন — মোল, pH, বন্ধন ও জারণ-বিজারণ',concept:`- **মোল:** পদার্থের পরিমাপের একক; 1 মোলে 6.022×10²³টি কণা থাকে (অ্যাভোগাড্রো সংখ্যা)।
- **pH:** দ্রবণ অম্লীয় না ক্ষারীয় তা মাপার স্কেল (0–14); 7 নিরপেক্ষ, 7-এর কম অম্ল, বেশি ক্ষার।
- **বন্ধন:** আয়নিক বন্ধনে ইলেকট্রন স্থানান্তর, সমযোজী বন্ধনে ইলেকট্রন ভাগাভাগি হয়।
- **জারণ-বিজারণ:** ইলেকট্রন ত্যাগ জারণ, ইলেকট্রন গ্রহণ বিজারণ; দুটো একসঙ্গে ঘটে।`,
rules:`- মোল সংখ্যা n = ভর (g) / আণবিক ভর (g/mol); কণা সংখ্যা = n × 6.022×10²³
- pH = −log[H⁺]; pH + pOH = 14
- আয়নিক যৌগ: ধাতু + অধাতু (যেমন NaCl); সমযোজী: অধাতু + অধাতু (যেমন H₂O, CO₂)
- বিক্রিয়া সমতাকরণ: দুই পাশে প্রতিটি মৌলের পরমাণু সমান রাখতে হয়`,
examples:`১. 1 মোল পানির ভর = 2×1 + 16 = **18 g**; 36 g পানি = 36/18 = **2 মোল**।
২. pH 3-এর দ্রবণ অম্লীয়, pH 11-এর দ্রবণ ক্ষারীয়।
৩. 2Na + Cl₂ → 2NaCl (সোডিয়াম ইলেকট্রন ত্যাগ করে জারিত, ক্লোরিন গ্রহণ করে বিজারিত)।`,
mcq:`১. কোনটি ক্ষার? ক) HCl খ) NaOH গ) CH₃COOH ঘ) H₂SO₄
২. 1 মোলে কণা কত? ক) 6.022×10²³ খ) 3.01×10²³ গ) 1.6×10⁻¹⁹ ঘ) 22.4
৩. NaCl-এ কোন বন্ধন? ক) সমযোজী খ) আয়নিক গ) ধাতব ঘ) হাইড্রোজেন
৪. নিরপেক্ষ দ্রবণের pH কত? ক) 0 খ) 1 গ) 7 ঘ) 14
৫. ইলেকট্রন ত্যাগকে বলে— ক) বিজারণ খ) জারণ গ) আর্দ্রবিশ্লেষণ ঘ) পাতন
**উত্তরমালা:** ১-খ, ২-ক, ৩-খ, ৪-গ, ৫-খ`,
summary:`মোলের হিসাবে আণবিক ভর ঠিকমতো বের করাই মূল কাজ। pH স্কেল, বন্ধনের ধরন আর জারণ-বিজারণের সংজ্ঞা উদাহরণসহ মনে রাখো।`},
biology:{title:'জীববিজ্ঞান — কোষ, সালোকসংশ্লেষণ ও মানবদেহ',concept:`- **কোষ:** জীবের গঠন ও কাজের একক। মাইটোকন্ড্রিয়া শক্তি (ATP) তৈরি করে, রাইবোসোম প্রোটিন বানায়, নিউক্লিয়াস বংশগতির তথ্য (DNA) রাখে।
- **সালোকসংশ্লেষণ:** সবুজ উদ্ভিদ সূর্যের আলো, পানি ও CO₂ দিয়ে খাদ্য (গ্লুকোজ) বানায়, অক্সিজেন ছাড়ে।
- **DNA/RNA:** DNA দ্বি-সূত্রক, বংশগতির বাহক; RNA এক-সূত্রক, প্রোটিন তৈরিতে সাহায্য করে।
- **ইনসুলিন:** অগ্ন্যাশয় থেকে নিঃসৃত হরমোন, রক্তে গ্লুকোজের মাত্রা নিয়ন্ত্রণ করে; কম হলে ডায়াবেটিস হয়।`,
rules:`- সালোকসংশ্লেষণের সমীকরণ: 6CO₂ + 12H₂O → C₆H₁₂O₆ + 6O₂ + 6H₂O (আলো ও ক্লোরোফিলের উপস্থিতিতে)
- শ্বসন এর বিপরীত: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + শক্তি (ATP)
- কোষ বিভাজন: মাইটোসিসে 2টি অভিন্ন কোষ, মিয়োসিসে 4টি অর্ধেক ক্রোমোজোমের কোষ`,
examples:`১. পাতা রোদে রাখলে সালোকসংশ্লেষণে অক্সিজেন বের হয় — জলজ উদ্ভিদের পাতা থেকে বুদবুদ ওঠা এর প্রমাণ।
২. পেশি কোষে মাইটোকন্ড্রিয়া বেশি, কারণ সেখানে শক্তি বেশি লাগে।
৩. ইনসুলিন কম নিঃসৃত হলে রক্তে চিনি বেড়ে যায় — এটাই ডায়াবেটিসের মূল কারণ।`,
mcq:`১. কোষের পাওয়ার হাউস কোনটি? ক) রাইবোসোম খ) মাইটোকন্ড্রিয়া গ) গলজি বস্তু ঘ) লাইসোসোম
২. সালোকসংশ্লেষণে কোন গ্যাস বের হয়? ক) CO₂ খ) N₂ গ) O₂ ঘ) H₂
৩. বংশগতির বাহক কোনটি? ক) RNA খ) DNA গ) ATP ঘ) এনজাইম
৪. ইনসুলিন কোথা থেকে নিঃসৃত হয়? ক) যকৃৎ খ) অগ্ন্যাশয় গ) পাকস্থলী ঘ) বৃক্ক
৫. মিয়োসিসে কোষ হয়— ক) 2টি খ) 3টি গ) 4টি ঘ) 8টি
**উত্তরমালা:** ১-খ, ২-গ, ৩-খ, ৪-খ, ৫-গ`,
summary:`চিত্র এঁকে কোষের অংশগুলোর কাজ মনে রাখো; সালোকসংশ্লেষণ ও শ্বসনের সমীকরণ পাশাপাশি তুলনা করে পড়ো।`},
math:{title:'গণিত — সমীকরণ, ত্রিভুজ, ধারা ও লগারিদম',concept:`- **সমীকরণ:** অজানা রাশির মান বের করা; দ্বিঘাত সমীকরণের দুটি মূল থাকে।
- **ত্রিভুজ:** তিন কোণের সমষ্টি 180°; বাহু ও কোণের সম্পর্ক জ্যামিতির ভিত্তি।
- **ধারা:** নির্দিষ্ট নিয়মে সাজানো সংখ্যা; সমান্তর ধারায় পার্থক্য ধ্রুবক।
- **লগারিদম:** সূচকের বিপরীত; logₐ b = x মানে aˣ = b।`,
rules:`- দ্বিঘাত সমীকরণ ax²+bx+c=0-এর মূল: x = [−b ± √(b²−4ac)] / 2a; উৎপাদকে বিশ্লেষণও করা যায়
- ত্রিভুজের কোণ: A + B + C = 180°; পিথাগোরাস: অতিভুজ² = লম্ব² + ভূমি²
- সমান্তর ধারা: nতম পদ = a + (n−1)d; সমষ্টি = n/2 × [2a + (n−1)d]
- log-এর নিয়ম: log(xy)=log x+log y; log(x/y)=log x−log y; log xⁿ=n·log x`,
examples:`১. x² − 5x + 6 = 0 → (x−2)(x−3)=0 → **x = 2, 3**।
২. ত্রিভুজের দুই কোণ 50° ও 60° হলে তৃতীয় কোণ = 180−110 = **70°**।
৩. log₂ 32 = log₂ 2⁵ = **5**।
৪. 5, 8, 11, 14… ধারায় a=5, d=3; 20তম পদ = 5+19×3 = **62**।`,
mcq:`১. x²=25 হলে x=? ক) 5 খ) −5 গ) ±5 ঘ) 25
২. ত্রিভুজের কোণসমষ্টি কত? ক) 90° খ) 180° গ) 270° ঘ) 360°
৩. log₁₀ 1000 =? ক) 2 খ) 3 গ) 10 ঘ) 100
৪. 2, 4, 6, 8 ধারার সাধারণ অন্তর কত? ক) 1 খ) 2 গ) 4 ঘ) 8
৫. 3-4-5 বাহুর ত্রিভুজ কোন ধরনের? ক) সমবাহু খ) সমদ্বিবাহু গ) সমকোণী ঘ) স্থূলকোণী
**উত্তরমালা:** ১-গ, ২-খ, ৩-খ, ৪-খ, ৫-গ`,
summary:`প্রতিটি অঙ্কে প্রথমে সূত্র লিখে তারপর মান বসাও; ধারা ও log-এর নিয়মগুলো উদাহরণ দিয়ে অনুশীলন করো।`},
river:{title:'ভূগোল — বাংলাদেশের নদ-নদী',concept:`**নদী** হলো পাহাড়/উঁচু জায়গা থেকে উৎপন্ন হয়ে নির্দিষ্ট পথে প্রবাহিত জলধারা, যা সাগর, হ্রদ বা অন্য নদীতে মেশে। বাংলাদেশ নদীমাতৃক দেশ; প্রধান নদী পদ্মা, মেঘনা, যমুনা, ব্রহ্মপুত্র, কর্ণফুলী। নদী কৃষি, মৎস্য, নৌ-পরিবহন ও পলি জমে উর্বর ভূমি গঠনে ভূমিকা রাখে, আবার বন্যা ও ভাঙনের কারণও হয়।`,
rules:`- উৎস → মোহনা: নদীর শুরু থেকে শেষ পর্যন্ত পথ
- উপনদী মূল নদীতে মেশে, শাখানদী মূল নদী থেকে বের হয়
- পদ্মা (গঙ্গার শাখা) + যমুনা (ব্রহ্মপুত্রের শাখা) মিলে পদ্মা নামে, পরে মেঘনার সঙ্গে মিশে বঙ্গোপসাগরে পড়ে`,
examples:`১. যমুনা সেতু যমুনা নদীর ওপর; কর্ণফুলী চট্টগ্রাম বন্দরের প্রাণ।
২. বর্ষায় উজানের পানি ও বৃষ্টিতে নদীর পানি বেড়ে বন্যা হয়; পলি জমে জমি উর্বর হয়।`,
mcq:`১. বাংলাদেশের দীর্ঘতম নদী কোনটি? ক) পদ্মা খ) মেঘনা গ) যমুনা ঘ) কর্ণফুলী
২. যমুনা কোন নদীর শাখা? ক) গঙ্গা খ) ব্রহ্মপুত্র গ) মেঘনা ঘ) তিস্তা
৩. চট্টগ্রাম বন্দর কোন নদীর তীরে? ক) পদ্মা খ) হালদা গ) কর্ণফুলী ঘ) সাঙ্গু
**উত্তরমালা:** ১-খ, ২-খ, ৩-গ`,
summary:`মানচিত্রে প্রধান নদীগুলোর উৎস, প্রবাহপথ ও মোহনা চিহ্নিত করে পড়লে মনে থাকে।`},
history:{title:'বাংলাদেশের ইতিহাস — ভাষা আন্দোলন থেকে মুক্তিযুদ্ধ',concept:`1947-এ দেশভাগের পর পূর্ব বাংলা পাকিস্তানের অংশ হয়। ভাষা, অর্থনীতি ও রাজনৈতিক অধিকার নিয়ে বঞ্চনা থেকে আন্দোলন গড়ে ওঠে: 1952 ভাষা আন্দোলন, 1966 ছয় দফা, 1969 গণঅভ্যুত্থান, 1970 নির্বাচন। 1971 সালের 7 মার্চ বঙ্গবন্ধুর ভাষণ, 26 মার্চ স্বাধীনতা ঘোষণা, 9 মাস মুক্তিযুদ্ধ শেষে 16 ডিসেম্বর বিজয়।`,
rules:`- 21 ফেব্রুয়ারি 1952: ভাষা আন্দোলন, শহিদ সালাম, বরকত, রফিক, জব্বার
- 7 মার্চ 1971: বঙ্গবন্ধু শেখ মুজিবুর রহমানের ঐতিহাসিক ভাষণ
- 26 মার্চ 1971: স্বাধীনতা দিবস; 16 ডিসেম্বর 1971: বিজয় দিবস
- 14 ডিসেম্বর: শহিদ বুদ্ধিজীবী দিবস`,
examples:`১. ছয় দফা ছিল বাঙালির মুক্তির সনদ — স্বায়ত্তশাসনের দাবি।
২. মুক্তিযুদ্ধে মুক্তিবাহিনী ও মিত্রবাহিনীর যৌথ অভিযানে 16 ডিসেম্বর পাকিস্তানি বাহিনী আত্মসমর্পণ করে।`,
mcq:`১. ভাষা আন্দোলন কোন সালে? ক) 1947 খ) 1952 গ) 1966 ঘ) 1971
২. ছয় দফা ঘোষণা করেন কে? ক) শেরে বাংলা খ) বঙ্গবন্ধু গ) মওলানা ভাসানী ঘ) তাজউদ্দীন আহমদ
৩. বিজয় দিবস কোন তারিখে? ক) 26 মার্চ খ) 14 ডিসেম্বর গ) 16 ডিসেম্বর ঘ) 21 ফেব্রুয়ারি
**উত্তরমালা:** ১-খ, ২-খ, ৩-গ`,
summary:`তারিখ অনুযায়ী ঘটনাক্রম সাজিয়ে পড়ো: 1952 → 1966 → 1969 → 1970 → 1971।`},
english:{title:'English Grammar — Tense ও Voice',concept:`**Tense** verb-এর সময় বোঝায়: Present (বর্তমান), Past (অতীত), Future (ভবিষ্যৎ) — প্রতিটির Simple, Continuous, Perfect, Perfect Continuous রূপ আছে।
**Voice:** Active-এ কর্তা কাজ করে, Passive-এ কর্ম গুরুত্ব পায়।`,
rules:`- Present Simple: subject + base verb (he/she/it হলে verb+s/es) — He writes.
- Past Simple: verb-এর past form — He wrote. Future Simple: will + base verb — He will write.
- Present Continuous: am/is/are + verb+ing; Present Perfect: have/has + past participle
- Passive: object + be verb + past participle (+ by + subject) — A letter is written by him.`,
examples:`১. I eat rice. (Present) → I ate rice. (Past) → I will eat rice. (Future)
২. Active: She sings a song. Passive: A song is sung by her.
৩. They are playing football. (Present Continuous)`,
mcq:`১. He ___ to school every day. ক) go খ) goes গ) going ঘ) gone
২. Passive of "He writes a letter" — ক) A letter writes by him খ) A letter is written by him গ) A letter was write ঘ) A letter is writing
৩. Past form of "teach" — ক) teached খ) taught গ) teaching ঘ) teaches
**উত্তরমালা:** ১-খ, ২-খ, ৩-খ`,
summary:`প্রতিদিন ৫টা করে বাক্য tense বদলে ও voice বদলে লেখার অনুশীলন করো।`}
};
function expandBank(b,last){
  const key = b.sub==='bgs' ? (b.topics.includes('নদী')?'river':'history') : b.sub;
  const L=BANK_LONG[key]; if(!L) return b.a;
  return '# '+L.title+'\n\n## Part 1: ধারণা\n'+L.concept
    +'\n\n## Part 2: সূত্র/নিয়ম\n'+L.rules
    +'\n\n## Part 3: উদাহরণ\n'+L.examples
    +'\n\n## Part 4: প্রশ্ন-উত্তর\n'+b.a
    +'\n\n## Part 5: MCQ\n'+L.mcq
    +'\n\n## সারসংক্ষেপ\n'+L.summary;
}

async function wikiFallback(q){
  try{
    const tw=topicWords(q); if(!tw.length) return null;
    const search=tw.join(' ');
    const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),12000);
    const u='https://bn.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch='+encodeURIComponent(search.slice(0,120));
    const r=await fetch(u,{signal:ctl.signal,headers:{'User-Agent':'RsStudyAI/3.0'}}); clearTimeout(t);
    if(!r.ok) return null; const d=await r.json();
    const GENERIC=new Set(['বিজ্ঞান','গণিত','বাংলা','ইংরেজি','ভূগোল','ইতিহাস','বই','অধ্যায়']);
    const strong=tw.filter(w=>!GENERIC.has(w));
    const hits=(d.query?.search||[]).filter(h=>{
      const title=norm(h.title), hay=norm(h.title+' '+h.snippet.replace(/<[^>]+>/g,''));
      const overlap=tw.filter(w=>hay.includes(w)).length;
      // Title must contain a strong (non-generic) topic word, and the
      // snippet must overlap the question — otherwise it is off-topic.
      return strong.some(w=>title.includes(w)) && overlap>=1;
    });
    if(!hits.length) return null;
    // Fetch the real article intro of the top relevant hit, not just a snippet.
    try{
      const ctl2=new AbortController(); const t2=setTimeout(()=>ctl2.abort(),12000);
      const u2='https://bn.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1&format=json&titles='+encodeURIComponent(hits[0].title);
      const r2=await fetch(u2,{signal:ctl2.signal,headers:{'User-Agent':'RsStudyAI/3.0'}}); clearTimeout(t2);
      if(r2.ok){ const d2=await r2.json(); const page=Object.values(d2.query?.pages||{})[0];
        const ex=(page?.extract||'').trim();
        if(ex.length>80 && strong.some(w=>norm(ex).includes(w)||norm(hits[0].title).includes(w)))
          return '## '+hits[0].title+'\n'+ex.slice(0,1100)+'\n\n_(তথ্য: বাংলা Wikipedia)_';
      }
    }catch(e){}
    const lines=hits.slice(0,2).map(h=>'**'+h.title+'** — '+h.snippet.replace(/<[^>]+>/g,''));
    return '## '+tw.join(' ')+' — তথ্য (Wikipedia থেকে)\n'+lines.join('\n\n');
  }catch(e){ return null; }
}
async function fallback(messages, mode) {
  let last = messages[messages.length - 1]?.content || '';
  const cont = isContinuation(last);
  if(cont){ const orig=[...messages.slice(0,-1)].reverse().find(m=>m.role==='user' && !isContinuation(m.content)); if(orig) last=orig.content; }
  const low=norm(last), sub=detectSubject(last), intent=detectIntent(last,mode), tw=topicWords(last);
  // Strict bank matching: same subject AND (sample/mcq/exam intent OR a
  // topic the bank entry actually covers). A specific uncovered topic
  // must NOT receive a generic note about something else.
  for(const b of BANK){
    const subjectOk = sub ? b.sub===sub.id : b.k.some(k=>low.includes(k));
    if(!subjectOk) continue;
    const topicHit=b.topics.some(t=>low.includes(t));
    const genericAsk=/প্রশ্ন|নমুনা|mcq|পরীক্ষা|note|নোট/.test(low) && tw.every(w=>b.k.some(k=>w.startsWith(k))||b.topics.some(t=>w.startsWith(t))||['পদার্থবিজ্ঞান','পদার্থ','বিজ্ঞান','রসায়ন','জীববিজ্ঞান','গণিত','ইংরেজি','ভূগোল','ইতিহাস','english','grammar','physics','chemistry','biology','math'].includes(w));
    if(topicHit || genericAsk || intent==='sample' && genericAsk){
      // Chapter/topic ask (or পরের part) gets the full part-by-part bank
      // chapter; a pure sample/MCQ ask keeps the sample format.
      if(cont || isChapterAsk(last,mode)){
        let full=expandBank(b,last);
        if(cont){ const i=full.indexOf('## Part 3'); if(i>0) full=full.slice(i); }
        return full+'\n\n_(Free AI limit শেষ থাকায় তৈরি study note থেকে part-by-part উত্তর দেওয়া হলো।)_';
      }
      return b.a+'\n\n_(Free AI limit শেষ থাকায় তৈরি study note থেকে উত্তর দেওয়া হলো।)_';
    }
  }
  const w=await wikiFallback(last); if(w) return w;
  const subName=sub?sub.name+' বিষয়ে':'';
  return 'দুঃখিত ভাই, এই মুহূর্তে free AI server-এর limit শেষ, তাই "'+last.slice(0,160)+'" — এই প্রশ্নের সঠিক উত্তর এখন দিতে পারছি না। অন্য বিষয়ের উত্তর দিয়ে বিভ্রান্ত করব না।\n\nএকটু পরে আবার একই প্রশ্ন করুন'+(subName?', অথবা '+subName+' কোন অধ্যায়ের প্রশ্ন নমুনা/MCQ চান বলুন — তৈরি note থেকে দিতে পারব।':'.');
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (c, o) => { res.writeHead(c, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(o)); };
  if (u.pathname === '/api/health') return json(200, { ok: true, app: 'Rs Study AI', engine: 'free-chain', quality:'premium', version:6, providers:['gemini-key','groq-key','pollinations','llm7','study-bank','wikipedia'], modes: Object.keys(MODES), library:{class10Subjects:10,honours:true,research:true,sourceCitation:true,relevanceStrict:true,longChapterPartByPart:true,continueButton:true,maxTokens:8192} });
  if (u.pathname === '/api/chat' && req.method === 'POST') {
    let body = ''; req.on('data', d => { body += d; if (body.length > 200000) req.destroy(); });
    req.on('end', async () => {
      try {
        const { messages, mode } = JSON.parse(body || '{}');
        if (!Array.isArray(messages) || !messages.length) return json(400, { error: 'প্রশ্ন লিখুন' });
        const clean = messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, m.role==='assistant'?12000:4000) }));
        const lastQ=clean[clean.length-1]?.content||'';
        const chapter=isChapterAsk(lastQ,mode);
        const finish=(raw,extra)=>{
          let reply=String(raw||'').trim();
          const truncated=chapter && chapterIncomplete(reply);
          if(truncated && !/পরের part বাকি আছে/.test(reply)){
            const si=reply.search(/\n\s*\*?\*?(সোর্স\/বই|তথ্যসূত্র)\s*[:：]/);
            reply = si>0 ? reply.slice(0,si)+CONTINUE_MARKER+reply.slice(si) : reply+CONTINUE_MARKER;
          }
          reply=ensureSource(reply,clean,mode);
          return json(200,{reply,longChapter:chapter,truncated,canContinue:truncated,...(extra||{})});
        };
        try { return finish(await askAI(clean, mode)); }
        catch (e) { return finish(await fallback(clean, mode),{fallback:true}); }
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
