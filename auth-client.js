/* Server-validated login and Administrator user management. */
(()=>{
 'use strict';
 const ENDPOINT='https://script.google.com/macros/s/AKfycbwu3hE4DnKLMc_qe1tQtuXtp-cDXDrN4IAwQ8iZ2kO2jkxHi1mXKFy7XgY7zonwoyhp/exec',ITERATIONS=210000;
 let token='',user=null,ready=false,seq=0,expiresAt=0;const pending=new Map();
 const bridge=document.createElement('iframe');bridge.src=ENDPOINT;bridge.hidden=true;bridge.title='CAH authentication service';document.body.append(bridge);
 const googleOrigin=/^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/;
 addEventListener('message',e=>{
  if(!googleOrigin.test(e.origin)||!e.data||e.data.cahAuth!==1)return;
  // HtmlService uses a sandboxed child iframe; bind to its initial ready message.
  if(e.data.ready){if(!ready){ready=true;bridge.authSource=e.source;bridge.authOrigin=e.origin}return}
  if(e.source!==bridge.authSource||e.origin!==bridge.authOrigin)return;
  const item=pending.get(e.data.id);if(!item)return;clearTimeout(item.timer);pending.delete(e.data.id);
  const result=e.data.result;if(result?.ok)item.resolve(result.data);else{if(result?.error==='SESSION_EXPIRED')lock();item.reject(Error(result?.error||'บริการไม่พร้อมใช้งาน'))}
 });
 function readSession(){for(const storage of [localStorage,sessionStorage]){try{const saved=JSON.parse(storage.getItem('cah-session')||'null');if(saved&&typeof saved.token==='string'&&Number(saved.expires)>Date.now())return saved}catch{}}return null}
 function saveSession(saved){let stored=false;for(const storage of [localStorage,sessionStorage])try{storage.setItem('cah-session',JSON.stringify(saved));stored=true}catch{}return stored}
 function clearSession(){for(const storage of [localStorage,sessionStorage])try{storage.removeItem('cah-session')}catch{}}
 async function api(action,payload={}){
  for(let i=0;!ready&&i<150;i++)await new Promise(r=>setTimeout(r,100));
  if(!ready)throw Error('เชื่อมต่อระบบ Login ไม่สำเร็จ กรุณาโหลดหน้าใหม่');
  return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('การเชื่อมต่อหมดเวลา กรุณาลองใหม่'))},45000);pending.set(id,{resolve,reject,timer});bridge.authSource.postMessage({cahAuth:1,id,request:{action,payload,token}},bridge.authOrigin)});
 }
 window.cahImpactService={isAdmin:()=>user?.role==='Administrator',read:()=>api('impactFactors'),save:items=>api('saveImpactFactors',{items})};
 const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
 async function derive(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:ITERATIONS},key,256))}
 function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 const screen=node('section',null,'auth-screen'),form=node('form',null,'auth-form');screen.append(form);
 form.append(node('small','CHANA POWER PLANT'),node('h1','CAH Insight'),node('p','เข้าสู่ระบบเพื่อดูข้อมูลความพร้อมโรงไฟฟ้า'));
 function field(label,type,autocomplete){const wrap=node('label',label),input=node('input');input.type=type;input.required=true;input.autocomplete=autocomplete;wrap.append(input);form.append(wrap);return input}
 const username=field('ชื่อผู้ใช้','text','username'),password=field('รหัสผ่าน','password','current-password'),submit=node('button','เข้าสู่ระบบ'),message=node('p',null,'auth-message');submit.type='submit';message.setAttribute('role','alert');form.append(submit,message);document.body.append(screen);
 const toolbar=node('div',null,'auth-toolbar'),identity=node('span'),manage=node('button','จัดการผู้ใช้'),logout=node('button','ออกจากระบบ');toolbar.append(identity,manage,logout);document.querySelector('header .actions').append(toolbar);
 const modal=node('dialog',null,'auth-admin'),adminTitle=node('h2','จัดการผู้ใช้'),close=node('button','ปิด'),list=node('div'),edit=node('form'),nameLabel=node('label','ชื่อผู้ใช้'),nameInput=node('input'),passwordLabel=node('label','รหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)'),passwordInput=node('input'),roleLabel=node('label','สิทธิ์'),role=node('select'),activeLabel=node('label','เปิดใช้งาน'),active=node('input'),save=node('button','บันทึกผู้ใช้'),newButton=node('button','เพิ่มผู้ใช้'),adminMessage=node('p');
 nameInput.required=true;nameInput.pattern='[a-z0-9._-]{1,64}';nameInput.autocomplete='off';passwordInput.type='password';passwordInput.autocomplete='new-password';active.type='checkbox';active.checked=true;['Read only','Administrator'].forEach(v=>role.add(new Option(v,v)));nameLabel.append(nameInput);passwordLabel.append(passwordInput);roleLabel.append(role);activeLabel.append(active);save.type='submit';newButton.type='button';adminMessage.setAttribute('role','alert');edit.append(nameLabel,passwordLabel,roleLabel,activeLabel,save,adminMessage);modal.append(adminTitle,close,newButton,list,edit);document.body.append(modal);close.onclick=()=>modal.close();
 function reset(){nameInput.value='';nameInput.readOnly=false;passwordInput.value='';role.value='Read only';active.checked=true;adminMessage.textContent=''}newButton.onclick=reset;
 async function listUsers(){const users=await api('users');list.replaceChildren();for(const u of users){const row=node('div',null,'auth-user-row'),button=node('button','แก้ไข');row.append(node('span',u.username+' · '+u.role+(u.active?'':' · ปิดใช้งาน')),button);button.onclick=()=>{nameInput.value=u.username;nameInput.readOnly=true;passwordInput.value='';role.value=u.role;active.checked=u.active;adminMessage.textContent=''};list.append(row)}}
 manage.onclick=async()=>{if(user?.role!=='Administrator')return;modal.showModal();reset();try{await listUsers()}catch(e){adminMessage.textContent=e.message}};
 edit.onsubmit=async e=>{e.preventDefault();save.disabled=true;adminMessage.textContent='กำลังบันทึก…';try{const p={username:nameInput.value.trim().toLowerCase(),role:role.value,active:active.checked};if(passwordInput.value){p.salt=hex(crypto.getRandomValues(new Uint8Array(24)));p.key=await derive(passwordInput.value,p.salt)}await api('saveUser',p);passwordInput.value='';await listUsers();adminMessage.textContent='บันทึกแล้ว';if(p.username===user.username){lock();message.textContent='ข้อมูลบัญชีเปลี่ยน กรุณาเข้าสู่ระบบใหม่'}}catch(e){adminMessage.textContent=e.message}finally{save.disabled=false}};
 function lock(){if(typeof impactFactorCache!=='undefined')impactFactorCache=null;form.classList.remove('auth-restoring');token='';user=null;expiresAt=0;clearSession();username.disabled=password.disabled=submit.disabled=false;document.documentElement.classList.add('auth-locked');screen.hidden=false;toolbar.hidden=true;modal.close();if(typeof clearSummaryCAH==='function')clearSummaryCAH();if(typeof records!=='undefined')records=[];if(typeof chnEvents!=='undefined')chnEvents=[];if(typeof events!=='undefined')events=[];['chnPanel','eventPanel','charts','body','cards'].forEach(id=>document.getElementById(id)?.replaceChildren())}
 async function unlock(data){form.classList.remove('auth-restoring');username.disabled=password.disabled=submit.disabled=false;user=data.user||data;identity.textContent=user.username+' · '+user.role;manage.hidden=user.role!=='Administrator';toolbar.hidden=false;screen.hidden=true;document.documentElement.classList.remove('auth-locked');await load()}
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;message.textContent='กำลังเข้าสู่ระบบ…';try{const name=username.value.trim().toLowerCase(),challenge=await api('challenge',{username:name}),key=await derive(password.value,challenge.salt),data=await api('login',{username:name,key});token=data.token;expiresAt=Number(data.expires);password.value='';saveSession({token,expires:expiresAt});message.textContent='';await unlock(data)}catch(e){message.textContent=e.message}finally{submit.disabled=false}};
 logout.onclick=async()=>{try{await api('logout')}finally{lock()}};
 const nativeFetch=window.fetch.bind(window);window.fetch=async(input,init)=>{const url=new globalThis.URL(typeof input==='string'?input:input.url,location.href);if(url.hostname==='docs.google.com'&&url.pathname.includes('/'+ID+'/gviz/')){if(!token)throw Error('SESSION_EXPIRED');const data=await api('data',{gid:Number(url.searchParams.get('gid'))});return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}})}return nativeFetch(input,init)};
 const sourceLink=document.getElementById('sheet');if(sourceLink)sourceLink.hidden=true;
 toolbar.hidden=true;
 async function restoreSession(){
  const saved=readSession();if(!saved){lock();return}
  token=saved.token;expiresAt=Number(saved.expires);saveSession(saved);
  username.disabled=password.disabled=submit.disabled=true;
  form.classList.add('auth-restoring');
  message.textContent='กำลังกู้คืน Session กรุณารอสักครู่…';
  try{const current=await api('me');if(token&&expiresAt>Date.now()){message.textContent='';await unlock(current)}else lock()}
  catch(e){if(e.message==='SESSION_EXPIRED'||expiresAt<=Date.now()){lock();message.textContent='Session หมดอายุ กรุณาเข้าสู่ระบบใหม่'}else{message.textContent='ยังเชื่อมต่อเพื่อตรวจ Session ไม่ได้ · กดรีเฟรชเพื่อลองอีกครั้ง โดยไม่ต้อง Login ใหม่';}}
 }
 restoreSession();
 setInterval(async()=>{
  if(!token)return;
  if(expiresAt<=Date.now()){lock();message.textContent='Session ครบ 2 ชั่วโมง กรุณาเข้าสู่ระบบใหม่';return}
  try{if(!user)await restoreSession();else await api('me')}catch(e){if(e.message==='SESSION_EXPIRED')lock()}
 },60000);
})();