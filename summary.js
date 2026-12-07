/* Summary CAH: authenticated database-driven analyses and source pages. */
let summaryCAHData=null,summaryCAHLoading=null,summaryCAHError='',summaryCAHUnit='C2',summaryCAHTopic='ภาพรวม',summaryCAHSearch='',summaryCAHPage=0;
const SUMMARY_CAH_SHEETS={sources:26000301,sections:26000302,annual:26000303,contract:26000304,maintenance:26000305,inventory:26000306};
const summaryCAHArchiveCache=new Map();let summaryCAHArchiveId='',summaryCAHArchivePage=0,summaryCAHArchiveBusy=false,summaryCAHArchiveError='';
function clearSummaryCAH(){if(typeof annualPlanRows!=='undefined')annualPlanRows=[];summaryCAHData=null;summaryCAHError='';summaryCAHArchiveCache.clear()}
async function loadSummaryCAH(force=false){
 if(summaryCAHLoading)return summaryCAHLoading;
 if(summaryCAHData&&!force)return summaryCAHData;
 summaryCAHError='';
 summaryCAHLoading=(async()=>{
  const result=await Promise.all(Object.entries(SUMMARY_CAH_SHEETS).map(async([key,gid])=>{
   const response=await fetch('https://docs.google.com/spreadsheets/d/'+ID+'/gviz/tq?gid='+gid+'&headers=1&tqx=out:json&t='+Date.now(),{credentials:'omit'});
   if(!response.ok)throw Error('อ่าน Summary CAH ไม่สำเร็จ');
   const text=await response.text(),json=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
   if(json.status!=='ok'||!json.table)throw Error('รูปแบบข้อมูล Summary ไม่ถูกต้อง');
   const headers=json.table.cols.map(c=>c.label);
   return [key,json.table.rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row.c[i]?.v??null])))];
  }));
  summaryCAHData=Object.fromEntries(result);summaryCAHData.loaded=new Date();if(typeof applyAnnualPlanRows==='function')applyAnnualPlanRows(summaryCAHData.contract);
  if(section==='summary')renderSummaryCAH();else if(section==='cah-impact')renderCAHImpact();
  return summaryCAHData;
 })().catch(error=>{summaryCAHError=error.message;if(section==='summary')renderSummaryCAH();else if(section==='cah-impact')renderCAHImpact();return null}).finally(()=>summaryCAHLoading=null);
 return summaryCAHLoading;
}
function summaryCAHUnits(){return summaryCAHUnit==='C2'?['CHN-C21','CHN-C22']:[summaryCAHUnit]}
function summaryCAHSource(id,page){const source=summaryCAHData?.sources.find(s=>s.source_id===id)||summaryCAHData?.archiveIndex?.find(s=>s.source_id===id);return (source?.name||id||'AAH Report ล่าสุดใน CAH DB')+(page?' · หน้า '+page:'')}
function summaryCAHAnnual(){
 const allowed=summaryCAHUnits(),legacy=summaryCAHData.annual.filter(r=>allowed.includes(r.unit)).map(r=>({...r,year:String(r.year),valid:Number.isFinite(r.cah)&&Number.isFinite(r.aah),final:+r.year<new Date().getFullYear()&&r.scope!=='COD partial',months:r.scope==='COD partial'||+r.year===2026?null:12,origin:'เอกสาร',gap:Math.max(0,r.cah-r.aah)}));
 const merged=new Map(legacy.map(r=>[r.unit+':'+r.year,r]));
 for(const r of records.filter(r=>allowed.includes(r.unit))){const prior=merged.get(r.unit+':'+r.year);merged.set(r.unit+':'+r.year,{...r,origin:'AAH Report ล่าสุด',prior,source_id:null,page:null,final:prior?.scope==='COD partial'?false:r.final,months:prior?.scope==='COD partial'?null:r.months})}
 return [...merged.values()].sort((a,b)=>+a.year-+b.year||a.unit.localeCompare(b.unit));
}
function summaryCAHTable(headers,rows,options={}){
 const wrap=element('div',undefined,'summary-table-wrap'),table=element('table',undefined,'summary-data-table'),head=element('thead'),tr=element('tr'),body=element('tbody');
 headers.forEach(h=>{const th=element('th',h);th.setAttribute('scope','col');tr.append(th)});head.append(tr);table.append(head);
 rows.forEach(row=>{const tr=element('tr');row.forEach((value,i)=>{const td=element('td',typeof value==='number'?f(value,3):value==null?'—':String(value));if(typeof value==='number'){td.className='numeric';if(options.heat){const nums=rows.map(r=>r[i]).filter(Number.isFinite),max=Math.max(0,...nums.map(Math.abs));if(max){const negative=value<0;td.style.backgroundColor='hsl('+(negative?5:205)+' 65% '+(97-Math.min(1,Math.abs(value)/max)*20)+'%)';td.style.color=negative?'#8b3439':'#244c6c'}}}tr.append(td)});body.append(tr)});
 if(!rows.length){const empty=element('td','ไม่มีข้อมูลตามตัวเลือก');empty.setAttribute('colspan',headers.length);const tr=element('tr');tr.append(empty);body.append(tr)}
 table.append(body);wrap.append(table);return wrap;
}
function summaryCAHChart(title,categories,series){
 const panel=annualPanel(title),width=1100,left=70,right=20,top=35,bottom=285,finite=series.flatMap(s=>s.values.filter(Number.isFinite)),max=Math.max(1,...finite),min=Math.min(0,...finite),span=max-min||1,step=(width-left-right)/Math.max(1,categories.length);
 const y=v=>bottom-(v-min)/span*(bottom-top),zero=y(0),svg=svgEl('svg',{viewBox:'0 0 1100 345',class:'summary-chart',role:'img','aria-label':title});
 for(let i=0;i<=4;i++){const v=min+span*i/4;svg.append(svgEl('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),stroke:'#dce5ef'}),svgEl('text',{x:left-8,y:y(v)+4,'text-anchor':'end','font-size':13,fill:'#60738a'},f(v,0)))}
 categories.forEach((category,i)=>{const slot=step*.8/series.length;series.forEach((s,j)=>{const value=s.values[i];if(!Number.isFinite(value))return;const w=Math.min(30,slot*.85),x=left+step*i+step*.1+slot*(j+.5)-w/2,rect=svgEl('rect',{x,y:Math.min(y(value),zero),width:w,height:Math.max(.5,Math.abs(y(value)-zero)),fill:s.color});rect.append(svgEl('title',{},category+' · '+s.name+' '+f(value,3)));svg.append(rect)});const label=svgEl('text',{x:left+step*(i+.5),y:309,'text-anchor':'middle','font-size':13,fill:'#34516c'},category);if(String(category).length>12){label.setAttribute('textLength',Math.max(24,step-5));label.setAttribute('lengthAdjust','spacingAndGlyphs')}svg.append(label)});
 const legend=element('div',undefined,'legend');series.forEach(s=>{const label=element('span','● '+s.name);label.style.color=s.color;legend.append(label)});panel.append(svg,legend);return panel;
}
let summaryOnePageYear='';
function summaryCAHOverview(host){
 const previous=summaryCAHUnit,rows=[];
 try{for(const unit of ['CHN-C1','CHN-C21','CHN-C22']){summaryCAHUnit=unit;rows.push(...summaryCAHAnnual())}}finally{summaryCAHUnit=previous}
 const years=[...new Set(rows.map(r=>String(r.year)))].sort((a,b)=>+b-+a);
 if(!years.length){host.append(element('p','ไม่มีข้อมูล CAH รายปี','note'));return}
 if(!years.includes(summaryOnePageYear))summaryOnePageYear=years[0];
 const controls=element('div',undefined,'unit-tabs'),pick=element('select');pick.setAttribute('aria-label','ปีสรุป CAH');years.forEach(y=>pick.add(new Option(y,y)));pick.value=summaryOnePageYear;pick.onchange=()=>{summaryOnePageYear=pick.value;renderSummaryCAH()};controls.append(element('strong','One Page Summary · ปี'),pick);host.append(controls);
 const grid=element('div',undefined,'summary-one-page'),finite=Number.isFinite,fmt=v=>finite(v)?f(v,2):'—',valid=r=>r&&r.valid&&finite(r.cah)&&r.cah>0&&finite(r.aah),gap=r=>Math.max(0,r.cah-r.aah);
 for(const [title,units] of [['CHN-C1',['CHN-C1']],['CHN-C2',['CHN-C21','CHN-C22']],['C21',['CHN-C21']],['C22',['CHN-C22']]]){
  const all=rows.filter(r=>units.includes(r.unit)),selected=units.map(u=>all.find(r=>r.unit===u&&String(r.year)===summaryOnePageYear)),paired=units.length===2;
  const comparable=selected.every(valid),closed=comparable&&selected.every(r=>r.final),sum=k=>selected.every(r=>r&&finite(r[k]))?selected.reduce((n,r)=>n+r[k],0):null,short=comparable?selected.reduce((n,r)=>n+gap(r),0):null;
  const card=element('section',undefined,'summary-kpi'),heading=element('div',undefined,'one-page-heading');
  heading.append(element('h2',title),element('span',!comparable?'ข้อมูลไม่ครบ':!closed?'ระหว่างปี / ไม่ครบปี':short>0?'ไม่ครบ CAH':'ครบ CAH','tag '+(!closed?'partial':short>0?'no':'yes')));
  card.append(heading,element('small',summaryOnePageYear+' · '+(paired?'หน่วย-ชั่วโมง':'ชั่วโมง')));
  const stats=element('div',undefined,'one-page-stats');
  for(const [label,value] of [['CAH',sum('cah')],['AAH',sum('aah')],['POH',sum('po')],['UOH',sum('up')],['ขาด CAH',short]]){const cell=element('div');cell.append(element('small',label),element('b',fmt(value)));stats.append(cell)}
  card.append(stats);
  const ratio=comparable?sum('aah')/sum('cah')*100:null;card.append(element('p','AAH / CAH: '+(ratio===null?'—':f(ratio,1)+'%')));
  card.append(element('p','Scope: '+units.map(u=>(paired?u.replace('CHN-','')+': ':'')+(maintenanceFor(u,summaryOnePageYear).map(j=>j.label).join(' · ')||'ยังไม่ระบุ')).join(' | ')));
  const history=all.filter(r=>r.final&&valid(r)),failed=history.filter(r=>gap(r)>0);
  card.append(element('p','ย้อนหลัง: ครบ '+(history.length-failed.length)+' / '+history.length+' · ไม่ครบ '+failed.length+' '+(paired?'หน่วย-ปี':'ปี')),element('small','ปีที่ไม่ครบ: '+(failed.map(r=>r.year+(paired?' '+r.unit.replace('CHN-',''):'')).join(' · ')||'—')));
  grid.append(card)
 }
 host.append(grid,element('p','CHN-C2 รวมหน่วย-ชั่วโมงของ C21 และ C22 โดยไม่หักกลบส่วนขาด · ไม่นับปี COD และปีไม่ครบในการสรุปย้อนหลัง','note'));
}
function summaryCAHHistory(host){
 const rows=summaryCAHAnnual(),years=[...new Set(rows.map(r=>r.year))],units=summaryCAHUnits(),palette=['#418bb4','#9167b5'];
 host.append(summaryCAHChart('AAH เทียบ CAH รายปี (ชั่วโมง)',years,units.flatMap((unit,i)=>[{name:unit.replace('CHN-','')+' AAH',color:palette[i],values:years.map(year=>rows.find(r=>r.year===year&&r.unit===unit)?.aah??null)},{name:unit.replace('CHN-','')+' CAH',color:i?'#c0a9d6':'#97bdd3',values:years.map(year=>rows.find(r=>r.year===year&&r.unit===unit)?.cah??null)}])));
 const p=annualPanel('ชั่วโมงความพร้อมและ Outage ตั้งแต่ COD');p.append(summaryCAHTable(['ปี','หน่วย','CAH','AAH','POH','UOH','AAH − CAH','ขาด CAH','สถานะ / แหล่งข้อมูล'],rows.map(r=>[r.year,r.unit.replace('CHN-',''),r.cah,r.aah,r.po,r.up,r.valid?r.aah-r.cah:null,r.valid?Math.max(0,r.cah-r.aah):null,(r.final?(r.aah>=r.cah?'ครบ CAH':'ไม่ครบ CAH'):'ข้อมูลบางช่วง')+' · '+r.origin]),{heat:true}));host.append(p);
 const avg=annualPanel('ภาพรวมเฉลี่ยสองหน่วยตามปี');avg.append(summaryCAHTable(['ปี','CAH เฉลี่ย','AAH เฉลี่ย','ส่วนต่างเฉลี่ย','จำนวนหน่วย'],years.map(year=>{const rs=rows.filter(r=>r.year===year);return [year,rs.reduce((s,r)=>s+(r.cah??0),0)/rs.length,rs.reduce((s,r)=>s+(r.aah??0),0)/rs.length,rs.reduce((s,r)=>s+(r.aah-r.cah),0)/rs.length,String(rs.length)]}),{heat:true}),element('p','ค่าเฉลี่ยคำนวณเฉพาะหน่วยที่เลือกในปีเดียวกัน · ปีปัจจุบันยังเป็นยอดสะสม ไม่สรุปผลสิ้นปี','note'));host.append(avg);
 host.append(summaryCAHChart('Planned / Unplanned Outage รายปี (ชั่วโมง)',years,units.flatMap((unit,i)=>[{name:unit.replace('CHN-','')+' POH',color:i?'#e5bf73':'#d3a34b',values:years.map(year=>rows.find(r=>r.year===year&&r.unit===unit)?.po??null)},{name:unit.replace('CHN-','')+' UOH',color:i?'#e59a9b':'#ce6062',values:years.map(year=>rows.find(r=>r.year===year&&r.unit===unit)?.up??null)}])));
}
function summaryCAHPlan(host){
 const units=summaryCAHUnits(),plans=summaryCAHData.contract.filter(r=>units.includes(r.unit)&&Number(r.year)>=2027),jobs=summaryCAHData.maintenance.filter(r=>units.includes(r.unit)),years=[...new Set(jobs.map(r=>String(r.year)))].sort();
 host.append(element('p','แยก POH ตามสัญญา Table I Rev.02 กับแผนซ่อมล่าสุด · ปี ค.ศ.ของแผนสัญญาเป็นการจับคู่ตามลำดับ CY ต้องตรวจวันเริ่ม–สิ้นสุด Contract Year ก่อนใช้ Settlement · CY26 เป็นงวดไม่เต็มปี','summary-callout'));
 host.append(summaryCAHChart('แผนซ่อมล่าสุดรายปี (ชั่วโมง)',years,units.map((unit,i)=>({name:unit.replace('CHN-',''),color:i?'#9167b5':'#418bb4',values:years.map(year=>jobs.find(r=>String(r.year)===year&&r.unit===unit)?.hours??null)}))));
 const p=annualPanel('แผนซ่อมล่าสุดเทียบแผนสัญญา');p.append(summaryCAHTable(['ปี*','CY','หน่วย','Scope งาน','POH แผนซ่อม','POH สัญญา','แผนซ่อม − สัญญา','CAH สัญญา','APR1','APR2'],plans.map(r=>{const job=jobs.find(j=>j.unit===r.unit&&j.year===r.year);return [String(r.year),String(r.cy),r.unit.replace('CHN-',''),job?.job||'—',job?.hours??null,r.po,Number.isFinite(job?.hours)&&Number.isFinite(r.po)?job.hours-r.po:null,r.cah,r.apr1,r.apr2]}),{heat:true}),element('p','APR1/APR2: บาท/kW ตามเอกสาร · ช่องว่างไม่แทนศูนย์ · ผลบวกระยะเวลาสองหน่วยเป็นหน่วย-ชั่วโมง ไม่ใช่เวลาหยุดพร้อมกันทั้ง Block','note'));host.append(p);
 const pp=annualPanel('ผลต่างแผนซ่อมกับสัญญาที่ควรติดตาม');const differences=plans.flatMap(r=>{const j=jobs.find(j=>j.unit===r.unit&&j.year===r.year);return Number.isFinite(j?.hours)&&Number.isFinite(r.po)&&j.hours!==r.po?[[String(r.year),r.unit,j.hours,r.po,j.hours-r.po,j.job]]:[]});pp.append(summaryCAHTable(['ปี*','หน่วย','แผนซ่อม','สัญญา','ผลต่าง (ชม.)','Scope'],differences,{heat:true}));host.append(pp);
}
function summaryCAHNumeric(text){
 if(typeof text==='number')return text;
 const s=String(text??'').trim().replace(/,/g,'').replace(/[−–]/g,'-');
 return /^[+-]?\d+(?:\.\d+)?\s*(?:%|MW|MWh|h|ชม\.|ชั่วโมง|วัน|kJ\/kWh)?$/.test(s)?Number(s.match(/^[+-]?\d+(?:\.\d+)?/)[0]):null;
}
function summaryCAHSourceTables(body){
 const tables=[];const blocks=body.split(/(?:^|\n)Table:\s*\n/).slice(1);
 blocks.forEach(block=>{const raw=block.split(/\n(?:Chart \(|Speaker notes:)/)[0],lines=raw.split('\n'),rows=[];
 for(const line of lines){if(line.includes('\t'))rows.push(line.split('\t').map(c=>c.trim()));else if(rows.length&&line.trim())rows[rows.length-1][rows[rows.length-1].length-1]+=' · '+line.trim()}
 if(rows.length>1){const width=Math.max(...rows.map(r=>r.length));tables.push(rows.map(r=>[...r,...Array(width-r.length).fill('')]))}});
 if(!tables.length){
  const candidates=body.split('\n').map(line=>line.trim().split(/\s{2,}/)).filter(row=>row.length>=3&&!row.some(c=>/EGATIF|Canvas width/.test(c)));
  const explicitHeader=candidates.find(row=>row.some(c=>/\((?:MW|kJ\/kWh|%|ชั่วโมง|ชม\.|วัน)\)/.test(c)));
  if(explicitHeader){const width=explicitHeader.length,rows=candidates.slice(candidates.indexOf(explicitHeader)+1).filter(r=>r.slice(-2).every(c=>summaryCAHNumeric(c)!==null)).map(r=>r.length>width?[r.slice(0,r.length-width+1).join(' '),...r.slice(r.length-width+1)]:r).filter(r=>r.length===width);if(rows.length>=2){tables.push([explicitHeader,...rows]);return tables}}
  const widths=[...new Set(candidates.map(r=>r.length))];
  widths.forEach(width=>{const rows=candidates.filter(r=>r.length===width),values=rows.filter(r=>r.slice(1).filter(c=>summaryCAHNumeric(c)!==null).length>=2);if(values.length>=2){const first=rows.indexOf(values[0]),header=first>0?rows[first-1]:['รายการ',...Array.from({length:width-1},(_,i)=>'ค่า '+(i+1))];tables.push([header,...values])}});
 }
 return tables;
}
function summaryCAHSourceChart(body){
 const blocks=body.split(/\nChart \([^)]+\):\s*\n/).slice(1),result=[];
 blocks.forEach(block=>{const lines=block.split('\n').filter(l=>l.trim()),categories=lines.find(l=>l.startsWith('Categories:'))?.slice(11).split(',').map(x=>x.trim());if(!categories?.length)return;const series=lines.filter(l=>l.includes(':')&&!l.startsWith('Categories:')).map((line,i)=>{const k=line.indexOf(':'),name=line.slice(0,k),entries=line.slice(k+1).split(',').map(x=>x.trim()),pairs=Object.fromEntries(entries.map(x=>{const eq=x.lastIndexOf('=');return [x.slice(0,eq),Number(x.slice(eq+1))]}));return {name,color:['#418bb4','#ce6062','#d3a34b','#9167b5'][i%4],values:categories.map(c=>Number.isFinite(pairs[c])?pairs[c]:null)}}).filter(s=>s.values.some(Number.isFinite));if(series.length)result.push({categories,series})});
 return result;
}
function summaryCAHSourcePage(host,s){
 const source=summaryCAHSource(s.source_id,s.page),detail=element('details',undefined,'summary-source-page'),heading=element('summary',s.title);detail.append(heading,element('p',source,'note'));
 const tables=summaryCAHSourceTables(s.body);let withoutTables=s.body.split('\nTable:')[0].split(/\nChart \(/)[0];
 if(tables.length){const lines=withoutTables.split('\n'),start=lines.findIndex(line=>tables[0][0].every(h=>line.includes(h)));if(start>=0)withoutTables=lines.slice(0,start).join('\n').trim()}
 detail.append(element('p',withoutTables,'summary-source-prose'));
 tables.forEach((rows,i)=>{const headers=rows[0],data=rows.slice(1).map(row=>row.map((c,j)=>{const n=summaryCAHNumeric(c);return n===null?c:/\(MW\)/.test(headers[j])&&Math.abs(n)>2000?String(c)+' · ตรวจสอบจุดทศนิยม':n}));detail.append(summaryCAHTable(headers,data,{heat:true}));
 const numericColumns=headers.map((_,j)=>j).filter(j=>j>0&&data.length<=24&&data.filter(r=>typeof r[j]==='number').length>=Math.max(2,data.length*.75));
 if(numericColumns.length&&data.length>=2&&!data.some(r=>r.some(c=>typeof c==='string'&&/Net Plant Output|Net HR|Heat Rate|Output.*@/i.test(c)))){const unitGroups=new Map();numericColumns.forEach(j=>{const unit=(headers[j].match(/\(([^)]+)\)/)||[])[1]||'ค่าในตาราง';if(!unitGroups.has(unit))unitGroups.set(unit,[]);unitGroups.get(unit).push(j)});unitGroups.forEach((cols,unit)=>detail.append(summaryCAHChart('ตาราง '+(i+1)+' · '+unit,data.map(r=>String(r[0])),cols.map((j,k)=>({name:headers[j],color:['#418bb4','#9167b5','#d3a34b','#ce6062'][k%4],values:data.map(r=>typeof r[j]==='number'?r[j]:null)})))))}
 });
 summaryCAHSourceChart(s.body).forEach(c=>detail.append(summaryCAHChart(s.title,c.categories,c.series)));
 const original=element('details',undefined,'summary-original');original.append(element('summary','ข้อความและบันทึกต้นทางครบหน้า'),element('pre',s.raw));detail.append(original);host.append(detail);
}
function summaryCAHDocuments(host){
 const data=summaryCAHData,filter=element('div',undefined,'summary-search'),search=element('input');search.type='search';search.placeholder='ค้นหาเหตุการณ์ Scope งาน COC สูตรคำนวณ หรือปี';search.value=summaryCAHSearch;search.setAttribute('aria-label','ค้นหาข้อมูลในเอกสาร Summary CAH');
 const button=element('button','ค้นหา');button.onclick=()=>{summaryCAHSearch=search.value;summaryCAHPage=0;renderSummaryCAH()};search.onkeydown=e=>{if(e.key==='Enter')button.click()};filter.append(search,button);host.append(filter);
 const selectedUnit=summaryCAHUnit==='C2'?null:summaryCAHUnit.replace('CHN-','');
 const pages=data.sections.filter(s=>(summaryCAHTopic==='เอกสารทั้งหมด'||s.category===summaryCAHTopic)&&(!summaryCAHSearch||(s.title+' '+s.body+' '+s.notes).toLowerCase().includes(summaryCAHSearch.toLowerCase()))&&(!selectedUnit||!data.sources.find(d=>d.source_id===s.source_id)?.name.includes(selectedUnit==='C21'?'CHN-C22_':'CHN-C21_')));
 host.append(element('p',pages.length+' หน้า · ข้อมูลและบันทึกต้นทางจาก CAH DB · กดหัวข้อเพื่อเปิดตาราง กราฟ และรายละเอียด','note'));
 const pageSize=15,last=Math.max(0,Math.ceil(pages.length/pageSize)-1);summaryCAHPage=Math.min(summaryCAHPage,last);pages.slice(summaryCAHPage*pageSize,(summaryCAHPage+1)*pageSize).forEach(s=>summaryCAHSourcePage(host,s));
 const pagination=element('div',undefined,'summary-pagination'),previous=element('button','ก่อนหน้า'),next=element('button','ถัดไป');previous.disabled=summaryCAHPage===0;next.disabled=summaryCAHPage===last;previous.onclick=()=>{summaryCAHPage--;renderSummaryCAH()};next.onclick=()=>{summaryCAHPage++;renderSummaryCAH()};pagination.append(previous,element('span','หน้า '+(summaryCAHPage+1)+' / '+(last+1)),next);host.append(pagination);
}
async function loadSummaryCAHArchive(id){
 const source=summaryCAHData?.archiveIndex?.find(s=>s.source_id===id);if(!source||!source.gid||summaryCAHArchiveCache.has(id)||summaryCAHArchiveBusy)return;
 summaryCAHArchiveBusy=true;summaryCAHArchiveError='';
 try{const response=await fetch('https://docs.google.com/spreadsheets/d/'+ID+'/gviz/tq?gid='+source.gid+'&headers=1&tqx=out:json',{credentials:'omit'}),text=await response.text(),json=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));if(!response.ok||json.status!=='ok')throw Error('อ่านเอกสารต้นฉบับไม่สำเร็จ');const raw=json.table.rows.map(r=>r.c[2]?.v||'').join(''),parts=raw.split('<PARSED TEXT FOR PAGE:'),pages=[];for(let i=1;i<parts.length;i++){const end=parts[i].indexOf('>');pages.push({page:parseInt(parts[i],10),body:parts[i].slice(end+1)})}if(!pages.length)pages.push({page:1,body:raw});summaryCAHArchiveCache.set(id,pages)}
 catch(e){summaryCAHArchiveError=e.message}finally{summaryCAHArchiveBusy=false;if(section==='summary')renderSummaryCAH()}
}
function summaryCAHArchive(host){
 const index=summaryCAHData.archiveIndex||[];
 if(!index.some(s=>s.source_id===summaryCAHArchiveId))summaryCAHArchiveId=index[0]?.source_id||'';
 const picker=element('select');picker.setAttribute('aria-label','เลือกเอกสารต้นฉบับ');index.forEach(s=>picker.add(new Option(s.name,s.source_id)));picker.value=summaryCAHArchiveId;picker.onchange=()=>{summaryCAHArchiveId=picker.value;summaryCAHArchivePage=0;summaryCAHArchiveError='';renderSummaryCAH()};const field=element('div',undefined,'summary-search');field.append(picker);host.append(field);
 const source=index.find(s=>s.source_id===summaryCAHArchiveId);if(!source){host.append(element('p','ยังไม่มีเอกสารต้นฉบับ'));return}
 host.append(element('p',source.status+' · '+(source.pages||'—')+' หน้า · '+source.name,'note'));
 if(!source.gid){host.append(element('p','ไฟล์นี้ไม่มีข้อความที่ถอดอ่านได้ ข้อมูลยังไม่ถูกนำมาคำนวณอัตโนมัติ · ดูรายละเอียดรายได้จากหัวข้อรายได้และการคำนวณ AP','summary-callout'));return}
 const pages=summaryCAHArchiveCache.get(source.source_id);
 if(!pages){host.append(element('p',summaryCAHArchiveError||'กำลังอ่านเอกสารที่เลือกจาก CAH DB…','summary-callout'));if(summaryCAHArchiveError){const retry=element('button','ลองใหม่');retry.onclick=()=>loadSummaryCAHArchive(source.source_id);host.append(retry)}else loadSummaryCAHArchive(source.source_id);return}
 summaryCAHArchivePage=Math.max(0,Math.min(summaryCAHArchivePage,pages.length-1));const paging=element('div',undefined,'summary-pagination'),prev=element('button','หน้าก่อน'),next=element('button','หน้าถัดไป');prev.disabled=summaryCAHArchivePage===0;next.disabled=summaryCAHArchivePage===pages.length-1;prev.onclick=()=>{summaryCAHArchivePage--;renderSummaryCAH()};next.onclick=()=>{summaryCAHArchivePage++;renderSummaryCAH()};paging.append(prev,element('span','หน้า '+pages[summaryCAHArchivePage].page+' · ช่วง '+(summaryCAHArchivePage+1)+'/'+pages.length),next);host.append(paging);
 const page=pages[summaryCAHArchivePage],detail={title:source.name+' · หน้า '+page.page,source_id:source.source_id,page:page.page,body:page.body.split('\nSpeaker notes:')[0],raw:page.body};summaryCAHSourcePage(host,detail);host.querySelector('.summary-source-page')?.setAttribute('open','');
}
function renderSummaryCAH(){
 const host=$('chnPanel');host.replaceChildren();host.hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;$('unitTabs').hidden=true;document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;
 $('title').textContent='Summary CAH';$('intro').textContent='ภาพรวม CAH · ผลจริง แผนซ่อม สัญญา และการวิเคราะห์จาก CAH DB';
 const header=element('div',undefined,'summary-hero');header.append(element('small','CHANA POWER PLANT · CAH DATABASE'),element('h1','Summary CAH'),element('p','เชื่อมผลความพร้อมจ่าย แผนซ่อม เหตุการณ์ และเงื่อนไข PPA ในหน้าเดียว'));host.append(header);
 if(!summaryCAHData){const p=element('p',summaryCAHError?'โหลด Summary ไม่สำเร็จ: '+summaryCAHError:'กำลังอ่านข้อมูล Summary จาก CAH DB…','summary-callout');host.append(p);if(summaryCAHError){const retry=element('button','ลองใหม่');retry.onclick=()=>loadSummaryCAH(true);host.append(retry)}return}
 const units=element('div',undefined,'unit-tabs plant-unit-tabs');[['CHN-C1','CHN-C1'],['C2','CHN-C2'],['CHN-C21','C21'],['CHN-C22','C22']].forEach(([value,label])=>{const b=element('button',label,summaryCAHUnit===value?'active':'');b.onclick=()=>{summaryCAHUnit=value;summaryCAHPage=0;renderSummaryCAH()};units.append(b)});if(summaryCAHTopic!=='ภาพรวม')host.append(units);
 const categories=[...new Set(summaryCAHData.sources.map(s=>s.category))],topics=element('div',undefined,'summary-topic-tabs');
 ['ภาพรวม','รายปีตั้งแต่ COD','แผนและสัญญา',...categories,'เอกสารทั้งหมด','เอกสารต้นฉบับและรุ่นก่อน','ทะเบียนข้อมูล'].forEach(topic=>{const b=element('button',topic,summaryCAHTopic===topic?'active':'');b.onclick=()=>{summaryCAHTopic=topic;summaryCAHPage=0;renderSummaryCAH()};topics.append(b)});host.append(topics,element('p','ข้อมูลจาก '+summaryCAHData.sources.length+' เอกสารหลัก · '+summaryCAHData.sections.length+' หน้า · อัปเดต '+summaryCAHData.loaded.toLocaleString('th-TH'),'note'));
 if(summaryCAHTopic==='ภาพรวม')summaryCAHOverview(host);else if(summaryCAHTopic==='รายปีตั้งแต่ COD')summaryCAHHistory(host);else if(summaryCAHTopic==='แผนและสัญญา')summaryCAHPlan(host);else if(summaryCAHTopic==='เอกสารต้นฉบับและรุ่นก่อน')summaryCAHArchive(host);else if(summaryCAHTopic==='ทะเบียนข้อมูล'){
 const p=annualPanel('เอกสารหลักที่นำเข้ารายหน้า');p.append(summaryCAHTable(['หัวข้อ','ชื่อไฟล์','หน้า','สถานะ'],summaryCAHData.sources.map(s=>[s.category,s.name,String(s.pages),s.status])));host.append(p);
 const inventory=annualPanel('ทะเบียนไฟล์ประกอบและรุ่นเอกสาร');inventory.append(summaryCAHTable(['ชื่อไฟล์','สถานะการนำเข้า'],summaryCAHData.inventory.map(s=>[s.name,(summaryCAHData.archiveIndex||[]).find(a=>a.source_id===s.id)?.status||s.import_status])),element('p','ทะเบียนนี้แสดงไฟล์ประกอบและรุ่นเก่าแยกจากเอกสารหลัก ข้อมูลต้นทาง Event และ AAH ล่าสุดอ่านจากตารางเดิมใน CAH DB','note'));host.append(inventory);
 }else summaryCAHDocuments(host);
}
const summaryCAHRenderBefore=render;render=function(){if(section==='summary'){renderSummaryCAH();return}summaryCAHRenderBefore()};
const summaryCAHLoadBefore=load;load=async function(){await summaryCAHLoadBefore();await loadSummaryCAH(true)};
const summaryCAHNav=element('button','Summary CAH');summaryCAHNav.dataset.section='summary';summaryCAHNav.append(element('span','ภาพรวม · วิเคราะห์ · เอกสาร'));summaryCAHNav.onclick=()=>selectSection('summary');document.querySelector('nav').prepend(summaryCAHNav);
section='summary';document.querySelectorAll('[data-section]').forEach(b=>b.classList.toggle('active',b.dataset.section===section));
const summaryCAHStyles=element('style');summaryCAHStyles.textContent=`
.summary-hero{padding:20px 24px;margin-bottom:16px;background:linear-gradient(115deg,#102b46,#235b7b);border-radius:16px;color:white;border-top:5px solid #e6b43f}.summary-hero h1{margin:8px 0;font-size:1.8rem}.summary-hero small{color:#d6e7f4;letter-spacing:.08em}.summary-hero p{margin:0;color:#e0edf5}.summary-topic-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.summary-topic-tabs button{padding:8px 12px;font-size:.85rem;border:1px solid #d5e0ed;border-radius:8px;background:white;color:#34516c}.summary-topic-tabs button.active{background:#173c5d;color:white;border-color:#173c5d}.summary-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin:18px 0}.summary-kpi{background:white;border:1px solid #dce5ef;border-left:5px solid #418bb4;border-radius:12px;padding:16px}.summary-kpi h2{margin:0 0 12px;font-size:1.05rem}.summary-kpi strong{font-size:1.8rem;color:#214966}.summary-kpi p{margin:6px 0}.summary-kpi small{color:#60738a}.summary-callout{padding:14px 18px;background:#fff8e4;border:1px solid #eddfb5;border-radius:10px;line-height:1.65}.summary-chart{display:block;width:100%;height:auto;min-width:0}.summary-data-table{width:100%;table-layout:fixed;border-collapse:collapse}.summary-data-table th,.summary-data-table td{font-size:.8rem;padding:9px 6px;text-align:left;vertical-align:top;border-bottom:1px solid #e4eaf2;overflow-wrap:anywhere}.summary-data-table th{background:#edf3f9;color:#294b6b}.summary-data-table .numeric{text-align:right;font-variant-numeric:tabular-nums}.summary-table-wrap{padding:8px 12px;max-width:100%;overflow-x:hidden}.summary-source-page{margin:10px 0;background:white;border:1px solid #dce5ef;border-radius:12px;padding:14px 18px}.summary-source-page>summary{cursor:pointer;font-weight:700;color:#244b6b;line-height:1.5}.summary-source-prose{white-space:pre-wrap;line-height:1.6;font-size:.95rem}.summary-original{margin-top:16px;color:#65748a}.summary-original pre{font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.85rem;line-height:1.65}.summary-search{display:flex;gap:8px;margin:12px 0}.summary-search select{width:100%;min-width:0;padding:10px;border:1px solid #cbd7e5;border-radius:8px;font:inherit}.summary-search input{flex:1;min-width:0;padding:10px 12px;border:1px solid #cbd7e5;border-radius:8px;font:inherit}.summary-pagination{display:flex;align-items:center;justify-content:center;gap:14px;margin:16px 0}.summary-source-page .annual-panel{margin-top:14px}
@media(max-width:760px){.summary-data-table{display:table!important}.summary-data-table thead{display:table-header-group!important}.summary-data-table tbody{display:table-row-group!important}.summary-data-table tr{display:table-row!important}.summary-data-table th,.summary-data-table td{display:table-cell!important;font-size:.65rem;padding:6px 3px}.summary-hero{padding:16px}.summary-kpi strong{font-size:1.5rem}}
`;document.head.append(summaryCAHStyles);
renderSummaryCAH();

/* Combine C21/C22 event tables already stored in Summary_Sections. */
let cahImpactUnit='CHN-C2';
function renderCAHImpact(){
 const host=$('chnPanel');
 host.replaceChildren();host.hidden=false;
 $('standardAnalysis').hidden=true;$('eventPanel').hidden=true;$('unitTabs').hidden=true;document.querySelector('.filters').hidden=true;
 $('title').textContent='CAH Annual Impact · '+cahImpactUnit;
 const tabs=element('div',undefined,'unit-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','หน่วยผลิต CAH Impact');
 ['CHN-C1','CHN-C2'].forEach(unit=>{const b=element('button',unit,unit===cahImpactUnit?'active':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(unit===cahImpactUnit));b.onclick=()=>{cahImpactUnit=unit;renderCAHImpact()};tabs.append(b)});host.append(tabs);
 $('intro').textContent='รายงานวิเคราะห์ 6 หน้าในรูปแบบเว็บ · แสดงจากข้อมูลที่จัดเก็บไว้ใน CAH DB';
 if(!summaryCAHData){
  host.append(element('p',summaryCAHError?'อ่าน CAH DB ไม่สำเร็จ: '+summaryCAHError:'กำลังอ่านข้อมูลรายงานจาก CAH DB…','summary-callout'));
  if(summaryCAHError){const retry=element('button','ลองใหม่');retry.onclick=()=>loadSummaryCAH(true);host.append(retry)}
  return;
 }
 if(cahImpactUnit==='CHN-C1'&&typeof renderCAHImpactC1==='function')renderCAHImpactC1(host);
 else if(cahImpactUnit==='CHN-C2'&&typeof renderCAHImpactC2==='function')renderCAHImpactC2(host);
 else host.append(element('p','โหลด CAH Impact ไม่สำเร็จ กรุณารีเฟรช','note'));
}
const summaryCAHRenderForImpact=render;
render=function(){if(section==='cah-impact'){renderCAHImpact();return}summaryCAHRenderForImpact()};
const cahImpactNav=element('button','CAH Impact');
cahImpactNav.dataset.section='cah-impact';
cahImpactNav.append(element('span','CHN-C1 / CHN-C2'));
cahImpactNav.onclick=()=>selectSection('cah-impact');
summaryCAHNav.after(cahImpactNav);
const cahImpactStyle=element('style');
cahImpactStyle.textContent=`
.impact-hero{margin-top:4px}
.impact-page{margin:18px 0 24px;background:#fff;border:1px solid #dce5ef;border-radius:17px;overflow:hidden;box-shadow:0 7px 24px #2436530b}
.impact-page-cap{display:flex;align-items:center;gap:14px;padding:17px 22px;background:linear-gradient(100deg,#eef3fa,#f2effb);border-bottom:1px solid #e0e7f1}
.impact-page-cap h2{font-size:19px;line-height:1.45}
.impact-page-number{flex:0 0 auto;color:#fff;background:#203c5c;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;letter-spacing:.04em}
.impact-page-content{padding:8px 14px 18px}
.impact-page-content>.summary-source-page{border:0;padding:0}
.impact-page-content>.summary-source-page>summary{display:none}
.impact-page-content .summary-source-page[open]{padding-top:8px}
@media(max-width:680px){.impact-page-cap{align-items:flex-start;padding:13px}.impact-page-cap h2{font-size:16px}.impact-page-number{font-size:11px}}
`;
document.head.append(cahImpactStyle);

const onePageStyle=element('style');onePageStyle.textContent='.summary-one-page{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.one-page-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.one-page-heading h2{margin:0}.one-page-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:12px 0}.one-page-stats div{background:#eef4fa;text-align:center;padding:6px 3px;border-radius:7px;overflow-wrap:anywhere}.one-page-stats small,.one-page-stats b{display:block;font-size:clamp(.75rem,1.1vw,1.05rem)}.one-page-stats div:last-child{background:#fff0ef;color:#aa3434}@media(max-width:900px){.summary-one-page{grid-template-columns:1fr}}';document.head.append(onePageStyle);
