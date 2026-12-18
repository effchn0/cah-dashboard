/* Annual Event Analysis — same source and visual cards as monthly Analysis and CAH Impact. */
let eventAnalysisUnit='CHN-C1',eventAnalysisYear='all',eventAnalysisFilter='all',eventAnalysisObserver=null;
function eventAnalysisRows(units){
 const result=[];
 for(const unit of units){
  const map=new Map(analysisYearRows(unit).filter(r=>+r.year<=CURRENT).map(r=>[String(r.year),r]));
  for(const e of chnEvents.filter(e=>e.block===unit&&e.type!=='RS')){
   const a=+String(e.start).slice(0,4),b=+String(e.end).slice(0,4);
   if(!Number.isFinite(a)||!Number.isFinite(b)||a<1900||b<a)continue;
   for(let year=a;year<=Math.min(b,CURRENT);year++){const y=String(year);if(!map.has(y)&&annualEvents(unit,y).length)map.set(y,{unit,year:y,valid:false,final:false,cah:null,aah:null,po:null,up:null})}
  }
  result.push(...map.values());
 }
 return result.sort((a,b)=>+b.year-+a.year||units.indexOf(a.unit)-units.indexOf(b.unit));
}
function eventAnalysisForYear(r,filter=eventAnalysisFilter,merge=combineFlood){
 const raw=annualEvents(r.unit,r.year).filter(e=>filter==='impact'?isCAHImpactEvent(e):filter==='other'?!isCAHImpactEvent(e):true).map(e=>({...e,members:e.members||[e]}));
 const rank=(a,b)=>Number(isCAHImpactEvent(b))-Number(isCAHImpactEvent(a))||b.yearHours-a.yearHours||a.clipStart-b.clipStart;
 if(!merge)return raw.sort(rank);
 const flood=raw.filter(e=>!preserveC1Event(e)&&/น้ำท่วม|flood/i.test(e.description||'')),groups=new Map();
 for(const e of flood){const key=isCAHImpactEvent(e)?'impact':eventKind(e);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e)}
 const merged=[];
 for(const events of groups.values()){
  if(events.length===1){merged.push(events[0]);continue}
  const intervals=unionEventIntervals(events),hours=intervals.reduce((n,[a,b])=>n+(b-a)/3600000,0);
  merged.push({...events[0],unit:[...new Set(events.map(e=>e.unit))].join(' / '),type:[...new Set(events.map(e=>e.type))].join('/'),description:'น้ำท่วม · รวม '+events.length+' รายการ',clipStart:intervals[0]?.[0],clipEnd:intervals.at(-1)?.[1],yearHours:hours,loss:events.every(e=>Number.isFinite(e.loss))?events.reduce((n,e)=>n+e.loss,0):null,floodGroup:true,groupKind:eventKind(events[0]),members:events.flatMap(e=>e.members)});
 }
 return [...raw.filter(e=>!flood.includes(e)),...merged].sort(rank);
}
function renderEventAnalysis(){
 eventAnalysisObserver?.disconnect();eventAnalysisObserver=null;impactNavObserver?.disconnect();impactNavObserver=null;analysisObserver?.disconnect();analysisObserver=null;
 document.querySelector('#unplannedTooltip')?.remove();
 const host=$('chnPanel');host.replaceChildren();host.hidden=false;$('standardAnalysis').hidden=true;$('eventPanel').hidden=true;$('unitTabs').hidden=true;document.querySelector('.filters').hidden=true;comparisonTabs.hidden=true;
 const units=eventAnalysisUnit==='CHN-C2'?['CHN-C21','CHN-C22']:[eventAnalysisUnit],rows=eventAnalysisRows(units),years=[...new Set(rows.map(r=>String(r.year)))].sort((a,b)=>+a-+b);
 $('title').textContent='Event Analysis · '+(eventAnalysisUnit==='CHN-C2'?'CHN-C2 (C21+C22)':eventAnalysisUnit);$('intro').textContent='เหตุการณ์รายปี · ทุกประเภทตาม Annual Report · U1–U4 ตามเกณฑ์ CAH Impact';
 if(eventAnalysisYear!=='all'&&!years.includes(eventAnalysisYear))eventAnalysisYear='all';
 const anchor=element('div',undefined,'impact-top-anchor'),toolbar=element('div',undefined,'impact-toolbar event-analysis-toolbar'),first=element('div',undefined,'event-analysis-row'),tabs=element('div',undefined,'unit-tabs impact-unit-selector'),filters=element('div',undefined,'unit-tabs event-analysis-filters');
 for(const u of ['CHN-C1','CHN-C21','CHN-C22','CHN-C2']){const b=element('button',u==='CHN-C2'?'CHN-C2 (C21+C22)':u,eventAnalysisUnit===u?'active':'');b.type='button';b.setAttribute('aria-pressed',String(eventAnalysisUnit===u));b.onclick=()=>{eventAnalysisUnit=u;renderEventAnalysis()};tabs.append(b)}
 for(const [k,l] of [['all','ทุกเหตุการณ์'],['impact','CAH Impact'],['other','ประเภทอื่น']]){const b=element('button',l,eventAnalysisFilter===k?'active':'');b.type='button';b.setAttribute('aria-pressed',String(eventAnalysisFilter===k));b.onclick=()=>{eventAnalysisFilter=k;renderEventAnalysis()};filters.append(b)}
 const flood=element('label',undefined,'flood-toggle'),check=element('input');check.type='checkbox';check.checked=combineFlood;check.onchange=()=>{combineFlood=check.checked;renderEventAnalysis()};flood.append(check,document.createTextNode('รวมเหตุการณ์น้ำท่วม'));first.append(tabs,filters,flood);
 const second=element('div',undefined,'event-analysis-row'),yearButtons=element('div',undefined,'unit-tabs event-analysis-years');for(const y of [...years,'all']){const b=element('button',y==='all'?'ทุกปี':y,eventAnalysisYear===y?'active':'');b.type='button';b.setAttribute('aria-pressed',String(eventAnalysisYear===y));b.onclick=()=>{eventAnalysisYear=y;renderEventAnalysis()};yearButtons.append(b)}second.append(element('strong','ปี'),yearButtons);toolbar.append(first,second);host.append(anchor,toolbar);if(eventAnalysisUnit==='CHN-C2')c2SharePanel(host,c2SharedAnnual(records).filter(r=>eventAnalysisYear==='all'||String(r.year)===eventAnalysisYear));
 const selected=rows.filter(r=>eventAnalysisYear==='all'||String(r.year)===eventAnalysisYear),box=analysisCard(host,'เหตุการณ์รายปี · '+(eventAnalysisYear==='all'?'ทุกปี':eventAnalysisYear));impactEventDetails(box.body,selected,units,{allEvents:true,source:r=>eventAnalysisForYear(r)});
 if(chnEventError)host.append(element('p',chnEventError,'error'));if(summaryCAHError)host.append(element('p','ข้อมูลรายปีจาก Summary DB ไม่ครบ: '+summaryCAHError,'note'));
 const up=element('button','↑ กลับด้านบน','impact-back-top');up.type='button';up.onclick=()=>anchor.scrollIntoView({behavior:'smooth',block:'start'});host.append(up);if(typeof IntersectionObserver==='function'){up.hidden=true;eventAnalysisObserver=new IntersectionObserver(es=>{for(const e of es)up.hidden=e.isIntersecting});eventAnalysisObserver.observe(anchor)}
}
const eventAnalysisNav=element('button','Event Analysis');eventAnalysisNav.dataset.section='event-analysis';eventAnalysisNav.append(element('span','เหตุการณ์รายปี · ทุกประเภท'));eventAnalysisNav.onclick=()=>selectSection('event-analysis');cahImpactNav.after(eventAnalysisNav);
const renderBeforeEventAnalysis=render;render=function(){if(section==='event-analysis'){renderEventAnalysis();return}renderBeforeEventAnalysis()};
const loadBeforeEventAnalysis=loadSummaryCAH;loadSummaryCAH=async function(force=false){const result=await loadBeforeEventAnalysis(force);if(section==='event-analysis')renderEventAnalysis();return result};
const eventAnalysisStyle=element('style');eventAnalysisStyle.textContent='.event-analysis-toolbar{display:flex!important;flex-direction:column;align-items:stretch!important;gap:5px!important}.event-analysis-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.event-analysis-row .unit-tabs{margin:0;gap:4px}.event-analysis-filters{margin-left:auto!important}.event-analysis-years{display:flex!important;flex-wrap:wrap!important;flex:1;overflow:visible!important}.event-analysis-years button{padding:5px 7px!important;min-width:0;font-size:clamp(10px,.8vw,12px);flex:1 0 35px}.event-analysis-years button:last-child{flex-basis:52px}.event-analysis-filters button{padding:6px 9px!important;font-size:.8rem}.event-analysis-row>.flood-toggle{font-size:.8rem}.impact-event-subunit small{display:block;margin-top:3px}@media(max-width:760px){.event-analysis-filters{margin-left:0!important}}';document.head.append(eventAnalysisStyle);
