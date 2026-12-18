/* One definition of CHN-C2 sharing: equal-weight C21/C22 hours, never sum deficits. */
const C2_SHARE_UNITS=['CHN-C21','CHN-C22'];
const C2_SHARE_NOTE='CHN-C2 Share CAH: AAH เฉลี่ย = (AAH C21 + AAH C22) ÷ 2 · CAH เฉลี่ย = (CAH C21 + CAH C22) ÷ 2 · ขาดหลัง Share = max(0, CAH เฉลี่ย − AAH เฉลี่ย) · ชั่วโมงเกินเป้าคือ Outside CAH · ใช้ข้อมูลครบทั้งสองหน่วยในช่วงเดียวกัน';
function c2PairMean(pair,key){return pair.length===2&&pair.every(r=>r&&Number.isFinite(r[key]))?(pair[0][key]+pair[1][key])/2:null}
function c2SharedRecord(rows,year){
 const pair=C2_SHARE_UNITS.map(unit=>rows.find(r=>r.unit===unit&&String(r.year)===String(year)));
 const present=pair.every(Boolean),monthly=Array.from({length:12},(_,i)=>{
  const ms=pair.map(r=>r?.monthly?.[i]);return Object.fromEntries(['aah','po','up'].map(k=>[k,c2PairMean(ms,k)]));
 });
 const coverage=r=>Array.from({length:12},(_,i)=>!!r?.monthly?.[i]&&['aah','po','up'].every(k=>Number.isFinite(r.monthly[i][k])));
 const masks=pair.map(coverage),matched=present&&masks[0].every((v,i)=>v===masks[1][i]);
 const cah=c2PairMean(pair,'cah'),aah=c2PairMean(pair,'aah');
 const valid=present&&matched&&pair.every(r=>r.valid)&&Number.isFinite(cah)&&cah>0&&Number.isFinite(aah);
 const final=valid&&pair.every(r=>r.final),diff=valid?aah-cah:null;
 return {year:String(year),group:'POWERGEN',plant:'CHN-C2',unit:'CHN-C2',sharedC2:true,members:pair.filter(Boolean),monthly,
  cah,aah,po:c2PairMean(pair,'po'),up:c2PairMean(pair,'up'),total:c2PairMean(pair,'total'),
  months:monthly.filter(m=>['aah','po','up'].every(k=>Number.isFinite(m[k]))).length,valid,final,matched,
  diff,gap:valid?Math.max(0,-diff):null,outsideCAH:valid?Math.max(0,diff):null,ratio:valid?aah/cah*100:null,
  state:!valid?'unknown':!final?'partial':diff>=0?'yes':'no',
  scope:pair.some(r=>r?.scope==='COD partial'||r?.prior?.scope==='COD partial')?'COD partial':undefined,
  sourceSheet:'ค่าเฉลี่ย C21/C22 · CAH DB',shareBasis:C2_SHARE_NOTE};
}
function c2SharedAnnual(rows=records){
 const years=[...new Set(rows.filter(r=>C2_SHARE_UNITS.includes(r.unit)).map(r=>String(r.year)))].sort((a,b)=>+a-+b);
 return years.map(year=>c2SharedRecord(rows,year));
}
function c2SharedMonthModels(models,year){
 if(models.length!==2||!C2_SHARE_UNITS.every(u=>models.some(m=>m.unit===u)))return models;
 const pair=C2_SHARE_UNITS.map(u=>models.find(m=>m.unit===u)),row=c2SharedRecord(pair.map(m=>m.row).filter(Boolean),year);
 const months=Array.from({length:12},(_,i)=>{
  const ms=pair.map(m=>m.months[i]),mean=k=>c2PairMean(ms,k);
  const result={...ms[0],unit:'CHN-C2',known:ms.every(m=>m.known),periodPending:ms.some(m=>m.periodPending),events:ms.flatMap(m=>m.events),scope:ms.map((m,j)=>C2_SHARE_UNITS[j].replace('CHN-','')+': '+m.scope).join(' / ')};
  for(const k of ['ph','aah','po','up','cumulative','reported','unaccounted','remaining','outside','over','ci','mo'])result[k]=mean(k);
  return result;
 });return [{unit:'CHN-C2 · เฉลี่ย / Share CAH',row,months}];
}
/* UI adapters keep raw event durations and factor keys on their original units. */
const c2SourceSummaryAnnual=summaryCAHAnnual;
summaryCAHAnnual=function(){return ['C2','CHN-C2'].includes(summaryCAHUnit)?c2SharedAnnual(records):c2SourceSummaryAnnual()};
const c2SourceBalance=reportHourBalance;
reportHourBalance=function(r){
 if(!r?.sharedC2)return c2SourceBalance(r);
 const pair=r.members.map(c2SourceBalance),result={};
 for(const k of ['ph','reported','reportPH','unaccounted','remaining','outside','over'])result[k]=c2PairMean(pair,k);
 result.estimated=pair.some(b=>b.estimated);return result;
};
const c2SourceCODMonth=reportCODMonth;
reportCODMonth=function(r){return r?.sharedC2&&+r.year===2014?6:c2SourceCODMonth(r)};
const c2SourcePlan=annualOutagePlan;
annualOutagePlan=function(r){
 if(!r?.sharedC2)return c2SourcePlan(r);
 const pair=r.members.map(c2SourcePlan),result={};
 for(const k of ['ph','uh','po','uo'])result[k]=c2PairMean(pair,k);
 result.status=pair.length!==2||pair.some(p=>p.po===null)?'MISSING':pair.every(p=>p.status==='DOCUMENT')?'DOCUMENT':pair.some(p=>p.status==='PARTIAL')?'PARTIAL':'REFERENCE_DERIVED';
 result.basis='ค่าเฉลี่ยแผน C21/C22 · '+pair.map((p,i)=>C2_SHARE_UNITS[i].replace('CHN-','')+': '+p.basis).join(' | ');
 result.source=pair.map(p=>p.source).filter(Boolean).join(' / ');return result;
};
const c2SourceMaintenance=maintenanceFor;
maintenanceFor=function(unit,year){
 if(unit!=='CHN-C2')return c2SourceMaintenance(unit,year);
 return C2_SHARE_UNITS.flatMap(u=>c2SourceMaintenance(u,year).map(j=>({...j,label:u.replace('CHN-','')+': '+j.label})));
};
const c2SourceUnplanned=unplannedMonthEvents;
unplannedMonthEvents=function(unit,year,month){return unit==='CHN-C2'?C2_SHARE_UNITS.flatMap(u=>c2SourceUnplanned(u,year,month)):c2SourceUnplanned(unit,year,month)};
function c2ShareLabel(r){
 if(!r?.valid)return 'ข้อมูลสองหน่วยไม่ครบ / ช่วงไม่ตรงกัน';
 const met=r.aah>=r.cah;
 return r.final?(met?'ครบ Share CAH':'ไม่ครบ Share CAH'):(met?'ถึงเป้า Share CAH ตามยอดล่าสุด':'ยังไม่ถึงเป้า Share CAH ตามยอดล่าสุด');
}
function c2SharePanel(host,rows,title='CHN-C2 · ค่าเฉลี่ย / Share CAH'){
 const panel=annualPanel(title),data=[...rows].sort((a,b)=>+b.year-+a.year);
 panel.append(element('p',C2_SHARE_NOTE,'note'));
 const table=summaryCAHTable(['ปี','CAH เฉลี่ย (ชม.)','AAH เฉลี่ย (ชม.)','POH เฉลี่ย','UOH เฉลี่ย','ขาดหลัง Share (ชม.)','Outside CAH เฉลี่ย','ผล Share CAH'],data.map(r=>[r.year,r.cah,r.aah,r.po,r.up,r.gap,r.outsideCAH,c2ShareLabel(r)]),{heat:true});
 table.querySelectorAll('tbody tr').forEach((tr,i)=>{const r=data[i],td=tr.lastElementChild;if(r&&td)td.replaceChildren(element('span',c2ShareLabel(r),'tag '+(!r.valid?'partial':!r.final?'partial':r.aah>=r.cah?'yes':'no')))});
 panel.append(table);host.append(panel);return panel;
}
const c2SourceBenchmarkModels=pgBenchmarkModels;
pgBenchmarkModels=function(source,year,filter='all',units=PG_BENCHMARK_UNITS){
 const shared=units.includes('CHN-C2')?c2SharedAnnual(source):[];
 return c2SourceBenchmarkModels([...source.filter(r=>r.unit!=='CHN-C2'),...shared],year,filter,units);
};
const c2SourceIppUnits=pgIppUnits;
pgIppUnits=function(source,scope){return scope==='c2peer'?['CHN-C2',...c2SourceIppUnits(source,scope).filter(u=>!C2_SHARE_UNITS.includes(u))]:c2SourceIppUnits(source,scope)};
const c2SourceBenchmarkRender=renderPowerGenBenchmark;
renderPowerGenBenchmark=function(){
 c2SourceBenchmarkRender();
 if(section==='overview'&&pgIppScope==='ipp')return;
 const selected=section==='overview'?pgIppYear:pgBenchmarkYear;
 const rows=c2SharedAnnual(records).filter(r=>selected==='all'?+r.year<CURRENT:selected?String(r.year)===String(selected):+r.year===CURRENT);
 const temp=element('div');c2SharePanel(temp,rows);
 const host=$('chnPanel'),toolbar=host.querySelector('.pg-benchmark-toolbar');if(toolbar)toolbar.after(temp.firstElementChild);else host.append(temp.firstElementChild);
};
