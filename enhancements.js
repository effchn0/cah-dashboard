/* Annual availability, maintenance provenance and CHN-C2 comparison. */
chnMode='annual';
let availabilityAllYears=false;
let c2Display='C2';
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
function maintenanceLine(){ /* Maintenance is shown inside the annual charts. */ }
function availabilityBars(host,units,years){
 const panel=annualPanel('AAH / PO / UO จริง และเป้าหมาย CAH รายปี'),ordered=[...new Set(years)].sort((a,b)=>+a-+b);
 const rows=records.filter(r=>units.includes(r.unit)&&ordered.includes(r.year)),max=Math.max(8784,...rows.map(r=>(r.aah??0)+(r.po??0)+(r.up??0)),...rows.map(r=>r.cah??0));
 const slot=170,yearWidth=units.length*slot+24,left=18,bottom=340,plotHeight=230,chartWidth=left*2+ordered.length*yearWidth;
 const svg=svgEl('svg',{viewBox:'0 0 '+chartWidth+' 535',class:'continuous-years-chart',role:'img','aria-label':'กราฟแท่งสะสมแนวตั้งต่อเนื่องทุกปี AAH PO UO และ CAH'});
 const scale=h=>h/max*plotHeight,targets=new Map(units.map(u=>[u,[]]));
 ordered.forEach((year,yi)=>{
  const gx=left+yi*yearWidth;
  svg.append(svgEl('rect',{x:gx,y:0,width:yearWidth-8,height:525,rx:10,fill:yi%2?'#f1edfb':'#eaf4fc',class:'year-band'}));
  units.forEach((unit,ui)=>{
   const cx=gx+12+slot*(ui+.5),w=112,x=cx-w/2,r=rows.find(r=>r.unit===unit&&r.year===year);
   svg.append(svgEl('text',{x:cx,y:24,'text-anchor':'middle','font-size':16,'font-weight':700,fill:colors(unit)},unit.replace('CHN-','')));
   const job=maintenanceFor(unit,year).map(j=>j.label).join(' · '),words=job.match(/.{1,20}(?:\s|$)|.{1,20}/g)||[];
   words.slice(0,4).forEach((t,i)=>svg.append(svgEl('text',{x:cx,y:44+i*15,'text-anchor':'middle','font-size':12,fill:'#76582a'},t.trim())));
   if(!r){targets.get(unit).push(null);svg.append(svgEl('text',{x:cx,y:220,'text-anchor':'middle','font-size':14,fill:'#64768b'},'ไม่มีข้อมูล'));return}
   let offset=0,overflow=0;
   [['AAH',r.aah,'#418bb4'],['PO',r.po,'#d3a34b'],['UO',r.up,'#ce6062']].forEach(([label,h,color])=>{
    const height=h===null?0:scale(h),y=bottom-scale(offset)-height,text=label+' '+(h===null?'ไม่มีข้อมูล':annualNumber(h));
    if(h!==null){const rect=svgEl('rect',{x,y,width:w,height,fill:color,'data-series':label});rect.append(svgEl('title',{},unit+' '+year+' · '+text));svg.append(rect);offset+=h}
    const inside=h!==null&&height>=55,ty=inside?y+height/2-14:bottom+24+overflow++*49;
    const lines=h===null?[label,'ไม่มีข้อมูล']:[label,f(h/24,2)+' วัน',f(h,2)+' ชม.'];
    lines.forEach((line,i)=>svg.append(svgEl('text',{x:cx,y:ty+i*15,'text-anchor':'middle','font-size':12,'font-weight':600,fill:inside?(label==='PO'?'#302711':'white'):(label==='UO'?'#a53e43':'#315574'),class:inside?'segment-label-inside':'segment-label-below'},line)));
   });
   if(r.cah!==null){
    const cy=bottom-scale(r.cah);targets.get(unit).push([cx,cy]);
    const marker=svgEl('line',{x1:x-8,x2:x+w+8,y1:cy,y2:cy,stroke:'#152b42','stroke-width':2,'stroke-dasharray':'6 3',class:'cah-marker'});marker.append(svgEl('title',{},unit+' '+year+' CAH '+annualNumber(r.cah)));svg.append(marker);
    svg.append(svgEl('text',{x:cx,y:495,'text-anchor':'middle','font-size':12,fill:'#152b42'},'CAH '+f(r.cah/24,2)+' วัน'));
   }else targets.get(unit).push(null);
   if(!r.final)svg.append(svgEl('text',{x:cx,y:476,'text-anchor':'middle','font-size':11,fill:'#64768b'},'สะสม '+r.months+'/12 เดือน'));
  });
  svg.append(svgEl('text',{x:gx+(yearWidth-8)/2,y:519,'text-anchor':'middle','font-size':18,'font-weight':700,fill:'#182d43'},year));
 });
 const scroll=element('div',undefined,'continuous-years-scroll');scroll.append(svg);panel.append(scroll,element('p','ทุกปีแสดงต่อเนื่องบนแกนนอน · C21 / C22 อยู่คู่กันในแต่ละปี · แท่งสะสม AAH → PO → UO จากล่างขึ้นบน · ขีดเส้นประคือ CAH ของแต่ละหน่วยและปี (ชี้เพื่อดูชั่วโมง) · ทุกปีใช้สเกลเดียวกัน','note'));host.append(panel);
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
 const units=c2Display==='C2'?['CHN-C21','CHN-C22']:[c2Display],years=[...new Set(records.filter(r=>units.includes(r.unit)).map(r=>r.year))].sort();
 if(!years.length){host.append(element('p','ยังไม่มีข้อมูล CHN-C2','empty'));return}
 if(!years.includes(chnYear))chnYear=years.at(-1);
 const control=element('div',undefined,'filters'),pick=element('select'),display=element('select');
 display.id='c2Display';display.setAttribute('aria-label','หน่วยผลิต CHN-C2 ที่แสดง');[['C2','C2 (C21+C22)'],['CHN-C21','C21'],['CHN-C22','C22']].forEach(([value,label])=>display.add(new Option(label,value)));display.value=c2Display;display.onchange=()=>{c2Display=display.value;render()};const displayField=element('div',undefined,'field'),displayLabel=element('label','แสดงหน่วยผลิต');displayLabel.htmlFor='c2Display';displayField.append(displayLabel,display);
 pick.setAttribute('aria-label','ปีเปรียบเทียบ CHN-C2');
 years.slice().reverse().forEach(y=>pick.add(new Option(y,y)));pick.value=chnYear;
 pick.onchange=()=>{chnYear=pick.value;renderCHN()};
 control.append(displayField,element('strong','ปีข้อมูล'),pick,floodControl());host.append(control);
 availabilityBars(host,units,years);
 const previousUnit=eventUnit,parts=[];
 try{
  units.forEach(unit=>{
   const side=element('section'),rows=records.filter(r=>r.unit===unit&&r.year===chnYear);
   if(rows.length){eventUnit=unit;renderCHNAnnual(side,rows)}
   parts.push(side);
  });
 }finally{eventUnit=previousUnit}
 const summary=annualPanel('สรุปความพร้อมรายปี · '+chnYear),summaryGrid=element('div',undefined,'c2-topic-grid'+(units.length===1?' c2-only':''));
 units.forEach((unit,i)=>{const cell=element('div',undefined,'c2-topic-unit');cell.append(element('h3',unit.replace('CHN-','')));const cards=parts[i].querySelector('.cards');cell.append(cards||element('p','ไม่มีข้อมูลปี '+chnYear,'empty'));summaryGrid.append(cell)});
 summary.append(summaryGrid);host.append(summary);
 const panels=parts.map(part=>[...part.querySelectorAll('.annual-panel')]);
 const titles=[...new Set(panels.flatMap(list=>list.map(p=>p.querySelector('.heading h2')?.textContent).filter(Boolean)))];
 titles.forEach(title=>{
  const outer=annualPanel(title),grid=element('div',undefined,'c2-topic-grid'+(units.length===1?' c2-only':''));
  units.forEach((unit,i)=>{
   const cell=element('div',undefined,'c2-topic-unit');cell.append(element('h3',unit.replace('CHN-','')));
   const panel=panels[i].find(p=>p.querySelector('.heading h2')?.textContent===title);
   if(panel){[...panel.children].filter(n=>!n.classList.contains('heading')).forEach(n=>cell.append(n))}
   else cell.append(element('p','ไม่มีข้อมูลปี '+chnYear,'empty'));
   grid.append(cell);
  });
  outer.append(grid);host.append(outer);
 });
 $('title').textContent=c2Display==='C2'?'CHN-C2 · C2 (C21+C22)':'CHN-C2 · '+c2Display.replace('CHN-','');
 $('intro').textContent=(c2Display==='C2'?'แสดง C21 และ C22 คู่กันในแต่ละปี':'แสดงข้อมูล '+c2Display+' ทุกปีที่มีข้อมูล')+' · รายละเอียดปี '+chnYear;
 polishCharts();
}
const c2nav=element('button','CHN-C2');c2nav.dataset.section='c2';c2nav.append(element('span','C21 / C22 · เปรียบเทียบสองหน่วย'));c2nav.onclick=()=>selectSection('c2');document.querySelector('nav [data-section="chn"]').after(c2nav);
const selectBeforeUnits=selectSection;selectSection=function(next){if(next==='chn'){eventUnit='CHN-C1';view=eventUnit}selectBeforeUnits(next)};
const c1nav=document.querySelector('nav [data-section="chn"]');c1nav.replaceChildren(document.createTextNode('CHN-C1'),element('span','AAH เทียบ CAH รายปี'));
const renderBeforeC2=render;render=function(){if(section!=='c2'){renderBeforeC2();if(section==='chn'){$('unitTabs').hidden=true;$('title').textContent='CHN-C1'}return}$('chnPanel').hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;renderC2()};
const sizing=element('style');sizing.textContent=`.layout{width:100%;max-width:none;margin:0;grid-template-columns:215px minmax(0,1fr)}main{width:100%;padding:24px;min-width:0}.card strong,.card .label{font-size:1.15rem}.card .rate,.card .annual-value{font-size:2rem}.card p{font-size:1.1rem}.card small{font-size:1rem}table,.fit-event-table{font-size:1rem}th,th button,.fit-event-table th,.fit-event-table th button{font-size:1rem}.tag,.kind-label{font-size:.9rem}h2{font-size:1.25rem}.note,.chn-explainer,.legend{font-size:.95rem}.availability-scroll{overflow:auto;padding:16px}.availability-bars{display:block;width:100%;min-width:1000px}.maintenance-line{padding:8px 20px;font-size:1rem}.maintenance-line a{color:#765319}.c2-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:24px}.c2-unit{min-width:0}.c2-unit>h2{padding:14px 0;font-size:1.6rem}.c2-unit .cards{grid-template-columns:repeat(2,minmax(0,1fr))}.c2-unit .annual-scroll{overflow:auto}.c2-unit .annual-month-chart,.c2-unit .annual-timeline{min-width:900px}.c2-unit .heading{flex-wrap:wrap}.c2-unit table{min-width:1100px}@media(max-width:1000px){.layout{grid-template-columns:165px minmax(0,1fr)}.c2-split{grid-template-columns:1fr}}@media(max-width:680px){.layout{grid-template-columns:1fr}main{padding:14px}}`;
sizing.textContent+=`.numeric{font-size:1rem}.heading h2{font-size:1.25rem}.event-tools input,.event-tools select,.event-tools button{font-size:1rem}.c2-unit .tablewrap{overflow-x:auto}.c2-unit table,.c2-unit .fit-event-table{min-width:1000px!important}.c2-unit .annual-month-chart,.c2-unit .annual-timeline{min-width:900px!important}`;
sizing.textContent+=`
.availability-years{padding:16px;display:grid;gap:16px}
.availability-year{border:1px solid #d9e3ef;border-radius:14px;padding:16px}
.year-tone-0{background:#eaf4fc}.year-tone-1{background:#f1edfb}
.availability-year>h3{margin:0 0 12px;font-size:1.45rem}
.availability-pair,.c2-topic-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px}
.availability-unit,.c2-topic-unit{min-width:0}
.availability-unit h4{margin:0 0 6px;font-size:1.15rem;color:#25476b}
.paired-year-chart{width:100%;height:auto;display:block}
.year-work{font-size:.9rem;color:#775617;margin:0 0 4px}
.year-coverage{color:#5b6e83}
.c2-topic-grid{padding:16px}
.c2-topic-unit>h3{margin:0 0 12px;font-size:1.2rem;color:#315574}
.c2-topic-unit .cards{grid-template-columns:repeat(2,minmax(0,1fr))}
.c2-topic-unit .annual-scroll{padding:4px;overflow:hidden}
.c2-topic-unit .annual-month-chart,.c2-topic-unit .annual-timeline{min-width:0!important;width:100%;height:auto}
.c2-topic-unit .tablewrap,.tablewrap{overflow-x:hidden;max-width:100%}
table,.fit-event-table,.c2-unit table,.c2-unit .fit-event-table{min-width:0!important;max-width:100%;width:100%;table-layout:fixed}
table th,table td,table th button,table .numeric{font-size:.78rem;line-height:1.45;padding:8px 5px;white-space:normal!important;overflow-wrap:anywhere}
table .tag,table .kind-label{font-size:.72rem}
.c2-topic-unit .fit-event-table th:nth-child(1){width:4%}
.c2-topic-unit .fit-event-table th:nth-child(2),.c2-topic-unit .fit-event-table th:nth-child(3){width:8%}
.c2-topic-unit .fit-event-table th:nth-child(4),.c2-topic-unit .fit-event-table th:nth-child(5){width:12%}
.c2-topic-unit .fit-event-table th:nth-child(6),.c2-topic-unit .fit-event-table th:nth-child(7){width:8%}
.c2-topic-unit .fit-event-table th:nth-child(8){width:10%}
.c2-topic-unit .fit-event-table th:nth-child(9){width:30%}
.c2-topic-unit .event-tools{margin:0 0 10px;padding:9px;gap:6px}
.c2-topic-unit .event-tools input,.c2-topic-unit .event-tools select,.c2-topic-unit .event-tools button{font-size:.78rem}
@media(max-width:1000px){.availability-pair,.c2-topic-grid{grid-template-columns:1fr}}
`;
sizing.textContent+=`.availability-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:16px 20px 0}.availability-controls select{font:inherit;padding:7px 12px;border:1px solid #cbd7e5;border-radius:8px;background:white}.availability-all{display:flex;align-items:center;gap:8px;cursor:pointer}.availability-all input{width:19px;height:19px;accent-color:#418bb4}.paired-year-chart text{pointer-events:none}`;
sizing.textContent+=`.availability-pair.availability-single-year{grid-template-columns:minmax(0,1fr);gap:14px}.availability-years{padding:12px;gap:12px}.availability-year{padding:12px}.availability-year>h3{margin-bottom:8px}.availability-unit h4{font-size:1rem;margin-bottom:2px}.availability-unit .year-coverage{display:block;font-size:.8rem}.availability-controls{padding-top:12px}.paired-year-chart{margin:0}`;
sizing.textContent+=`.availability-pair.availability-single-year{grid-template-columns:repeat(2,minmax(0,1fr))}.vertical-year-chart{max-height:340px;width:100%;height:auto}@media(max-width:760px){.availability-pair.availability-single-year{grid-template-columns:1fr}}`;
sizing.textContent+=`.continuous-years-scroll{overflow-x:auto;padding:12px}.continuous-years-chart{display:block;width:100%;min-width:1100px;height:auto;max-height:none}`;
sizing.textContent+=`.c2-topic-grid.c2-only{grid-template-columns:minmax(0,1fr)}.c2-only .cards{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.c2-only .event-tools input{flex-basis:260px}`;
document.head.append(sizing);
if(records.length)render();