/* Annual availability, maintenance provenance and CHN-C2 comparison. */
chnMode='annual';
let availabilityAllYears=false;
let c2Display='C2';
let annualAxisCut=false;
let annualPlanRows=[];
function applyAnnualPlanRows(rows){annualPlanRows=Array.isArray(rows)?rows:[];if(['chn','c2'].includes(section))render()}
const maintenanceSources={
 'CHN-C21':{id:'libfile_e8e4ced717d081918e8353a3bd9ebb37',name:'EGATIF · GT21 LTSA Performance',years:{2021:'2nd MO',2022:'7th CI',2023:'8th CI',2024:'9th CI',2025:'3rd MO'}},
 'CHN-C22':{id:'libfile_957b52fb58908191b8c87c969bd581a4',name:'EGATIF · GT22 LTSA Performance',years:{2021:'2nd MO',2022:'7th CI',2023:'8th CI',2024:'9th CI',2026:'3rd MO / Retest (ปีทดสอบ)'}}
};
function maintenanceFor(unit,year){
 const plan=annualPlanRows.find(r=>r.unit===unit&&String(r.year)===String(year));
 if(plan?.scope)return [{label:plan.scope,source:'CAH DB · Summary_ContractPlan · ประวัติงานรายปี',id:plan.source_id}];
 const source=maintenanceSources[unit],confirmed=source?.years[year];
 const text=annualEvents(unit,year).filter(e=>eventKind(e)==='plan').map(e=>e.description).join(' ');
 const labels=[];if(/\bCI\b|Combustion Inspection/i.test(text))labels.push('CI');if(/Major Overhaul|Major Inspection/i.test(text))labels.push('MO');if(/\bSVT\b|Safety valve/i.test(text))labels.push('SVT');if(/Hydrostatic|\bHydro\b/i.test(text))labels.push('Hydrostatic Test');if(/DCIS|DCIS Upgrade/i.test(text))labels.push('DCIS Upgrade');if(/Warranty/i.test(text))labels.push('Warranty');if(/Performance Test|LTSA Test|Retest/i.test(text))labels.push('Performance Test');
 if(labels.length)return [{label:labels.join(' + ')+' (Event)',source:'CHN Events · ข้อความเหตุการณ์ในปี'}];
 return confirmed?[{label:confirmed,source:source.name,id:source.id}]:[];
}
function maintenanceLine(){ /* Maintenance is shown inside the annual charts. */ }
/* Report-hour reconciliation: no changes to AAH, POH, UOH or contract targets. */
const PH_BALANCE_COLORS={unaccounted:'#a0a8b2',remaining:'#dce4ec',outside:'#f1f3f5'};
const PH_BALANCE_LEGEND=[['■ Unaccounted Hours',PH_BALANCE_COLORS.unaccounted],['■ Remaining PH',PH_BALANCE_COLORS.remaining],['□ นอกช่วงรายงาน (COD)', '#a6adb6']];
const PH_BALANCE_NOTE='Unaccounted Hours = PH ในช่วงรายงาน − (AAH + POH + UOH) เฉพาะค่าบวก; ต่างจากการปัดเศษ AH ไม่เกิน 0.005 ชม. แสดงเป็นศูนย์ · ส่วนต่างจากข้อมูลต่างฐานยังไม่ถือเป็นเหตุการณ์หยุดเครื่อง · เกิน PH แสดงแยก ไม่ปรับยอดจริง · Remaining PH คือช่วงหลังงวดล่าสุด ไม่ใช่ชั่วโมงสูญหาย · ฐานตรวจปีแรก C1 ปี 2008 และ C21/C22 ปี 2014 ใช้ 15 ก.ค.–31 ธ.ค. 4,080 ชม. ตามผลตรวจ AH/Event; ดู CHN_Hours_Recheck · หากรายงานเดือนปัจจุบันมีข้อมูลแต่ไม่มีวันตัดงวด ใช้ยอดชั่วโมงเดือนนั้นเป็นตัวประมาณงวดและระบุไว้ · UH แผนรวมตามสัญญา = PH − CAH เป็นคนละตัวแปร';
function reportPH(year,month=null){const y=+year;if(!Number.isInteger(y)||y<1900)return null;return month===null?(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/3600000:(Date.UTC(y,month+1,1)-Date.UTC(y,month,1))/3600000}
function reportCODMonth(r){return (+r?.year===2008&&r.unit==='CHN-C1'||+r?.year===2014&&['CHN-C21','CHN-C22','CHN-C2'].includes(r.unit))?6:null}
function reportCODDateUTC(r){const m=reportCODMonth(r);return m===null?null:Date.UTC(+r.year,m,15)}
function reportMonthKnown(m){return !!m&&[m.aah,m.po,m.up].every(v=>Number.isFinite(v)&&v>=0)}
function reportHourBalance(r){
 const ph=reportPH(r?.year),empty={ph,reported:null,reportPH:null,unaccounted:null,remaining:null,outside:null,over:null,estimated:false};
 if(!r||!Number.isFinite(ph)||r.missing||+r.year>CURRENT||![r.aah,r.po,r.up].every(v=>Number.isFinite(v)&&v>=0))return empty;
 const y=+r.year,reported=r.aah+r.po+r.up,cod=reportCODMonth(r),outside=cod===null?0:(reportCODDateUTC(r)-Date.UTC(y,0,1))/3600000;
 if(cod===null&&(r.scope==='COD partial'||r.prior?.scope==='COD partial'))return {...empty,reported};
 let elapsed=ph,estimated=false;
 if(y===CURRENT){const currentMonth=+new Intl.DateTimeFormat('en',{month:'numeric',timeZone:'Asia/Bangkok'}).format(new Date())-1,months=r.monthly||[],last=months.map(reportMonthKnown).lastIndexOf(true);if(last<0||last>currentMonth)return {...empty,reported,outside};elapsed=(Date.UTC(y,last+1,1)-Date.UTC(y,0,1))/3600000;if(last===currentMonth){const m=months[last],monthPH=reportPH(y,last),accounted=m.aah+m.po+m.up;if(accounted>monthPH+.01)return {...empty,reported,outside};elapsed=(Date.UTC(y,last,1)-Date.UTC(y,0,1))/3600000+Math.min(monthPH,accounted);estimated=true}}
 const reportPHours=Math.max(0,elapsed-outside),rawDelta=reportPHours-reported,delta=Math.abs(rawDelta)<.00501?0:rawDelta;
 return {ph,reported,reportPH:reportPHours,unaccounted:Math.max(0,delta),remaining:Math.max(0,ph-elapsed),outside,over:Math.max(0,-delta),estimated};
}
function reportBalanceSegments(r){const b=reportHourBalance(r);return [['Unaccounted Hours',b.unaccounted,PH_BALANCE_COLORS.unaccounted],['Remaining PH',b.remaining,PH_BALANCE_COLORS.remaining],['นอกช่วงรายงาน (COD)',b.outside,PH_BALANCE_COLORS.outside]].filter(([,v])=>Number.isFinite(v)&&v>0)}
function reportMonthlyBalance(r,i,actual){
 const ph=reportPH(r?.year,i),none={reported:null,unaccounted:null,remaining:null,outside:null,over:null};
 if(!Number.isFinite(ph)||!r)return none;
 const year=+r.year,monthStart=Date.UTC(year,i,1),codStart=reportCODDateUTC(r),known=reportMonthKnown(actual),reported=known?actual.aah+actual.po+actual.up:null;
 const outside=codStart===null?0:Math.max(0,Math.min(ph,(codStart-monthStart)/3600000));
 const b=reportHourBalance(r),before=(monthStart-Date.UTC(year,0,1))/3600000;
 if(!Number.isFinite(b.remaining))return {...none,reported,outside};
 const elapsedCalendar=Math.min(ph,Math.max(0,b.ph-b.remaining-before)),elapsed=Math.max(0,elapsedCalendar-outside),remaining=ph-elapsedCalendar;
 if(outside===ph&&(!known||reported===0))return {...none,reported,unaccounted:0,remaining,outside,over:0};
 if(!known)return {...none,remaining,outside};
 const rawDelta=elapsed-reported,delta=Math.abs(rawDelta)<.00501?0:rawDelta;
 return {reported,unaccounted:Math.max(0,delta),remaining,outside,over:Math.max(0,-delta)};
}
function annualChartScale(rows,cut){
 const max=Math.ceil(Math.max(8784,...rows.map(r=>(r.aah??0)+(r.po??0)+(r.up??0)),...rows.map(r=>r.cah??0))/500)*500;
 const anchors=rows.flatMap(r=>[r.aah,r.cah]).filter(v=>v!==null&&Number.isFinite(v)&&v>0);
 const min=cut&&anchors.length?Math.max(0,Math.floor(Math.min(...anchors)*.8/500)*500):0;
 return {min,max};
}
function annualOutagePlan(r){
 if(!r)return {ph:null,uh:null,po:null,uo:null,status:'MISSING',basis:'ไม่มีข้อมูล'};
 const year=Number(r.year),calendarPH=(year%4===0&&(year%100!==0||year%400===0)?366:365)*24;
 const plan=annualPlanRows.find(p=>p.unit===r.unit&&Number(p.year)===year);
 const partial=!!plan&&(plan.status==='PARTIAL'||(/partial/i.test(plan.scope||'')&&!Number.isFinite(plan.ph)));
 const ph=partial?null:calendarPH,uh=ph!==null&&Number.isFinite(r.cah)?ph-r.cah:null;
 const explicit=Number.isFinite(r.contractPo);
 // A documented POH belongs to its unit/year even when an annual CAH adjustment differs.
 const documentedPO=plan&&Number.isFinite(plan.po)&&plan.status!=='PARTIAL';
 const po=explicit?r.contractPo:documentedPO?plan.po:null;
 const differentCAH=plan&&Number.isFinite(plan.cah)&&Number.isFinite(r.cah)&&Math.abs(plan.cah-r.cah)>=.001;
 let basis=explicit?'POH ตามสัญญาที่ระบุ':documentedPO?plan.basis||'Table I ตาม CAH DB':'ยังไม่มี POH แผนที่ตรงกับ Unit / ปี';
 if(documentedPO&&differentCAH)basis+=' · CAH ในตารางสัญญา '+f(plan.cah,0)+' ชม. ต่างจาก CAH รายปี '+f(r.cah,0)+' ชม.; คง POH จากเอกสารตาม Unit/ปี';
 if(partial)basis+=' · ปีสัญญาไม่เต็มปี ยังไม่คำนวณ PH/UOH จนยืนยันช่วงเวลา';
 return {ph,uh,po,uo:uh!==null&&po!==null?uh-po:null,status:explicit?'DOCUMENT':documentedPO?plan.status||'DOCUMENT':partial?'PARTIAL':'MISSING',basis,source:documentedPO?plan.source_id:null};
}
function availabilityBars(host,units,years,sourceRows=records,impactChart=null){
 const panel=annualPanel('AAH / PO / UO จริง และเป้าหมาย CAH รายปี'),ordered=[...new Set(years.map(String))].sort((a,b)=>+a-+b);
 const rows=sourceRows.filter(r=>units.includes(r.unit)&&ordered.includes(String(r.year))),bounds=annualChartScale(rows,annualAxisCut);
 const controls=element('div',undefined,'availability-controls'),toggle=element('label',undefined,'availability-all'),box=element('input');box.type='checkbox';box.checked=annualAxisCut;box.setAttribute('aria-label','ตัดแกน Y เพื่อขยายช่วงบน');box.onchange=()=>{annualAxisCut=box.checked;render()};
 toggle.append(box,document.createTextNode('ตัดแกน Y เพื่อขยายช่วงบน'));controls.append(toggle,element('span',bounds.min?'แกน Y เริ่มที่ '+f(bounds.min,0)+' ชั่วโมง · ตัดช่วง 0–'+f(bounds.min,0)+' ชั่วโมง':'แสดงแกน Y เต็ม เริ่มที่ 0 ชั่วโมง','axis-range'));if(!impactChart)panel.append(controls);
 const left=impactChart?Number(impactChart.dataset.chartLeft):112,right=impactChart?Number(impactChart.dataset.chartRight):14,bottom=330,plotHeight=260,chartWidth=impactChart?Number(impactChart.dataset.chartWidth):Math.max(360,(host.clientWidth||1200)-26),yearWidth=(chartWidth-left-right)/Math.max(1,ordered.length),slot=yearWidth/units.length;
 const svg=svgEl('svg',{viewBox:'0 0 '+chartWidth+' 345',width:chartWidth,height:345,class:'continuous-years-chart',role:'img','aria-label':'แกน X ปี แกน Y ชั่วโมง · กราฟแท่งสะสม AAH PO UO และเป้าหมาย CAH'});
 const yHour=h=>bottom-(h-bounds.min)/(bounds.max-bounds.min)*plotHeight;
 svg.append(svgEl('text',{x:12,y:30,'font-size':14,fill:'#34516c'},'ชั่วโมง'),svgEl('line',{x1:left,x2:left,y1:70,y2:bottom,stroke:'#52677d'}));
 for(let i=0;i<=5;i++){const h=bounds.min+(bounds.max-bounds.min)*i/5,y=yHour(h);svg.append(svgEl('line',{x1:left,x2:chartWidth-right,y1:y,y2:y,stroke:'#e1e8f1'}),svgEl('text',{x:left-12,y:y+4,'text-anchor':'end','font-size':14,fill:'#52677d'},f(h,0)))}
 if(bounds.min)svg.append(svgEl('path',{d:'M '+(left-6)+' '+(bottom-9)+' l 12 6 m -12 0 l 12 6',fill:'none',stroke:'#182d43','stroke-width':2,class:'axis-break'}));
 const columns=[];
 ordered.forEach((year,yi)=>{
  units.forEach((unit,ui)=>{
   const cx=left+yi*yearWidth+slot*(ui+.5),w=Math.min(60,slot*.62),x=cx-w/2,r=rows.find(r=>r.unit===unit&&String(r.year)===year);
   columns.push({year,unit,r});
   if(units.length>1)svg.append(svgEl('text',{x:cx,y:24,'text-anchor':'middle','font-size':15,'font-weight':700,fill:colors(unit)},unit.replace('CHN-','')));
   const job=maintenanceFor(unit,year).map(j=>j.label).join(' · ');
   if(job){const label=svgEl('text',{x:cx,y:units.length>1?44:28,'text-anchor':'middle','font-size':12,fill:'#76582a'},job);if(job.length*7>slot-6){label.setAttribute('textLength',Math.max(10,slot-6));label.setAttribute('lengthAdjust','spacingAndGlyphs')}label.append(svgEl('title',{},job));svg.append(label)}
   if(!r){svg.append(svgEl('text',{x:cx,y:220,'text-anchor':'middle','font-size':12,fill:'#64768b'},'ไม่มีข้อมูล'));return}
   let offset=0;
   [['AAH',r.aah,'#418bb4'],['PO',r.po,'#d3a34b'],['UO',r.up,'#ce6062'],...reportBalanceSegments(r)].forEach(([label,h,color])=>{
    const lower=offset,upper=offset+(h??0),visibleLower=Math.max(bounds.min,lower),visibleUpper=Math.min(bounds.max,upper);
    const height=h==null?0:Math.max(0,yHour(visibleLower)-yHour(visibleUpper)),y=yHour(visibleUpper);
    if(h!=null){if(height>0){const rect=svgEl('rect',{x,y,width:w,height,fill:color,'data-series':label});rect.append(svgEl('title',{},unit+' '+year+' · '+label+' '+annualNumber(h)));svg.append(rect)}offset=upper}
   });
   if(r.cah!=null&&r.cah>=bounds.min&&r.cah<=bounds.max){const cy=yHour(r.cah),marker=svgEl('line',{x1:x-5,x2:x+w+5,y1:cy,y2:cy,stroke:'#152b42','stroke-width':2,'stroke-dasharray':'6 3',class:'cah-marker'});marker.append(svgEl('title',{},unit+' '+year+' CAH '+annualNumber(r.cah)));svg.append(marker)}
  });

 });
 const frame=element('div',undefined,'continuous-years-scroll');if(impactChart){frame.classList.add('impact-aligned-frame');frame.style.padding='0 12px 12px';frame.style.boxSizing='border-box';impactChart.style.margin='0';impactChart.style.padding='0';frame.append(impactChart)}else frame.append(svg);
 const table=element('table',undefined,'annual-aligned-table');table.setAttribute('aria-label','รายละเอียดชั่วโมงและสถานะ CAH ตรงกับแท่งกราฟแต่ละปี');
 const colgroup=element('colgroup');[left,...columns.map(()=>slot),right].forEach(width=>{const col=element('col');col.style.width=(width/chartWidth*100)+'%';colgroup.append(col)});table.append(colgroup);
 const head=element('thead'),hr=element('tr'),corner=element('th','ชั่วโมง');corner.setAttribute('scope','col');if(units.length>1)corner.setAttribute('rowspan','2');hr.append(corner);
 ordered.forEach(year=>{const th=element('th',year);th.setAttribute('scope',units.length>1?'colgroup':'col');th.setAttribute('colspan',String(units.length));hr.append(th)});const edge=element('th','');if(units.length>1)edge.setAttribute('rowspan','2');hr.append(edge);head.append(hr);
 if(units.length>1){const unitRow=element('tr');columns.forEach(c=>{const th=element('th',c.unit.replace('CHN-',''));th.setAttribute('scope','col');unitRow.append(th)});head.append(unitRow)}table.append(head);
 const body=element('tbody');
 const numeric=r=>r!=null&&Number.isFinite(r);
 const contractPO=r=>annualOutagePlan(r).po;
 const valueOf=(r,key)=>{if(!r)return null;if(['reported','reportPH','unaccounted','remaining','outside','over'].includes(key))return reportHourBalance(r)[key];if(['ph','uhPlan','uoPlan'].includes(key)){const p=annualOutagePlan(r);return key==='ph'?p.ph:key==='uhPlan'?p.uh:p.uo}if(key==='excessUo'){const p=annualOutagePlan(r);return numeric(r.up)&&p.uo!==null?Math.max(0,r.up-p.uo):null}if(key==='ratio')return r.valid&&numeric(r.cah)&&r.cah>0&&numeric(r.aah)?r.aah/r.cah*100:null;if(key==='outsideCAH')return r.valid&&numeric(r.aah)&&numeric(r.cah)?Math.max(0,r.aah-r.cah):null;if(key==='gap')return r.valid&&numeric(r.aah)&&numeric(r.cah)?Math.max(0,r.cah-r.aah):null;if(key==='contractPo')return contractPO(r);if(key==='excessPo'){const target=contractPO(r);return numeric(r.po)&&target!==null?Math.max(0,r.po-target):null}return r[key]};
 [['PH (ชม./ปี)','ph'],['CAH เป้าหมาย','cah'],['AAH / CAH (%)','ratio'],['Outside CAH (ชม.)','outsideCAH'],['UH แผนรวม','uhPlan'],['AAH','aah'],['POH จริง','po'],['UOH','up'],['รวมชั่วโมงจริง','reported'],['PH งวดรายงาน','reportPH'],['Unaccounted','unaccounted'],['Remaining PH','remaining'],['นอกช่วง COD','outside'],['เกิน PH','over'],['ครบ/ไม่ครบ CAH','status'],['ขาด CAH (ชม.)','gap'],['Scope งาน','scope'],['POH แผน¹','contractPo'],['UOH แผน¹','uoPlan'],['ที่มาค่าแผน','planBasis'],['POH เกินแผน?','poStatus'],['POH เกิน (ชม.)','excessPo'],['UOH เกิน (ชม.)','excessUo']].forEach(([label,key])=>{
  const tr=element('tr'),heading=element('th',label);tr.dataset.metric=key;heading.setAttribute('scope','row');tr.append(heading);
  const vals=columns.map(c=>valueOf(c.r,key)).filter(numeric),min=vals.length?Math.min(...vals):0,max=vals.length?Math.max(...vals):0;
  columns.forEach(({r,year,unit})=>{
   let value='—',state='',number=null;
   if(key==='scope')value=maintenanceFor(unit,year).map(j=>j.label).join(' · ')||'ยังไม่ระบุ';
   else if(r){
    if(key==='planBasis'){const p=annualOutagePlan(r);value=p.status==='DOCUMENT'?'ตารางเอกสาร':p.status==='REFERENCE_DERIVED'?'คำนวณเทียบฐาน¹':p.status==='DOCUMENT_REFERENCE_PRE2016'?'ตารางอ้างอิงก่อนปี 2016¹':p.status==='PARTIAL'?'ปี COD ไม่เต็มปี':'ยังไม่มีค่าแยก';}
    else if(key==='status'){if(!r.valid||!numeric(r.aah)||!numeric(r.cah))value='ไม่มีข้อมูล';else if(!r.final){value='ยังไม่ครบปี';state='partial'}else {const met=r.aah>=r.cah;value=met?'ครบ CAH':'ไม่ครบ CAH';state=met?'met':'unmet'}}
    else if(key==='poStatus'){const target=contractPO(r);if(target===null)value='—';else if(!numeric(r.po))value='ไม่มีข้อมูล';else {const over=r.po>target,derived=annualOutagePlan(r).status==='REFERENCE_DERIVED';value=over?(derived?'เกินฐานแผน¹':'เกินแผน'):r.final?(derived?'ไม่เกินฐานแผน¹':'ไม่เกินแผน'):'ยังไม่เกิน (สะสม)';state=over?'unmet':r.final?'met':'partial'}}
    else {number=valueOf(r,key);value=number===null?'—':f(number,2)+(key==='ratio'?'%':'')}
   }
   const td=element('td',value,state);td.title=unit+' · '+year+(r&&!r.final?' · สะสม '+r.months+'/12 เดือน':'');if(['contractPo','uoPlan','excessPo','poStatus','excessUo','planBasis'].includes(key))td.title+=' · '+annualOutagePlan(r).basis;
   if(numeric(number)){const ratio=max>min?(number-min)/(max-min):max>0?.5:0,hue=['po','up','gap','excessPo','excessUo'].includes(key)?5:key==='contractPo'?38:205;td.style.backgroundColor='hsl('+hue+' 65% '+(97-ratio*22)+'%)';td.style.color=hue===5?'#762721':'#183f67';td.style.fontWeight=ratio>=.65?'700':'500';td.title+=' · สีเทียบค่าต่ำสุด–สูงสุดในแถวเดียวกัน'}
   if(numeric(number)&&['unaccounted','remaining','outside','over'].includes(key)){td.style.backgroundColor=key==='over'&&number>0?'#fce1e2':key==='unaccounted'&&number>0?'#d9dde3':key==='remaining'&&number>0?'#e4ebf2':key==='outside'&&number>0?'#f1f3f5':'#fff';td.style.color=key==='over'&&number>0?'#a33b40':'#44546a';td.title+=' · '+PH_BALANCE_NOTE}
   tr.append(td);
  });tr.append(element('td',''));body.append(tr);
 });table.append(body);const tableGroups=annualTableGroups(table,columns.length+2);frame.append(tableGroups,table);
 const legend=element('div',undefined,'legend');[['AAH','#418bb4'],['Planned Outage','#d3a34b'],['Unplanned Outage','#ce6062'],...PH_BALANCE_LEGEND,['CAH (เส้นประ)','#152b42']].forEach(([name,color])=>{const item=element('span','● '+name);item.style.color=color;legend.append(item)});
 if(impactChart){table.style.marginTop='0';panel.append(frame,element('p',PH_BALANCE_NOTE,'note'));host.append(panel);return}panel.append(frame,legend,element('p',PH_BALANCE_NOTE,'note'),element('p','Heat map เทียบค่าในแถวเดียวกัน: สีเข้ม = ค่าสูง · ขาด CAH = max(CAH − AAH, 0) ปีไม่ครบเป็นยอดสะสม · PH = วันในปี × 24 · UH แผนรวม = PH − CAH · UOH แผน = UH แผนรวม − POH แผน · ¹ ตารางแยกค่าเอกสารกับค่าคำนวณเทียบฐานไว้อย่างชัดเจน · PH และ CAH ระบุ UH รวม การแยก POH/UOH ใช้ตารางอ้างอิงเพิ่มเติม (ฐาน UOH 184 หรือ 187 ชม.ตามรูปแบบ) · ค่าเทียบฐานไม่ใช่ข้อสรุป Settlement · ปี COD ไม่เทียบแผนปีเต็ม · แผนซ่อมปฏิบัติงาน 9 วันแยกจาก POH ตามตารางสัญญา · ชั่วโมงเกิน = max(จริง − แผน, 0) · Scope งานจาก EGATIF / Event · เส้นประ = CAH','note'));host.append(panel);
}
const annualBeforeMaintenance=renderCHNAnnual;
renderCHNAnnual=function(host,rows){annualBeforeMaintenance(host,rows);const r=rows.find(r=>r.year===chnYear)||rows.at(-1);if(r)maintenanceLine(host,eventUnit,r.year)};
renderCHN=function(){renderC2()};
function renderC2(){if(typeof renderMonthlyAnalysis==='function')renderMonthlyAnalysis();}
const c2nav=element('button','CHN-C2');c2nav.dataset.section='c2';c2nav.append(element('span','รายละเอียดรายเดือน · C21 / C22'));c2nav.onclick=()=>selectSection('c2');document.querySelector('nav [data-section="chn"]').after(c2nav);
const selectBeforeUnits=selectSection;selectSection=function(next){if(next==='chn'){eventUnit='CHN-C1';view=eventUnit}selectBeforeUnits(next)};
const c1nav=document.querySelector('nav [data-section="chn"]');c1nav.replaceChildren(document.createTextNode('CHN-C1'),element('span','รายละเอียดรายเดือน'));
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
sizing.textContent+=`.annual-aligned-table{display:table!important;border-collapse:collapse;border-spacing:0;table-layout:fixed;width:100%;margin:0;font-size:12px}.annual-aligned-table colgroup{display:table-column-group!important}.annual-aligned-table col{display:table-column!important}.annual-aligned-table thead{display:table-header-group!important}.annual-aligned-table tbody{display:table-row-group!important}.annual-aligned-table tr{display:table-row!important}.annual-aligned-table th,.annual-aligned-table td{display:table-cell!important;box-sizing:border-box;text-align:center;padding:7px 2px;font-size:clamp(9px,.85vw,13px);line-height:1.4;border:1px solid #e1e8f1;white-space:normal!important;overflow-wrap:anywhere}.annual-aligned-table tbody th{text-align:left;padding-left:6px;background:#f3f7fb}.annual-aligned-table thead th{background:#f3f7fb}.annual-aligned-table .met{color:#16704a;background:#edf9f1}.annual-aligned-table .unmet{color:#b23d42;background:#fff0f0}.annual-aligned-table .partial{color:#76582a;background:#fff9e9}.annual-aligned-table tr>:last-child{border:0;background:transparent}`;
document.head.append(sizing);
if(records.length)render();
/* Show decisions first; retain all annual details in named groups. */
function annualTableGroups(table,columnCount){
 const definitions=[
  {id:'result',name:'ผล CAH',hint:'ดูว่าแต่ละปีครบเป้าหมายหรือไม่ ขาดหรือมี Outside CAH กี่ชั่วโมง',keys:['status','cah','aah','ratio','gap','outsideCAH']},
  {id:'plan',name:'จริงเทียบแผน',hint:'เปรียบเทียบ POH / UOH จริงกับแผนในปีเดียวกัน พร้อม Scope และที่มาค่าแผน',keys:['scope','poStatus','po','contractPo','excessPo','up','uoPlan','excessUo','cah','uhPlan','planBasis']},
  {id:'balance',name:'ตรวจสอบชั่วโมง',hint:'แยกชั่วโมงที่รายงาน ช่วงเวลาที่ใช้เทียบ และส่วนต่างที่ยังจำแนกไม่ได้',keys:['ph','reportPH','reported','aah','po','up','unaccounted','remaining','outside','over']}
 ];
 const body=table.tBodies[0],rows=new Map([...body.rows].map(row=>[row.dataset.metric,row]));
 const controls=element('div',undefined,'annual-table-controls'),tabs=element('div',undefined,'annual-table-tabs'),description=element('p','','annual-table-description');
 tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','กลุ่มข้อมูลตารางรายปี');
 const buttons=[];
 const choose=id=>{
  const all=id==='all',selected=definitions.find(g=>g.id===id)||definitions[0];
  body.replaceChildren();
  if(all){
   const used=new Set();
   definitions.forEach(group=>{
    const heading=element('tr',undefined,'annual-table-group'),cell=element('th',group.name);cell.colSpan=columnCount;cell.setAttribute('scope','rowgroup');heading.append(cell);body.append(heading);
    group.keys.forEach(key=>{if(rows.has(key)&&!used.has(key)){body.append(rows.get(key));used.add(key)}});
   });
   rows.forEach((row,key)=>{if(!used.has(key))body.append(row)});
  }else selected.keys.forEach(key=>{if(rows.has(key))body.append(rows.get(key))});
  buttons.forEach(({button,key})=>{button.classList.toggle('active',key===id);button.setAttribute('aria-selected',String(key===id))});
  description.textContent=all?'ข้อมูลทั้งหมด แบ่งหัวข้อผล CAH / จริงเทียบแผน / ตรวจสอบชั่วโมง':selected.hint;
  table.setAttribute('aria-label','ตารางรายปี · '+(all?'ข้อมูลทั้งหมด':selected.name));
 };
 for(const group of [...definitions,{id:'all',name:'ดูทั้งหมด'}]){
  const button=element('button',group.name);button.type='button';button.setAttribute('role','tab');button.onclick=()=>choose(group.id);buttons.push({button,key:group.id});tabs.append(button);
 }
 const auditLink=element('a','ผลตรวจข้อมูลรายปี · CHN_Hours_Recheck');auditLink.href='https://docs.google.com/spreadsheets/d/'+ID+'/edit#gid=1812202630';auditLink.target='_blank';auditLink.rel='noopener noreferrer';auditLink.style.cssText='display:inline-block;margin-top:6px;font-size:12px';controls.append(tabs,description,auditLink);choose('result');return controls;
}
const annualGroupStyle=element('style');annualGroupStyle.textContent=`
.annual-table-controls{margin:12px 0 0;padding:12px 14px;background:#f5f8fc;border:1px solid #dbe5ef;border-radius:12px 12px 0 0}.annual-table-tabs{display:flex;gap:6px;flex-wrap:wrap}.annual-table-tabs button{border:1px solid #ccdae7;background:#fff;color:#365670;border-radius:8px;padding:8px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}.annual-table-tabs button.active{background:#173f62;color:#fff;border-color:#173f62}.annual-table-description{margin:8px 0 0;color:#61768b;font-size:12px;line-height:1.5}.annual-aligned-table{margin-top:0!important}.annual-aligned-table th,.annual-aligned-table td{font-size:clamp(10px,.78vw,13px)!important;padding:8px 4px!important;vertical-align:middle}.annual-aligned-table tbody th{color:#25445d;background:#edf3f9;font-weight:650;text-align:left}.annual-aligned-table .annual-table-group th{background:#dce8f3;color:#193d5b;text-align:left;padding:9px 12px!important;font-size:13px!important}.annual-aligned-table tbody tr[data-metric="status"] td{font-weight:700}.annual-aligned-table tbody tr[data-metric="gap"] th,.annual-aligned-table tbody tr[data-metric="outsideCAH"] th{font-weight:700}.annual-aligned-table tbody tr[data-metric="scope"] td{font-size:11px!important;line-height:1.5}.annual-aligned-table tbody tr[data-metric="planBasis"] td{font-size:10px!important;line-height:1.5}@media(max-width:760px){.annual-table-tabs button{padding:7px 10px;font-size:12px}.annual-table-controls{padding:10px}.annual-aligned-table th,.annual-aligned-table td{padding:6px 3px!important}}
`;document.head.append(annualGroupStyle);
