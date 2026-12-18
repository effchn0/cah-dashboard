/* Responsive, collapsible navigation. No changes to navigation handlers. */
(function(){
 const layout=document.querySelector('.layout'),nav=layout?.querySelector('aside nav');
 if(!layout||!nav)return;
 const release=document.querySelector('meta[name="cah-version"]')?.content||'Version unavailable';const revision=document.querySelector('meta[name="cah-revision"]')?.content||'';
 const version=document.createElement('a');version.className='sidebar-version';const uploaded=document.querySelector('meta[name="cah-uploaded"]')?.content||'';const stamp=uploaded?new Date(uploaded):null;const uploadText=stamp&&Number.isFinite(stamp.getTime())?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(stamp)+' น.':'';const vText=document.createElement('span');vText.textContent=release;version.append(vText);if(uploadText){const t=document.createElement('span');t.className='sidebar-upload-time';t.textContent=uploadText;version.append(t)}version.title=release+(uploadText?' · Upload '+uploadText+' (ICT)':'')+(revision?' · '+revision:'');version.setAttribute('aria-label',version.title);if(revision){version.href='https://github.com/effchn0/cah-dashboard/commit/'+revision;version.target='_blank';version.rel='noopener noreferrer'}layout.querySelector('aside').append(version);

 const paths={
  summary:'M4 3h12l4 4v14H4z M16 3v5h4 M8 12h8 M8 16h8',
  'cah-impact':'M3 20h18 M5 17v-5 M10 17V8 M15 17V5 M20 17V9 M4 8l6-4 5 2 5-3',
  chn:'M13 2 5 13h6l-1 9 9-13h-6z',
  c2:'M3 19V9l5-3v13 M8 19V5l5-3v17 M13 19h8V10l-8 4 M2 19h20',
  overview:'M3 20h18 M5 17V9h5v8 M14 17V4h5v13'
 };
 function icon(d){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('sidebar-icon');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.7');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);return svg}
 for(const b of nav.querySelectorAll('button[data-section]')){
  const title=b.textContent.trim(),label=document.createElement('div');label.className='sidebar-label';label.append(...b.childNodes);b.append(icon(paths[b.dataset.section]||'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'),label);b.setAttribute('aria-label',title);b.title=title;
 }
 const toggle=document.createElement('button');toggle.type='button';toggle.className='sidebar-toggle';toggle.append(icon('M4 4h16v16H4z M9 4v16 M16 9l-3 3 3 3'));nav.prepend(toggle);
 if(!nav.id)nav.id='dashboard-navigation';toggle.setAttribute('aria-controls',nav.id);
 const css=document.createElement('style');css.textContent=`
 .sidebar-version span{display:block}.sidebar-upload-time{font-weight:600;white-space:nowrap}.layout.sidebar-collapsed .sidebar-upload-time{font-size:9px}
 .sidebar-version{position:fixed;bottom:8px;left:8px;max-width:190px;padding:3px 6px;background:#f5f8fc;color:#52677d;border:1px solid #dce5ef;border-radius:5px;font-size:10px;line-height:1.3;text-decoration:none;z-index:20;overflow-wrap:anywhere}.layout.sidebar-collapsed .sidebar-version{max-width:48px;font-size:9px;word-break:break-all}.layout>aside{padding-bottom:54px}@media(max-width:760px){.sidebar-version{position:static;display:block;width:max-content;max-width:100%!important;margin-top:5px}.layout.sidebar-collapsed .sidebar-version{font-size:10px;word-break:normal}}
 .layout>aside nav button[data-section]{display:flex;align-items:center;gap:9px;min-width:0}
 .layout>aside nav .sidebar-label{min-width:0;overflow-wrap:anywhere}
 .sidebar-icon{width:22px;height:22px;flex:0 0 22px;display:block}
 .layout>aside nav .sidebar-toggle{display:flex;align-items:center;justify-content:flex-end;min-height:36px;padding:6px 8px;margin-bottom:0;border:1px solid #dce5f0;background:#fff;color:#34516c}
 .layout>aside nav .sidebar-toggle:hover{background:#edf3fa}
 .layout.sidebar-collapsed{grid-template-columns:62px minmax(0,1fr)!important}
 .layout.sidebar-collapsed>aside{padding:12px 6px}
 .layout.sidebar-collapsed>aside nav{gap:5px}
 .layout.sidebar-collapsed>aside nav small,.layout.sidebar-collapsed>aside nav .sidebar-label{display:none}
 .layout.sidebar-collapsed>aside nav button{width:100%;padding:10px 0;justify-content:center;margin-bottom:3px}
 .layout.sidebar-collapsed>aside nav .sidebar-toggle .sidebar-icon{transform:scaleX(-1)}
 .layout.sidebar-collapsed>main{min-width:0}
 @media(max-width:760px){.layout.sidebar-collapsed{display:block!important}.layout.sidebar-collapsed>aside{padding:6px;border-right:0;border-bottom:1px solid #dce5f0}.layout.sidebar-collapsed>aside nav{display:flex;flex-wrap:wrap;align-items:center;gap:5px;position:static}.layout.sidebar-collapsed>aside nav button{width:42px;flex:0 0 42px;padding:8px 0;margin:0}.layout>aside nav .sidebar-toggle{justify-content:center}}
 `;document.head.append(css);
 let collapsed=false;try{collapsed=localStorage.getItem('cahSidebarCollapsed')==='1'}catch{}
 function apply(){layout.classList.toggle('sidebar-collapsed',collapsed);toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'ขยายเมนู':'ยุบเมนู');toggle.title=collapsed?'ขยายเมนู':'ยุบเมนู'}
 toggle.addEventListener('click',()=>{collapsed=!collapsed;apply();try{localStorage.setItem('cahSidebarCollapsed',collapsed?'1':'0')}catch{}});apply();
})();
