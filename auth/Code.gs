/* CAH authentication service. Deploy as owner; users sheet must stay private. */
const AUTH_ORIGIN='https://effchn0.github.io';
const DATA_BOOK='1XFakMqB_EyXpg51GBA-zbXqF7Pj_E3ZkOQ8_Y6YxnOw';
const ALLOWED_GIDS=[2115625594,423448968,1777163813,1033892834];
function setupAuth(){
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  const p=PropertiesService.getScriptProperties();
  if(p.getProperty('AUTH_BOOK')){console.log('Authentication store already initialized');return}
  const book=SpreadsheetApp.create('CAH Users'),users=book.getSheets()[0];users.setName('Users');
  users.appendRow(['username','salt','password_hash','role','active','version','created_at','updated_at']);
  const sessions=book.insertSheet('Sessions');sessions.appendRow(['token_hash','username','version','expires_at']);
  p.setProperties({AUTH_BOOK:book.getId(),AUTH_PEPPER:Utilities.getUuid()+Utilities.getUuid()});
  // Initial accounts are inserted once using private bootstrap data before deployment.
  bootstrapUsers_(users);
  [users,sessions].forEach(s=>{s.setFrozenRows(1);s.getRange(1,1,1,s.getLastColumn()).setFontWeight('bold').setBackground('#203c5c').setFontColor('white');s.autoResizeColumns(1,s.getLastColumn())});
  console.log('User store: '+book.getUrl());
 }finally{lock.releaseLock()}
}
function bootstrapUsers_(sheet){throw Error('Insert private bootstrap users before first setup; never publish bootstrap keys.');}
function hex_(bytes){return bytes.map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('')}
function digest_(s){return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s),Utilities.Charset.UTF_8))}
function verifier_(key){return hex_(Utilities.computeHmacSha256Signature(key,PropertiesService.getScriptProperties().getProperty('AUTH_PEPPER')))}
function equal_(a,b){a=String(a);b=String(b);let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0}
function book_(){const id=PropertiesService.getScriptProperties().getProperty('AUTH_BOOK');if(!id)throw Error('Service not initialized');return SpreadsheetApp.openById(id)}
function users_(){return book_().getSheetByName('Users').getDataRange().getValues().slice(1).filter(r=>r[0]).map((r,i)=>({username:String(r[0]),salt:String(r[1]),hash:String(r[2]),role:String(r[3]),active:r[4]===true,version:Number(r[5]),row:i+2}))}
function publicUser_(u){return {username:u.username,role:u.role,active:u.active}}
function session_(token){
 if(typeof token!=='string'||token.length<50)throw Error('SESSION_EXPIRED');
 const hash=digest_(token),s=book_().getSheetByName('Sessions').getDataRange().getValues().slice(1).find(r=>equal_(r[0],hash)&&Number(r[3])>Date.now());
 if(!s)throw Error('SESSION_EXPIRED');
 const user=users_().find(u=>u.username===s[1]&&u.active&&u.version===Number(s[2]));if(!user)throw Error('SESSION_EXPIRED');return user;
}
function limited_(username){const cache=CacheService.getScriptCache(),key='attempt:'+digest_(username),n=Number(cache.get(key)||0);if(n>=8)throw Error('เข้าสู่ระบบไม่สำเร็จหลายครั้ง กรุณารอ 15 นาที');cache.put(key,String(n+1),900)}
function authRequest(req){
 try{
  if(!req||typeof req!=='object')throw Error('Invalid request');
  const action=req.action,p=req.payload||{},name=String(p.username||'').trim().toLowerCase();
  if(action==='challenge'){
   if(!/^[a-z0-9._-]{1,64}$/.test(name))throw Error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
   const u=users_().find(u=>u.username===name);return {ok:true,data:{salt:u?u.salt:digest_('unknown:'+name),iterations:210000}};
  }
  if(action==='login'){
   limited_(name);const u=users_().find(u=>u.username===name),key=String(p.key||'');
   if(!u||!u.active||!/^[a-f0-9]{64}$/.test(key)||!equal_(u.hash,verifier_(key)))throw Error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
   CacheService.getScriptCache().remove('attempt:'+digest_(name));const token=Utilities.getUuid()+Utilities.getUuid(),expires=Date.now()+7200000;
   const lock=LockService.getScriptLock();lock.waitLock(20000);try{const sheet=book_().getSheetByName('Sessions'),rows=sheet.getDataRange().getValues().slice(1).filter(r=>Number(r[3])>Date.now());if(sheet.getLastRow()>1)sheet.getRange(2,1,sheet.getLastRow()-1,4).clearContent();rows.push([digest_(token),u.username,u.version,expires]);sheet.getRange(2,1,rows.length,4).setValues(rows)}finally{lock.releaseLock()}
   return {ok:true,data:{token,expires,user:publicUser_(u)}};
  }
  const u=session_(req.token);
  if(action==='me')return {ok:true,data:publicUser_(u)};
  if(action==='logout'){
   const lock=LockService.getScriptLock();lock.waitLock(20000);try{const s=book_().getSheetByName('Sessions'),rows=s.getDataRange().getValues();for(let i=1;i<rows.length;i++)if(equal_(rows[i][0],digest_(req.token)))s.getRange(i+1,4).setValue(0)}finally{lock.releaseLock()}return {ok:true,data:true};
  }
  if(action==='data'){
   const gid=Number(p.gid);if(!ALLOWED_GIDS.includes(gid))throw Error('Forbidden data');
   const sheet=SpreadsheetApp.openById(DATA_BOOK).getSheets().find(s=>s.getSheetId()===gid);if(!sheet)throw Error('Data sheet missing');
   const range=sheet.getDataRange(),raw=range.getValues(),formatted=range.getDisplayValues();
   return {ok:true,data:{status:'ok',table:{cols:raw[0].map(v=>({label:String(v)})),rows:raw.slice(1).map((row,i)=>({c:row.map((v,j)=>({v:v instanceof Date?v.toISOString():v,f:formatted[i+1][j]}))}))}}};
  }
  if(u.role!=='Administrator')throw Error('FORBIDDEN');
  if(action==='users')return {ok:true,data:users_().map(publicUser_)};
  if(action==='saveUser'){
   if(!/^[a-z0-9._-]{1,64}$/.test(name)||!['Administrator','Read only'].includes(p.role))throw Error('ข้อมูลผู้ใช้ไม่ถูกต้อง');
   const lock=LockService.getScriptLock();lock.waitLock(20000);
   try{
    if(session_(req.token).role!=='Administrator')throw Error('FORBIDDEN');const list=users_(),old=list.find(x=>x.username===name),active=p.active!==false;
    if(old&&old.username===u.username&&(!active||p.role!=='Administrator'))throw Error('ไม่สามารถลดสิทธิ์หรือปิดใช้งานบัญชีตนเอง');
    const hasPassword=typeof p.key==='string'&&/^[a-f0-9]{64}$/.test(p.key)&&typeof p.salt==='string'&&/^[a-f0-9]{48}$/.test(p.salt);
    if(!old&&!hasPassword)throw Error('กรุณากำหนดรหัสผ่าน');
    const sheet=book_().getSheetByName('Users'),now=new Date().toISOString(),version=old?old.version+1:1;
    const row=[name,hasPassword?p.salt:old.salt,hasPassword?verifier_(p.key):old.hash,p.role,active,version,old?sheet.getRange(old.row,7).getValue():now,now];
    sheet.getRange(old?old.row:sheet.getLastRow()+1,1,1,8).setValues([row]);
    return {ok:true,data:{username:name,role:p.role,active}};
   }finally{lock.releaseLock()}
  }
  throw Error('Unknown action');
 }catch(e){return {ok:false,error:String(e.message||e)}}
}
function doGet(){
 const html='<!doctype html><meta charset="utf-8"><script>const ORIGIN='+JSON.stringify(AUTH_ORIGIN)+';addEventListener("message",e=>{if(e.origin!==ORIGIN||e.source!==top||!e.data||e.data.cahAuth!==1)return;const id=e.data.id;google.script.run.withSuccessHandler(result=>top.postMessage({cahAuth:1,id,result},ORIGIN)).withFailureHandler(()=>top.postMessage({cahAuth:1,id,result:{ok:false,error:"บริการไม่พร้อมใช้งาน"}},ORIGIN)).authRequest(e.data.request)});top.postMessage({cahAuth:1,ready:true},ORIGIN);</script>';
 return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}