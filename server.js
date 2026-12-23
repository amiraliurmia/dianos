const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname,PUB=path.join(ROOT,'public'),DATA=process.env.DATA_DIR||path.join(ROOT,'data'),UP=path.join(DATA,'uploads');
fs.mkdirSync(UP,{recursive:true});
const DB=path.join(DATA,'db.json'),AUTH=path.join(DATA,'auth.json');
const hash=(p,salt=crypto.randomBytes(16).toString('hex'))=>({salt,hash:crypto.scryptSync(p,salt,64).toString('hex')});
if(process.argv[2]==='set-password'){
  const rl=require('readline').createInterface({input:process.stdin,output:process.stdout});
  rl.question('New admin password (10+ chars): ',p=>{rl.close();if(p.length<10){console.log('Too short');process.exit(1)}fs.writeFileSync(AUTH,JSON.stringify(hash(p)),{mode:0o600});console.log('Saved. Restart the server.')});
  return;
}
let auth=null;
if(process.env.ADMIN_PASSWORD){if(process.env.ADMIN_PASSWORD.length<10)throw Error('ADMIN_PASSWORD needs 10+ characters');auth=hash(process.env.ADMIN_PASSWORD)}
else if(fs.existsSync(AUTH))auth=JSON.parse(fs.readFileSync(AUTH));
else{console.error('Set a password first: node server.js set-password');process.exit(1)}
const USER=process.env.ADMIN_USER||'admin';

let db={name:'DIANOS',kick:'https://ttr.ir/s8ws29',donate:'',socials:{Instagram:'',YouTube:'',TikTok:'',Discord:'',Telegram:''},schedule:'هر شب — ساعت ۲۱:۰۰',scheduleNote:'موسیقی زنده، ساخت بیت و همراهی با کامیونیتی',live:false,nextStream:'',supporters:[],stories:[],goal:{title:'هدف بعدی: ارتقای تجهیزات استودیو',target:10000000,raised:0},poll:{id:'',question:'',options:[],open:false,votes:[],voters:[]},requests:[]};
if(fs.existsSync(DB))db={...db,...JSON.parse(fs.readFileSync(DB))};
const save=()=>{fs.writeFileSync(DB+'.tmp',JSON.stringify(db));fs.renameSync(DB+'.tmp',DB)};
const str=(v,n=200)=>String(v??'').trim().slice(0,n),num=v=>Math.max(0,Number(v)||0);

const sessions=new Map(),hits=new Map();
function limited(key,max,ms){const now=Date.now(),a=(hits.get(key)||[]).filter(t=>now-t<ms);const over=a.length>=max;if(!over)a.push(now);hits.set(key,a);return over}
const ip=q=>process.env.TRUST_PROXY?String(q.headers['x-forwarded-for']||'').split(',').pop().trim():q.socket.remoteAddress;
const cookie=(q,n)=>(q.headers.cookie||'').split('; ').find(c=>c.startsWith(n+'='))?.slice(n.length+1);
const isAdmin=q=>(sessions.get(cookie(q,'sid'))||0)>Date.now();
const secure=q=>q.headers['x-forwarded-proto']==='https'?'; Secure':'';
const send=(r,code,obj,h={})=>{r.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...h});r.end(JSON.stringify(obj))};
function body(q,max){return new Promise((ok,no)=>{const c=[];let n=0;q.on('data',d=>{n+=d.length;if(n>max){no(Error('big'));q.destroy()}else c.push(d)});q.on('end',()=>ok(Buffer.concat(c)));q.on('error',no)})}
function view(admin){const{poll,requests,...d}=db;const{voters,...p}=poll;return{...d,poll:p,requests:admin?requests:requests.filter(x=>x.approved).slice(-10)}}

function update(p){
  if('name'in p)db.name=str(p.name,40)||'DIANOS';
  for(const k of['kick','donate','schedule','scheduleNote','nextStream'])if(k in p)db[k]=str(p[k],300);
  if('live'in p)db.live=p.live===true;
  if(p.socials)for(const k in db.socials)db.socials[k]=str(p.socials[k],300);
  if(p.goal)db.goal={title:str(p.goal.title),target:num(p.goal.target)||1,raised:num(p.goal.raised)};
  if(p.supporters)db.supporters=p.supporters.slice(0,100).map(s=>({name:str(s.name,60),amount:num(s.amount)}));
  if(p.stories){const keep=new Set(p.stories.map(s=>s.url));db.stories.filter(s=>!keep.has(s.url)).forEach(s=>fs.rm(path.join(UP,path.basename(s.url)),()=>{}));db.stories=db.stories.filter(s=>keep.has(s.url))}
  if(p.poll){const question=str(p.poll.question),options=(p.poll.options||[]).map(o=>str(o,80)).filter(Boolean).slice(0,6);
    if(question!==db.poll.question||options.join('\n')!==db.poll.options.join('\n'))db.poll={id:crypto.randomUUID(),question,options,votes:options.map(()=>0),voters:[]};
    db.poll.open=p.poll.open===true&&!!question&&options.length>1}
}

