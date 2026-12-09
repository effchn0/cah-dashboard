/* Summary CAH: authenticated database-driven analyses and source pages. */
let summaryCAHData=null,summaryCAHLoading=null,summaryCAHError='',summaryCAHUnit='C2';
const SUMMARY_CAH_SHEETS={sources:26000301,sections:26000302,annual:26000303,contract:26000304,maintenance:26000305,inventory:26000306};
function clearSummaryCAH(){if(typeof annualPlanRows!=='undefined')annualPlanRows=[];summaryCAHData=null;summaryCAHError=''}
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
 const allowed=summaryCAHUnits(),legacy=summaryCAHData.annual.filter(r=>allowed.includes(r.unit)).map(r=>({...r,year:String(r.year),valid:Number.isFinite(r.cah)&&Number.isFinite(r.aah),final:+r.year<CURRENT&&r.scope!=='COD partial',months:r.scope==='COD partial'||+r.year>=CURRENT?null:12,origin:'เอกสาร',gap:Math.max(0,r.cah-r.aah)}));
 const merged=new Map(legacy.map(r=>[r.unit+':'+r.year,r]));
 for(const r of records.filter(r=>allowed.includes(r.unit))){const prior=merged.get(r.unit+':'+r.year);merged.set(r.unit+':'+r.year,{...r,origin:'AAH Report ล่าสุด',prior,source_id:null,page:null,final:+r.year<CURRENT&&prior?.scope!=='COD partial'&&r.final&&r.months===12,months:prior?.scope==='COD partial'?null:r.months})}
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
let summaryLifetimeUnit='CHN-C1',summaryLifetimeCut=true;
function summaryCAHOverview(host){
 const previous=summaryCAHUnit,all=[];
 try{for(const unit of ['CHN-C1','CHN-C21','CHN-C22']){summaryCAHUnit=unit;all.push(...summaryCAHAnnual())}}finally{summaryCAHUnit=previous}
 const num=Number.isFinite,valid=r=>r&&r.valid&&num(r.cah)&&num(r.aah),gap=r=>Math.max(0,r.cah-r.aah),fmt=v=>num(v)?f(v,0):'—';
 const grid=element('div',undefined,'lifetime-grid');
 const models=[['CHN-C1','CHN-C1'],['CHN-C21','CHN-C21'],['CHN-C22','CHN-C22'],['CHN-C2 (C21+C22)','C2']];
 const tabs=element('div',undefined,'unit-tabs lifetime-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','เลือกโรงไฟฟ้า One Page Summary');
 for(const [label,value] of models){const active=summaryLifetimeUnit===value,b=element('button',label,active?'active':'');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(active));b.setAttribute('aria-controls','lifetime-panel');b.onclick=()=>{summaryLifetimeUnit=value;renderSummaryCAH()};tabs.append(b)}
 host.append(tabs);grid.id='lifetime-panel';grid.setAttribute('role','tabpanel');grid.setAttribute('aria-label',models.find(m=>m[1]===summaryLifetimeUnit)?.[0]||'CHN-C1');
 for(const [title,unit] of models.filter(m=>m[1]===summaryLifetimeUnit)){
  const paired=unit==='C2',units=paired?['CHN-C21','CHN-C22']:[unit],source=all.filter(r=>units.includes(r.unit)),years=[...new Set(source.map(r=>String(r.year)))].sort((a,b)=>+a-+b);
  const recordsByYear=years.map(year=>{
   const rs=units.map(u=>source.find(r=>r.unit===u&&String(r.year)===year)),present=rs.every(Boolean);
   const mean=k=>present&&rs.every(r=>num(r[k]))?rs.reduce((n,r)=>n+r[k],0)/units.length:null;
   const comparable=present&&rs.every(valid),final=+year<CURRENT&&comparable&&rs.every(r=>r.final&&r.months===12);
   const matched= !paired||!present?present:(rs.every(r=>r.final)||((rs[0].months!=null&&rs[0].months===rs[1].months)||(rs.every(r=>r.prior?.scope==='COD partial'||r.scope==='COD partial'))));
   const balances=present?rs.map(reportHourBalance):[],balanceMean=k=>present&&balances.every(b=>num(b[k]))?balances.reduce((n,b)=>n+b[k],0)/units.length:null;
   return {year,rs,unaccounted:balanceMean('unaccounted'),remaining:balanceMean('remaining'),outside:balanceMean('outside'),over:balanceMean('over'),cah:mean('cah'),aah:mean('aah'),po:mean('po'),up:mean('up'),valid:comparable&&matched,final:final&&matched,matched};
  });
  const closed=recordsByYear.filter(r=>+r.year<CURRENT&&r.final&&r.valid),failed=closed.filter(r=>gap(r)>0),met=closed.length-failed.length,rate=closed.length?100*met/closed.length:null,avg=k=>closed.length&&closed.every(r=>num(r[k]))?closed.reduce((n,r)=>n+r[k],0)/closed.length:null;
  const totalGap=closed.length?failed.reduce((n,r)=>n+gap(r),0):null,totalCah=closed.length?closed.reduce((n,r)=>n+r.cah,0):null,avgPh=closed.length?closed.reduce((n,r)=>n+((+r.year%4===0&&(+r.year%100!==0||+r.year%400===0))?8784:8760),0)/closed.length:null;
  const card=element('section',undefined,'lifetime-card'),head=element('div',undefined,'lifetime-head');
  head.append(element('div',title,'lifetime-title'),element('span',years.length?years[0]+' – '+years.at(-1):'ไม่มีข้อมูล','lifetime-period'));card.append(head);
  card.append(element('p',paired?'ค่าเฉลี่ย C21 + C22 รายปี · เฉพาะช่วงข้อมูลตรงกัน':'ตั้งแต่ปีแรกที่มีข้อมูลถึงปีล่าสุด','lifetime-caption'));
  const hero=element('div',undefined,'lifetime-hero'),ring=element('div',undefined,'lifetime-ring');ring.style.setProperty('--achievement',(rate??0)+'%');ring.append(element('strong',rate===null?'—':f(rate,0)+'%'));
  const outcome=element('div');outcome.append(element('small','ความสำเร็จ CAH · '+(closed.length?closed[0].year+'–'+closed.at(-1).year:'ไม่มีปีสมบูรณ์')),element('h3',met+' / '+closed.length+' ปี'),element('span','ครบ '+met+' ปี','tag yes'),element('span','ไม่ครบ '+failed.length+' ปี','tag no'));hero.append(ring,outcome);card.append(hero);
  const stats=element('div',undefined,'lifetime-stats');stats.setAttribute('aria-label','สถิติปีปฏิทินสมบูรณ์ ไม่รวมปี '+CURRENT);
  for(const [label,value,denom,basis] of [['CAH เฉลี่ย',avg('cah'),avgPh,'PH'],['AAH เฉลี่ย',avg('aah'),avg('cah'),'CAH'],['POH เฉลี่ย',avg('po'),avgPh,'PH'],['UOH เฉลี่ย',avg('up'),avgPh,'PH'],['ขาดสะสม',totalGap,totalCah,'CAH']]){const cell=element('div'),pct=num(value)&&num(denom)&&denom>0?' ('+f(value/denom*100,2)+'%)':'';cell.append(element('small',label),element('b',fmt(value)),element('small','ชม.'+pct));cell.title=label+' · % เทียบ '+basis+(label==='ขาดสะสม'?' สะสม':' เฉลี่ย');stats.append(cell)}card.append(stats);
  const plot=element('div',undefined,'lifetime-trend');plot.append(element('h3','CAH / AAH · แนวโน้มตั้งแต่เริ่มเดินเครื่อง'));const control=element('label',undefined,'availability-all lifetime-cut'),check=element('input');check.type='checkbox';check.checked=summaryLifetimeCut;check.onchange=()=>{summaryLifetimeCut=check.checked;renderSummaryCAH()};control.append(check,document.createTextNode(' ตัดแกน Y'));plot.append(control);
  const w=Math.max(1100,years.length*76+80),h=404,left=64,right=16,top=34,bottom=292,step=(w-left-right)/Math.max(1,years.length),x=i=>left+step*(i+.5),topV=Math.max(9000,...recordsByYear.flatMap(r=>[r.cah,r.aah,(r.aah??0)+(r.po??0)+(r.up??0)]).filter(num)),anchors=recordsByYear.filter(r=>r.valid).flatMap(r=>[r.aah,r.cah]).filter(v=>num(v)&&v>0),base=summaryLifetimeCut&&anchors.length?Math.max(0,Math.floor(Math.min(...anchors)*.9/500)*500):0,y=v=>bottom-(Math.max(base,v)-base)/(topV-base)*(bottom-top);
  const svg=svgEl('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':title+' CAH AAH POH UOH รายปี พร้อมเปอร์เซ็นต์และประเภทงานซ่อม'});
  Array.from({length:5},(_,i)=>base+(topV-base)*i/4).forEach(v=>svg.append(svgEl('line',{x1:left,x2:w-right,y1:y(v),y2:y(v),stroke:'#e4ebf2'}),svgEl('text',{x:left-6,y:y(v)+4,'text-anchor':'end','font-size':12,fill:'#64748b'},f(v,0))));
  if(base>0)svg.append(svgEl('path',{d:'M '+(left-6)+' '+(bottom-9)+' l 12 6 m -12 0 l 12 6',fill:'none',stroke:'#182d43','stroke-width':2}));
  const txt=(xx,yy,label,color,size=12,weight=600)=>svgEl('text',{x:xx,y:yy,'text-anchor':'middle','font-size':size,'font-weight':weight,fill:color},label);
  const scopeType=(u,yr,r)=>{
   if(String(yr)==='2014'&&['CHN-C21','CHN-C22'].includes(u))return {label:'-',guess:false};
   if(!r)return {label:'—',guess:false};
   const scope=maintenanceFor(u,yr).map(j=>j.label).join(' ');
   const mo=/\bMO\b|Major Overhaul|Major Inspection/i.test(scope),ci=/\bCI\b|Combustion Inspection/i.test(scope);
   if(mo||ci)return {label:mo&&ci?'MO/CI':mo?'MO':'CI',guess:false};
   if(!num(r.po)||r.po<=0)return {label:'—',guess:false};
   return {label:r.po>400?'MO':'CI',guess:true};
  };
  let line='',open=false;const values=[],targets=[];
  recordsByYear.forEach((r,i)=>{
   const xx=x(i),bw=Math.min(step*.76,72);
   if(r.valid){
    let off=0;const small=[];
    for(const [k,c] of [['aah','#418bb4'],['po','#d3a34b'],['up','#ce6062'],...['unaccounted','remaining','outside'].filter(k=>num(r[k])&&r[k]>0).map(k=>[k,PH_BALANCE_COLORS[k]])]){
     if(!num(r[k])||r[k]<0)continue;
     const high=off+r[k],height=y(off)-y(high);
     if(height>0){const rect=svgEl('rect',{x:xx-bw/2,y:y(high),width:bw,height,fill:c});rect.append(svgEl('title',{},r.year+' '+k.toUpperCase()+' '+f(r[k],2)+' ชม.'));svg.append(rect)}
     if(height>=15){values.push(txt(xx,(y(high)+y(off))/2+4,fmt(r[k]),k==='po'?'#49320d':['remaining','outside'].includes(k)?'#34465a':'#fff',12,700))}
     else {small.push({k,c,v:r[k]})}
     off=high;
    }
    small.forEach((v,j)=>{const t=txt(xx,Math.max(11,y(off)-16-j*13),fmt(v.v),v.k==='po'?'#896014':v.k==='up'?'#a32f3b':'#286c94',10,700);t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width','3');t.append(svgEl('title',{},v.k.toUpperCase()+' '+f(v.v,2)+' ชม.'));values.push(t)});
    line+=(open?' L ':' M ')+xx+' '+y(r.cah);open=true;
    const t=txt(xx,y(r.cah)-6,fmt(r.cah),'#152b42',12,700);t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#fff');t.setAttribute('stroke-width','3');targets.push(t);
   }else open=false;
   const status=!r.final?'partial':gap(r)>0?'no':'yes',color=status==='partial'?'#64748b':status==='no'?'#b13c45':'#23734d',bg=status==='partial'?'#e9edf3':status==='no'?'#fce1e2':'#dcf3e5';
   const tag=svgEl('rect',{x:xx-Math.min(step*.43,34),y:bottom+9,width:Math.min(step*.86,68),height:24,rx:6,fill:bg,stroke:color,'stroke-width':.7});tag.append(svgEl('title',{},r.year+' · '+(status==='partial'?'ปีหรือข้อมูลไม่สมบูรณ์':status==='no'?'ไม่ครบ CAH':'ครบ CAH')));svg.append(tag,txt(xx,bottom+25,r.year,color,13,700));
   const scopes=units.map((u,j)=>scopeType(u,r.year,r.rs[j]));
   const parts=scopes.every(z=>z.label==='-')?[{label:'-',mo:false}]:scopes.flatMap((z,j)=>z.label.split('/').map((label,k)=>({label:label+(z.guess&&k===0?'*':''),mo:label==='MO',unit:units[j],guess:z.guess})));
   const widths=parts.map(z=>Math.max(12,z.label.length*7+ (z.mo?8:2))),total=widths.reduce((n,v)=>n+v,0)+Math.max(0,parts.length-1)*5,scale=Math.min(1,(step-5)/Math.max(1,total));
   const scopeGroup=svgEl('g',{transform:'translate('+xx+' '+(bottom+43)+') scale('+scale+')'});
   scopeGroup.append(svgEl('title',{},units.map((u,j)=>u+' '+scopes[j].label+(scopes[j].guess?' (ประมาณจาก POH: >400 ชม. = MO)':'')).join(' · ')));
   let cursor=-total/2;
   parts.forEach((z,j)=>{const width=widths[j],center=cursor+width/2;if(z.mo)scopeGroup.append(svgEl('rect',{x:cursor,y:-10,width,height:18,rx:5,fill:'#7c3aed'}));scopeGroup.append(txt(center,4,z.label,z.mo?'#fff':'#34516c',12,700));cursor+=width;if(j<parts.length-1){scopeGroup.append(txt(cursor+2.5,4,'/','#64748b',10,500));cursor+=5}});svg.append(scopeGroup);
   const ratio=r.final&&r.valid&&r.cah>0?r.aah/r.cah*100:null,delta=ratio===null?null:ratio-100;
   svg.append(txt(xx,bottom+68,ratio===null?'—':f(ratio,1)+'%',color,13,700));
   const deltaLabel=delta===null?'—':Math.abs(delta)<.000001?'พอดี':(delta>0?'+':'−')+f(Math.abs(delta),1)+'%';
   svg.append(txt(xx,bottom+86,deltaLabel,color,11,600));
  });
  if(line)svg.append(svgEl('path',{d:line,fill:'none',stroke:'#152b42','stroke-width':2,'stroke-dasharray':'4 2'}));
  svg.append(...values,...targets);
  const legend=element('div',undefined,'lifetime-legend');for(const [label,color] of [['■ AAH','#418bb4'],['■ POH','#a77920'],['■ UOH','#ce6062'],...PH_BALANCE_LEGEND,['┄ CAH','#152b42'],['ปีครบ','#23734d'],['ปีไม่ครบ','#b13c45'],['ปีไม่สมบูรณ์','#64748b']]){const item=element('span',label);item.style.color=color;legend.append(item)}
  plot.append(svg,legend,element('p',PH_BALANCE_NOTE,'note'));card.append(plot);
  grid.append(card);
 }
 host.append(grid,element('p','ค่าเฉลี่ยและสถิติผลสำเร็จใช้ปีสมบูรณ์ที่เปรียบเทียบได้เท่านั้น · ปี COD และปีปัจจุบันที่ไม่ครบแสดงในกราฟเมื่อข้อมูลเทียบกันได้ · CHN-C2 = (C21 + C22) ÷ 2','note'));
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
function renderSummaryCAH(){
 const host=$('chnPanel');host.replaceChildren();host.hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;$('unitTabs').hidden=true;document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;
 $('title').textContent='One Page Summary';$('intro').textContent='';
 if(!summaryCAHData){host.append(element('p',summaryCAHError?'โหลด Summary ไม่สำเร็จ: '+summaryCAHError:'กำลังอ่านข้อมูล CAH DB…','summary-callout'));if(summaryCAHError){const retry=element('button','ลองใหม่');retry.onclick=()=>loadSummaryCAH(true);host.append(retry)}return}
 summaryCAHOverview(host);
}
const summaryCAHRenderBefore=render;render=function(){if(section==='summary'){renderSummaryCAH();return}summaryCAHRenderBefore()};
const summaryCAHLoadBefore=load;load=async function(){await summaryCAHLoadBefore();await loadSummaryCAH(true)};
const summaryCAHNav=element('button','Summary CAH');summaryCAHNav.dataset.section='summary';summaryCAHNav.append(element('span','ตั้งแต่ COD ถึงปัจจุบัน'));summaryCAHNav.onclick=()=>selectSection('summary');document.querySelector('nav').prepend(summaryCAHNav);
section='summary';document.querySelectorAll('[data-section]').forEach(b=>b.classList.toggle('active',b.dataset.section===section));
const summaryCAHStyles=element('style');summaryCAHStyles.textContent=`
.summary-hero{padding:20px 24px;margin-bottom:16px;background:linear-gradient(115deg,#102b46,#235b7b);border-radius:16px;color:white;border-top:5px solid #e6b43f}.summary-hero h1{margin:8px 0;font-size:1.8rem}.summary-hero small{color:#d6e7f4;letter-spacing:.08em}.summary-hero p{margin:0;color:#e0edf5}.summary-topic-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.summary-topic-tabs button{padding:8px 12px;font-size:.85rem;border:1px solid #d5e0ed;border-radius:8px;background:white;color:#34516c}.summary-topic-tabs button.active{background:#173c5d;color:white;border-color:#173c5d}.summary-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin:18px 0}.summary-kpi{background:white;border:1px solid #dce5ef;border-left:5px solid #418bb4;border-radius:12px;padding:16px}.summary-kpi h2{margin:0 0 12px;font-size:1.05rem}.summary-kpi strong{font-size:1.8rem;color:#214966}.summary-kpi p{margin:6px 0}.summary-kpi small{color:#60738a}.summary-callout{padding:14px 18px;background:#fff8e4;border:1px solid #eddfb5;border-radius:10px;line-height:1.65}.summary-chart{display:block;width:100%;height:auto;min-width:0}.summary-data-table{width:100%;table-layout:fixed;border-collapse:collapse}.summary-data-table th,.summary-data-table td{font-size:.8rem;padding:9px 6px;text-align:left;vertical-align:top;border-bottom:1px solid #e4eaf2;overflow-wrap:anywhere}.summary-data-table th{background:#edf3f9;color:#294b6b}.summary-data-table .numeric{text-align:right;font-variant-numeric:tabular-nums}.summary-table-wrap{padding:8px 12px;max-width:100%;overflow-x:hidden}.summary-source-page{margin:10px 0;background:white;border:1px solid #dce5ef;border-radius:12px;padding:14px 18px}.summary-source-page>summary{cursor:pointer;font-weight:700;color:#244b6b;line-height:1.5}.summary-source-prose{white-space:pre-wrap;line-height:1.6;font-size:.95rem}.summary-original{margin-top:16px;color:#65748a}.summary-original pre{font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.85rem;line-height:1.65}.summary-search{display:flex;gap:8px;margin:12px 0}.summary-search select{width:100%;min-width:0;padding:10px;border:1px solid #cbd7e5;border-radius:8px;font:inherit}.summary-search input{flex:1;min-width:0;padding:10px 12px;border:1px solid #cbd7e5;border-radius:8px;font:inherit}.summary-pagination{display:flex;align-items:center;justify-content:center;gap:14px;margin:16px 0}.summary-source-page .annual-panel{margin-top:14px}
@media(max-width:760px){.summary-data-table{display:table!important}.summary-data-table thead{display:table-header-group!important}.summary-data-table tbody{display:table-row-group!important}.summary-data-table tr{display:table-row!important}.summary-data-table th,.summary-data-table td{display:table-cell!important;font-size:.65rem;padding:6px 3px}.summary-hero{padding:16px}.summary-kpi strong{font-size:1.5rem}}
`;document.head.append(summaryCAHStyles);
renderSummaryCAH();

/* Combine C21/C22 event tables already stored in Summary_Sections. */
function impactMaintenanceHistory(host,units){
 const panel=annualPanel('Maintenance History: Year-by-Year · ประวัติและแผนซ่อม'),body=element('div',undefined,'impact-maint-body');
 const data=summaryCAHData||{},history=data.sections?.find(r=>r.id==='DOC3-3'||(/Maintenance History: Year-by-Year/.test(r.title||'')&&/Chart \(barChart\)/.test(r.body||''))),charts=(history?.body||'').split('Chart (barChart):').slice(1);
 const points=new Map(),key=(u,y)=>u+'|'+y;
 const add=(u,y,item)=>points.set(key(u,y),{unit:u,year:y,...item});
 for(const [i,u] of ['CHN-C21','CHN-C22'].entries()){
  if(!units.includes(u)||!charts[i])continue;
  const found=new Map();
  for(const line of charts[i].split('\n')){
   const kind=line.startsWith('CI:')?'CI':line.startsWith('MO และงานร่วม:')?'MO':null;if(!kind)continue;
   for(const m of line.matchAll(/พ\.ศ\.\s*(\d{4})\s*=\s*([0-9.]+)/g)){const y=+m[1]-543,v=+m[2];if(!found.has(y))found.set(y,{CI:0,MO:0});found.get(y)[kind]=v}
  }
  for(const [y,v] of found)add(u,y,{ci:v.CI,mo:v.MO,kind:v.MO>0?'MO':v.CI>0?'CI':'-',source:'รายงาน 1.4 · PO+PE ของรอบ CI/MO',partial:u==='CHN-C22'&&y===2025});
 }
 // For years outside the extracted report, use explicit CI/MO planned-event records, not total annual POH.
 const previous=summaryCAHUnit;
 for(const u of units){
  let rows=[];try{summaryCAHUnit=u;rows=summaryCAHAnnual()}finally{summaryCAHUnit=previous}
  for(const r of rows){
   const y=+r.year;if(points.has(key(u,y)))continue;
   const ev=annualEvents(u,String(y)).filter(e=>['PO','PE'].includes(e.type));
   const mo=ev.filter(e=>/\bMO\b|Major Overhaul|Major Inspection/i.test(e.description||''));
   const ci=ev.filter(e=>/\bCI\b|Combustion Inspection/i.test(e.description||'')&&!mo.includes(e));
   const total=list=>unionEventIntervals(list).reduce((n,[a,b])=>n+(b-a)/86400000,0);
   if(mo.length||ci.length)add(u,y,{ci:total(ci),mo:total(mo),kind:mo.length?'MO':'CI',source:'Event PO+PE ที่ระบุ CI/MO โดยตรง · อาจไม่รวมงานต่อเนื่อง',partial:y>=CURRENT});
   else if(u==='CHN-C21'&&y===2026){const doc=data.sections?.find(x=>x.id==='DOC3-8');const m=(doc?.body||'').match(/C21: CI[^;\n]*?หยุด\s*([\d.]+)\s*วัน/);if(m)add(u,y,{ci:+m[1],mo:0,kind:'CI',source:'รายงาน 1.4 หน้า 8 · ข้อมูลถึง ก.ย. 2569',partial:true});else add(u,y,{kind:'missing'})}
   else add(u,y,{kind:'missing'});
  }
  for(const p of (data.maintenance||[]).filter(p=>p.unit===u&&+p.year>=CURRENT)){
   const y=+p.year,days=Number.isFinite(p.days)?p.days:Number.isFinite(p.hours)?p.hours/24:null,kind=/\bMO\b/i.test(p.job||'')?'MO':/\bCI\b/i.test(p.job||'')?'CI':'-';
   if(!points.has(key(u,y))||points.get(key(u,y)).kind==='missing')add(u,y,{ci:kind==='CI'?days:0,mo:kind==='MO'?days:0,kind:days===null?'missing':kind,days,plan:true,source:'Summary_MaintenancePlan · '+(p.job||'ไม่ระบุ')});
  }
 }
 const entries=[...points.values()],years=[...new Set(entries.map(p=>p.year))].sort((a,b)=>a-b),max=Math.max(10,Math.ceil(Math.max(0,...entries.map(p=>(p.ci||0)+(p.mo||0)))/10)*10);
 const legend=element('div',undefined,'impact-maint-legend');for(const [label,cls] of [['CI จริง','ci'],['MO / งานร่วม จริง','mo'],['แผน CI','ci plan'],['แผน MO','mo plan']]){const item=element('span');item.append(element('i',undefined,'maint-swatch '+cls),document.createTextNode(label));legend.append(item)}body.append(legend);
 const grid=element('div',undefined,'impact-maint-grid');grid.style.setProperty('--maint-cols',units.length);
 for(const u of units){const col=element('section',undefined,'impact-maint-unit');col.append(element('h3',u));const axis=element('div',undefined,'impact-maint-axis');for(let i=0;i<=5;i++)axis.append(element('span',f(max*i/5,0)));col.append(axis);
  for(const y of years){const p=points.get(key(u,y)),row=element('div',undefined,'impact-maint-row'+(p?.plan?' plan-row':'')+(y===CURRENT?' current-row':'')),label=element('span',String(y),'impact-maint-year'),track=element('div',undefined,'impact-maint-track');row.append(label,track);
   if(!p||p.kind==='missing'){track.append(element('span',p?.plan?'— ไม่ระบุแผน':'— ไม่มีข้อมูล','impact-maint-empty'))}
   else if(p.kind==='-'){track.append(element('span','—','impact-maint-empty'))}
   else{for(const k of ['ci','mo']){const v=p[k];if(!Number.isFinite(v)||v<=0)continue;const bar=element('div',undefined,'impact-maint-bar '+k+(p.plan?' plan':''));bar.style.width=(v/max*100)+'%';bar.title=u+' '+y+' · '+k.toUpperCase()+' · '+f(v,2)+' วัน · '+p.source+(p.partial?' · ข้อมูลยังไม่สมบูรณ์':'');track.append(bar)}const value=element('span',f((p.ci||0)+(p.mo||0),1)+(p.partial?'*':''),'impact-maint-value');track.append(value)}
   col.append(row);
  }grid.append(col)
 }body.append(grid);
 body.append(element('p','หน่วย: วัน · ประวัติ C21/C22 ใช้รายงาน 1.4 (PO+PE ของรอบ CI/MO); ปีนอกช่วงรายงานใช้ Event ที่ระบุงานโดยตรงเมื่อมีข้อมูล · * ข้อมูลยังไม่สมบูรณ์ รวมถึง C22 ปี 2025 ก่อนน้ำท่วม · แผนใช้ Summary_MaintenancePlan เท่าที่ระบุ ไม่ใช่ POH ตามสัญญา','note'));
 panel.append(body);host.append(panel);
}

let cahImpactUnit='CHN-C1',impactNavObserver=null;
function renderCAHImpact(){
 impactNavObserver?.disconnect();impactNavObserver=null;
 const host=$('chnPanel');
 host.replaceChildren();host.hidden=false;
 $('standardAnalysis').hidden=true;$('eventPanel').hidden=true;$('unitTabs').hidden=true;document.querySelector('.filters').hidden=true;
 $('title').textContent='CAH Annual Impact · '+cahImpactUnit;
 const toolbar=element('div',undefined,'impact-toolbar'),topAnchor=element('div',undefined,'impact-top-anchor');host.append(topAnchor,toolbar);const tabs=element('div',undefined,'unit-tabs impact-unit-selector');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','หน่วยผลิต CAH Impact');
 ['CHN-C1','CHN-C21','CHN-C22','CHN-C2'].forEach(unit=>{const b=element('button',unit==='CHN-C2'?'CHN-C2 (C21+C22)':unit,unit===cahImpactUnit?'active':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(unit===cahImpactUnit));b.onclick=()=>{cahImpactUnit=unit;renderCAHImpact()};tabs.append(b)});toolbar.append(tabs);
 $('intro').textContent='ผล CAH รายปีและเหตุการณ์ที่มีผลกระทบ';
 if(!summaryCAHData){
  host.append(element('p',summaryCAHError?'อ่าน CAH DB ไม่สำเร็จ: '+summaryCAHError:'กำลังอ่านข้อมูลรายงานจาก CAH DB…','summary-callout'));
  if(summaryCAHError){const retry=element('button','ลองใหม่');retry.onclick=()=>loadSummaryCAH(true);host.append(retry)}
  return;
 }
 if(['CHN-C1','CHN-C21','CHN-C22'].includes(cahImpactUnit)&&typeof renderCAHImpactC1==='function')renderCAHImpactC1(host,cahImpactUnit);
 else if(cahImpactUnit==='CHN-C2'&&typeof renderCAHImpactC2==='function')renderCAHImpactC2(host);
 else host.append(element('p','โหลด CAH Impact ไม่สำเร็จ กรุณารีเฟรช','note'));
 if(typeof impactMaintenanceHistory==='function'){impactMaintenanceHistory(host,cahImpactUnit==='CHN-C2'?['CHN-C21','CHN-C22']:[cahImpactUnit]);}
 const sections=[...host.children].filter(el=>el.matches('.annual-panel,.impact-page'));
 if(sections.length){const shortcuts=element('nav',undefined,'impact-shortcuts');shortcuts.setAttribute('aria-label','ทางลัดหัวข้อ CAH Impact');const labels=['กราฟและตารางรายปี','ผล CAH รายปี','เหตุการณ์รายปี','ประวัติและแผนซ่อม'];sections.forEach((target,i)=>{target.classList.add('impact-jump-target');const b=element('button',labels[i]||target.querySelector('h2')?.textContent||'หัวข้อ '+(i+1));b.type='button';b.onclick=()=>target.scrollIntoView({behavior:'smooth',block:'start'});shortcuts.append(b)});toolbar.append(shortcuts);const up=element('button','↑ กลับด้านบน','impact-back-top');up.type='button';up.setAttribute('aria-label','กลับไปยังเมนูทางลัดด้านบน');up.onclick=()=>topAnchor.scrollIntoView({behavior:'smooth',block:'start'});host.append(up);if(typeof IntersectionObserver==='function'){up.hidden=true;impactNavObserver=new IntersectionObserver(entries=>{for(const e of entries)up.hidden=e.isIntersecting});impactNavObserver.observe(topAnchor)}}
}
const summaryCAHRenderForImpact=render;
render=function(){if(section==='cah-impact'){renderCAHImpact();return}summaryCAHRenderForImpact()};
const cahImpactNav=element('button','CAH Impact');
cahImpactNav.dataset.section='cah-impact';
cahImpactNav.append(element('span','CHN-C1 / C21 / C22 / CHN-C2'));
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

const lifetimeStyle=element('style');lifetimeStyle.textContent=`
.lifetime-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.lifetime-tabs button{flex:0 1 auto;padding:10px 18px}.lifetime-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:15px}.lifetime-card{min-width:0;background:#fff;border:1px solid #dce5ef;border-radius:15px;padding:clamp(12px,2vw,24px);box-shadow:0 5px 18px #203c5c0d}.lifetime-head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:3px solid #e6b43f;padding-bottom:8px}.lifetime-title{font-weight:800;font-size:1.55rem;color:#173c5d}.lifetime-period{font-size:.9rem;color:#52677d}.lifetime-caption{font-size:.78rem;color:#64748b}.lifetime-hero{display:flex;align-items:center;gap:16px;margin:12px 0}.lifetime-ring{width:95px;height:95px;border-radius:50%;background:conic-gradient(#26836d var(--achievement),#e8edf2 0);display:grid;place-items:center;flex:none}.lifetime-ring strong{display:grid;place-items:center;background:white;border-radius:50%;width:75px;height:75px;font-size:1.5rem;color:#173c5d}.lifetime-hero h3{margin:2px 0;font-size:1.6rem}.lifetime-hero .tag{margin-right:5px}.lifetime-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.lifetime-stats>div{text-align:center;background:#edf4fa;border-radius:8px;padding:6px 2px;overflow-wrap:anywhere}.lifetime-stats>div:last-child{background:#fff0ef;color:#a13e40}.lifetime-stats small,.lifetime-stats b{display:block}.lifetime-stats b{font-size:clamp(.85rem,1.25vw,1.3rem)}.lifetime-stats small{font-size:.75rem}.lifetime-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:.84rem;font-weight:600;justify-content:center}.lifetime-trend h3{font-size:1rem;margin:12px 0 2px}.lifetime-cut{display:flex;align-items:center;justify-content:flex-end;gap:6px;font-size:.84rem;margin:4px 0}.lifetime-trend svg{width:100%;height:auto;display:block;min-width:0}.lifetime-impact{background:#fff5ed;border-radius:8px;padding:8px;margin:10px 0;font-size:.85rem}.lifetime-impact p{margin:3px 0}.lifetime-timeline{display:flex;flex-wrap:wrap;gap:5px}.lifetime-timeline>div{display:flex;gap:5px;align-items:baseline;padding:4px 6px;border:1px solid #dbe5ef;border-radius:6px;font-size:.75rem}.lifetime-timeline b{color:#315f87}.lifetime-timeline span{overflow-wrap:anywhere}@media(max-width:1000px){.lifetime-grid{grid-template-columns:1fr}}@media(max-width:480px){.lifetime-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;document.head.append(lifetimeStyle);

const impactShortcutStyle=element('style');impactShortcutStyle.textContent=`
.impact-top-anchor{height:1px}.impact-toolbar{position:sticky;top:0;z-index:45;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:nowrap;padding:7px 0;background:rgba(248,250,252,.98);border-bottom:1px solid #e0e8f1;box-sizing:border-box}.impact-toolbar .impact-unit-selector{display:flex;align-items:center;flex-wrap:nowrap;gap:5px;margin:0;min-width:0;flex:0 0 auto}.impact-toolbar .impact-unit-selector button{flex:0 0 auto;white-space:nowrap;font-size:clamp(.7rem,.85vw,.85rem);padding:7px 10px}.impact-toolbar .impact-shortcuts{position:static!important;display:flex;justify-content:flex-end;align-items:center;flex-wrap:nowrap;gap:5px;padding:0;margin:0 0 0 auto;min-width:0;width:auto;overflow:visible;box-sizing:border-box}.impact-shortcuts button{background:#edf4fb;border:1px solid #c8d9e9;border-radius:8px;color:#244c70;font-size:clamp(.7rem,.8vw,.85rem);font-weight:600;padding:7px 10px;white-space:nowrap;cursor:pointer}.impact-shortcuts button:hover{background:#dceaf8}.impact-jump-target{scroll-margin-top:82px}.impact-back-top{position:fixed;bottom:24px;right:24px;z-index:80;border:0;border-radius:24px;padding:11px 17px;background:#214d75;color:white;box-shadow:0 4px 16px #18354d44;font-size:.85rem;font-weight:700;cursor:pointer}.impact-back-top[hidden]{display:none!important}@media(max-width:760px){.impact-back-top{bottom:16px;right:12px;padding:9px 13px}.impact-shortcuts button{flex:0 0 auto;font-size:.78rem;padding:7px 9px}}@media(max-width:1200px){.impact-toolbar{flex-wrap:wrap;gap:5px}.impact-toolbar .impact-unit-selector{max-width:100%;overflow-x:auto}.impact-toolbar .impact-shortcuts{flex-wrap:wrap;max-width:100%}.impact-jump-target{scroll-margin-top:130px}}
.impact-maint-body{padding:10px 16px 15px}.impact-maint-grid{display:grid;grid-template-columns:repeat(var(--maint-cols),minmax(0,1fr));gap:22px}.impact-maint-unit h3{text-align:center;margin:8px 0 12px;font-size:1rem;color:#27455f}.impact-maint-legend{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 18px;margin:4px 0 12px;color:#34516c;font-size:.83rem}.impact-maint-legend span{display:inline-flex;align-items:center;gap:6px}.maint-swatch{width:19px;height:11px;border-radius:3px;display:inline-block}.impact-maint-bar.ci,.maint-swatch.ci{background:#287eaf}.impact-maint-bar.mo,.maint-swatch.mo{background:#da9940}.impact-maint-bar.plan,.maint-swatch.plan{background-image:repeating-linear-gradient(135deg,#ffffff88 0,#ffffff88 3px,transparent 3px,transparent 7px);border:1px solid #6c849b;box-sizing:border-box}.impact-maint-axis{margin-left:56px;margin-right:46px;display:flex;justify-content:space-between;font-size:11px;color:#64748b}.impact-maint-row{display:grid;grid-template-columns:50px minmax(0,1fr);gap:6px;align-items:center;min-height:25px;border-bottom:1px solid #edf1f6}.impact-maint-row.plan-row{background:#f4f8fc}.impact-maint-row.current-row{border-bottom:2px dashed #94abc0}.impact-maint-year{font-size:12px;text-align:right;font-weight:600;color:#52677d}.impact-maint-track{display:flex;align-items:center;min-width:0;padding-right:46px;box-sizing:border-box;background:repeating-linear-gradient(to right,transparent 0,transparent calc(20% - 1px),#e9eff5 calc(20% - 1px),#e9eff5 20%);position:relative}.impact-maint-bar{height:16px;flex-shrink:0;border-radius:3px}.impact-maint-value{font-size:11px;font-weight:700;color:#29465e;white-space:nowrap;margin-left:5px}.impact-maint-empty{font-size:11px;color:#8797a8}.impact-maint-body .note{font-size:11px;margin-top:12px}@media(max-width:760px){.impact-maint-grid{grid-template-columns:1fr;gap:10px}.impact-jump-target{scroll-margin-top:120px}.impact-maint-body{padding:8px}}
`;document.head.append(impactShortcutStyle);
