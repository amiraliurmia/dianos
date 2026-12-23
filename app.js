const $=id=>document.getElementById(id);
const defaults={name:'DIANOS',kick:'https://ttr.ir/s8ws29',donate:'',socials:{Instagram:'',YouTube:'',TikTok:'',Discord:'',Telegram:''},live:false,nextStream:'',requests:[],poll:{question:'',options:[],votes:[],open:false},schedule:'هر شب — ساعت ۲۱:۰۰',scheduleNote:'موسیقی زنده، ساخت بیت و همراهی با کامیونیتی',supporters:[],stories:[],goal:{title:'هدف بعدی: ارتقای تجهیزات استودیو',target:10000000,raised:0}};
let data=structuredClone(defaults),admin=false,storySig='';
async function api(url,body,raw){const r=await fetch(url,body===undefined?{}:{method:'POST',headers:{'x-app':'1','content-type':raw?body.type:'application/json'},body:raw?body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'خطا در ارتباط با سرور');return d}
async function load(){try{data=await api('/api/state');render()}catch(e){}}
let storyIndex=0;
const fa=n=>Number(n||0).toLocaleString('fa-IR');
async function send(url,body,raw){$('saveStatus').textContent='در حال ذخیره…';try{data=await api(url,body,raw);render();renderAdminLists();$('saveStatus').textContent='ذخیره شد ✓';return true}catch(e){$('saveStatus').textContent=e.message;return false}}
const save=patch=>send('/api/admin/data',patch);
function safeUrl(v){try{let u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:'#'}catch{return '#'}}
function render(){
 $('brandName').textContent=data.name;$('kickLink').href=safeUrl(data.kick);$('heroKick').href=safeUrl(data.kick);$('scheduleKick').href=safeUrl(data.kick);
 $('scheduleText').textContent=data.schedule;$('scheduleNote').textContent=data.scheduleNote;
 $('goalTitle').textContent=data.goal.title;$('goalRaised').textContent=fa(data.goal.raised)+' تومان';$('goalTarget').textContent='از '+fa(data.goal.target)+' تومان';
 let pct=data.goal.target>0?Math.min(100,Math.round(data.goal.raised/data.goal.target*100)):0;$('goalBar').style.width=pct+'%';$('goalPercent').textContent=fa(pct)+'٪ تکمیل شده';$('donateLink').href=safeUrl(data.donate);
 const stories=$('storyRow'),sig=JSON.stringify(data.stories);if(sig!==storySig){storySig=sig;stories.innerHTML='';if(!data.stories.length)stories.innerHTML='<div class="empty-state">هنوز هایلایتی اضافه نشده؛ به‌زودی اینجا پر از لحظه‌های خفن می‌شه.</div>';
 data.stories.forEach((s,i)=>{let c=document.createElement('article');c.className='story-card';c.innerHTML=`<div class="story-thumb"><strong></strong></div><small>HIGHLIGHT ${String(i+1).padStart(2,'0')}</small>`;c.querySelector('strong').textContent=s.title;let v=document.createElement('video');v.src=s.url;v.muted=true;v.playsInline=true;c.querySelector('.story-thumb').prepend(v);c.onclick=()=>openStory(i);stories.append(c)});}

 const sg=$('supporterGrid');sg.innerHTML='';let sorted=[...data.supporters].sort((a,b)=>b.amount-a.amount).slice(0,3);if(!sorted.length)sg.innerHTML='<div class="empty-state">لیست حامی‌ها هنوز توسط ادمین تکمیل نشده.</div>';sorted.forEach((s,i)=>{let el=document.createElement('div');el.className='supporter rank-'+(i+1);el.innerHTML=`<div class="supporter-topline"><span class="rank">${['🥇','🥈','🥉'][i]}</span><span class="rank-label">${['TOP SUPPORTER','RUNNER UP','TOP 3'][i]}</span></div><div class="supporter-info"><strong></strong><small></small></div><div class="supporter-glow"></div>`;el.querySelector('strong').textContent=s.name;el.querySelector('small').textContent=fa(s.amount)+' تومان حمایت';sg.append(el)});
 let socials=$('socialLinks');socials.innerHTML='';Object.entries(data.socials).forEach(([k,v])=>{if(v){let a=document.createElement('a');a.href=safeUrl(v);a.target='_blank';a.rel='noopener';a.textContent=k;socials.append(a)}});
}
function openStory(i){if(!data.stories.length)return;storyIndex=(i+data.stories.length)%data.stories.length;$('storyViewer').innerHTML='';let v=document.createElement('video');v.src=data.stories[storyIndex].url;v.controls=true;v.autoplay=true;v.playsInline=true;$('storyViewer').append(v);let cap=document.createElement('div');cap.className='story-caption';cap.textContent=data.stories[storyIndex].title;$('storyViewer').append(cap);$('storyCounter').textContent=fa(storyIndex+1)+' / '+fa(data.stories.length);$('storyModal').classList.add('show')}
$('storyClose').onclick=()=>$('storyModal').classList.remove('show');$('storyPrev').onclick=()=>openStory(storyIndex-1);$('storyNext').onclick=()=>openStory(storyIndex+1);
$('adminOpen').onclick=()=>$('adminModal').classList.add('show');$('adminClose').onclick=()=>$('adminModal').classList.remove('show');
$('loginBtn').onclick=async()=>{try{await api('/api/login',{username:$('adminUser').value,password:$('adminPass').value});await load();$('adminPass').value='';$('loginError').textContent='';$('loginPanel').hidden=true;$('dashboard').hidden=false;fillAdmin()}catch(e){$('loginError').textContent=e.message}};
$('logoutBtn').onclick=async()=>{await api('/api/logout',{}).catch(()=>{});$('dashboard').hidden=true;$('loginPanel').hidden=false;load()};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.tab-panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('tab-'+b.dataset.tab).classList.add('active');renderAdminLists()});
const localTime=v=>v?new Date(new Date(v)-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
function fillAdmin(){$('editName').value=data.name;$('editKick').value=data.kick;$('editDonate').value=data.donate;Object.entries(data.socials).forEach(([k,v])=>$('edit'+k).value=v);$('editSchedule').value=data.schedule;$('editScheduleNote').value=data.scheduleNote;$('editGoalTitle').value=data.goal.title;$('editGoalTarget').value=data.goal.target;$('editGoalRaised').value=data.goal.raised;$('editLive').checked=data.live;$('editNext').value=localTime(data.nextStream);$('editQuestion').value=data.poll.question;$('editOptions').value=data.poll.options.join('\n');$('editPollOpen').checked=data.poll.open;renderAdminLists()}
$('saveLive').onclick=()=>save({live:$('editLive').checked,nextStream:$('editNext').value?new Date($('editNext').value).toISOString():''});
$('savePoll').onclick=()=>save({poll:{question:$('editQuestion').value,options:$('editOptions').value.split('\n'),open:$('editPollOpen').checked}});
$('saveIdentity').onclick=()=>save({name:$('editName').value,kick:$('editKick').value,donate:$('editDonate').value,socials:Object.fromEntries(Object.keys(data.socials).map(k=>[k,$('edit'+k).value]))});
$('saveSchedule').onclick=()=>save({schedule:$('editSchedule').value,scheduleNote:$('editScheduleNote').value});
$('saveGoal').onclick=()=>save({goal:{title:$('editGoalTitle').value,target:$('editGoalTarget').value,raised:$('editGoalRaised').value}});
$('addSupporter').onclick=async()=>{const name=$('newSupporterName').value.trim(),amount=Number($('newSupporterAmount').value);if(name&&amount>=0&&await save({supporters:[...data.supporters,{name,amount}]})){$('newSupporterName').value='';$('newSupporterAmount').value=''}};
function row(list,text,actions){const el=document.createElement('div');el.className='admin-item';const t=document.createElement('span');t.textContent=text;el.append(t);actions.forEach(([label,fn])=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;el.append(b)});$(list).append(el)}
function renderAdminLists(){['adminStoryList','adminSupporterList','adminRequestList'].forEach(i=>$(i).innerHTML='');
data.stories.forEach((s,i)=>row('adminStoryList',s.title,[['حذف',()=>save({stories:data.stories.filter((_,n)=>n!==i)})]]));
data.supporters.forEach((s,i)=>row('adminSupporterList',s.name+' — '+fa(s.amount)+' تومان',[['حذف',()=>save({supporters:data.supporters.filter((_,n)=>n!==i)})]]));
data.requests.forEach(q=>row('adminRequestList',(q.approved?'✓ ':'')+q.song+' — '+q.name,[...(q.approved?[]:[['تأیید',()=>send('/api/admin/request',{id:q.id,action:'approve'})]]),['حذف',()=>send('/api/admin/request',{id:q.id,action:'delete'})]]))}
$('addStory').onclick=async()=>{const file=$('newStoryFile').files[0];if(!file)return $('saveStatus').textContent='اول یک ویدئو انتخاب کن';if(await send('/api/admin/upload?title='+encodeURIComponent($('newStoryTitle').value),file,true)){$('newStoryTitle').value='';$('newStoryFile').value=''}};
function renderExtra(){
document.body.classList.toggle('live',data.live);$('statusText').textContent=data.live?'الان زنده‌ایم!':'استریم آفلاین است';$('statusLink').href=safeUrl(data.kick);
const P=data.poll,total=P.votes.reduce((a,b)=>a+b,0);$('pollQuestion').textContent=P.question||'فعلاً نظرسنجی نداریم';const box=$('pollOptions');box.innerHTML='';
P.options.forEach((o,i)=>{const b=document.createElement('button'),pct=total?Math.round(P.votes[i]/total*100):0;b.className='poll-option';b.textContent=o+' — '+fa(pct)+'٪';b.style.setProperty('--pct',pct+'%');b.disabled=!P.open;b.onclick=async()=>{try{data=await api('/api/vote',{option:i});render();$('pollMsg').textContent='رأی تو ثبت شد 🎉'}catch(e){$('pollMsg').textContent=e.message}};box.append(b)});
const list=$('reqList');list.innerHTML='';data.requests.filter(q=>q.approved).forEach(q=>{const li=document.createElement('li');li.textContent=q.song+(q.name?' — '+q.name:'');list.append(li)});
$('notify').hidden=!data.socials.Telegram;$('notify').href=safeUrl(data.socials.Telegram);tick()}
function tick(){const left=Math.floor((new Date(data.nextStream)-Date.now())/1000),el=$('countdown');el.hidden=data.live||!(left>0);if(!el.hidden)el.textContent='تا استریم بعدی: '+fa(Math.floor(left/86400))+' روز، '+fa(Math.floor(left/3600)%24)+' ساعت، '+fa(Math.floor(left/60)%60)+' دقیقه، '+fa(left%60)+' ثانیه'}
$('reqSend').onclick=async()=>{try{await api('/api/request',{name:$('reqName').value,song:$('reqSong').value});$('reqSong').value='';$('reqMsg').textContent='رسید! بعد از تأیید اینجا نمایش داده می‌شود.'}catch(e){$('reqMsg').textContent=e.message}};
$('menuBtn').onclick=()=>document.querySelector('.topbar nav').classList.toggle('open');
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal').forEach(m=>m.classList.remove('show'))});
const baseRender=render;render=()=>{baseRender();renderExtra()};
render();load();setInterval(load,10000);setInterval(tick,1000);
