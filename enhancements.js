/* Annual availability, maintenance provenance and CHN-C2 comparison. */
chnMode='annual';
const maintenanceSources={
 'CHN-C21':{id:'libfile_e8e4ced717d081918e8353a3bd9ebb37',name:'EGATIF · GT21 LTSA Performance',years:{2021:'2nd MO',2022:'7th CI',2023:'8th CI',2024:'9th CI',2025:'3rd MO'}},
 'CHN-C22':{id:'libfile_957b52fb58908191b8c87c969bd581a4',name:'EGATIF · GT22 LTSA Performance',years:{2021:'2nd MO',2022:'7th CI',2023:'8th CI',2024:'9th CI',2026:'3rd MO / Retest (ปีทดสอบ)'}}
};
function maintenanceFor(unit,year){
 const source=maintenanceSources[unit],confirmed=source?.years[year];
 const jobs=[...new Set(annualEvents(unit,year).filter(e=>eventKind(e)==='plan').flatMap(e=>[...e.description.matchAll(/\b(?:CI|MO)\b/gi)].map(m=>m[0].toUpperCase())))];
 const result=[];
 if(confirmed)result.push({label:confirmed,source:source.name,id:source.id});
 if(jobs.length)result.push({label:jobs.join(' + ')+' (Event)',source:'CHN Events · ปีตามช่วงเหตุการณ์'});
 if(+year===2026&&source)result.push({label:'แผน CI + SVT + Hydro · 9 วัน',source:'EGATIF · แผนซ่อมบำรุง 2569–2582',id:'libfile_7dfe187e70d4819180e4af749ce0935b'});
 return result;
}
function maintenanceLine(host,unit,year){const jobs=maintenanceFor(unit,year),p=element('p',undefined,'maintenance-line');p.append(document.createTextNode(unit+' · '+year+' · '));if(!jobs.length)p.append(document.createTextNode('ยังไม่พบข้อมูลประเภทงาน CI/MO ที่ยืนยันได้'));jobs.forEach((j,i)=>{if(i)p.append(document.createTextNode(' · '));const a=element(j.id?'a':'span',j.label);a.title=j.source;if(j.id){a.href='https://chatgpt.com/library?file_id='+j.id+'&account_id=personal';a.target='_blank';a.rel='noopener'}p.append(a)});host.append(p)}
function availabilityBars(host,units,years){
 const p=annualPanel('AAH / PO / UO จริง และเป้าหมาย CAH รายปี'),scroll=element('div',undefined,'availability-scroll'),height=85+years.length*units.length*110,svg=svgEl('svg',{viewBox:'0 0 1200 '+height,class:'availability-bars',role:'img','aria-label':'AAH PO UO จริงรายปี แยกหน่วยผลิต'});
 const rows=records.filter(r=>units.includes(r.unit)&&years.includes(r.year)),max=Math.max(8784,...rows.map(r=>(r.aah??0)+(r.po??0)+(r.up??0)),...rows.map(r=>r.cah??0)),x=140,w=1000;
 for(let i=0;i<=4;i++){const xx=x+i*w/4;svg.append(svgEl('line',{x1:xx,x2:xx,y1:40,y2:height-20,stroke:'#dce5ef'}),svgEl('text',{x:xx,y:26,'text-anchor':'middle','font-size':17,fill:'#52677d'},f(max*i/4/24,1)+' วัน'))}
 let n=0;
 years.forEach(year=>units.forEach(unit=>{const y=60+n++*110,r=rows.find(a=>a.year===year&&a.unit===unit);svg.append(svgEl('text',{x:8,y:y+20,'font-size':18,fill:colors(unit)},year+' '+unit.replace('CHN-','')));if(!r){svg.append(svgEl('text',{x,y:y+20,'font-size':17},'ไม่มีข้อมูล'));return}
 let offset=0;[['AAH',r.aah,'#418bb4'],['PO',r.po,'#d3a34b'],['UO',r.up,'#ce6062']].forEach(([label,h,color])=>{if(h===null)return;const width=h/max*w,rect=svgEl('rect',{x:x+offset,y,width,height:30,fill:color});rect.append(svgEl('title',{},unit+' '+year+' '+label+' '+annualNumber(h)));svg.append(rect);if(width>65)svg.append(svgEl('text',{x:x+offset+width/2,y:y+21,'text-anchor':'middle','font-size':16,fill:label==='PO'?'#302711':'white'},label+' '+f(h/24,1)));offset+=width});
 if(r.cah!==null)svg.append(svgEl('line',{x1:x+r.cah/max*w,x2:x+r.cah/max*w,y1:y-5,y2:y+35,stroke:'#182d43','stroke-width':3}));
 svg.append(svgEl('text',{x,y:y+56,'font-size':17,fill:'#34516c'},'AAH '+f(r.aah,2)+' ชม. · PO '+f(r.po,2)+' ชม. · UO '+f(r.up,2)+' ชม. · CAH '+f(r.cah,2)+' ชม.'+(!r.final?' · สะสม '+r.months+'/12 เดือน':'')));
 const job=maintenanceFor(unit,year).map(j=>j.label).join(' · ');svg.append(svgEl('text',{x,y:y+82,'font-size':16,fill:'#76582a'},job||'CI/MO: ยังไม่มีข้อมูลยืนยัน'));
 }));scroll.append(svg);p.append(scroll,element('p','สีน้ำเงิน AAH · สีทอง PO · สีแดง UO (U/P ในรายงาน) · เส้นดำ CAH · ใช้ชั่วโมงจริงจาก AAH Report ÷ 24 ไม่รวมชั่วโมงเหตุการณ์ซ้ำเป็นยอด Outage · แท่งเป็นปริมาณสะสม ไม่ใช่วันเริ่ม–สิ้นสุดงาน','note'));host.append(p);
 units.forEach(unit=>years.forEach(year=>maintenanceLine(host,unit,year)));
}
const annualBeforeMaintenance=renderCHNAnnual;
renderCHNAnnual=function(host,rows){annualBeforeMaintenance(host,rows);const r=rows.find(r=>r.year===chnYear)||rows.at(-1);if(r)maintenanceLine(host,eventUnit,r.year)};
const originalCHNEnhanced=renderCHN;
renderCHN=function(){
 if(section==='c2'){renderC2();return}
 if(chnMode==='annual'){originalCHNEnhanced();const modes=$('chnPanel').querySelector('.chn-modes');if(modes)modes.prepend(modes.lastElementChild);return}
 $('unitTabs').hidden=false;$('title').textContent='CHN-C · '+eventUnit;$('intro').textContent='ความพร้อม Outage จริง และประเภทงานซ่อมบำรุงรายปี';const host=$('chnPanel');host.replaceChildren();const modes=element('div',undefined,'unit-tabs chn-modes');[['annual','รายละเอียดรายปี'],['overview','ภาพรวมรายปี']].forEach(([key,label])=>{const b=element('button',label,key===chnMode?'active':'');b.setAttribute('aria-pressed',String(key===chnMode));b.onclick=()=>{chnMode=key;renderCHN()};modes.append(b)});host.append(modes,floodControl());const rows=records.filter(r=>r.unit===eventUnit).sort((a,b)=>+a.year-+b.year);if(!rows.length){host.append(element('p','ยังไม่มีข้อมูล','empty'));return}if(!rows.some(r=>r.year===chnYear))chnYear=rows.at(-1).year;availabilityBars(host,[eventUnit],rows.map(r=>r.year));renderCHNTop(host,rows.find(r=>r.year===chnYear));polishCharts();
};
function renderC2(){
 const host=$('chnPanel');host.replaceChildren();$('unitTabs').hidden=true;
 const years=[...new Set(records.filter(r=>['CHN-C21','CHN-C22'].includes(r.unit)).map(r=>r.year))].sort();if(!years.length){host.append(element('p','ยังไม่มีข้อมูล CHN-C2','empty'));return}if(!years.includes(chnYear))chnYear=years.at(-1);
 const control=element('div',undefined,'filters'),pick=element('select');pick.setAttribute('aria-label','ปีเปรียบเทียบ CHN-C2');years.slice().reverse().forEach(y=>pick.add(new Option(y,y)));pick.value=chnYear;pick.onchange=()=>{chnYear=pick.value;renderCHN()};control.append(element('strong','CHN-C2 · ปีข้อมูล'),pick,floodControl());host.append(control);
 availabilityBars(host,['CHN-C21','CHN-C22'],years);
 const split=element('div',undefined,'c2-split'),previousUnit=eventUnit;
 try{['CHN-C21','CHN-C22'].forEach(unit=>{const side=element('section',undefined,'c2-unit');side.append(element('h2',unit));split.append(side);const rows=records.filter(r=>r.unit===unit&&r.year===chnYear);if(!rows.length){side.append(element('p','ไม่มีข้อมูลปี '+chnYear,'empty'));return}eventUnit=unit;renderCHNAnnual(side,rows);side.querySelectorAll('[id="annualYear"]').forEach(e=>{const old=e.id;e.id=old+'-'+unit;side.querySelector('label[for="'+old+'"]')?.setAttribute('for',e.id)});side.querySelector('.filters')?.remove()})}finally{eventUnit=previousUnit}
 host.append(split);$('title').textContent='CHN-C2 · C21 / C22';$('intro').textContent='เปรียบเทียบความพร้อมและ Outage จริงบนกราฟเดียวกัน · รายละเอียดปี '+chnYear+' แยก C21 ด้านซ้าย และ C22 ด้านขวา';polishCharts();
}
const c2nav=element('button','CHN-C2');c2nav.dataset.section='c2';c2nav.append(element('span','C21 / C22 · เปรียบเทียบสองหน่วย'));c2nav.onclick=()=>selectSection('c2');document.querySelector('nav [data-section="chn"]').after(c2nav);
const renderBeforeC2=render;render=function(){if(section!=='c2'){renderBeforeC2();return}$('chnPanel').hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;renderC2()};
const sizing=element('style');sizing.textContent=`.layout{width:100%;max-width:none;margin:0;grid-template-columns:215px minmax(0,1fr)}main{width:100%;padding:24px;min-width:0}.card strong,.card .label{font-size:1.15rem}.card .rate,.card .annual-value{font-size:2rem}.card p{font-size:1.1rem}.card small{font-size:1rem}table,.fit-event-table{font-size:1rem}th,th button,.fit-event-table th,.fit-event-table th button{font-size:1rem}.tag,.kind-label{font-size:.9rem}h2{font-size:1.25rem}.note,.chn-explainer,.legend{font-size:.95rem}.availability-scroll{overflow:auto;padding:16px}.availability-bars{display:block;width:100%;min-width:1000px}.maintenance-line{padding:8px 20px;font-size:1rem}.maintenance-line a{color:#765319}.c2-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:24px}.c2-unit{min-width:0}.c2-unit>h2{padding:14px 0;font-size:1.6rem}.c2-unit .cards{grid-template-columns:repeat(2,minmax(0,1fr))}.c2-unit .annual-scroll{overflow:auto}.c2-unit .annual-month-chart,.c2-unit .annual-timeline{min-width:900px}.c2-unit .heading{flex-wrap:wrap}.c2-unit table{min-width:1100px}@media(max-width:1000px){.layout{grid-template-columns:165px minmax(0,1fr)}.c2-split{grid-template-columns:1fr}}@media(max-width:680px){.layout{grid-template-columns:1fr}main{padding:14px}}`;
sizing.textContent+=`.numeric{font-size:1rem}.heading h2{font-size:1.25rem}.event-tools input,.event-tools select,.event-tools button{font-size:1rem}.c2-unit .tablewrap{overflow-x:auto}.c2-unit table,.c2-unit .fit-event-table{min-width:1000px!important}.c2-unit .annual-month-chart,.c2-unit .annual-timeline{min-width:900px!important}`;
document.head.append(sizing);
if(records.length)render();