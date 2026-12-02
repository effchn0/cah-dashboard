/* Paired CHN-C2 annual impact; original report retained. */
function impactC2Chart(rows){
 const host=element('div',undefined,'impact-c1-chart'),controls=element('label',undefined,'availability-all'),check=element('input');check.type='checkbox';check.checked=impactC2Cut;
 controls.append(check,document.createTextNode(' ตัดแกน Y เพื่อขยายช่วงบน'));host.append(controls);
 const plot=element('div',undefined,'impact-c1-chart-scroll');plot.style.overflow='hidden';plot.style.width='100%';plot.style.minWidth='0';host.append(plot);
 const legend=element('div',undefined,'legend');
 [['■ AAH','#418bb4'],['■ POH','#d3a34b'],['■ UOH','#ce6062'],['▧ ขาด CAH','#8f183a'],['━━ PH','#64748b'],['┄ CAH C21','#152b42'],['┄ CAH C22','#7955a2']].forEach(([name,color])=>{const item=element('span',name);item.style.color=color;legend.append(item)});
 host.append(legend,element('p','PH = ชั่วโมงเต็มปี (8,760 / 8,784) · ขาด CAH เป็นแถบซ้อน AAH ถึง CAH ไม่บวกซ้ำกับ POH/UOH · ปีไม่ครบแสดงยอดสะสม ไม่ตัดสินผลสิ้นปี','note'));
 const draw=()=>{
  plot.replaceChildren();
  const numeric=v=>Number.isFinite(v),years=[...new Set(rows.map(r=>String(r.year)))].sort((a,b)=>+a-+b),units=['CHN-C21','CHN-C22'],ordered=years.flatMap(year=>units.map(unit=>rows.find(r=>String(r.year)===year&&r.unit===unit)||{year,unit,missing:true}));
  const ph=r=>annualOutagePlan(r).ph;
  const {min:base,max:top}=annualChartScale(rows,impactC2Cut);
  const left=64,right=12,upper=45,bottom=335,width=Math.max(1000,years.length*126+left+right),height=448,step=(width-left-right)/Math.max(1,years.length),slot=step*.40,bw=slot*.91;
  const yearX=i=>left+step*(i+.5),cx=i=>yearX(Math.floor(i/2))+(i%2?slot/2:-slot/2),y=v=>bottom-(v-base)/(top-base)*(bottom-upper);
  const svg=svgEl('svg',{viewBox:'0 0 '+width+' '+height,width,height,role:'img','aria-label':'AAH POH UOH และส่วนขาด CAH พร้อมเส้น PH และ CAH รายปี CHN-C2'});
  svg.style.display='block';svg.style.width='100%';svg.style.maxWidth='100%';svg.style.minWidth='0';svg.style.height='auto';
  const defs=svgEl('defs',{}),pattern=svgEl('pattern',{id:'impact-c2-gap-hatch',width:6,height:6,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});
  pattern.append(svgEl('rect',{width:6,height:6,fill:'#fff1f2','fill-opacity':.5}),svgEl('line',{x1:0,y1:0,x2:0,y2:6,stroke:'#8f183a','stroke-width':2}));defs.append(pattern);svg.append(defs);
  svg.append(svgEl('text',{x:12,y:20,'font-size':13,fill:'#52677d'},'ชั่วโมง'+(base?' · เริ่ม '+f(base,0):'')));
  for(let i=0;i<=5;i++){const v=base+(top-base)*i/5;svg.append(svgEl('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),stroke:'#dfe7f0'}),svgEl('text',{x:left-10,y:y(v)+4,'text-anchor':'end','font-size':12,fill:'#52677d'},f(v,0)))}
  if(base)svg.append(svgEl('path',{d:'M '+(left-6)+' '+(bottom-9)+' l 12 6 m -12 0 l 12 6',fill:'none',stroke:'#182d43','stroke-width':2}));
  const textAt=(x,yy,value,color,size=12,weight=500)=>{const t=svgEl('text',{x,y:yy,'text-anchor':'middle','font-size':size,'font-weight':weight,fill:color},value);if(String(value).length*size*.65>slot-3){t.setAttribute('textLength',Math.max(12,slot-3));t.setAttribute('lengthAdjust','spacingAndGlyphs')}return t};
  ordered.forEach((r,i)=>{
   const x=cx(i);let offset=0;const unitLabel=r.unit.replace('CHN-','');
   const actual=[['AAH',r.aah,'#418bb4'],['POH',r.po,'#d3a34b'],['UOH',r.up,'#ce6062']];
   if(actual.every(([,v])=>numeric(v)&&v>=0)){
    for(const [label,v,color] of actual){
     const low=Math.max(base,offset),high=Math.min(top,offset+v);offset+=v;
     if(high<=low)continue;
     const rect=svgEl('rect',{x:x-bw/2,y:y(high),width:bw,height:y(low)-y(high),fill:color,'data-series':label});
     rect.append(svgEl('title',{},r.year+' '+r.unit+' · '+label+' '+f(v,2)+' ชม.'));svg.append(rect);
     if(y(low)-y(high)>=22){const val=textAt(x,y(high)+(y(low)-y(high))/2+4,f(v,0),label==='POH'?'#49320d':'#fff',11,700);val.setAttribute('pointer-events','none');svg.append(val)}
    }
   }else svg.append(textAt(x,bottom-16,'ข้อมูลไม่ครบ','#64748b',11));
   const valid=r.valid&&numeric(r.cah)&&numeric(r.aah),gap=valid?Math.max(0,r.cah-r.aah):null;
   if(gap>0){const low=Math.max(base,r.aah),high=Math.min(top,r.cah);if(high>low){const w=bw*.36,rect=svgEl('rect',{x:x+bw/2-w,y:y(high),width:w,height:y(low)-y(high),fill:'url(#impact-c2-gap-hatch)',stroke:'#8f183a','stroke-width':1.2,'data-series':'gap'});rect.append(svgEl('title',{},r.year+' '+r.unit+' · ขาด CAH '+f(gap,2)+' ชม.'));svg.append(rect)}}
   const status=!valid?'ไม่มีข้อมูล':!r.final?'ยังไม่ครบปี':gap>0?'ไม่ครบ':'ครบ';
   const color=!valid||!r.final?'#64748b':gap>0?'#a62d3a':'#23734d';
   svg.append(textAt(x,bottom+20,unitLabel,'#243b53',13,700),textAt(x,bottom+38,status,color,11,700),textAt(x,bottom+55,gap===null?'—':'ขาด '+f(gap,2),color,10,600));if(i%2===0){svg.append(svgEl('text',{x:yearX(Math.floor(i/2)),y:bottom+78,'text-anchor':'middle','font-size':14,'font-weight':700,fill:'#243b53'},r.year));if(i>0)svg.append(svgEl('line',{x1:yearX(Math.floor(i/2))-step/2,x2:yearX(Math.floor(i/2))-step/2,y1:upper,y2:bottom+78,stroke:'#dfe7f0','stroke-dasharray':'2 4'}))}
  });
  const line=(key,get,color,dash,unit)=>{
   let d='',open=false;
   ordered.forEach((r,i)=>{if(unit&&r.unit!==unit)return;if(!unit&&i%2)return;const v=get(r);if(!numeric(v)){open=false;return}d+=(open?' L ':' M ')+(unit?cx(i):yearX(Math.floor(i/2)))+' '+y(v);open=true});
   if(d){const attrs={d,fill:'none',stroke:color,'stroke-width':2.3,'stroke-linejoin':'round','data-line':key};if(dash)attrs['stroke-dasharray']=dash;svg.append(svgEl('path',attrs))}
   ordered.forEach((r,i)=>{if(unit&&r.unit!==unit)return;if(!unit&&i%2)return;const v=get(r);if(!numeric(v))return;const x=unit?cx(i):yearX(Math.floor(i/2)),yy=y(v),point=svgEl('circle',{cx:x,cy:yy,r:3,fill:color,stroke:'#fff','stroke-width':1});point.append(svgEl('title',{},r.year+' '+(unit||'')+' · '+key+' '+f(v,2)+' ชม.'));svg.append(point);
    if(unit){const t=textAt(x,yy-8,f(v,0),color,12,700);t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width',3);svg.append(t)}
   });
  };
  line('PH',ph,'#64748b');line('CAH C21',r=>numeric(r.cah)&&r.cah>0?r.cah:null,'#152b42','5 3','CHN-C21');line('CAH C22',r=>numeric(r.cah)&&r.cah>0?r.cah:null,'#7955a2','5 3','CHN-C22');plot.append(svg);
 };
 check.onchange=()=>{impactC2Cut=check.checked;draw()};draw();return host;
}

let impactC2Cut=true;
function renderCAHImpactC2(host){
 const units=['CHN-C21','CHN-C22'],prior=summaryCAHUnit;let rows;
 try{summaryCAHUnit='C2';rows=summaryCAHAnnual()}finally{summaryCAHUnit=prior}
 const years=[...new Set(rows.map(r=>String(r.year)))].sort((a,b)=>+a-+b),lookup=(year,unit)=>rows.find(r=>String(r.year)===year&&r.unit===unit);
 const card=title=>{const p=element('section',undefined,'impact-page'),cap=element('div',undefined,'impact-page-cap'),body=element('div',undefined,'impact-page-content');cap.append(element('h2',title));p.append(cap,body);host.append(p);return body};
 const unitHeader=(table,headers)=>{const top=element('tr'),year=element('th','ปี');year.rowSpan=2;top.append(year);
 for(const [i,u] of units.entries()){if(i){const gap=element('th','');gap.rowSpan=2;gap.className='impact-unit-gap';top.append(gap)}const th=element('th',u.replace('CHN-',''),'impact-unit-heading');th.colSpan=headers.length;top.append(th)}
 table.querySelector('thead').prepend(top)};
 const gapCell=()=>element('td','','impact-unit-gap');
 const annual=card('CHN-C2 · ผล CAH รายปี'),headers=['Scope งาน','CAH (ชม.)','AAH (ชม.)','P/O (ชม.)','U/P (ชม.)','ขาด CAH (ชม.)','ผล'];
 const values=r=>r?[maintenanceFor(r.unit,r.year).map(j=>j.label).join(' · ')||'ยังไม่ระบุ',r.cah,r.aah,r.po,r.up,r.valid?Math.max(0,r.cah-r.aah):null,!r.final?'ระหว่างปี / ไม่ครบปี':!r.valid?'ไม่มีค่าเปรียบเทียบ':r.aah>=r.cah?'ครบ CAH':'ไม่ครบ CAH']:Array(7).fill(null);
 const data=years.map(y=>[y,...values(lookup(y,units[0])),'',...values(lookup(y,units[1]))]);
 const aw=summaryCAHTable(['ปี',...headers,'',...headers],data,{heat:true}),at=aw.querySelector('table');at.classList.add('impact-c1-annual','impact-c2-paired');
 const old=at.querySelector('thead tr');old.children[8].remove();old.children[0].remove();unitHeader(at,headers);
 at.querySelectorAll('tbody tr').forEach((tr,i)=>{const cells=tr.querySelectorAll('td');if(cells.length!==16)return;cells[8].className='impact-unit-gap';for(const j of [7,15]){const label=data[i][j];if(label)cells[j].replaceChildren(element('span',label,'tag '+(label==='ครบ CAH'?'yes':label==='ไม่ครบ CAH'?'no':'partial')))}});
 const setCols=(t,widths)=>{const cols=element('colgroup');widths.forEach(w=>{const c=element('col');c.style.width=w+'%';cols.append(c)});t.prepend(cols)};
 setCols(at,[5,10,5.5,5.5,5,5,5.5,10,1,10,5.5,5.5,5,5,5.5,10]);annual.append(aw);
 const complete=rows.filter(r=>r.final&&r.valid),failed=complete.filter(r=>r.aah<r.cah);
 annual.append(element('p',units.map(u=>{const a=complete.filter(r=>r.unit===u),b=failed.filter(r=>r.unit===u);return u.replace('CHN-','')+' · ปีสมบูรณ์ '+a.length+' · ครบ '+(a.length-b.length)+' · ไม่ครบ '+b.length}).join(' | '),'note'));
 card('CAH เทียบ AAH · CHN-C2').append(impactC2Chart(rows));
 const detail=card('เหตุการณ์ในปีที่ไม่ครบ CAH'),wrap=element('div',undefined,'summary-table-wrap'),table=element('table',undefined,'summary-data-table impact-c1-events impact-c2-paired');
 const eh=['หน่วย','ขาด (ชม.)','เหตุการณ์ที่กระทบสูงสุด','ชั่วโมง','% เทียบ CAH¹','ปัจจัย'],head=element('thead'),hr=element('tr');[...eh,...eh].forEach(t=>hr.append(element('th',t)));head.append(hr);table.append(head);unitHeader(table,eh);
 setCols(table,[5,5,6,16,6,6,11,1,5,6,16,6,6,11]);const body=element('tbody');table.append(body);wrap.append(table);detail.append(wrap);
 const admin=window.cahImpactService?.isAdmin(),edits=[],suggestions=element('datalist');suggestions.id='impact-c2-factor-options';['ยังไม่ยืนยัน','ภายใน','ภายนอก','ภายในและภายนอก'].forEach(v=>{const o=element('option');o.value=v;suggestions.append(o)});if(admin)detail.append(suggestions);
 const groups=failed.map(r=>({r,ev:annualEvents(r.unit,r.year).filter(e=>eventKind(e)==='unplan').sort((a,b)=>b.yearHours-a.yearHours).slice(0,5)})),get=(y,u)=>groups.find(g=>String(g.r.year)===y&&g.r.unit===u);
 const maxGap=Math.max(0,...groups.map(g=>g.r.cah-g.r.aah)),maxH=Math.max(0,...groups.flatMap(g=>g.ev.map(e=>e.yearHours).filter(Number.isFinite))),maxP=Math.max(0,...groups.flatMap(g=>g.r.cah>0?g.ev.map(e=>e.yearHours/g.r.cah*100).filter(Number.isFinite):[]));
 const heat=(td,v,max)=>{if(Number.isFinite(v)&&max>0){const ratio=Math.max(0,Math.min(1,v/max));td.style.backgroundColor='hsl(8 68% '+(97-ratio*23)+'%)';td.style.color='#7f2d28';td.style.fontWeight=ratio>=.65?'700':'500'}};
 const colors=['#eef5fc','#f4f0fa','#edf7ef','#fff6e8'],failedYears=years.filter(y=>units.some(u=>get(y,u)));
 failedYears.forEach((year,index)=>{
 const pair=units.map(u=>get(year,u)),count=Math.max(1,...pair.map(g=>g?.ev.length||0));
 for(let i=0;i<count;i++){const tr=element('tr',undefined,'impact-event-row'+(!i?' impact-group-start':''));tr.style.setProperty('--impact-year-bg',colors[index%colors.length]);
 if(!i){const td=element('td',year,'impact-year');td.rowSpan=count;tr.append(td)}
 pair.forEach((g,j)=>{if(j)tr.append(gapCell());
 if(!g||!g.ev.length){if(!i){const current=lookup(year,units[j]),msg=g?'ไม่พบ Event ในฐานข้อมูล':current?.valid&&current.final?'ครบ CAH':current?'ข้อมูลยังไม่ครบ':'ไม่มีข้อมูล';const td=element('td',msg,'impact-no-event');td.colSpan=6;td.rowSpan=count;tr.append(td)}return}
 if(!g.ev[i]){for(let k=0;k<6;k++)tr.append(element('td','—'));return}
 const r=g.r,e=g.ev[i],gap=r.cah-r.aah,pct=r.cah>0?e.yearHours/r.cah*100:null;
 [e.unit,f(gap,2),e.description,f(e.yearHours,2),Number.isFinite(pct)?f(pct,2)+'%':'—'].forEach((v,k)=>{const td=element('td',v);if([1,3,4].includes(k))td.className='numeric';if(k===1)heat(td,gap,maxGap);if(k===3)heat(td,e.yearHours,maxH);if(k===4)heat(td,pct,maxP);tr.append(td)});
 const key=[r.unit,r.year,e.unit,e.id,e.start].join('|'),factor=impactFactorCache?.find(x=>x.key===key)?.factor||'ยังไม่ยืนยัน',td=element('td');
 if(admin){const input=element('input');input.type='text';input.setAttribute('list',suggestions.id);input.setAttribute('aria-label','ปัจจัย '+r.unit+' '+year+' '+(i+1));input.value=factor;input.disabled=impactFactorCache===null;edits.push({key,input,original:factor});td.append(input)}else td.append(element('span',factor,'impact-factor-text'));tr.append(td)
 });body.append(tr)}
 });
 if(!failedYears.length){const tr=element('tr'),td=element('td','ไม่มีปีที่ข้อมูลสมบูรณ์และไม่ครบ CAH');td.colSpan=14;tr.append(td);body.append(tr)}
 const status=element('p','','note');status.setAttribute('role','status');detail.append(status);
 if(admin){const save=element('button','บันทึกปัจจัย');save.disabled=impactFactorCache===null;save.onclick=async()=>{const items=edits.map(e=>({key:e.key,factor:e.input.value.trim()||'ยังไม่ยืนยัน',original:e.original})).filter(e=>e.factor!==e.original).map(({key,factor})=>({key,factor}));if(!items.length){status.textContent='ไม่มีการเปลี่ยนแปลง';return}save.disabled=true;status.textContent='กำลังบันทึก…';try{await window.cahImpactService.save(items);impactFactorCache=await window.cahImpactService.read();const actual=new Map(impactFactorCache.map(e=>[e.key,e.factor]));edits.forEach(e=>{if(actual.has(e.key))e.original=actual.get(e.key)});if(items.some(e=>actual.get(e.key)!==e.factor))throw Error('ข้อมูลที่อ่านกลับไม่ตรงกับที่บันทึก');status.textContent='บันทึกลง CAH DB แล้ว'}catch(e){status.textContent='บันทึกไม่สำเร็จ: '+e.message}finally{save.disabled=false}};detail.append(save)}
 detail.append(element('p','¹ ชั่วโมงเหตุการณ์ ÷ CAH ของหน่วยนั้นในปีนั้น × 100 · 5 เหตุการณ์ Unplanned สูงสุดต่อหน่วย/ปี · ขาด CAH เป็นยอดรายปี ห้ามรวมซ้ำตามแถว','note'));
 if(impactFactorCache===null&&!impactFactorLoading&&window.cahImpactService){impactFactorLoading=true;window.cahImpactService.read().then(v=>{impactFactorCache=v;if(section==='cah-impact')renderCAHImpact()}).catch(e=>{status.textContent='โหลดปัจจัยไม่สำเร็จ: '+e.message}).finally(()=>impactFactorLoading=false)}
 const scope=card('ขอบเขตการวิเคราะห์');scope.append(element('p','C21 และ C22 ประเมิน CAH แยกรายหน่วย ไม่รวมชั่วโมงที่อาจเกิดเหตุซ้อนกัน ปี COD / ปีไม่ครบไม่นำมาตัดสินผลรายปี','note'));
 const source=summaryCAHData.sources.find(s=>/CHN-C2_CAH_Annual_Impact/.test(s.name||''));const pages=source?summaryCAHData.sections.filter(s=>s.source_id===source.source_id&&Number(s.page)>=1&&Number(s.page)<=6).sort((a,b)=>Number(a.page)-Number(b.page)):[];
 if(pages.length){const archive=element('details');archive.append(element('summary','รายงานอ้างอิงเดิม · '+pages.length+' หน้า (รวมปัจจัยจากเอกสาร)'));pages.forEach(page=>summaryCAHSourcePage(archive,page));scope.append(archive)}
}
const impactC2Style=element('style');impactC2Style.textContent=`
.summary-data-table.impact-c2-paired{table-layout:fixed;width:100%;border-collapse:separate;border-spacing:0}
.impact-c2-paired th,.impact-c2-paired td{padding:7px 3px;font-size:clamp(9px,.8vw,13px);overflow-wrap:anywhere}
.impact-c2-paired .tag{font-size:inherit;padding:2px 3px}
.impact-c2-paired .impact-unit-heading{background:#dce8f6!important;text-align:center;font-weight:700}
.impact-c2-paired .impact-unit-heading:last-child{background:#e8def6!important}
.impact-c2-paired .impact-unit-gap{background:white!important;border:0!important;padding:0!important;min-width:0!important}
.impact-c2-paired .impact-no-event{text-align:center;color:#64748b}
.impact-c2-paired input{font-size:inherit;padding:5px 2px}
@media(max-width:760px){.impact-c2-paired{display:table!important}.impact-c2-paired thead{display:table-header-group!important}.impact-c2-paired tbody{display:table-row-group!important}.impact-c2-paired tr{display:table-row!important}.impact-c2-paired td,.impact-c2-paired th{display:table-cell!important}.impact-c2-paired td::before{display:none}}
`;document.head.append(impactC2Style);
