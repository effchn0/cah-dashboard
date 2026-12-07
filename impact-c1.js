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
 [['■ AAH','#418bb4'],['■ POH','#d3a34b'],['■ UOH','#ce6062'],['▧ ขาด CAH','#8f183a'],['━━ PH','#64748b'],['┄ CAH','#152b42']].forEach(([name,color])=>{const item=element('span',name);item.style.color=color;legend.append(item)});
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
    for(const [label,v,color] of actual){
     const low=Math.max(base,offset),high=Math.min(top,offset+v);offset+=v;
     if(high<=low)continue;
     const rect=svgEl('rect',{x:x-bw/2,y:y(high),width:bw,height:y(low)-y(high),fill:color,'data-series':label});
     rect.append(svgEl('title',{},r.year+' · '+label+' '+f(v,2)+' ชม.'));svg.append(rect);
     if(y(low)-y(high)>=22){const val=textAt(x,y(high)+(y(low)-y(high))/2+4,f(v,0),label==='POH'?'#49320d':'#fff',11,700);val.setAttribute('pointer-events','none');svg.append(val)}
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
function renderCAHImpactC1(host,unit='CHN-C1'){
 const prior=summaryCAHUnit;let rows;try{summaryCAHUnit=unit;rows=summaryCAHAnnual()}finally{summaryCAHUnit=prior}
 const card=title=>{const p=element('section',undefined,'impact-page'),cap=element('div',undefined,'impact-page-cap'),body=element('div',undefined,'impact-page-content');cap.append(element('h2',title));p.append(cap,body);host.append(p);return body};
 availabilityBars(host,[unit],rows.map(r=>String(r.year)),rows,impactC1Chart(rows,unit));
 const annual=card(unit+' · ผล CAH รายปี'),values=rows.map(r=>[r.year,maintenanceFor(unit,r.year).map(j=>j.label).join(' · ')||'ยังไม่ระบุ',r.cah,r.aah,r.po,r.up,r.valid?Math.max(0,r.cah-r.aah):null,!r.final?'ระหว่างปี / ไม่ครบปี':!r.valid?'ไม่มีค่าเปรียบเทียบ':r.aah>=r.cah?'ครบ CAH':'ไม่ครบ CAH']);
 const tableWrap=summaryCAHTable(['ปี','Scope งาน','CAH (ชม.)','AAH (ชม.)','P/O (ชม.)','U/P (ชม.)','ขาด CAH (ชม.)','ผล'],values,{heat:true});
 tableWrap.querySelector('table').classList.add('impact-c1-annual');
 tableWrap.querySelectorAll('tbody tr').forEach((tr,i)=>{const cells=tr.querySelectorAll('td');if(cells.length!==8)return;cells[0].style.backgroundColor='';const td=cells[7],label=values[i][7];td.replaceChildren(element('span',label,'tag '+(label==='ครบ CAH'?'yes':label==='ไม่ครบ CAH'?'no':'partial')))});
 annual.append(tableWrap);const complete=rows.filter(r=>r.final&&r.valid),failed=complete.filter(r=>r.aah<r.cah);
 annual.append(element('p','ปีสมบูรณ์ '+complete.length+' ปี · ครบ '+(complete.length-failed.length)+' · ไม่ครบ '+failed.length,'note'));

 const detail=card('เหตุการณ์ในปีที่ไม่ครบ CAH'),wrap=element('div',undefined,'summary-table-wrap'),table=element('table',undefined,'summary-data-table impact-c1-events'),cols=element('colgroup');
 [6,8,9,38,10,11,18].forEach(w=>{const col=element('col');col.style.width=w+'%';cols.append(col)});table.append(cols);
 const thead=element('thead'),hr=element('tr');['ปี','หน่วย','ขาด (ชม.)','เหตุการณ์ที่กระทบสูงสุด','ชั่วโมง','% เทียบ CAH¹','ปัจจัย'].forEach(t=>hr.append(element('th',t)));thead.append(hr);table.append(thead);
 const body=element('tbody'),admin=window.cahImpactService?.isAdmin(),edits=[];
 const groups=failed.map(r=>({r,ev:annualEvents(unit,r.year).filter(e=>eventKind(e)==='unplan').sort((a,b)=>b.yearHours-a.yearHours).slice(0,5)}));
 const maxGap=Math.max(0,...failed.map(r=>r.gap??0)),maxHours=Math.max(0,...groups.flatMap(({ev})=>ev.map(e=>e.yearHours).filter(Number.isFinite))),maxPct=Math.max(0,...groups.flatMap(({r,ev})=>r.cah>0?ev.map(e=>e.yearHours/r.cah*100).filter(Number.isFinite):[]));
 const heat=(td,v,max,hue)=>{if(!Number.isFinite(v)||max<=0)return;const ratio=Math.min(1,Math.max(0,v/max));td.style.backgroundColor='hsl('+hue+' 68% '+(97-ratio*23)+'%)';td.style.color=hue===8?'#7f2d28':'#244a75';td.style.fontWeight=ratio>=.65?'700':'500'};
 const colors=['#eef5fc','#f4f0fa','#edf7ef','#fff6e8'];
 const rowFor=(group,i)=>{const tr=element('tr');tr.className='impact-event-row'+(i===0?' impact-group-start':'');tr.style.setProperty('--impact-year-bg',colors[group%colors.length]);return tr};
 const suggestions=element('datalist');suggestions.id='impact-factor-options';['ยังไม่ยืนยัน','ภายใน','ภายนอก','ภายในและภายนอก'].forEach(v=>{const option=element('option');option.value=v;suggestions.append(option)});if(admin)detail.append(suggestions);
 for(const [group,{r,ev}] of groups.entries()){
 if(!ev.length){const tr=rowFor(group,0);[r.year,unit,r.gap,'ไม่พบ Event ในฐานข้อมูล','—','—','ยังไม่ยืนยัน'].forEach((v,j)=>{const td=element('td',j===2&&Number.isFinite(v)?f(v,2):String(v??'—'));if(j===2){td.className='numeric';heat(td,v,maxGap,8)}tr.append(td)});body.append(tr);continue}
 ev.forEach((e,i)=>{const tr=rowFor(group,i);if(!i){const td=element('td',r.year);td.rowSpan=ev.length;td.className='impact-year';tr.append(td)}
 const pct=r.cah>0&&Number.isFinite(e.yearHours)?e.yearHours/r.cah*100:null;
 [e.unit,f(r.gap,2),e.description,f(e.yearHours,2),pct===null?'—':f(pct,2)+'%'].forEach((v,j)=>{const td=element('td',v);if([1,3,4].includes(j))td.className='numeric';if(j===1)heat(td,r.gap,maxGap,8);if(j===3)heat(td,e.yearHours,maxHours,8);if(j===4)heat(td,pct,maxPct,8);tr.append(td)});
 const key=impactFactorKey(r,e),factor=impactFactorCache?.find(x=>x.key===key)?.factor||'ยังไม่ยืนยัน',td=element('td');
 if(admin){const input=element('input');input.type='text';input.setAttribute('list','impact-factor-options');input.setAttribute('aria-label','ปัจจัย '+r.year+' '+e.unit+' '+(i+1));input.placeholder='พิมพ์หรือเลือกปัจจัย';input.value=factor;input.disabled=impactFactorCache===null;edits.push({key,input,original:factor});td.append(input)}else td.append(element('span',factor,'impact-factor-text'));
 tr.append(td);body.append(tr)});
 }if(!groups.length){const tr=element('tr'),td=element('td','ไม่มีปีที่ข้อมูลสมบูรณ์และไม่ครบ CAH');td.colSpan=7;tr.append(td);body.append(tr)}table.append(body);wrap.append(table);detail.append(wrap);
 const status=element('p','', 'note');status.setAttribute('role','status');detail.append(status);
 if(admin){const save=element('button','บันทึกปัจจัย');save.disabled=impactFactorCache===null;save.onclick=async()=>{const items=edits.map(e=>({key:e.key,factor:e.input.value.trim()||'ยังไม่ยืนยัน',original:e.original})).filter(e=>e.factor!==e.original).map(({key,factor})=>({key,factor}));if(!items.length){status.textContent='ไม่มีการเปลี่ยนแปลง';return}save.disabled=true;status.textContent='กำลังบันทึก…';try{await window.cahImpactService.save(items);impactFactorCache=await window.cahImpactService.read();const actual=new Map(impactFactorCache.map(e=>[e.key,e.factor]));edits.forEach(e=>{const v=actual.get(e.key);if(v!==undefined)e.original=v});const unconfirmed=items.filter(e=>actual.get(e.key)!==e.factor);if(unconfirmed.length)throw Error('ตรวจสอบข้อมูลที่บันทึกกลับไม่ตรง '+unconfirmed.length+' รายการ');status.textContent='บันทึกลง CAH DB แล้ว'}catch(e){status.textContent='บันทึกไม่สำเร็จ: '+e.message}finally{save.disabled=false}};detail.append(save)}
 detail.append(element('p','¹ ชั่วโมงเหตุการณ์ ÷ CAH ของปีนั้น × 100 เป็นสัดส่วนเวลาเทียบเป้าหมาย ไม่ใช่ชั่วโมงขาด CAH ที่ยืนยันว่าเกิดจากเหตุนั้น · แสดง 5 รายการสูงสุดต่อปี · ขาด CAH เป็นยอดรายปี ห้ามรวมซ้ำตามแถว','note'));
 if(impactFactorCache===null&&!impactFactorLoading&&window.cahImpactService){impactFactorLoading=true;window.cahImpactService.read().then(v=>{impactFactorCache=v;if(section==='cah-impact')renderCAHImpact()}).catch(e=>{status.textContent='โหลดปัจจัยไม่สำเร็จ: '+e.message}).finally(()=>impactFactorLoading=false)}
}
const impactC1Style=element('style');impactC1Style.textContent=`
 .impact-c1-chart,.impact-c1-chart-scroll{width:100%;min-width:0;max-width:100%;box-sizing:border-box}.impact-c1-chart .legend{display:flex;flex-wrap:wrap;gap:8px 16px}.impact-c1-chart-scroll svg{display:block;width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important}
 .summary-data-table.impact-c1-annual th,.summary-data-table.impact-c1-annual td,.summary-data-table.impact-c1-annual td.numeric{text-align:center!important;vertical-align:middle!important}
.impact-c1-events td{vertical-align:middle;overflow-wrap:anywhere}.impact-c1-events .impact-event-row td{background:var(--impact-year-bg)}.impact-c1-events .impact-group-start td{border-top:2px solid #a6b6c9}.impact-c1-events .impact-year{font-weight:700;text-align:center;vertical-align:middle}.impact-c1-events td.numeric{text-align:center}.impact-c1-events input{width:100%;min-width:0;box-sizing:border-box;font-size:13px;padding:7px 5px;border:1px solid #aebed0;border-radius:6px;background:#fff}.impact-c1-events .impact-factor-text{white-space:normal;overflow-wrap:anywhere}.impact-c1-events th{font-size:12px}
@media(max-width:760px){.impact-c1-events{display:table!important}.impact-c1-events thead{display:table-header-group!important}.impact-c1-events tbody{display:table-row-group!important}.impact-c1-events tr{display:table-row!important}.impact-c1-events td,.impact-c1-events th{display:table-cell!important}.impact-c1-events td::before{display:none}}
`;document.head.append(impactC1Style);
