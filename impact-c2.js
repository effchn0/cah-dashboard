/* Paired CHN-C2 annual impact; original report retained. */
function impactC2Chart(rows){
 const host=element('div',undefined,'impact-c1-chart'),controls=element('label',undefined,'availability-all'),check=element('input');check.type='checkbox';check.checked=impactC2Cut;
 controls.append(check,document.createTextNode(' ตัดแกน Y เพื่อขยายช่วงบน'));host.append(controls);
 const plot=element('div',undefined,'impact-c1-chart-scroll');plot.style.overflow='hidden';plot.style.width='100%';plot.style.minWidth='0';host.append(plot);
 const legend=element('div',undefined,'legend');
 [['■ AAH','#418bb4'],['■ POH','#d3a34b'],['■ UOH','#ce6062'],...PH_BALANCE_LEGEND,['▧ ขาด CAH','#8f183a'],['━━ PH','#64748b'],['┄ CAH C21','#152b42'],['┄ CAH C22','#7955a2']].forEach(([name,color])=>{const item=element('span',name);item.style.color=color;legend.append(item)});
 host.insertBefore(legend,plot);
 const draw=()=>{
  plot.replaceChildren();
  const numeric=v=>Number.isFinite(v),years=[...new Set(rows.map(r=>String(r.year)))].sort((a,b)=>+a-+b),units=['CHN-C21','CHN-C22'],ordered=years.flatMap(year=>units.map(unit=>rows.find(r=>String(r.year)===year&&r.unit===unit)||{year,unit,missing:true}));
  const ph=r=>annualOutagePlan(r).ph;
  const {min:base,max:top}=annualChartScale(rows,impactC2Cut);
  const left=112,right=14,upper=35,bottom=335,width=Math.max(1000,years.length*128+left+right),height=434,step=(width-left-right)/Math.max(1,years.length),slot=step/2,bw=slot*.78;host.dataset.chartWidth=width;host.dataset.chartLeft=left;host.dataset.chartRight=right;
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
    for(const [label,v,color] of [...actual,...reportBalanceSegments(r)]){
     const low=Math.max(base,offset),high=Math.min(top,offset+v);offset+=v;
     if(high<=low)continue;
     const rect=svgEl('rect',{x:x-bw/2,y:y(high),width:bw,height:y(low)-y(high),fill:color,'data-series':label});
     rect.append(svgEl('title',{},r.year+' '+r.unit+' · '+label+' '+f(v,2)+' ชม.'));svg.append(rect);
     if(y(low)-y(high)>=22){const val=textAt(x,y(high)+(y(low)-y(high))/2+4,f(v,0),label==='POH'?'#49320d':['Remaining PH','นอกช่วงรายงาน (COD)'].includes(label)?'#34465a':'#fff',11,700);val.setAttribute('pointer-events','none');svg.append(val)}
    }
   }else svg.append(textAt(x,bottom-16,'ข้อมูลไม่ครบ','#64748b',11));
   const valid=r.valid&&numeric(r.cah)&&numeric(r.aah),gap=valid?Math.max(0,r.cah-r.aah):null;
   if(gap>0){const low=Math.max(base,r.aah),high=Math.min(top,r.cah);if(high>low){const w=bw*.36,rect=svgEl('rect',{x:x+bw/2-w,y:y(high),width:w,height:y(low)-y(high),fill:'url(#impact-c2-gap-hatch)',stroke:'#8f183a','stroke-width':1.2,'data-series':'gap'});rect.append(svgEl('title',{},r.year+' '+r.unit+' · ขาด CAH '+f(gap,2)+' ชม.'));svg.append(rect)}}
   impactYearFooter(svg,r,x,bottom,slot,textAt,true);if(i%2===0&&i>0)svg.append(svgEl('line',{x1:yearX(Math.floor(i/2))-step/2,x2:yearX(Math.floor(i/2))-step/2,y1:upper,y2:bottom+93,stroke:'#dfe7f0','stroke-dasharray':'2 4'}));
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
 const units=['CHN-C21','CHN-C22'],source=records.filter(r=>units.includes(r.unit)),rows=c2SharedAnnual(source),years=rows.map(r=>String(r.year));
 availabilityBars(host,['CHN-C2'],years,rows,impactC1Chart(rows,'CHN-C2'));
 c2SharePanel(host,rows,'CHN-C2 · ผลค่าเฉลี่ย / Share CAH รายปี');
 const detail=annualPanel('เหตุการณ์รายปี · รายละเอียด C21 / C22');
 detail.append(element('p','ผลครบ/ไม่ครบ CHN-C2 ใช้ค่าเฉลี่ยหลัง Share ด้านบน · ระยะเวลาและปัจจัยเหตุการณ์ด้านล่างคงตามหน่วยต้นทาง ไม่รวมระยะเวลาของสองเครื่องเป็นชั่วโมงบล็อก','note'));
 impactEventDetails(detail,source,units);host.append(detail);
 const sourceDoc=summaryCAHData.sources.find(s=>/CHN-C2_CAH_Annual_Impact/.test(s.name||''));
 const pages=sourceDoc?summaryCAHData.sections.filter(s=>s.source_id===sourceDoc.source_id&&Number(s.page)>=1&&Number(s.page)<=6).sort((a,b)=>Number(a.page)-Number(b.page)):[];
 if(pages.length){const archive=element('details');archive.append(element('summary','รายงานอ้างอิงเดิม · '+pages.length+' หน้า'));pages.forEach(page=>summaryCAHSourcePage(archive,page));detail.append(archive)}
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