const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.webm':'video/webm','.mov':'video/quicktime'};
function file(q,r,base,rel){
  const f=path.join(base,path.normalize('/'+rel));
  fs.stat(f,(e,s)=>{if(e||!s.isFile())return send(r,404,{error:'not found'});
    const h={'Content-Type':TYPES[path.extname(f).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
    const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');let o={},code=200;
    if(m){const a=+m[1],b=Math.min(m[2]?+m[2]:s.size-1,s.size-1);if(a>b){r.writeHead(416);return r.end()}o={start:a,end:b};code=206;h['Content-Range']=`bytes ${a}-${b}/${s.size}`;h['Content-Length']=b-a+1}else h['Content-Length']=s.size;
    r.writeHead(code,h);fs.createReadStream(f,o).pipe(r)});
}

http.createServer(async(q,r)=>{try{
  const u=new URL(q.url,'http://x'),p=u.pathname,m=q.method;
  if(p.startsWith('/uploads/'))return file(q,r,UP,decodeURIComponent(p.slice(9)));
  if(!p.startsWith('/api/'))return file(q,r,PUB,p==='/'?'index.html':decodeURIComponent(p));
  if(m==='GET'&&p==='/api/state')return send(r,200,view(isAdmin(q)));
  // Custom header blocks cross-site form posts
  if(m!=='POST'||q.headers['x-app']!=='1')return send(r,403,{error:'درخواست مجاز نیست'});
  if(p==='/api/admin/upload'){
    if(!isAdmin(q))return send(r,401,{error:'دوباره وارد شو'});
    const ext={'video/mp4':'.mp4','video/webm':'.webm','video/quicktime':'.mov'}[q.headers['content-type']];
    if(!ext)return send(r,400,{error:'فقط mp4، webm یا mov'});
    const buf=await body(q,80e6),name=crypto.randomUUID()+ext;fs.writeFileSync(path.join(UP,name),buf);
    db.stories.push({title:str(u.searchParams.get('title'),100)||'هایلایت',url:'/uploads/'+name});save();return send(r,200,view(true));
  }
  const b=JSON.parse((await body(q,1e5)).toString()||'{}');
  if(p==='/api/login'){
    if(limited('login:'+ip(q),5,9e5))return send(r,429,{error:'تلاش زیاد؛ ۱۵ دقیقه بعد امتحان کن'});
    const ok=crypto.timingSafeEqual(Buffer.from(hash(String(b.password||''),auth.salt).hash),Buffer.from(auth.hash));
    if(!ok||b.username!==USER)return send(r,401,{error:'نام کاربری یا رمز عبور اشتباه است'});
    const sid=crypto.randomBytes(32).toString('hex');sessions.set(sid,Date.now()+288e5);
    return send(r,200,{ok:true},{'Set-Cookie':`sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure(q)}`});
  }
  if(p==='/api/vote'){
    const P=db.poll,who=crypto.createHash('sha256').update(P.id+ip(q)).digest('hex');
    if(!P.open||!Number.isInteger(b.option)||!(b.option>=0&&b.option<P.options.length))return send(r,400,{error:'نظرسنجی بسته است'});
    if(P.voters.includes(who))return send(r,409,{error:'قبلاً رأی داده‌ای'});
    P.voters.push(who);P.votes[b.option]++;save();return send(r,200,view());
  }
  if(p==='/api/request'){
    const song=str(b.song,100),name=str(b.name,40);
    if(!song)return send(r,400,{error:'اسم آهنگ را بنویس'});
    if(limited('req:'+ip(q),3,6e5))return send(r,429,{error:'کمی بعد دوباره امتحان کن'});
    if(db.requests.filter(x=>!x.approved).length>=100)return send(r,429,{error:'صف درخواست‌ها پر است'});
    db.requests.push({id:crypto.randomUUID(),song,name,approved:false});db.requests=db.requests.slice(-200);save();return send(r,200,{ok:true});
  }
  if(!isAdmin(q))return send(r,401,{error:'دوباره وارد شو'});
  if(p==='/api/logout'){sessions.delete(cookie(q,'sid'));return send(r,200,{ok:true})}
  if(p==='/api/admin/data'){update(b);save();return send(r,200,view(true))}
  if(p==='/api/admin/request'){if(b.action==='approve')db.requests.forEach(x=>{if(x.id===b.id)x.approved=true});else db.requests=db.requests.filter(x=>x.id!==b.id);save();return send(r,200,view(true))}
  send(r,404,{error:'not found'});
}catch(e){if(!r.headersSent)send(r,400,{error:e.message==='big'?'حجم فایل زیاد است':'درخواست نامعتبر'})}}).listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
