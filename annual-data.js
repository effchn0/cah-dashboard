/* Annual CAH/AAH values are read only from the two consolidated CAH DB sheets. */
const ANNUAL_DATA_SOURCES=[
 {name:'POWERGEN_AAH_All_Years',gid:173354237,group:'POWERGEN'},
 {name:'IPP_AAH_All_Years',gid:1969293725,group:'IPP'}
];
let annualSourceWarnings=[],annualFuturePlans=[];
function annualSourceRecords(table,source){
 const headers=table.cols.map(c=>String(c.label||'')),required=['Year','Plant','CAH (hours)',...Array.from({length:12},(_,i)=>['AAH','P/O','U/P'].map(k=>String(i+1).padStart(2,'0')+' '+k)).flat(),'Sum AAH','Sum P/O','Sum U/P','Total','Diff'];
 const indices=required.map(h=>headers.indexOf(h));
 if(indices.some(i=>i<0))throw Error(source.name+': หัวตารางไม่ครบ');
 return table.rows.map(row=>indices.map(i=>row.c[i]?.v??'')).filter(c=>/^\d{4}$/.test(String(c[0]))&&String(c[1]).trim()).map(c=>{
 const r=normalize([String(c[0]),source.group,String(c[1]).trim(),...c.slice(2)]);r.origin=source.name;r.sourceSheet=source.name;
 // The first C2 contract year starts at COD, rather than 1 January.
 if(r.year==='2014'&&['CHN-C21','CHN-C22'].includes(r.unit)){r.final=false;r.scope='COD partial';r.state='partial'}
 return r;
 });
}
function mergeAnnualSourceRecords(rows){
 const unique=new Map(),warnings=[];
 for(const r of rows){const key=r.group+'|'+r.unit+'|'+r.year,old=unique.get(key);if(!old){unique.set(key,r);continue}
 const variants=[...(old.sourceCahValues||[old.cah]),r.cah].filter(v=>v!==null),differentCAH=new Set(variants).size>1;
 const metrics=['aah','po','up','total'],conflicting=metrics.filter(k=>old[k]!==r[k]);
 if(differentCAH||conflicting.length){old.sourceCahValues=[...new Set(variants)];old.sourceConflict=true;old.cah=null;old.diff=null;old.gap=null;old.ratio=null;old.valid=false;old.state=old.final?'unknown':'partial';
 conflicting.forEach(k=>old[k]=null);warnings.push(r.unit+' '+r.year+' · CAH '+old.sourceCahValues.join(' / ')+' ชม. ต้องตรวจสอบต้นทาง');
 } // Identical annual records are retained once, never added together.
 }
 return {rows:[...unique.values()],warnings:[...new Set(warnings)]};
}
async function loadAnnualSourceData(){
 const results=await Promise.all(ANNUAL_DATA_SOURCES.map(async source=>{
 const response=await fetch('https://docs.google.com/spreadsheets/d/'+ID+'/gviz/tq?gid='+source.gid+'&headers=1&tqx=out:json&t='+Date.now(),{credentials:'omit',signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error(source.name+': HTTP '+response.status);
 const text=await response.text(),json=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
 if(json.status!=='ok'||!json.table)throw Error('อ่าน '+source.name+' ไม่สำเร็จ');
 return annualSourceRecords(json.table,source);
 }));
 const merged=mergeAnnualSourceRecords(results.flat());annualSourceWarnings=merged.warnings;
 annualFuturePlans=merged.rows.filter(r=>+r.year>CURRENT);
 return merged.rows.filter(r=>+r.year<=CURRENT);
}
function showAnnualSourceStatus(host=null){
 document.getElementById('annualSourceStatus')?.remove();
 if(!host||!annualSourceWarnings.length)return;
 const note=element('details',undefined,'pg-review-list');note.id='annualSourceStatus';
 note.style.cssText='margin:12px 0;font-size:13px;color:#775a23';note.open=false;
 note.append(element('summary','ตรวจสอบค่า CAH ต้นทาง '+annualSourceWarnings.length+' รายการ'));
 const list=element('ul');annualSourceWarnings.forEach(t=>list.append(element('li',t)));note.append(list);host.append(note);
}
