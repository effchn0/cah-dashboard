/* Annual availability, maintenance provenance and CHN-C2 comparison. */
chnMode='annual';
let availabilityAllYears=false;
let c2Display='C2';
let annualAxisCut=false;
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
function annualChartScale(rows,cut){
 const max=Math.ceil(Math.max(8784,...rows.map(r=>(r.aah??0)+(r.po??0)+(r.up??0)),...rows.map(r=>r.cah??0))/500)*500;
 const anchors=rows.flatMap(r=>[r.aah,r.cah]).filter(v=>v!==null&&Number.isFinite(v)&&v>0);
 const min=cut&&anchors.length?Math.max(0,Math.floor(Math.min(...anchors)*.8/500)*500):0;
 return {min,max};
}
function availabilityBars(host,units,years){
 const panel=annualPanel('AAH / PO / UO จริง และเป้าหมาย CAH รายปี'),ordered=[...new Set(years)].sort((a,b)=>+a-+b);
 const rows=records.filter(r=>units.includes(r.unit)&&ordered.includes(r.year)),bounds=annualChartScale(rows,annualAxisCut);
 const controls=element('div',undefined,'availability-controls'),toggle=element('label',undefined,'availability-all'),box=element('input');box.type='checkbox';box.checked=annualAxisCut;box.setAttribute('aria-label','ตัดแกน Y เพื่อขยายช่วงบน');box.onchange=()=>{annualAxisCut=box.checked;render()};
 toggle.append(box,document.createTextNode('ตัดแกน Y เพื่อขยายช่วงบน'));controls.append(toggle,element('span',bounds.min?'แกน Y เริ่มที่ '+f(bounds.min,0)+' ชั่วโมง · ตัดช่วง 0–'+f(bounds.min,0)+' ชั่วโมง':'แสดงแกน Y เต็ม เริ่มที่ 0 ชั่วโมง','axis-range'));panel.append(controls);
 const left=76,bottom=330,plotHeight=280,chartWidth=Math.max(360,(host.clientWidth||1200)-26),yearWidth=(chartWidth-left-14)/Math.max(1,ordered.length),slot=(yearWidth-8)/units.length;
 const svg=svgEl('svg',{viewBox:'0 0 '+chartWidth+' 530',width:chartWidth,height:530,class:'continuous-years-chart',role:'img','aria-label':'แกน X ปี แกน Y ชั่วโมง · กราฟแท่งสะสม AAH PO UO และเป้าหมาย CAH'+(bounds.min?' ตัดแกนต่ำกว่า '+bounds.min+' ชั่วโมง':'')});
 const yHour=h=>bottom-(h-bounds.min)/(bounds.max-bounds.min)*plotHeight;
 svg.append(svgEl('text',{x:12,y:30,'font-size':14,fill:'#34516c'},'ชั่วโมง'),svgEl('line',{x1:left-8,x2:left-8,y1:50,y2:bottom,stroke:'#52677d'}));
 for(let i=0;i<=5;i++){const h=bounds.min+(bounds.max-bounds.min)*i/5,y=yHour(h);svg.append(svgEl('line',{x1:left-8,x2:chartWidth-18,y1:y,y2:y,stroke:'#e1e8f1'}),svgEl('text',{x:left-16,y:y+4,'text-anchor':'end','font-size':14,fill:'#52677d'},f(h,0)))}
 if(bounds.min)svg.append(svgEl('path',{d:'M '+(left-14)+' '+(bottom-9)+' l 12 6 m -12 0 l 12 6',fill:'none',stroke:'#182d43','stroke-width':2,class:'axis-break'}));
 ordered.forEach((year,yi)=>{
  const gx=left+yi*yearWidth;
  units.forEach((unit,ui)=>{
   const cx=gx+4+slot*(ui+.5),w=Math.min(60,slot*.62),x=cx-w/2,r=rows.find(r=>r.unit===unit&&r.year===year);
   svg.append(svgEl('text',{x:cx,y:355,'text-anchor':'middle','font-size':19,'font-weight':700,fill:colors(unit)},unit.replace('CHN-','')));
   const job=maintenanceFor(unit,year).map(j=>j.label).join(' · '),words=job.match(/.{1,20}(?:\s|$)|.{1,20}/g)||[];
   words.slice(0,2).forEach((t,i)=>svg.append(svgEl('text',{x:cx,y:485+i*15,'text-anchor':'middle','font-size':14,fill:'#76582a'},t.trim())));
   if(!r){svg.append(svgEl('text',{x:cx,y:220,'text-anchor':'middle','font-size':14,fill:'#64768b'},'ไม่มีข้อมูล'));return}
   let offset=0,overflow=0;
   [['AAH',r.aah,'#418bb4'],['PO',r.po,'#d3a34b'],['UO',r.up,'#ce6062']].forEach(([label,h,color])=>{
    const lower=offset,upper=offset+(h??0),visibleLower=Math.max(bounds.min,lower),visibleUpper=Math.min(bounds.max,upper);
    const height=h===null?0:Math.max(0,yHour(visibleLower)-yHour(visibleUpper)),y=yHour(visibleUpper);
    const text=label+' '+(h===null?'ไม่มีข้อมูล':annualNumber(h));
    if(h!==null){if(height>0){const rect=svgEl('rect',{x,y,width:w,height,fill:color,'data-series':label});rect.append(svgEl('title',{},unit+' '+year+' · '+text));svg.append(rect)}offset=upper}
    const inside=h!==null&&height>=62,ty=inside?y+height/2-14:410+overflow++*22;
    const lines=inside?[label,f(h/24,2)+' วัน',f(h,2)+' ชม.']:[label+' '+(h===null?'ไม่มีข้อมูล':f(h,2)+' ชม.')];
    lines.forEach((line,i)=>{const text=svgEl('text',{x:cx,y:ty+i*15,'text-anchor':'middle','font-size':13,'font-weight':600,fill:inside?(label==='PO'?'#362b17':'white'):(label==='UO'?'#a53e43':'#315574'),class:inside?'segment-label-inside':'segment-label-below'},line);text.append(svgEl('title',{},unit+' '+year+' · '+label+' '+annualNumber(h)));svg.append(text)});

   });
   if(r.cah!==null&&r.cah>=bounds.min){const cy=yHour(r.cah),marker=svgEl('line',{x1:x-8,x2:x+w+8,y1:cy,y2:cy,stroke:'#152b42','stroke-width':2,'stroke-dasharray':'6 3',class:'cah-marker'});marker.append(svgEl('title',{},unit+' '+year+' CAH '+annualNumber(r.cah)));svg.append(marker)}
   svg.append(svgEl('text',{x:cx,y:464,'text-anchor':'middle','font-size':14,fill:'#152b42'},'CAH '+f(r.cah,2)+' ชม.'));
   if(!r.final)svg.append(svgEl('text',{x:cx,y:447,'text-anchor':'middle','font-size':12,fill:'#64768b'},'สะสม '+r.months+'/12 เดือน'));
  });
  svg.append(svgEl('text',{x:gx+(yearWidth-3)/2,y:380,'text-anchor':'middle','font-size':22,'font-weight':700,fill:'#182d43'},year));
 });
 svg.querySelectorAll('text').forEach(label=>{const x=Number(label.getAttribute('x'));if(x<left)return;const yearLabel=Number(label.getAttribute('y'))===380,maxWidth=yearLabel?yearWidth-6:slot-6,font=Number(label.getAttribute('font-size')||14),estimate=(label.textContent||'').length*font*.62;if(estimate>maxWidth&&maxWidth>0){label.setAttribute('textLength',maxWidth);label.setAttribute('lengthAdjust','spacingAndGlyphs')}const tip=svgEl('title',{},label.textContent);label.append(tip)});
 const scroll=element('div',undefined,'continuous-years-scroll');scroll.append(svg);const legend=element('div',undefined,'legend');[['AAH','#418bb4'],['Planned Outage','#d3a34b'],['Unplanned Outage','#ce6062'],['CAH (เส้นประ)','#152b42']].forEach(([name,color])=>{const item=element('span','● '+name);item.style.color=color;legend.append(item)});panel.append(scroll,legend,element('p','แกน X = ปี · แกน Y = ชั่วโมง · C2 รวมแสดง C21 และ C22 คู่กันปีละ 2 แท่ง ส่วน C1 หรือหน่วยเดี่ยวปีละ 1 แท่ง · สะสม AAH → PO → UO · เส้นประ = CAH · เมื่อตัดแกน ความสูงแสดงเฉพาะช่วงที่เหลือ แต่ตัวเลขยังเป็นยอดจริงทั้งหมด','note'));host.append(panel);
}
const annualBeforeMaintenance=renderCHNAnnual;
renderCHNAnnual=function(host,rows){annualBeforeMaintenance(host,rows);const r=rows.find(r=>r.year===chnYear)||rows.at(-1);if(r)maintenanceLine(host,eventUnit,r.year)};
renderCHN=function(){renderC2()};
function renderC2(){
 const host=$('chnPanel');host.replaceChildren();$('unitTabs').hidden=true;
 const isC1=section==='chn',units=isC1?['CHN-C1']:c2Display==='C2'?['CHN-C21','CHN-C22']:[c2Display],years=[...new Set(records.filter(r=>units.includes(r.unit)).map(r=>r.year))].sort();
 if(!years.length){host.append(element('p','ยังไม่มีข้อมูล '+(isC1?'CHN-C1':'CHN-C2'),'empty'));return}
 if(!years.includes(chnYear))chnYear=years.at(-1);
 const control=element('div',undefined,'filters'),pick=element('select'),displayField=element('div',undefined,'unit-tabs plant-unit-tabs');
 if(!isC1){
  displayField.setAttribute('role','tablist');displayField.setAttribute('aria-label','แสดงหน่วยผลิต CHN-C2');
  [['C2','C2 (C21+C22)'],['CHN-C21','C21'],['CHN-C22','C22']].forEach(([value,label])=>{
   const button=element('button',label,c2Display===value?'active':'');button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(c2Display===value));button.setAttribute('aria-controls','chnPanel');button.dataset.unitView=value;
   button.onclick=()=>{c2Display=value;render()};
   button.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...displayField.children],i=buttons.indexOf(button),target=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;buttons[target].focus();buttons[target].click()};
   displayField.append(button);
  });host.append(displayField);
 }
 pick.setAttribute('aria-label','ปีรายละเอียด '+(isC1?'CHN-C1':'CHN-C2'));
 years.slice().reverse().forEach(y=>pick.add(new Option(y,y)));pick.value=chnYear;
 pick.onchange=()=>{chnYear=pick.value;renderCHN()};
 control.append(element('strong','ปีรายละเอียด'),pick,floodControl());host.append(control);
 availabilityBars(host,units,years);
 const previousUnit=eventUnit,parts=[];
 try{
  units.forEach(unit=>{
   const side=element('section'),rows=records.filter(r=>r.unit===unit&&r.year===chnYear);
   if(rows.length){eventUnit=unit;renderCHNAnnual(side,rows);renderCHNTop(side,rows[0])}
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
 $('title').textContent=isC1?'CHN-C1':c2Display==='C2'?'CHN-C2 · C2 (C21+C22)':'CHN-C2 · '+c2Display.replace('CHN-','');
 $('intro').textContent=(isC1?'แสดงข้อมูล CHN-C1 ทุกปีที่มีข้อมูล':c2Display==='C2'?'แสดง C21 และ C22 คู่กันในแต่ละปี':'แสดงข้อมูล '+c2Display+' ทุกปีที่มีข้อมูล')+' · รายละเอียดปี '+chnYear;
 polishCharts();
}
const c2nav=element('button','CHN-C2');c2nav.dataset.section='c2';c2nav.append(element('span','C21 / C22 · เปรียบเทียบสองหน่วย'));c2nav.onclick=()=>selectSection('c2');document.querySelector('nav [data-section="chn"]').after(c2nav);
const selectBeforeUnits=selectSection;selectSection=function(next){if(next==='chn'){eventUnit='CHN-C1';view=eventUnit}selectBeforeUnits(next)};
const c1nav=document.querySelector('nav [data-section="chn"]');c1nav.replaceChildren(document.createTextNode('CHN-C1'),element('span','AAH เทียบ CAH รายปี'));
const renderBeforeC2=render;render=function(){
 if(!['chn','c2'].includes(section)){renderBeforeC2();return}
 if(section==='chn')eventUnit='CHN-C1';
 $('chnPanel').hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;
 document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;renderC2();
};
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
sizing.textContent+=`.continuous-years-scroll{overflow-x:auto;padding:12px}.continuous-years-chart{display:block;width:auto;height:740px;max-width:none;max-height:none}`;
sizing.textContent+=`.c2-topic-grid.c2-only{grid-template-columns:minmax(0,1fr)}.c2-only .cards{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.c2-only .event-tools input{flex-basis:260px}`;
sizing.textContent+=`.plant-unit-tabs{margin:4px 0 16px;display:flex;gap:10px;flex-wrap:wrap}.plant-unit-tabs button{padding:10px 20px;min-width:90px;font-size:1rem}.plant-unit-tabs button[aria-selected=true]{font-weight:700}`;
sizing.textContent+=`.c2-topic-grid .card{padding:8px 11px;border-radius:10px}.c2-topic-grid .card strong{font-size:.95rem}.c2-topic-grid .card .annual-value{font-size:1.35rem;margin:2px 0;line-height:1.3}.c2-topic-grid .card small{font-size:.8rem}.c2-topic-grid .cards{gap:8px;margin-bottom:4px}.c2-topic-grid{padding:12px}.fit-event-table th,.fit-event-table th button{font-size:.68rem;line-height:1.3;padding:6px 3px}.axis-range{font-size:.85rem;color:#52677d}`;
sizing.textContent+=`.continuous-years-scroll{overflow-x:hidden;padding:12px;width:100%;min-width:0}.continuous-years-chart{display:block;width:100%;max-width:100%;min-width:0!important;height:auto;max-height:none}`;
document.head.append(sizing);
if(records.length)render();