/* CHN-C1 CAH Impact: annual results, stacked gap chart and reviewed factors. */
let impactC1Cut=true,impactFactorCache=null,impactFactorLoading=false;
const impactFactorKey=(r,e)=>['CHN-C1',r.year,e.unit,e.id,e.start].join('|');
function impactC1Chart(rows){
 const host=element('div'),controls=element('label'),check=element('input');check.type='checkbox';check.checked=impactC1Cut;
 controls.append(check,document.createTextNode(' ตัดแกน Y เพื่อขยายช่วงบน'));host.append(controls);const plot=element('div');host.append(plot);
 const draw=()=>{
 plot.replaceChildren();const valid=rows.filter(r=>r.valid),max=Math.max(1,...valid.map(r=>Math.max(r.cah,r.aah))),low=valid.length?Math.min(...valid.map(r=>Math.min(r.cah,r.aah))):0;
 const base=impactC1Cut?Math.max(0,Math.floor((low-250)/500)*500):0,top=Math.ceil(max/500)*500+250,y=v=>300-(v-base)/(top-base)*250;
 const svg=svgEl('svg',{viewBox:'0 0 1100 365',role:'img','aria-label':'AAH และส่วนขาดถึง CAH รายปี CHN-C1',class:'summary-chart'});
 for(let i=0;i<=5;i++){const v=base+(top-base)*i/5;svg.append(svgEl('line',{x1:65,x2:1080,y1:y(v),y2:y(v),stroke:'#dfe7f0'}),svgEl('text',{x:58,y:y(v)+4,'text-anchor':'end','font-size':12},f(v,0)))}
 const step=1000/Math.max(1,rows.length),bw=Math.min(38,step*.62);
 rows.forEach((r,i)=>{const x=75+i*step+step/2;if(!r.valid)return;
 const aah=svgEl('rect',{x:x-bw/2,y:y(Math.max(base,r.aah)),width:bw,height:Math.max(0,y(base)-y(Math.max(base,r.aah))),fill:'#418bb4'});
 aah.append(svgEl('title',{},r.year+' AAH '+f(r.aah,2)+' ชม.'));svg.append(aah);
 if(r.cah>r.aah){const gap=svgEl('rect',{x:x-bw/2,y:y(r.cah),width:bw,height:y(Math.max(base,r.aah))-y(r.cah),fill:'#dc7b7d'});gap.append(svgEl('title',{},r.year+' ขาดถึง CAH '+f(r.cah-r.aah,2)+' ชม.'+(r.final?'':' (ระหว่างปี)')));svg.append(gap)}
 const line=svgEl('line',{x1:x-bw*.8,x2:x+bw*.8,y1:y(r.cah),y2:y(r.cah),stroke:'#1d3554','stroke-width':2,'stroke-dasharray':'5 3'});line.append(svgEl('title',{},'CAH '+f(r.cah,2)+' ชม.'));svg.append(line,svgEl('text',{x,y:323,'text-anchor':'middle','font-size':12},r.year));
 });svg.append(svgEl('text',{x:65,y:22,'font-size':13},'ชั่วโมง'+(base?' · ตัดแกนเริ่มที่ '+f(base,0)+' ชม.':'')));plot.append(svg,element('p','■ AAH  ·  ■ สีแดง: ส่วนขาดถึง CAH  ·  ┄ CAH แต่ละปี · ปีไม่ครบแสดงผลสะสม','note'));
 };check.onchange=()=>{impactC1Cut=check.checked;draw()};draw();return host;
}
function renderCAHImpactC1(host){
 const prior=summaryCAHUnit;let rows;try{summaryCAHUnit='CHN-C1';rows=summaryCAHAnnual()}finally{summaryCAHUnit=prior}
 const card=title=>{const p=element('section',undefined,'impact-page'),cap=element('div',undefined,'impact-page-cap'),body=element('div',undefined,'impact-page-content');cap.append(element('h2',title));p.append(cap,body);host.append(p);return body};
 const annual=card('CHN-C1 · ผล CAH รายปี'),values=rows.map(r=>[r.year,maintenanceFor('CHN-C1',r.year).map(j=>j.label).join(' · ')||'ยังไม่ระบุ',r.cah,r.aah,r.po,r.up,r.valid?Math.max(0,r.cah-r.aah):null,!r.final?'ระหว่างปี / ไม่ครบปี':!r.valid?'ไม่มีค่าเปรียบเทียบ':r.aah>=r.cah?'ครบ CAH':'ไม่ครบ CAH']);
 const tableWrap=summaryCAHTable(['ปี','Scope งาน','CAH (ชม.)','AAH (ชม.)','P/O (ชม.)','U/P (ชม.)','ขาด CAH (ชม.)','ผล'],values,{heat:true});
 tableWrap.querySelector('table').classList.add('impact-c1-annual');
 tableWrap.querySelectorAll('tbody tr').forEach((tr,i)=>{const cells=tr.querySelectorAll('td');if(cells.length!==8)return;cells[0].style.backgroundColor='';const td=cells[7],label=values[i][7];td.replaceChildren(element('span',label,'tag '+(label==='ครบ CAH'?'yes':label==='ไม่ครบ CAH'?'no':'partial')))});
 annual.append(tableWrap);const complete=rows.filter(r=>r.final&&r.valid),failed=complete.filter(r=>r.aah<r.cah);
 annual.append(element('p','ปีสมบูรณ์ '+complete.length+' ปี · ครบ '+(complete.length-failed.length)+' · ไม่ครบ '+failed.length,'note'));
 card('CAH เทียบ AAH · CHN-C1').append(impactC1Chart(rows));
 const detail=card('เหตุการณ์ในปีที่ไม่ครบ CAH'),wrap=element('div',undefined,'summary-table-wrap'),table=element('table',undefined,'summary-data-table impact-c1-events'),cols=element('colgroup');
 [6,8,8,43,9,12,14].forEach(w=>{const col=element('col');col.style.width=w+'%';cols.append(col)});table.append(cols);
 const thead=element('thead'),hr=element('tr');['ปี','หน่วย','ขาด (ชม.)','เหตุการณ์ที่กระทบสูงสุด','ชั่วโมง','% เทียบ CAH¹','ปัจจัย'].forEach(t=>hr.append(element('th',t)));thead.append(hr);table.append(thead);
 const body=element('tbody'),admin=window.cahImpactService?.isAdmin(),edits=[];
 for(const r of failed){
 const ev=annualEvents('CHN-C1',r.year).filter(e=>eventKind(e)==='unplan').sort((a,b)=>b.yearHours-a.yearHours).slice(0,5);
 if(!ev.length){const tr=element('tr');[r.year,'CHN-C1',r.gap,'ไม่พบ Event ในฐานข้อมูล','—','—','ยังไม่ยืนยัน'].forEach(v=>tr.append(element('td',String(v??'—'))));body.append(tr);continue}
 ev.forEach((e,i)=>{const tr=element('tr');if(!i){const td=element('td',r.year);td.rowSpan=ev.length;td.className='impact-year';tr.append(td)}
 [e.unit,f(r.gap,2),e.description,f(e.yearHours,2),r.cah>0?f(e.yearHours/r.cah*100,2)+'%':'—'].forEach((v,j)=>{const td=element('td',v);if([1,3,4].includes(j))td.className='numeric';tr.append(td)});
 const key=impactFactorKey(r,e),factor=impactFactorCache?.find(x=>x.key===key)?.factor||'ยังไม่ยืนยัน',td=element('td');
 if(admin){const select=element('select');select.setAttribute('aria-label','ปัจจัย '+r.year+' '+e.unit+' '+(i+1));['ยังไม่ยืนยัน','ภายใน','ภายนอก','ภายในและภายนอก'].forEach(v=>select.add(new Option(v,v)));select.value=factor;select.disabled=impactFactorCache===null;edits.push({key,select,original:factor});td.append(select)}else td.append(element('span',factor,'tag '+(factor==='ภายนอก'?'partial':factor==='ภายใน'?'unit':'')));
 tr.append(td);body.append(tr)});
 }table.append(body);wrap.append(table);detail.append(wrap);
 const status=element('p','', 'note');status.setAttribute('role','status');detail.append(status);
 if(admin){const save=element('button','บันทึกปัจจัย');save.disabled=impactFactorCache===null;save.onclick=async()=>{const items=edits.filter(e=>e.select.value!==e.original).map(e=>({key:e.key,factor:e.select.value}));if(!items.length){status.textContent='ไม่มีการเปลี่ยนแปลง';return}save.disabled=true;status.textContent='กำลังบันทึก…';try{await window.cahImpactService.save(items);impactFactorCache=await window.cahImpactService.read();edits.forEach(e=>e.original=e.select.value);status.textContent='บันทึกลง CAH DB แล้ว'}catch(e){status.textContent='บันทึกไม่สำเร็จ: '+e.message}finally{save.disabled=false}};detail.append(save)}
 detail.append(element('p','¹ ชั่วโมงเหตุการณ์ ÷ CAH ของปีนั้น × 100 เป็นสัดส่วนเวลาเทียบเป้าหมาย ไม่ใช่ชั่วโมงขาด CAH ที่ยืนยันว่าเกิดจากเหตุนั้น · แสดง 5 รายการสูงสุดต่อปี · ขาด CAH เป็นยอดรายปี ห้ามรวมซ้ำตามแถว','note'));
 if(impactFactorCache===null&&!impactFactorLoading&&window.cahImpactService){impactFactorLoading=true;window.cahImpactService.read().then(v=>{impactFactorCache=v;if(section==='cah-impact'&&cahImpactUnit==='CHN-C1')renderCAHImpact()}).catch(e=>{status.textContent='โหลดปัจจัยไม่สำเร็จ: '+e.message}).finally(()=>impactFactorLoading=false)}
 const reconcile=card('ขอบเขตการวิเคราะห์');reconcile.append(element('p','C11 / C12 / C10 อาจเกิดเหตุซ้อนกัน ชั่วโมง Event จึงแสดงแยกรายเครื่อง ไม่รวมเป็น U/P ของบล็อกหรือจัดสรรชั่วโมงขาด CAH โดยอัตโนมัติ · ปีไม่ครบไม่นำมาตัดสินผลรายปี','note'));
}
const impactC1Style=element('style');impactC1Style.textContent=`
 .summary-data-table.impact-c1-annual th,.summary-data-table.impact-c1-annual td,.summary-data-table.impact-c1-annual td.numeric{text-align:center!important;vertical-align:middle!important}
.impact-c1-events td{vertical-align:top}.impact-c1-events .impact-year{font-weight:700;background:#edf3f9;vertical-align:middle}.impact-c1-events select{width:100%;min-width:0;font-size:12px;padding:6px 3px;border:1px solid #ccd8e5;border-radius:6px}.impact-c1-events th{font-size:12px}
@media(max-width:760px){.impact-c1-events{display:table!important}.impact-c1-events thead{display:table-header-group!important}.impact-c1-events tbody{display:table-row-group!important}.impact-c1-events tr{display:table-row!important}.impact-c1-events td,.impact-c1-events th{display:table-cell!important}.impact-c1-events td::before{display:none}}
`;document.head.append(impactC1Style);
