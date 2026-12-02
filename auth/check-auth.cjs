const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const pepper=crypto.randomBytes(32).toString('hex'),now=Date.now(),sheets={Users:[['username','salt','hash','role','active','version','created','updated']],Sessions:[['hash','user','version','expires']]};
const keys={admin:crypto.randomBytes(32).toString('hex'),chn:crypto.randomBytes(32).toString('hex')};
for(const [name,key]of Object.entries(keys))sheets.Users.push([name,'a'.repeat(48),crypto.createHmac('sha256',pepper).update(key).digest('hex'),name==='admin'?'Administrator':'Read only',true,1,'created','updated']);
function sheet(name){const rows=sheets[name];return {getDataRange:()=>({getValues:()=>rows.map(r=>[...r])}),getLastRow:()=>rows.length,getRange:(row,col,num=1,cols=1)=>({getValue:()=>rows[row-1]?.[col-1],setValue:v=>{rows[row-1][col-1]=v},clearContent:()=>{for(let i=0;i<num;i++)for(let j=0;j<cols;j++)rows[row-1+i][col-1+j]=''},setValues:values=>{values.forEach((r,i)=>{rows[row-1+i]??=[];r.forEach((v,j)=>rows[row-1+i][col-1+j]=v)})}})}}
const cache=new Map(),ctx={console,Date,JSON,Error,Number,String,Math,RegExp,PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='AUTH_BOOK'?'test':pepper})},SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()],getUuid:()=>crypto.randomUUID()},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),ctx);
const call=(action,payload={},token)=>ctx.authRequest({action,payload,token});
assert.equal(call('data',{gid:2115625594}).error,'SESSION_EXPIRED');assert.equal(call('users').error,'SESSION_EXPIRED');
assert.equal(call('login',{username:'admin',key:'0'.repeat(64)}).ok,false);
const admin=call('login',{username:'admin',key:keys.admin}).data,reader=call('login',{username:'chn',key:keys.chn}).data;assert(admin.token&&reader.token);
assert.equal(call('me',{},reader.token).data.role,'Read only');assert.equal(call('users',{},reader.token).error,'FORBIDDEN');assert.equal(call('saveUser',{username:'hack',role:'Administrator'},reader.token).error,'FORBIDDEN');
assert.equal(call('data',{gid:999},admin.token).ok,false);
assert.equal(call('saveUser',{username:'admin',role:'Read only'},admin.token).ok,false);
assert.equal(call('saveUser',{username:'new',role:'Read only',salt:'b'.repeat(48),key:'a'.repeat(64)},admin.token).ok,true);
assert.equal(call('users',{},admin.token).data.length,3);assert(!JSON.stringify(call('users',{},admin.token)).includes('password_hash'));
assert.equal(call('saveUser',{username:'chn',role:'Read only',active:false},admin.token).ok,true);assert.equal(call('me',{},reader.token).error,'SESSION_EXPIRED');
assert.equal(call('logout',{},admin.token).ok,true);assert.equal(call('me',{},admin.token).error,'SESSION_EXPIRED');
console.log('PASS: login, role enforcement, unauthorized reads, private verifier fields, user creation, self-demotion prevention, deactivation and logout revocation');