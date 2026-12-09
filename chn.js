/* CHN availability and event explorer. Live Google Sheets, no embedded event data. */
let chnEvents=[],chnEventError='',chnYear='';
const CHN_GIDS={'CHN-C1':423448968,'CHN-C21':1777163813,'CHN-C22':1033892834};
async function loadCHNEvents(){
 chnEventError='';
 const results=await Promise.allSettled(Object.entries(CHN_GIDS).map(async([block,gid])=>{
  const res=await fetch('https://docs.google.com/spreadsheets/d/'+ID+'/gviz/tq?gid='+gid+'&headers=1&tqx=out:json&t='+Date.now(),{credentials:'omit',signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error(block+' HTTP '+res.status);
  const text=await res.text(),json=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
  if(json.status!=='ok'||!json.table)throw Error(block+' อ่านตารางไม่ได้');
  return json.table.rows.map(row=>{const c=row.c.map(c=>c?.v??'');return {id:String(c[0]),block,unit:String(c[2]),year:String(c[3]),start:String(c[4]),end:String(c[5]),hours:number(c[6]),type:String(c[8]),cause:String(c[9]),mwDuring:number(c[12]),loss:number(c[13]),description:String(c[14]),source:String(c[15]),row:c[16]}}).filter(e=>e.id&&/^\d{4}$/.test(e.year));
 }));
 chnEvents=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 const failed=results.filter(r=>r.status==='rejected');if(failed.length)chnEventError='โหลด Event ไม่ครบ: '+failed.map(r=>r.reason.message).join(' · ');
}
function chnSegment(r){const total=(Date.UTC(+r.year+1,0,1)-Date.UTC(+r.year,0,1))/3600000;const valid=r.valid&&r.aah>=0;return {total,valid,complete:valid&&r.aah>=r.cah,actual:valid?Math.min(r.aah,r.cah):0,gap:valid?Math.max(r.cah-r.aah,0):0}}
function chnTime(t){const d=new Date(t);return Number.isFinite(d.getTime())?d.toLocaleString('th-TH',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'}):t}
function renderCHN(){
 $('unitTabs').hidden=false;$('title').textContent='CHN-C · '+eventUnit;
 $('intro').textContent='ความพร้อมสะสม AAH เทียบเป้าหมาย CAH รายปี · กดปีบนกราฟเพื่อดู 10 เหตุการณ์ที่มี MWh Loss สูงสุด';
 const host=$('chnPanel');host.replaceChildren();const rows=records.filter(r=>r.unit===eventUnit).sort((a,b)=>+a.year-+b.year);
 if(!rows.length){host.append(element('p','ยังไม่มีข้อมูล AAH / CAH สำหรับหน่วยนี้','empty'));return}
 if(!rows.some(r=>r.year===chnYear))chnYear=rows.at(-1).year;
 const modes=element('div',undefined,'unit-tabs chn-modes');[['overview','ภาพรวมรายปี'],['annual','รายละเอียดรายปี']].forEach(([key,label])=>{const b=element('button',label,key===chnMode?'active':'');b.setAttribute('aria-pressed',String(key===chnMode));b.onclick=()=>{chnMode=key;renderCHN()};modes.append(b)});host.append(modes,floodControl());if(chnMode==='annual'){renderCHNAnnual(host,rows);return}
 const panel=element('section',undefined,'panel'),hd=element('div',undefined,'heading');hd.append(element('h2','AAH เทียบ CAH · '+eventUnit),element('small','หน่วยเวลา: วันเทียบเท่า 24 ชั่วโมง'));panel.append(hd);
 const wrap=element('div',undefined,'chn-chart-scroll'),sv=svgEl('svg',{viewBox:'0 0 1150 '+(115+rows.length*78),role:'img','aria-label':'กราฟ AAH เทียบ CAH รายปีของ '+eventUnit,class:'chn-chart'});const left=82,width=800,top=58;
 const months=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
 months.forEach((m,i)=>sv.append(svgEl('text',{x:left+(i+.5)*width/12,y:25,'text-anchor':'middle',fill:'#64768b','font-size':14},m)));
 rows.forEach((r,i)=>{const s=chnSegment(r),y=top+i*78,h=27;const button=svgEl('g',{role:'button',tabindex:0,'aria-label':r.year+' ดูเหตุการณ์',class:'chn-year-button'});const choose=()=>{chnYear=r.year;renderCHN()};button.onclick=choose;button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}};
  button.append(svgEl('rect',{x:5,y:y-10,width:1135,height:72,rx:8,fill:chnYear===r.year?'#eef3fa':'#fff'}),svgEl('text',{x:20,y:y+19,'font-size':17,'font-weight':650,fill:'#182d43'},r.year));
  for(let m=0;m<=12;m++){const hours=(Date.UTC(+r.year,m,1)-Date.UTC(+r.year,0,1))/3600000;const x=left+hours/s.total*width;button.append(svgEl('line',{x1:x,x2:x,y1:y,y2:y+h,stroke:'#dce5ef'}))}
  button.append(svgEl('rect',{x:left,y,width,height:h,rx:4,fill:'#edf1f6'}));
  if(s.valid){const ratio=v=>Math.min(1,v/s.total)*width;const a=svgEl('rect',{x:left,y,width:ratio(s.actual),height:h,rx:3,fill:s.complete?'#25836d':'#418bb4'});a.append(svgEl('title',{},'AAH '+f(r.aah,2)+' ชม. = '+f(r.aah/24,2)+' วัน · CAH '+f(r.cah,2)+' ชม.'));button.append(a);
   if(s.gap>0){const red=svgEl('rect',{x:left+ratio(s.actual),y,width:ratio(s.gap),height:h,fill:'#d36160'});red.append(svgEl('title',{},(r.final?'ขาด CAH ':'ยังเหลือถึงเป้า ')+duration(s.gap)));button.append(red)}
   button.append(svgEl('line',{x1:left+ratio(r.cah),x2:left+ratio(r.cah),y1:y-4,y2:y+h+4,stroke:'#182d43','stroke-width':2}));
   button.append(svgEl('text',{x:left,y:y+49,fill:'#52677d','font-size':14},'AAH '+f(r.aah/24,2)+' วัน ('+f(r.aah,2)+' ชม.) · CAH '+f(r.cah/24,2)+' วัน'+(!r.final?' · '+r.months+'/12 เดือน':'')));
   button.append(svgEl('text',{x:900,y:y+18,fill:s.complete?'#17634e':'#a63d35','font-size':15,'font-weight':650},s.complete?'ครบเป้า CAH':(r.final?'ขาด ':'ยังขาดถึงเป้า ')+f(s.gap,2)+' ชม.'));
   if(!r.final)button.append(svgEl('text',{x:900,y:y+43,fill:'#87611a','font-size':13},'ระหว่างปี / ยังไม่ตัดสินสิ้นปี'));
  }else button.append(svgEl('text',{x:left,y:y+20,fill:'#64768b','font-size':14},'ไม่มีค่า AAH / CAH สำหรับเปรียบเทียบ'));
  sv.append(button);
 });wrap.append(sv);panel.append(wrap);
 const legend=element('div',undefined,'legend');[['#418bb4','AAH ที่มี'],['#d36160','ส่วนที่ขาดถึง CAH'],['#25836d','ครบ CAH เต็มเป้า']].forEach(([c,t])=>{const a=element('span','● '+t);a.style.color=c;legend.append(a)});panel.append(legend,element('p','แกนเดือนเป็นสเกลเทียบชั่วโมงสะสมในปีนั้น (รวมปีอธิกสุรทิน) ไม่ใช่ช่วงวันที่เดินเครื่องจริง · เส้นดำคือเป้า CAH · เมื่อครบเป้า แท่งเขียวแสดงเต็ม CAH และตัวเลข AAH ยังคงค่าจริง','note'));host.append(panel);
 renderCHNTop(host,rows.find(r=>r.year===chnYear));
}
function renderCHNTop(host,r){
 const panel=element('section',undefined,'panel chn-top'),hd=element('div',undefined,'heading'),pick=element('select');pick.setAttribute('aria-label','ปีเหตุการณ์');[...new Set([...records.filter(x=>x.unit===eventUnit).map(x=>x.year),...chnEvents.filter(e=>e.block===eventUnit).map(e=>e.year)])].sort((a,b)=>+b-+a).forEach(year=>pick.add(new Option(year,year)));pick.value=chnYear;pick.onchange=()=>{chnYear=pick.value;renderCHN()};hd.append(element('h2','10 เหตุการณ์ MWh Loss สูงสุด · '+chnYear),pick);panel.append(hd);
 panel.append(element('p','จัดอันดับตาม MWh Loss ที่รายงาน เพื่อประกอบการวิเคราะห์ CAH ไม่ได้แปลงพลังงานสูญเสียเป็นชั่วโมง CAH หรือยืนยันว่าสาเหตุทั้งหมดทำให้ขาด CAH','chn-explainer'));
 if(chnEventError)panel.append(element('p',chnEventError,'error'));
 const yearEvents=groupFloodEvents(annualEvents(eventUnit,chnYear),chnYear),ranked=yearEvents.filter(e=>e.loss!==null&&e.loss>0).sort((a,b)=>b.loss-a.loss||a.start.localeCompare(b.start)).slice(0,10);
 const po=yearEvents.filter(e=>['PO','PE','PD'].includes(e.type)).length;panel.append(element('p',yearEvents.length+' รายการในปี · '+ranked.length+' รายการแสดง · P/O / Planned derating '+po+' รายการ · '+(r?.final?'ขาด CAH '+f(r.gap,2)+' ชม.':r?'ข้อมูล AAH ระหว่างปี':'ยังไม่มีรายงาน AAH/CAH ปีนี้')+(eventUnit==='CHN-C1'?' · C1 เก็บ C11 / C12 / C10 แยกเครื่อง ไม่รวมชั่วโมงเหตุการณ์เป็นชั่วโมงบล็อก':''),'chn-explainer'));
 if(!ranked.length)panel.append(element('p',chnEventError?'ยังจัดอันดับไม่ได้ กรุณารีเฟรช':'ไม่มีเหตุการณ์ที่มี MWh Loss มากกว่าศูนย์ในข้อมูลปีนี้','empty'));
 else {const scroll=element('div',undefined,'tablewrap'),table=element('table',undefined,'chn-event-table'),thead=element('thead'),tr=element('tr');['อันดับ','หน่วย / ประเภท','เริ่ม–สิ้นสุด','เหตุการณ์','ชั่วโมงเหตุการณ์','MWh Loss'].forEach(h=>tr.append(element('th',h)));thead.append(tr);table.append(thead);const body=element('tbody'),maxHours=Math.max(0,...ranked.map(e=>e.hours??0)),maxLoss=Math.max(0,...ranked.map(e=>e.loss??0));ranked.forEach((e,i)=>{const row=element('tr');const hoursCell=element('td',f(e.hours,2),'numeric'),lossCell=element('td',f(e.loss,2),'numeric');applyEventHeat(hoursCell,e.hours,maxHours,'ชั่วโมงเหตุการณ์');applyEventHeat(lossCell,e.loss,maxLoss,'MWh Loss');row.append(element('td',String(i+1)),element('td',e.unit+' · '+e.type),element('td',chnTime(e.start)+' ถึง '+chnTime(e.end)),element('td',e.description),hoursCell,lossCell);body.append(row)});table.append(body);scroll.append(table);panel.append(scroll,element('p','Heatmap: สีเข้มคือค่าสูงในคอลัมน์เดียวกัน · ชั่วโมงใช้สีน้ำเงิน และ MWh Loss ใช้สีแดง','note'))}
 host.append(panel);
}
if(!document.documentElement.classList.contains('auth-locked'))load();
