/* CHN-C1 CAH Impact: annual results, stacked gap chart and reviewed factors. */
let impactC1Cut=true,impactFactorCache=null,impactFactorLoading=false;
const impactFactorKey=(r,e)=>[r.unit,r.year,e.unit,e.id,e.start].join('|');
function impactYearFooter(svg,r,x,bottom,slot,textAt,paired=false){
 const valid=r.valid&&Number.isFinite(r.cah)&&r.cah>0&&Number.isFinite(r.aah),complete=valid&&r.final&&+r.year<CURRENT,ratio=complete?r.aah/r.cah*100:null,delta=ratio===null?null:ratio-100;
 const color=!complete?'#64748b':delta<0?'#b13c45':'#23734d',bg=!complete?'#e9edf3':delta<0?'#fce1e2':'#dcf3e5';
 if(paired)svg.append(textAt(x,bottom+12,r.unit.replace('CHN-',''),'#243b53',11,700));
 const b=bottom+(paired?16:0),tagW=Math.min(slot*.86,68),tag=svgEl('rect',{x:x-tagW/2,y:b+5,width:tagW,height:22,rx:6,fill:bg,stroke:color,'stroke-width':.7});
 tag.append(svgEl('title',{},r.year+' '+r.unit+' · '+(!complete?'ปีหรือข้อมูลไม่สมบูรณ์':delta<0?'ไม่ครบ CAH':'ครบ CAH')));svg.append(tag,textAt(x,b+20,r.year,color,13,700));
 let scope='-',guess=false;
 if(!(String(r.year)==='2014'&&['CHN-C21','CHN-C22'].includes(r.unit))&&!r.missing){
 const actual=maintenanceFor(r.unit,r.year).map(j=>j.label).join(' '),mo=/\bMO\b|Major Overhaul|Major Inspection/i.test(actual),ci=/\bCI\b|Combustion Inspection/i.test(actual);
 if(mo||ci)scope=mo&&ci?'MO/CI':mo?'MO':'CI';else if(Number.isFinite(r.po)&&r.po>0){scope=r.po>400?'MO':'CI';guess=true}}
 const parts=scope.split('/').map(t=>({label:t+(guess?'*':''),mo:t==='MO'})),widths=parts.map(z=>Math.max(12,z.label.length*7+(z.mo?8:2))),total=widths.reduce((n,v)=>n+v,0)+Math.max(0,parts.length-1)*5,scale=Math.min(1,(slot-4)/Math.max(1,total)),group=svgEl('g',{transform:'translate('+x+' '+(b+38)+') scale('+scale+')'});
 group.append(svgEl('title',{},r.unit+' '+scope+(guess?' (ประมาณจาก POH: >400 ชม. = MO)':'')));
 let cursor=-total/2;parts.forEach((z,j)=>{const w=widths[j],cx=cursor+w/2;if(z.mo)group.append(svgEl('rect',{x:cursor,y:-10,width:w,height:18,rx:5,fill:'#7c3aed'}));group.append(svgEl('text',{x:cx,y:4,'text-anchor':'middle','font-size':12,'font-weight':700,fill:z.mo?'#fff':'#34516c'},z.label));cursor+=w;if(j<parts.length-1){group.append(svgEl('text',{x:cursor+2.5,y:4,'text-anchor':'middle','font-size':10,fill:'#64748b'},'/'));cursor+=5}});svg.append(group);
 svg.append(textAt(x,b+60,ratio===null?'—':f(ratio,1)+'%',color,13,700),textAt(x,b+77,delta===null?'—':Math.abs(delta)<.000001?'พอดี':(delta>0?'+':'−')+f(Math.abs(delta),1)+'%',color,11,600));
}
function impactC1Chart(rows,unit='CHN-C1'){
 const host=element('div',undefined,'impact-c1-chart'),controls=element('label',undefined,'availability-all'),check=element('input');check.type='checkbox';check.checked=impactC1Cut;
 controls.append(check,document.createTextNode(' ตัดแกน Y เพื่อขยายช่วงบน'));host.append(controls);
 const plot=element('div',undefined,'impact-c1-chart-scroll');plot.style.overflow='hidden';plot.style.width='100%';plot.style.minWidth='0';host.append(plot);
 const legend=element('div',undefined,'legend');
 [['■ AAH','#418bb4'],['■ POH','#d3a34b'],['■ UOH','#ce6062'],...PH_BALANCE_LEGEND,['▧ ขาด CAH','#8f183a'],['━━ PH','#64748b'],['┄ CAH','#152b42']].forEach(([name,color])=>{const item=element('span',name);item.style.color=color;legend.append(item)});
 host.insertBefore(legend,plot);
 const draw=()=>{
  plot.replaceChildren();
  const numeric=v=>Number.isFinite(v),ordered=[...rows].sort((a,b)=>Number(a.year)-Number(b.year));
  const ph=r=>annualOutagePlan(r).ph;
  const {min:base,max:top}=annualChartScale(ordered,impactC1Cut);
  const left=112,right=14,upper=35,bottom=335,width=Math.max(1000,ordered.length*64+left+right),height=418,step=(width-left-right)/Math.max(1,ordered.length),bw=Math.min(76,step*.80);host.dataset.chartWidth=width;host.dataset.chartLeft=left;host.dataset.chartRight=right;
  const cx=i=>left+step*(i+.5),y=v=>bottom-(v-base)/(top-base)*(bottom-upper);
  const svg=svgEl('svg',{viewBox:'0 0 '+width+' '+height,width,height,role:'img','aria-label':'AAH POH UOH และส่วนขาด CAH พร้อมเส้น PH และ CAH รายปี '+unit});
  svg.style.display='block';svg.style.width='100%';svg.style.maxWidth='100%';svg.style.minWidth='0';svg.style.height='auto';
  const defs=svgEl('defs',{}),pattern=svgEl('pattern',{id:'impact-c1-gap-hatch',width:6,height:6,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});
  pattern.append(svgEl('rect',{width:6,height:6,fill:'#fff1f2','fill-opacity':.5}),svgEl('line',{x1:0,y1:0,x2:0,y2:6,stroke:'#8f183a','stroke-width':2}));defs.append(pattern);svg.append(defs);
  svg.append(svgEl('text',{x:12,y:20,'font-size':13,fill:'#52677d'},'ชั่วโมง'+(base?' · เริ่ม '+f(base,0):'')));
  for(let i=0;i<=5;i++){const v=base+(top-base)*i/5;svg.append(svgEl('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),stroke:'#dfe7f0'}),svgEl('text',{x:left-10,y:y(v)+4,'text-anchor':'end','font-size':12,fill:'#52677d'},f(v,0)))}
  if(base)svg.append(svgEl('path',{d:'M '+(left-6)+' '+(bottom-9)+' l 12 6 m -12 0 l 12 6',fill:'none',stroke:'#182d43','stroke-width':2}));
  const textAt=(x,yy,value,color,size=12,weight=500)=>{const t=svgEl('text',{x,y:yy,'text-anchor':'middle','font-size':size,'font-weight':weight,fill:color},value);if(String(value).length*size*.65>step-4){t.setAttribute('textLength',Math.max(12,step-4));t.setAttribute('lengthAdjust','spacingAndGlyphs')}return t};
  ordered.forEach((r,i)=>{
   const x=cx(i);let offset=0;
   const actual=[['AAH',r.aah,'#418bb4'],['POH',r.po,'#d3a34b'],['UOH',r.up,'#ce6062']];
   if(actual.every(([,v])=>numeric(v)&&v>=0)){
    for(const [label,v,color] of [...actual,...reportBalanceSegments(r)]){
     const low=Math.max(base,offset),high=Math.min(top,offset+v);offset+=v;
     if(high<=low)continue;
     const rect=svgEl('rect',{x:x-bw/2,y:y(high),width:bw,height:y(low)-y(high),fill:color,'data-series':label});
     rect.append(svgEl('title',{},r.year+' · '+label+' '+f(v,2)+' ชม.'));svg.append(rect);
     if(y(low)-y(high)>=22){const val=textAt(x,y(high)+(y(low)-y(high))/2+4,f(v,0),label==='POH'?'#49320d':['Remaining PH','นอกช่วงรายงาน (COD)'].includes(label)?'#34465a':'#fff',11,700);val.setAttribute('pointer-events','none');svg.append(val)}
    }
   }else svg.append(textAt(x,bottom-16,'ข้อมูลไม่ครบ','#64748b',11));
   const valid=r.valid&&numeric(r.cah)&&numeric(r.aah),gap=valid?Math.max(0,r.cah-r.aah):null;
   if(gap>0){const low=Math.max(base,r.aah),high=Math.min(top,r.cah);if(high>low){const w=bw*.36,rect=svgEl('rect',{x:x+bw/2-w,y:y(high),width:w,height:y(low)-y(high),fill:'url(#impact-c1-gap-hatch)',stroke:'#8f183a','stroke-width':1.2,'data-series':'gap'});rect.append(svgEl('title',{},r.year+' · ขาด CAH '+f(gap,2)+' ชม.'));svg.append(rect)}}
   impactYearFooter(svg,{...r,unit:r.unit||unit},x,bottom,step,textAt);
  });
  const line=(key,get,color,dash)=>{
   let d='',open=false;
   ordered.forEach((r,i)=>{const v=get(r);if(!numeric(v)){open=false;return}d+=(open?' L ':' M ')+cx(i)+' '+y(v);open=true});
   if(d){const attrs={d,fill:'none',stroke:color,'stroke-width':2.3,'stroke-linejoin':'round','data-line':key};if(dash)attrs['stroke-dasharray']=dash;svg.append(svgEl('path',attrs))}
   ordered.forEach((r,i)=>{const v=get(r);if(!numeric(v))return;const x=cx(i),yy=y(v),point=svgEl('circle',{cx:x,cy:yy,r:3,fill:color,stroke:'#fff','stroke-width':1});point.append(svgEl('title',{},r.year+' · '+key+' '+f(v,2)+' ชม.'));svg.append(point);
    if(key==='CAH'){const t=textAt(x,yy-8,f(v,0),color,12,700);t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width',3);svg.append(t)}
   });
  };
  line('PH',ph,'#64748b');line('CAH',r=>numeric(r.cah)&&r.cah>0?r.cah:null,'#152b42','5 3');plot.append(svg);
 };
 check.onchange=()=>{impactC1Cut=check.checked;draw()};draw();return host;
}
function impactYearState(r){return !r?.valid||!Number.isFinite(r.cah)||!Number.isFinite(r.aah)?'unknown':!r.final||+r.year>=CURRENT?'partial':r.aah>=r.cah?'yes':'no'}
function impactYearLabel(r){return ({yes:'ครบ CAH',no:'ไม่ครบ CAH',partial:'ยังไม่ครบปี',unknown:'ไม่มีข้อมูล'})[impactYearState(r)]}
function impactAnnualColor(cells,state){const color=state==='yes'?'#e4f6e9':state==='no'?'#fce5e6':state==='partial'?'#f0f3f7':'#f8fafc';for(const td of cells){td.style.backgroundColor=color;td.style.color=state==='yes'?'#22613c':state==='no'?'#8d3037':'#52677d'}}
function impactEventsForYear(r){
 const source=annualEvents(r.unit,r.year).filter(isCAHImpactEvent);
 if(r.unit==='CHN-C1')return source.map(e=>({...e,members:e.members||[e]})).sort((a,b)=>b.yearHours-a.yearHours);
 const flood=source.filter(e=>/น้ำท่วม|flood/i.test(e.description||'')),ordinary=source.filter(e=>!flood.includes(e)).map(e=>({...e,members:[e]}));
 if(flood.length){
 const ranges=unionEventIntervals(flood),months=new Intl.DateTimeFormat('th-TH',{month:'short',timeZone:'Asia/Bangkok'}),start=ranges[0]?.[0],end=ranges.at(-1)?.[1],from=Number.isFinite(start)?months.format(new Date(start)):'',to=Number.isFinite(end)?months.format(new Date(end-1)):'';
 const period=from?(from===to?from:from+'–'+to):'ไม่ระบุเดือน';
 ordinary.push({description:'น้ำท่วม ('+period+') · '+[...new Set(flood.map(e=>e.type))].join('/'),unit:[...new Set(flood.map(e=>e.unit))].join(' / '),yearHours:ranges.reduce((n,[a,b])=>n+(b-a)/3600000,0),members:flood,floodGroup:true,clipStart:start,clipEnd:end});
 }
 return ordinary.sort((a,b)=>b.yearHours-a.yearHours);
}
function impactEventDetails(detail,rows,units,options={}){
 const all=!!options.allEvents,source=options.source||impactEventsForYear;
 const ordered=[...rows].sort((a,b)=>+b.year-+a.year||units.indexOf(a.unit)-units.indexOf(b.unit)),groups=ordered.map(r=>({r,ev:source(r)}));
 if(!all)detail.append(element('p','CAH Impact: U1–U4 · CHN-C1 ใช้ C10 ที่ MW During = 0 เป็นตัวแทน Block C11 C12 C10 · Derate เป็นบทปรับ ไม่หัก AAH ตามหลักเกณฑ์ที่กำหนด · % เทียบ CAH เป็นสัดส่วนระยะเวลาเหตุการณ์ ไม่ใช่ชั่วโมงสูญเสีย AAH ที่ยืนยันแล้ว','note'));
 if(all)detail.append(element('p','แสดงเหตุการณ์รายปีจาก Annual Report (ยกเว้น RS) · % เทียบ CAH แสดงเฉพาะ U1–U4 ที่เข้าเกณฑ์ (CHN-C1 ใช้ C10 ที่ MW During = 0) · ประเภทอื่นแสดงระยะเวลาและ MWh Loss เท่านั้น · ชั่วโมงตัดตามปี ไม่ใช่ AAH ที่เสียไปจริง · MWh Loss เป็นยอดเต็มรายการ ไม่รวมซ้ำข้ามปี','note'));
 const admin=window.cahImpactService?.isAdmin(),edits=[],suggestions=element('datalist');suggestions.id='impact-factor-options';['ยังไม่ยืนยัน','ภายใน','ภายนอก','ภายในและภายนอก'].forEach(v=>{const o=element('option');o.value=v;suggestions.append(o)});if(admin)detail.append(suggestions);
 const maxH=Math.max(0,...groups.flatMap(g=>g.ev.map(e=>e.yearHours)).filter(Number.isFinite)),maxP=Math.max(0,...groups.flatMap(g=>g.r.cah>0?g.ev.filter(isCAHImpactEvent).map(e=>e.yearHours/g.r.cah*100):[]).filter(Number.isFinite)),maxLoss=Math.max(0,...groups.flatMap(g=>g.ev.map(e=>e.loss)).filter(Number.isFinite));
 const heat=(td,v,max,color='#df6972')=>{if(!Number.isFinite(v)||max<=0)return;td.classList.add('impact-bar-cell');td.style.setProperty('--bar-pct',Math.min(100,Math.max(0,v/max*100))+'%');td.style.setProperty('--bar-color',color);td.title=td.textContent};
 const numCell=(v,max,color,suffix='')=>{const td=element('td',Number.isFinite(v)?f(v,2)+suffix:'—','numeric');heat(td,v,max,color);return td};
 const factorCell=(r,e)=>{const td=element('td'),members=e?.members||[],keys=members.map(m=>({m,key:impactFactorKey(r,m)})),factors=keys.map(({key})=>impactFactorCache?.find(x=>x.key===key)?.factor||'ยังไม่ยืนยัน');
 if(!keys.length){td.textContent='—';return td}
 if(!admin){td.textContent=[...new Set(factors)].join(' / ');return td}
 const add=(parent,i)=>{const {m,key}=keys[i],input=element('input');input.type='text';input.setAttribute('list',suggestions.id);input.setAttribute('aria-label','ปัจจัย '+r.year+' '+m.unit+' '+m.id);input.value=factors[i];input.disabled=impactFactorCache===null;edits.push({key,input,original:factors[i]});parent.append(input)};
 if(keys.length===1)add(td,0);else{const d=element('details');d.append(element('summary',[...new Set(factors)].join(' / ')+' ('+keys.length+')'));keys.forEach(({m},i)=>{const item=element('div',undefined,'impact-factor-member');item.append(element('small',m.unit+' · '+m.id));add(item,i);d.append(item)});td.append(d)}return td};
 const dateFmt=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Bangkok'});
 const eventDate=v=>Number.isFinite(v)?dateFmt.format(new Date(v)):'—';
 const years=[...new Set(ordered.map(r=>String(r.year)))];
 const cards=element('div',undefined,'impact-event-year-list');
 for(const year of years){
  const yearGroup=element('section',undefined,'impact-event-year'),title=element('div',undefined,'impact-event-year-title');title.append(element('strong',year),element('span',groups.filter(g=>String(g.r.year)===year).reduce((n,g)=>n+g.ev.length,0)+' เหตุการณ์'));yearGroup.append(title);
  for(const {r,ev} of groups.filter(g=>String(g.r.year)===year)){
   const state=impactYearState(r),ratio=state==='yes'||state==='no'?r.aah/r.cah*100:null,gap=state==='yes'?0:state==='no'?r.cah-r.aah:null;
   const block=element('details',undefined,'impact-event-unit-block');block.open=true;
   const summary=element('summary',undefined,'impact-event-summary '+state),identity=element('div',undefined,'impact-event-identity');
   identity.append(element('strong',r.unit),element('span',impactYearLabel(r),'tag '+(state==='yes'?'yes':state==='no'?'no':'partial')));summary.append(identity);
   for(const [label,v,suffix] of [['CAH',r.cah,''],['AAH',r.aah,''],['AAH/CAH',ratio,'%'],['POH',r.po,''],['UOH',r.up,''],['ขาด CAH',gap,'']]){
    const metric=element('div',undefined,'impact-event-metric');metric.append(element('small',label),element('b',Number.isFinite(v)?f(v,2)+suffix:'—'));if(label==='ขาด CAH')metric.classList.add('impact-gap-metric');if(label==='AAH/CAH')metric.classList.add('impact-ratio-metric');summary.append(metric);
   }
   summary.append(element('span',ev.length+' รายการ','impact-event-count'));block.append(summary);
   const wrap=element('div',undefined,'impact-event-table-wrap'),table=element('table',undefined,'summary-data-table impact-c1-events impact-compact-events'),cols=element('colgroup');
   (all?[10,28,14,9,8,9,9,13]:[8,35,15,9,9,10,14]).forEach(w=>{const col=element('col');col.style.width=w+'%';cols.append(col)});table.append(cols);
   const head=element('thead'),hr=element('tr');(all?['หน่วย / ประเภท','เหตุการณ์','วันที่เริ่ม – สิ้นสุด','ชั่วโมงในปี','Duration (Days)','% เทียบ CAH (U1–U4)','MWh Loss','ปัจจัย']:['หน่วยย่อย','เหตุการณ์','วันที่เริ่ม – สิ้นสุด','ชั่วโมง','Duration (Days)','% เทียบ CAH','ปัจจัย']).forEach(t=>hr.append(element('th',t)));head.append(hr);table.append(head);
   const body=element('tbody');
   if(!ev.length){const tr=element('tr'),td=element('td',all?'ไม่พบเหตุการณ์ตามตัวกรอง':'ไม่พบเหตุการณ์ U1–U4 ในฐานข้อมูล','impact-event-empty');td.colSpan=all?8:7;tr.append(td);body.append(tr)}
   for(let i=0;i<ev.length;i++){
    const e=ev[i],tr=element('tr'),description=element('td',all?e.description:e.floodGroup?e.description:e.type+' · '+e.description,'impact-event-description');if(i>=5){tr.classList.add('impact-extra-event');tr.hidden=true}
    if(all){const u=element('td',e.unit+' · '+e.type,'impact-event-subunit');if(isCAHImpactEvent(e))u.append(element('small','CAH Impact','tag no'));tr.append(u)}else if(i===0||i===5||ev[i-1].unit!==e.unit){let span=1;const end=i<5?Math.min(5,ev.length):ev.length;while(i+span<end&&ev[i+span].unit===e.unit)span++;const u=element('td',e.unit,'impact-event-subunit');u.rowSpan=span;tr.append(u)}
    if(e.floodGroup)description.title='รวมระยะเวลาไม่ซ้ำ '+e.members.length+' รายการ';
    const start=e.clipStart??Date.parse(e.start),end=e.clipEnd??Date.parse(e.end),dateCell=element('td',undefined,'impact-event-date');dateCell.append(element('span',eventDate(start)),element('span','– '+eventDate(end)));if(e.floodGroup)dateCell.title='ช่วงวันที่ของเหตุการณ์น้ำท่วมที่รวมไว้ (ระยะเวลาไม่นับช่วงซ้อนซ้ำ)';const days=Number.isFinite(e.yearHours)?e.yearHours/24:null,impacts=isCAHImpactEvent(e),color=impacts?'#df6972':eventKind(e)==='plan'?'#e7bb70':'#aab7c5';tr.append(description,dateCell,numCell(e.yearHours,maxH,color),numCell(days,maxH/24,color),numCell(impacts&&r.cah>0?e.yearHours/r.cah*100:null,maxP,'#df6972','%'));if(all)tr.append(numCell(e.loss,maxLoss,'#df6972'));tr.append(factorCell(r,e));body.append(tr);
   }
   table.append(body);wrap.append(table);block.append(wrap);if(ev.length>5){const more=element('button','ดูทั้งหมด '+ev.length+' เหตุการณ์','impact-more-events');more.type='button';more.setAttribute('aria-expanded','false');more.onclick=()=>{const expanded=more.getAttribute('aria-expanded')==='true';body.querySelectorAll('.impact-extra-event').forEach(tr=>tr.hidden=expanded);more.setAttribute('aria-expanded',String(!expanded));more.textContent=expanded?'ดูทั้งหมด '+ev.length+' เหตุการณ์':'ย่อเหลือ 5 เหตุการณ์'};const actions=element('div',undefined,'impact-event-actions');actions.append(more);block.append(actions)}yearGroup.append(block);
  }
  cards.append(yearGroup);
 }
 if(!years.length)cards.append(element('p','ไม่มีข้อมูลรายปี','note'));detail.append(cards);
 const status=element('p','','note');status.setAttribute('role','status');detail.append(status);
 if(admin){const save=element('button','บันทึกปัจจัย');save.disabled=impactFactorCache===null;save.onclick=async()=>{const items=[...new Map(edits.map(e=>({key:e.key,factor:e.input.value.trim()||'ยังไม่ยืนยัน',original:e.original})).filter(e=>e.factor!==e.original).map(({key,factor})=>[key,{key,factor}])).values()];if(!items.length){status.textContent='ไม่มีการเปลี่ยนแปลง';return}save.disabled=true;status.textContent='กำลังบันทึก…';try{await window.cahImpactService.save(items);impactFactorCache=await window.cahImpactService.read();const actual=new Map(impactFactorCache.map(e=>[e.key,e.factor]));edits.forEach(e=>{if(actual.has(e.key))e.original=actual.get(e.key)});if(items.some(e=>actual.get(e.key)!==e.factor))throw Error('ข้อมูลที่อ่านกลับไม่ตรงกับที่บันทึก');status.textContent='บันทึกลง CAH DB แล้ว'}catch(e){status.textContent='บันทึกไม่สำเร็จ: '+e.message}finally{save.disabled=false}};detail.append(save)}
 if(impactFactorCache===null&&!impactFactorLoading&&window.cahImpactService){impactFactorLoading=true;window.cahImpactService.read().then(v=>{impactFactorCache=v;if(section==='cah-impact')renderCAHImpact();else if(section==='event-analysis')renderEventAnalysis()}).catch(e=>{status.textContent='โหลดปัจจัยไม่สำเร็จ: '+e.message}).finally(()=>impactFactorLoading=false)}
}
function renderCAHImpactC1(host,unit='CHN-C1'){
 const prior=summaryCAHUnit;let rows;try{summaryCAHUnit=unit;rows=summaryCAHAnnual()}finally{summaryCAHUnit=prior}
 const card=title=>{const p=element('section',undefined,'impact-page'),cap=element('div',undefined,'impact-page-cap'),body=element('div',undefined,'impact-page-content');cap.append(element('h2',title));p.append(cap,body);host.append(p);return body};
 availabilityBars(host,[unit],rows.map(r=>String(r.year)),rows,impactC1Chart(rows,unit));
 const annual=card(unit+' · ผล CAH รายปี'),descending=[...rows].sort((a,b)=>+b.year-+a.year),values=descending.map(r=>[r.year,maintenanceFor(unit,r.year).map(j=>j.label).join(' · ')||'ยังไม่ระบุ',r.cah,r.aah,r.po,r.up,r.valid?Math.max(0,r.cah-r.aah):null,!r.final?'ระหว่างปี / ไม่ครบปี':!r.valid?'ไม่มีค่าเปรียบเทียบ':r.aah>=r.cah?'ครบ CAH':'ไม่ครบ CAH']);
 const tableWrap=summaryCAHTable(['ปี','Scope งาน','CAH (ชม.)','AAH (ชม.)','P/O (ชม.)','U/P (ชม.)','ขาด CAH (ชม.)','ผล'],values,{heat:true});
 tableWrap.classList.add('impact-rounded');tableWrap.querySelector('table').classList.add('impact-c1-annual');
 tableWrap.querySelectorAll('tbody tr').forEach((tr,i)=>{const cells=tr.querySelectorAll('td');if(cells.length!==8)return;impactAnnualColor(cells,impactYearState(descending[i]));const td=cells[7],label=values[i][7];td.replaceChildren(element('span',label,'tag '+(label==='ครบ CAH'?'yes':label==='ไม่ครบ CAH'?'no':'partial')))});
 annual.append(tableWrap);const complete=rows.filter(r=>r.final&&r.valid),failed=complete.filter(r=>r.aah<r.cah);
 annual.append(element('p','ปีสมบูรณ์ '+complete.length+' ปี · ครบ '+(complete.length-failed.length)+' · ไม่ครบ '+failed.length,'note'));

 const detail=card('เหตุการณ์รายปี');impactEventDetails(detail,rows,[unit]);
}
const impactC1Style=element('style');impactC1Style.textContent=`
 .impact-c1-chart,.impact-c1-chart-scroll{width:100%;min-width:0;max-width:100%;box-sizing:border-box}.impact-c1-chart .legend{display:flex;flex-wrap:wrap;gap:8px 16px}.impact-c1-chart-scroll svg{display:block;width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important}
 .summary-data-table.impact-c1-annual th,.summary-data-table.impact-c1-annual td,.summary-data-table.impact-c1-annual td.numeric{text-align:center!important;vertical-align:middle!important}
.impact-c1-events td{vertical-align:middle;overflow-wrap:anywhere}.impact-c1-events .impact-event-row td{background:var(--impact-year-bg)}.impact-c1-events .impact-group-start td{border-top:2px solid #a6b6c9}.impact-c1-events .impact-year{font-weight:700;text-align:center;vertical-align:middle}.impact-c1-events td.numeric{text-align:center}.impact-c1-events input{width:100%;min-width:0;box-sizing:border-box;font-size:13px;padding:7px 5px;border:1px solid #aebed0;border-radius:6px;background:#fff}.impact-c1-events .impact-factor-text{white-space:normal;overflow-wrap:anywhere}.impact-c1-events th{font-size:12px}
@media(max-width:760px){.impact-c1-events{display:table!important}.impact-c1-events thead{display:table-header-group!important}.impact-c1-events tbody{display:table-row-group!important}.impact-c1-events tr{display:table-row!important}.impact-c1-events td,.impact-c1-events th{display:table-cell!important}.impact-c1-events td::before{display:none}}
.impact-rounded{border:1px solid #dbe5ef;border-radius:14px;overflow:auto;box-shadow:0 3px 12px #203c5c09}.impact-rounded table{border-collapse:separate!important;border-spacing:0!important}.impact-rounded th{background:#e9f0f8!important;color:#26445f}.impact-rounded td,.impact-rounded th{border-bottom:1px solid #fff;border-right:1px solid #fff;padding:9px 6px}.impact-all-years{min-width:1100px;table-layout:fixed}.impact-all-years .impact-bar-cell{background-image:linear-gradient(to right,var(--bar-color) 0%,var(--bar-color) var(--bar-pct),transparent var(--bar-pct),transparent 100%);background-size:100% 56%;background-position:center;background-repeat:no-repeat;color:#20354b;font-weight:700}.impact-event-unit{display:block;color:#64748b;font-size:.72rem}.impact-factor-member{margin:5px 0}.impact-factor-member small{display:block}.impact-all-years .tag{white-space:normal}
.impact-event-year-list{display:grid;gap:12px}.impact-event-year{border:1px solid #dbe5ef;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 2px 7px #203c5c09}.impact-event-year-title{display:flex;align-items:center;justify-content:space-between;padding:7px 12px;background:#e8f0f8;color:#24435e}.impact-event-year-title strong{font-size:1.12rem}.impact-event-year-title span,.impact-event-count{font-size:.75rem;color:#52677d}.impact-event-unit-block+ .impact-event-unit-block{border-top:2px solid #dbe5ef}.impact-event-summary{display:grid;grid-template-columns:minmax(115px,1.4fr) repeat(6,minmax(65px,1fr)) auto;gap:6px;align-items:center;cursor:pointer;padding:7px 10px;background:#f2f5f8;list-style:none}.impact-event-summary::-webkit-details-marker{display:none}.impact-event-summary.yes{background:#e5f5e9}.impact-event-summary.no{background:#fce7e8}.impact-event-summary.partial,.impact-event-summary.unknown{background:#eef2f6}.impact-event-identity{display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:.84rem}.impact-event-identity .tag{font-size:.72rem}.impact-event-metric{display:flex;flex-direction:column;text-align:center;gap:2px;min-width:0}.impact-event-metric small{font-size:.71rem;color:#52677d}.impact-event-metric b{font-size:clamp(.78rem,1.05vw,1rem);white-space:nowrap;font-variant-numeric:tabular-nums}.impact-event-count::after{content:' ▾'}.impact-event-unit-block:not([open]) .impact-event-count::after{content:' ▸'}.impact-event-table-wrap{overflow-x:auto}.impact-compact-events{width:100%;min-width:560px;table-layout:fixed;border-collapse:collapse!important}.impact-compact-events th,.impact-compact-events td{padding:5px 8px!important;line-height:1.35!important;font-size:12px!important;border-bottom:1px solid #e6edf4}.impact-compact-events th{background:#f1f5f9!important;color:#34516c}.impact-compact-events tr:nth-child(even) td{background-color:#f8fafc}.impact-compact-events .impact-bar-cell{background-image:linear-gradient(to right,var(--bar-color) 0%,var(--bar-color) var(--bar-pct),transparent var(--bar-pct),transparent 100%);background-size:100% 1.35em;background-size:100% 1lh;background-position:center;background-repeat:no-repeat;vertical-align:middle!important;white-space:nowrap!important;overflow-wrap:normal;font-weight:700;color:#20354b}.impact-event-description{white-space:normal!important;overflow-wrap:anywhere;text-align:left!important}.impact-event-subunit{text-align:center;font-weight:600;color:#34516c}.impact-event-empty{text-align:center;color:#64748b}.impact-compact-events input{padding:4px 5px!important;font-size:12px!important}.impact-compact-events details summary{cursor:pointer}@media(max-width:760px){.impact-event-summary{grid-template-columns:repeat(3,minmax(0,1fr))}.impact-event-identity{grid-column:1/-1;flex-direction:row;align-items:center}.impact-event-count{grid-column:1/-1;text-align:right}}
.impact-event-metric{background:#fff;border:1px solid #d7e2ec;border-radius:9px;padding:7px 4px;box-shadow:0 2px 5px #203c5c08}.impact-event-summary.yes .impact-ratio-metric b,.impact-event-summary.yes .impact-gap-metric b{color:#23734d}.impact-event-summary.no .impact-ratio-metric b,.impact-event-summary.no .impact-gap-metric b{color:#b13c45}.impact-event-summary.no .impact-gap-metric{border-color:#e7b0b4;background:#fff7f7}.impact-event-summary.yes .impact-gap-metric{border-color:#b9dfc7;background:#f4fcf6}.impact-extra-event[hidden]{display:none!important}.impact-event-actions{display:flex;justify-content:center;padding:6px 8px;border-top:1px solid #e6edf4}.impact-more-events{border:1px solid #b9cfe3!important;border-radius:7px!important;background:#f1f6fc!important;color:#244c70!important;font-size:12px!important;padding:5px 12px!important;cursor:pointer}.impact-more-events:hover{background:#e0edf9!important}
.impact-event-date{text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap!important}.impact-event-date span{display:block}.impact-compact-events{min-width:780px}
`;document.head.append(impactC1Style);
