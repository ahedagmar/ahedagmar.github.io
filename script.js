const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];function ykey(p){const m=MESES.indexOf(String(p&&p.month||'').toLowerCase().trim())+1;return String((p&&p.year)||'').trim()+'-'+String(m).padStart(2,'0')}
'use strict';
const app=document.querySelector('#app');let data,mode='index';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titleSlug=t=>String(t||'project').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'project';
const slug=p=>encodeURIComponent(p.slug||p._autoSlug||titleSlug(p.title));
function image(path,title){return path?`<img src="${esc(path)}" alt="${esc(title)}" loading="lazy" decoding="async">`:'<div class="placeholder" role="img" aria-label="Photograph not yet uploaded"></div>'}
// The mark chosen in Pages (.......... / > / > (S)) decides what is shown.
function applyMark(p){const m={'..........':[false,false],'>':[true,false],'> (S)':[true,true]}[p.marca];if(m)[p.published,p.selected]=m;return p}
function projects(){return data.projects.map(applyMark).filter(p=>p.published!==false).map(p=>{if(p.cover_youtube&&!p.cover&&!p._ytc){const id=youtubeId(p.cover_youtube);if(id){p.cover=`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;p._ytc=1}}return p})}
function preview(p,i){const box=document.querySelector('.preview');if(box)box.innerHTML=`<div class="frame">${image(p.cover,p.title)}</div><div class="preview-caption"><span>FIG. ${String(i+1).padStart(2,'0')} / ${esc(p.title)}</span><span>${esc(p.year)}</span></div>`}
// The homepage itself is a randomized exhibition wall.
let ordered=false, lastTrigger=null;
const gallery=p=>(Array.isArray(p.gallery)?p.gallery:[]).map(g=>typeof g==='string'?{image:g}:g).filter(g=>g?.image||g?.video||youtubeId(g?.youtube_url));
const photos=p=>[...(p._ytc&&youtubeId(p.cover_youtube)?[{youtube_url:p.cover_youtube}]:p.cover?[{image:p.cover,caption:p.cover_caption||'',credit:p.cover_credit||''}]:[]),...gallery(p),...(youtubeId(p.youtube_url)?[{youtube_url:p.youtube_url}]:[])].filter((g,i,a)=>a.findIndex(x=>(youtubeId(x.youtube_url)||x.video||x.image)===(youtubeId(g.youtube_url)||g.video||g.image))===i);
const categories=p=>String(p.category||'Other').split(',').map(x=>x.trim()).filter(Boolean);
const heading=()=> 'Here';
const icons={free:'<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="4" width="13" height="10"/><rect x="22" y="10" width="15" height="16"/><rect x="8" y="24" width="11" height="13"/></g></svg>',order:'<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="3" width="15" height="15"/><rect x="22" y="3" width="15" height="15"/><rect x="3" y="22" width="15" height="15"/><rect x="22" y="22" width="15" height="15"/></g></svg>'};
const chronological=ps=>ps.slice().sort((a,b)=>ykey(b).localeCompare(ykey(a),undefined,{numeric:true})||a.title.localeCompare(b.title));
const selected=()=>chronological(projects().filter(p=>p.selected!==false));
function homeList(){const ps=selected();return `<ul>${ps.map(p=>`<li><a href="#project/${slug(p)}" data-project="${slug(p)}">${esc(p.title)}</a><a class="year-link" href="#project/${slug(p)}" data-project="${slug(p)}" tabindex="-1" aria-hidden="true"><span>${esc(p.year)}</span></a></li>`).join('')}</ul><a class="view-more" href="#works">More</a>`}

const dialog=document.getElementById('project-dialog');
const panel=document.getElementById('project-content');
function shuffle(list){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function entries(ps){return ps.filter(p=>p.cover).map(p=>({p,path:p.cover}))}
function card({p,path}){return `<a class="wall-card" href="#project/${slug(p)}" data-project="${slug(p)}" aria-label="Open ${esc(p.title)}"><div class="wall-photo"><img src="${esc(path)}" alt="${esc(p.title)}"></div><span class="hover-title">${esc(p.title)}</span></a>`}
function yearGrid(ps){return [...new Set(ps.map(p=>p.year||'Undated'))].map(y=>`<section class="year-group"><h2>${esc(y)}</h2>${grid(ps.filter(p=>(p.year||'Undated')===y))}</section>`).join('')}
function grid(ps){return `<div class="project-grid">${ps.map(p=>`<a class="grid-project" href="#project/${slug(p)}" data-project="${slug(p)}"><div class="square-cover">${image(p.cover,p.title)}</div><span>${esc(p.title)}</span></a>`).join('')}</div>${ps.length?'':'<p>No projects in the selected categories.</p>'}`}
let chronologicalView=false;let archiveCategory='All';let onlySelected=false,categoryFilter=new Set(),sortKey='year',ascending=false,currentPage='home';
function sorted(ps){return ps.slice().sort((a,b)=>{const year=ykey(b).localeCompare(ykey(a),undefined,{numeric:true});const title=String(a.title).localeCompare(String(b.title));const cat=String(a.category??'').localeCompare(String(b.category??''));return (sortKey==='category'?(cat||year||title):sortKey==='title'?(title||year):(year||title))*(ascending?-1:1)})}
function filtered(){return sorted(projects().filter(p=>(!onlySelected||p.selected!==false)&&!categoryFilter.has(String(p.category||'Other'))))}
function table(ps,thumbs=false){return `<div class="table-wrap"><table class="works-table ${thumbs?'with-thumbs':''}"><thead><tr>${thumbs?'<th scope="col">Image</th>':''}<th scope="col"><button data-sort="title">Project ${sortKey==='title'?(ascending?'↓':'↑'):''}</button></th><th scope="col"><button data-sort="year">Year ${sortKey==='year'?(ascending?'↑':'↓'):''}</button></th><th scope="col"><button data-sort="category">Category ${sortKey==='category'?(ascending?'↓':'↑'):''}</button></th></tr></thead><tbody>${ps.map(p=>{const path=p.cover;const link=`href="#project/${slug(p)}" data-project="${slug(p)}"`;return `<tr>${thumbs?`<td><a ${link} class="table-thumb" aria-label="Open ${esc(p.title)}">${image(path,p.title)}</a></td>`:''}<td><a ${link}>${esc(p.title)} ↗</a></td><td>${esc(p.year)}</td><td>${esc(p.category)}</td></tr>`}).join('')}</tbody></table>${ps.length?'':'<p>No projects in the selected categories.</p>'}</div>`}
function filters(){const cats=['All',...new Set(projects().flatMap(categories))].filter((c,i,a)=>a.indexOf(c)===i);return `<div class="category-filters" aria-label="Filter categories">${cats.map(c=>`<button data-archive-category="${esc(c)}" aria-pressed="${!chronologicalView&&archiveCategory===c}">${esc(c)}${c==='All'?` (${projects().length})`:''}</button>${c==='All'?`<button class="year-toggle" id="year-toggle" aria-pressed="${chronologicalView}">By year</button>`:''}`).join('')}</div>`}
function overlap(a,b){return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))}
function pick(){const W=innerWidth,H=innerHeight,n=W<650?(H<700?6:8):W<1050?8:W>=1650&&H>=900?12:10;const a=shuffle(selected().filter(p=>p.cover||p.home_cover)),b=shuffle(projects().filter(p=>p.selected===false&&(p.cover||p.home_cover)));return a;/* home: only selected projects, desktop and phone */const k=Math.round(n*.7);const out=[...a.slice(0,k),...b.slice(0,n-k)];return [...out,...shuffle([...a,...b].filter(p=>!out.includes(p))).slice(0,n-out.length)];}
let homeSample=[];
function fitList(){const wall=app.querySelector('.wall');if(!wall)return;const list=wall.querySelector('.bio-works'),rows=[...list.querySelectorAll('li')],more=list.querySelector('.view-more');rows.forEach(r=>r.hidden=false);const update=()=>{const visible=rows.filter(r=>!r.hidden).length;const remaining=projects().length-visible;more.hidden=false;more.innerHTML=`<span>More</span><span class="n"><b>+${projects().filter(p=>!p.selected).length}</b></span>`;};update();const max=wall.getBoundingClientRect().top+wall.clientHeight*(innerWidth<=650?.53:.95)-18;while(innerWidth>650&&list.getBoundingClientRect().bottom>max&&rows.some(r=>!r.hidden)){rows.filter(r=>!r.hidden).at(-1).hidden=true;update();}more.onclick=()=>{onlySelected=false;categoryFilter.clear();archiveCategory='All'};}
function layout(){
 const wall=app.querySelector('.wall');if(!wall)return;fitList();placeAnnouncement(wall);window.pinClip&&pinClip();if(ordered){compactGrid(wall);validateQuestion();return;}
 const W=wall.clientWidth,H=wall.clientHeight;if(!W||!H)return;
 const base=wall.getBoundingClientRect(),mobile=innerWidth<=650;
 const blocks=[...wall.querySelectorAll('.wall-portrait,.bio-text,.bio-works,.wall-tools,.home-announcement:not([hidden])')].map(el=>{const r=el.getBoundingClientRect();return {x:r.left-base.left,y:r.top-base.top,w:r.width,h:r.height,list:el.matches('.bio-works,.bio-text')}});
 const placed=[],cards=[...wall.querySelectorAll('.wall-card')];let used=0;
 cards.forEach((el,i)=>{
  const img=el.querySelector('img');el.style.visibility='hidden';if(!img.naturalWidth||!img.naturalHeight)return;
  const ratio=img.naturalWidth/img.naturalHeight,large=i<Math.max(1,Math.round(cards.length*.2)),medium=!large&&i<Math.round(cards.length*.5);
  const target=Math.min(W*(mobile?(large?.36:medium?.26:.13+Math.random()*.07):(large?.21+Math.random()*.08:medium?.12+Math.random()*.08:.05+Math.random()*.06)),H*(large?.55:medium?.40:.28)*ratio);
  let chosen=null;
  for(let scale=1;scale>=.45&&!chosen;scale-=.1){
   const w=target*scale,h=w/ratio;if(w<24||h<20||used+w*h>W*H*(mobile?.36:.38))continue;
   let best=-Infinity;
   const allowOverlap=i%3===2&&placed.length;
   for(let t=0;t<200;t++){
    const r={x:4+Math.random()*Math.max(0,W-w-8),y:4+Math.random()*Math.max(0,H-h-22),w,h};
    if(!blocks.every((b,j)=>overlap(r,b)<=(b.list?(innerWidth>650?.10:.20):0)*Math.min(w*h,b.w*b.h)+.01))continue;
    const overlaps=placed.map(b=>overlap(r,b)/Math.min(w*h,b.w*b.h));
    if(overlaps.some(v=>v>(allowOverlap?.22:.04))||overlaps.reduce((a,b)=>a+b,0)>.3)continue;
    const distance=placed.length?Math.min(...placed.map(b=>Math.hypot(r.x+w/2-b.x-b.w/2,r.y+h/2-b.y-b.h/2))):W/3;
    const score=(allowOverlap?Math.max(0,...overlaps)*W*1.3:distance*.35)+Math.random()*W*.6;
    if(score>best){best=score;chosen=r}
   }
  }
  if(chosen){placed.push(chosen);used+=chosen.w*chosen.h;Object.assign(el.style,{left:chosen.x+'px',top:chosen.y+'px',width:chosen.w+'px',visibility:'visible'})}
 });validateQuestion();if(wandering.hidden)placeQuestion()
}
function compactGrid(wall){const field=wall.querySelector('.home-images');const cards=[...field.querySelectorAll('.wall-card')];if(!cards.length)return;const W=field.clientWidth,H=field.clientHeight;if(!W||!H)return;const cols=Math.min(innerWidth<=650?2:innerWidth<1050?3:4,cards.length),gap=Math.max(0,Math.min(30,Number(data.settings.image_gap??6)||0));const ratios=cards.map(c=>{const im=c.querySelector('img');return im.naturalWidth&&im.naturalHeight?im.naturalHeight/im.naturalWidth:0.75});function positions(w){const heights=Array(cols).fill(0),items=[];ratios.forEach(r=>{const col=heights.indexOf(Math.min(...heights));items.push({x:col*(w+gap),y:heights[col],h:w*r});heights[col]+=w*r+gap});return {items,height:Math.max(...heights)-gap}}let w=(W-gap*(cols-1))/cols;let layout=positions(w);{let lo=0,hi=Math.min(w,innerWidth<=650?95:W*.20);for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(positions(mid).height<=H-20)lo=mid;else hi=mid}w=lo;layout=positions(w)}const offset=Math.max(0,(W-(w*cols+gap*(cols-1)))/2);cards.forEach((c,i)=>{const pos=layout.items[i];Object.assign(c.style,{position:'absolute',left:(offset+pos.x)+'px',top:pos.y+'px',width:w+'px',visibility:'visible'});});}
function scheduleLayout(){const wall=app.querySelector('.wall');if(!wall)return;const imgs=[...wall.querySelectorAll('.wall-card img,.home-announcement img,.wall-portrait img')];imgs.forEach(img=>img.loading='eager');layout();Promise.all(imgs.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})}))).then(()=>{if(wall.isConnected)layout()})}
function works(){const archive=currentPage==='works';if(!archive&&!homeSample.length)homeSample=pick();const ps=chronological(projects().filter(p=>archiveCategory==='All'||categories(p).includes(archiveCategory)));app.innerHTML=archive?`<section class="ordered-archive"><h1>Works</h1><div class="archive-bar">${filters()}</div>${chronologicalView?yearGrid(ps):grid(ps)}</section>`:`<section class="wall ${ordered?'home-grid':''}"><section class="wall-bio ${data.home.portrait?'':'no-portrait '}portrait-${['XS','S','M','L','XL'].includes(data.home.portrait_size)?data.home.portrait_size:'L'}">${data.home.portrait?`<a class="wall-portrait" href="#about" aria-label="About">${image(data.home.portrait,data.site.name)}</a>`:''}<div class="bio-text"><p>${homeBio()}</p></div><div class="bio-works">${homeList()}</div></section>${announcement()}<div class="home-images">${(ordered?chronological(homeSample):homeSample).map(p=>card({p,path:p.cover||p.home_cover})).join('')}</div></section>`;
app.querySelectorAll('[data-archive-category]').forEach(b=>b.onclick=()=>{archiveCategory=b.dataset.archiveCategory;chronologicalView=false;works()});app.querySelector('#shuffle')?.addEventListener('click',()=>{ordered=false;saveLayout('free');homeSample=pick();works()});app.querySelector('#order')?.addEventListener('click',()=>{ordered=true;saveLayout('grid');works()});app.querySelector('#selected-only')?.addEventListener('change',e=>{onlySelected=e.target.checked;works()});app.querySelectorAll('[data-category]').forEach(el=>el.onchange=()=>{el.checked?categoryFilter.delete(el.dataset.category):categoryFilter.add(el.dataset.category);works()});app.querySelector('#reset-filters')?.addEventListener('click',()=>{categoryFilter.clear();works()});app.querySelectorAll('[data-sort]').forEach(el=>el.onclick=()=>{const k=el.dataset.sort;ascending=sortKey===k?!ascending:false;sortKey=k;works()});app.querySelectorAll('[data-project]').forEach(a=>a.addEventListener('click',()=>{lastTrigger=a}));scheduleLayout()}
const light=document.querySelector('#lightbox');let lightPhotos=[],lightIndex=0;
function showLight(i){if(!lightPhotos.length)return;lightIndex=(i+lightPhotos.length)%lightPhotos.length;const g=lightPhotos[lightIndex];const img=document.querySelector('#light-image');img.src=g.image;img.alt=g.caption||'Project photograph';document.querySelector('#light-caption').textContent=g.caption||'';document.querySelector('#light-prev').hidden=document.querySelector('#light-next').hidden=lightPhotos.length<2;if(!light.open){document.body.classList.add('gallery-open');try{light.showModal()}catch(e){document.body.classList.remove('gallery-open');throw e}}requestAnimationFrame(lightControls)}
light.addEventListener('close',()=>document.body.classList.remove('gallery-open'));
let touchStart=null,suppressClickUntil=0;
light.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('button'))touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};else touchStart=null},{passive:true});
light.addEventListener('touchend',e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClickUntil=Date.now()+500;showLight(lightIndex+(dx<0?1:-1));if(e.cancelable)e.preventDefault()}},{passive:false});
light.addEventListener('touchcancel',()=>{touchStart=null});
light.addEventListener('click',e=>{if(Date.now()<suppressClickUntil)return;if(!e.target.closest('button,#light-image,#light-caption'))light.close()});
document.querySelector('#light-close').onclick=()=>light.close();document.querySelector('#light-prev').onclick=()=>showLight(lightIndex-1);document.querySelector('#light-next').onclick=()=>showLight(lightIndex+1);light.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showLight(lightIndex-1);if(e.key==='ArrowRight')showLight(lightIndex+1)});
function youtubeId(value){try{const u=new URL(value);const h=u.hostname.toLowerCase().replace(/^www\./,"");let id="";if(h==="youtu.be")id=u.pathname.split("/")[1];else if(["youtube.com","m.youtube.com","youtube-nocookie.com"].includes(h)){id=u.searchParams.get("v")||u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]}return /^[A-Za-z0-9_-]{11}$/.test(id||"")?id:""}catch{return ""}}
function youtube(value){const id=youtubeId(value);return id?`<div class="youtube${/\/shorts\//i.test(value)?' youtube-vertical':''}" data-youtube="${id}"><button class="youtube-play" type="button" aria-label="Play YouTube video"><img src="https://i.ytimg.com/vi/${id}/${/\/shorts\//i.test(value)?'sddefault':'hqdefault'}.jpg" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.src.replace('sddefault','hqdefault')}" alt="" loading="lazy" decoding="async"><span aria-hidden="true">▶</span></button></div>`:""}
document.addEventListener("click",e=>{const b=e.target.closest(".youtube-play");if(!b||b.disabled)return;const box=b.closest(".youtube");b.disabled=true;b.setAttribute("aria-busy","true");const f=document.createElement("iframe");f.className="youtube-loading";f.title="YouTube video";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.addEventListener("load",()=>{f.classList.remove("youtube-loading");b.remove()},{once:true});f.src="https://www.youtube-nocookie.com/embed/"+box.dataset.youtube+"?autoplay=1&playsinline=1";box.append(f)});
function video(path){return `<video controls playsinline preload="metadata" controlslist="nodownload" src="${esc(path)}"></video>`}
function safeLink(v){try{const u=new URL(v,location.href);return ['http:','https:'].includes(u.protocol)?esc(u.href):''}catch{return ''}}
function meta(p){return [['Year',p.year],['Category',p.category||p.type],['Date',p.date],['End date',p.end_date],['Location',p.location],['Institution',p.institution],['Venue',p.venue],['Collaborators',p.collaborators],['Participants',p.participants],['Curator',p.curator],['Publisher',p.publisher],['Material',p.material],['Dimensions',p.dimensions],['Status',p.status],['Photography',p.photography],['Credits',p.credits]].filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
function moreWorks(p){const ps=projects().slice().sort((a,b)=>ykey(b).localeCompare(ykey(a),undefined,{numeric:true})||a.title.localeCompare(b.title));const idx=ps.indexOf(p);if(idx<0||ps.length<2)return '';const cats=categories(p);const score=x=>categories(x).filter(c=>cats.includes(c)).length;const others=ps.filter(x=>x!==p&&x.cover).sort((a,b)=>ykey(b).localeCompare(ykey(a),undefined,{numeric:true})||String(a.title).localeCompare(String(b.title)));return `<section class="more-works">${projectNavigation(p)}${others.length?`<h2>More works</h2><div class="related-grid">${others.slice(0,4).map(x=>`<a href="#project/${slug(x)}"><div class="square-cover">${image(x.cover,x.title)}</div><span>${esc(x.title)}</span><small>${esc(x.year)}</small></a>`).join('')}</div>`:''}</section>`}
function projectNavigation(p){const ps=chronological(projects()),i=ps.indexOf(p);if(i<0||ps.length<2)return '';return `<nav class="project-edge-nav" aria-label="Project navigation"><a class="project-edge-prev" href="#project/${slug(ps[(i+ps.length-1)%ps.length])}" aria-label="Previous project">&lt;</a><a class="project-edge-next" href="#project/${slug(ps[(i+1)%ps.length])}" aria-label="Next project">&gt;</a></nav>`}
let photoCreditObserver,infoScrollObserver;
function positionPhotoCredit(stage){photoCreditObserver?.disconnect();const figure=stage.querySelector('figure'),box=figure?.querySelector('.stage-photo'),im=box?.querySelector('img'),credit=figure?.querySelector('.photo-credit');if(!im||!credit)return;const align=()=>{if(!im.isConnected)return;credit.style.width=im.offsetWidth+'px';credit.style.top=((box.clientHeight+im.offsetHeight)/2+3)+'px';credit.style.visibility=im.naturalWidth?'visible':'hidden'};im.addEventListener('load',align,{once:true});photoCreditObserver=new ResizeObserver(align);photoCreditObserver.observe(box);photoCreditObserver.observe(im);align()}
dialog.addEventListener('close',()=>{if(!dialog.open){photoCreditObserver?.disconnect();infoScrollObserver?.disconnect()}});
function warmYouTube(){for(const href of ['https://www.youtube-nocookie.com','https://i.ytimg.com']){if([...document.querySelectorAll('link[rel="preconnect"]')].some(l=>l.href===href+'/'))continue;const l=document.createElement('link');l.rel='preconnect';l.href=href;l.crossOrigin='anonymous';document.head.append(l)}}
function setupInfoScroll(){
 infoScrollObserver?.disconnect();
 const sc=panel.querySelector('.project-info-scroll'),b=panel.querySelector('.project-scroll-more');
 if(!sc||!b)return;
 const update=()=>{b.hidden=sc.scrollHeight-sc.clientHeight-sc.scrollTop<=2;};
 sc.addEventListener('scroll',update,{passive:true});b.onclick=()=>sc.scrollBy({top:Math.max(60,sc.clientHeight*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 infoScrollObserver=new ResizeObserver(update);infoScrollObserver.observe(sc);infoScrollObserver.observe(sc.firstElementChild);update();
}
function alignStrip(){const st=dialog.querySelector('.project-strip'),rg=dialog.querySelector('.related-grid'),md=dialog.querySelector('.project-media');if(!st||!md)return;st.style.cssText='';md.style.position='';if(innerWidth<=700||!rg)return;requestAnimationFrame(()=>{const m=md.getBoundingClientRect(),r=rg.getBoundingClientRect(),h=st.offsetHeight;md.style.position='relative';st.style.cssText=`position:absolute;left:0;right:0;top:${r.bottom-m.top-h}px;margin:0`;requestAnimationFrame(placeArrows);})}
addEventListener('resize',()=>{if(dialog.open)alignStrip()});
function openProject(p){
  photoCreditObserver?.disconnect();
  const media=photos(p===data.announcement?{...p,gallery:[...(p.hover_cover?[{image:p.hover_cover}]:[]),...gallery(p)]}:p);if(media.some(g=>youtubeId(g.youtube_url)))warmYouTube();lightPhotos=media.filter(g=>g.image&&!youtubeId(g.youtube_url)&&!g.video);
  const compactMeta=[[p.year||p.date,...[p.location,p.venue].filter((v,i,a)=>v&&a.indexOf(v)===i).map(v=>String(v).trim().replace(/\.$/,''))].filter(Boolean).join(" · ")].filter(Boolean).map(v=>`<li>${esc(v)}</li>`).join('');
  const smallInfo=[['exhibition',p.exhibition_name],['medium',p.material],['dimensions',p.dimensions],['participants',p.participants],['curator',p.curator],['institution',p.institution],['publisher',p.publisher],['credits',p.credits],['photos',p.photography]].filter(x=>x[1]).map(([k,v])=>`<p class="project-credits">${k}: ${esc(v)}</p>`).join('');
  const additional='';
  panel.innerHTML=`<div class="project-split"><div class="project-info"><div class="project-info-scroll"><div class="modal-heading"><h1 id="project-title">${esc(p.title)}</h1>${compactMeta?`<ul class="compact-meta">${compactMeta}</ul>`:''}${p.collaborators?`<p class="project-collab">${esc([data.site?.name,p.collaborators].filter(Boolean).join(', '))}</p>`:''}${additional?`<dl class="project-meta">${additional}</dl>`:''}${p.description?`<p class="description">${esc(p.description)}</p>`:''}${smallInfo?`<div class="project-small">${smallInfo}</div>`:''}${projectLinks(p)}${data.news.includes(p)&&exhibitionHref(p).startsWith("#project/")?`<p class="project-link"><a href="${exhibitionHref(p)}">Related project</a></p>`:""}${p.pdf&&safeLink(p.pdf)?`<p><a href="${safeLink(p.pdf)}" target="_blank" rel="noopener">PDF</a></p>`:''}</div></div><button type="button" class="project-scroll-more" aria-label="Read more project information" hidden><span aria-hidden="true">&gt;</span></button></div><div class="project-media">${media.length?`<div class="stage-wrap"><div class="project-stage" aria-live="polite"></div>${media.length>1?'<button class="stage-prev" type="button" data-step="-1" aria-label="Previous image">&lt;</button><button class="stage-next" type="button" data-step="1" aria-label="Next image">&gt;</button>':''}</div><div class="project-strip">${media.map((g,i)=>`<button type="button" class="media-thumb" data-media="${i}" aria-label="${youtubeId(g.youtube_url)||g.video?'Video':'Image'} ${i+1}" aria-pressed="false">${youtubeId(g.youtube_url)?`<span class="video-thumb has-image${/\/shorts\//i.test(g.youtube_url)?' is-vertical':''}"><img src="https://i.ytimg.com/vi/${youtubeId(g.youtube_url)}/hqdefault.jpg" alt="" loading="lazy"><i>▶</i></span>`:g.video?'<span class="video-thumb">▶</span>':image(g.image,'')}</button>`).join('')}</div>`:''}</div></div>${moreWorks(p)}`;
  let active=0;const stage=panel.querySelector('.project-stage');
  function display(i){if(!stage||!media.length)return;active=(i+media.length)%media.length;const g=media[active],vid=youtubeId(g.youtube_url);
    stage.innerHTML=`<figure class="${!vid&&!g.video&&g.image&&(g.credit||p.photography)?'with-photo-credit':''}">${vid?youtube(g.youtube_url):g.video?video(g.video):`<div class="stage-photo">${image(g.image,g.alt||g.caption||p.title).replace('loading="lazy"','loading="eager"')}</div>`}${!vid&&!g.video&&g.image&&(g.credit||p.photography)?`<figcaption class="photo-credit">${g.credit?'photo':'photos'}: ${esc(g.credit||p.photography)}</figcaption>`:''}</figure>`;
    positionPhotoCredit(stage);
    setupZoom(stage.querySelector('.stage-photo'),()=>display(active+1));
    panel.querySelectorAll('[data-media]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)));
    const strip=panel.querySelector('.project-strip'),thumb=strip?.children[active];if(thumb&&strip)showThumb(strip,thumb);
  }
  panel.querySelectorAll('[data-media]').forEach(b=>b.onclick=()=>display(Number(b.dataset.media)));
  panel.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>display(active+Number(b.dataset.step)));
  let start=null;
  stage?.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('.youtube,video,.stage-photo'))start={x:e.touches[0].clientX,y:e.touches[0].clientY};else start=null},{passive:true});
  stage?.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){if(e.cancelable)e.preventDefault();display(active+(dx<0?1:-1));}},{passive:false});
  stage?.addEventListener('touchcancel',()=>start=null);
  if(!dialog.open)dialog.showModal();display(0);setupInfoScroll();alignStrip();dialog.scrollTop=0;
document.getElementById('close-project').focus({preventScroll:true});document.body.classList.add('modal-open');
}
function closeProject(){if(light.open)light.close();location.hash=currentPage}
document.getElementById('close-project').onclick=closeProject;dialog.addEventListener('cancel',e=>{e.preventDefault();closeProject()});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeProject()}});
function infoItems(items){return (Array.isArray(items)?items:[]).filter(x=>x?.name).map(x=>x.url&&safeLink(x.url)?`<a href="${safeLink(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`:esc(x.name)).join('<br>')}
function homeBio(){
 const raw=String(data.home.short_bio??'');
 if(Array.isArray(data.home.additional_info)&&data.home.additional_info.length)return esc(raw)+'<br>'+infoItems(data.home.additional_info);
 // Existing biographies remain readable; old Instagram mentions still link, email does not.
 const pattern=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|@[a-zA-Z0-9_.]+/gi;let out='',last=0;
 for(const m of raw.matchAll(pattern)){out+=esc(raw.slice(last,m.index));const v=m[0];out+=v.startsWith('@')?`<a href="https://www.instagram.com/${encodeURIComponent(v.slice(1))}/" target="_blank" rel="noopener">${esc(v)}</a>`:esc(v);last=m.index+v.length}return out+esc(raw.slice(last));
}
function noteLink(n){const v=String(n.link||'').trim();if(!v)return null;const ps=projects();/* same marks as Pages (> / > (S)) */const key=s=>String(s||'').trim().toLowerCase();let p=ps.find(p=>key(p.title)===key(v)||slug(p)===key(v).replace(/^#?\/?project\//,''));if(p)return {href:'#project/'+slug(p),name:String(p.title).trim()};const h=safeLink(v.startsWith('www.')?'https://'+v:v);return h?{href:h,name:'',out:/^https?:/i.test(h)}:null}
function projectLinks(p){return (Array.isArray(p.links)?p.links:[]).filter(l=>l?.url&&safeLink(l.url)).map(l=>`<p class="project-link"><a href="${safeLink(l.url)}" target="_blank" rel="noopener">${esc(l.name||'Link')}</a></p>`).join('')}
function exhibitions(){return Array.isArray(data.about.exhibitions)?data.about.exhibitions:data.news.filter(n=>n.published!==false&&!n.show_on_home&&(!n.type||/exhib|ausstell/i.test(n.type)))}
function exhibitionHref(n){const key=String(n.associated_project||'').trim();const p=key&&projects().find(p=>p.title.toLowerCase()===key.toLowerCase()||titleSlug(p.title)===key||slug(p)===key);return p?'#project/'+slug(p):n.external_link?safeLink(n.external_link):''}
function announcement(){const n=data.announcement;if(!n||n.published!==true||!n.title)return '';return `<a class="home-announcement announcement-${['XS','S','M','L','XL'].includes(n.size)?n.size:'M'}" href="#announcement"><div>${n.heading?`<span class="announcement-heading">${esc(n.heading)}</span>`:''}<strong>${esc(n.title)}</strong><small>${esc([n.date,n.location].filter(Boolean).join(' · '))}</small></div>${n.cover?`<span class="announcement-poster">${image(n.cover,n.title)}${n.hover_cover?image(n.hover_cover,n.title).replace('<img ','<img class="announcement-hover" '):''}</span>`:''}</a>`}
function placeAnnouncement(wall){
 const el=wall.querySelector('.home-announcement');if(!el)return;
 const base=wall.getBoundingClientRect(),bio=wall.querySelector('.wall-bio').getBoundingClientRect(),W=wall.clientWidth,H=wall.clientHeight;
 const x=Math.min(W-el.offsetWidth,bio.right-base.left+12),y=Math.max(0,bio.top-base.top);
 Object.assign(el.style,{left:Math.max(0,x)+'px',top:y+'px'});
}
function aboutContact(t){if(Array.isArray(t.additional_info))return infoItems(t.additional_info);return infoItems([{name:t.email||'',url:''},{name:t.instagram?'Instagram':'',url:t.instagram||''}])}
function about(){
 const t=data.about,sections=[['Exhibitions','exhibitions'],['Publications','publications'],['Awards & scholarships','awards'],['Workshops & residencies','workshops']];
 const renderRows=(key)=>key==='exhibitions'?exhibitions().map(x=>`<div class="cv-row"><span>${esc(x.date||x.year)}</span><div>${exhibitionHref(x)?`<a href="${exhibitionHref(x)}" ${exhibitionHref(x).startsWith("#")?"":'target="_blank" rel="noopener"'}>${esc(x.title)}</a>`:esc(x.title)}${x.institution||x.location?`<p>${esc([x.institution,x.location].filter(Boolean).join(' · '))}</p>`:''}</div></div>`).join(''):(Array.isArray(t[key])?t[key]:[]).slice().sort((a,b)=>String(b.year||'').localeCompare(String(a.year||''),undefined,{numeric:true})).map(x=>`<div class="cv-row"><span>${esc(x.year)}</span><div>${esc(x.title)}${x.institution?`<p>${esc(x.institution)}</p>`:''}${x.description?`<p>${esc(x.description)}</p>`:''}</div></div>`).join('');
 return `<section class="about-page"><h1>About</h1><div class="about-portrait-area" style="--portrait-x:${Math.round(Math.random()*70)}%;--portrait-y:${Math.round(Math.random()*65)}%">${(t.portrait||data.home.portrait)?image(t.portrait||data.home.portrait,t.name):''}</div><div class="about-top"><div><p>${esc(t.full_bio??'')}</p><div class="about-links">${aboutContact(t)}</div></div></div><div class="about-columns">${sections.map(([label,key])=>{const rows=renderRows(key);return rows?`<section class="cv-section"><h2>${label}</h2><div class="cv-rows">${rows}</div><button class="cv-more" hidden type="button">More &gt;</button></section>`:''}).join('')}</div><button class="about-more" hidden type="button">More &gt;</button></section>`
}
function fitAbout(){{const p=document.querySelector('.about-top p'),ar=document.querySelector('.about-portrait-area'),im=ar&&ar.querySelector('img');if(p&&im&&innerWidth>700){const h=p.offsetHeight,pg=ar.offsetParent||document.body;const nv=document.querySelector('header nav'),pr=pg.getBoundingClientRect();ar.style.cssText+=';height:'+h+'px;'+(nv?'right:'+(pr.right-nv.getBoundingClientRect().right)+'px;left:auto':'left:'+(p.getBoundingClientRect().right-pr.left+40)+'px;right:auto')+';width:auto';Object.assign(im.style,{position:'static',height:h+'px',maxHeight:'none',width:'auto',maxWidth:'none'})}}
 const box=app.querySelector('.about-page');if(!box)return;const more=box.querySelector('.about-more');more.hidden=true;
 if(innerWidth<=700)return;
 requestAnimationFrame(()=>{if(!box.isConnected)return;more.hidden=box.scrollHeight<=box.clientHeight+2;more.onclick=()=>showAboutDetails(box);});
}
function showAboutDetails(box){const d=document.createElement('dialog');d.className='about-details';d.innerHTML='<button class="about-details-close" aria-label="Close">×</button>'+box.querySelector('.about-top').outerHTML+box.querySelector('.about-columns').outerHTML;document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target.closest('a'))d.close()});d.showModal()}
let newsFilter='All';function news(){const ns=data.news.filter(n=>n.published!==false).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));const types=['All',...new Set(ns.map(n=>n.type||'Other'))];app.innerHTML=`<section class="news-page"><h1>Updates</h1><div class="news-filters">${types.map(t=>`<button data-type="${esc(t)}" aria-pressed="${t===newsFilter}">${esc(t)}${t==='All'?` (${ns.length})`:''}</button>`).join('')}</div>${ns.filter(n=>newsFilter==='All'||(n.type||'Other')===newsFilter).map(n=>`<article class="news-row"><a href="#news/${data.news.indexOf(n)}">${image(n.cover||gallery(n)[0]?.image,n.title)}</a><div><small>${esc(n.date)} / ${esc(n.type||'')}</small><h2><a href="#news/${data.news.indexOf(n)}">${esc(n.title)}</a></h2><p>${esc(n.institution||n.publisher||'')}</p><p>${esc(n.location||'')}</p><a href="#news/${data.news.indexOf(n)}">More information ↗</a></div></article>`).join('')||'<p>No updates published yet.</p>'}</section>`;app.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{newsFilter=b.dataset.type;news()})}
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{layout();fitAbout();validateQuestion()},120)});
function render(){const route=location.hash.slice(1)||'home';window.brandNews&&brandNews(route);if(route==='announcement'){if(!data.announcement?.published){location.hash='home';return}if(!app.querySelector('.wall, .ordered-archive, .about-page, .notebook')){currentPage='home';document.body.classList.add('home-page');document.body.classList.remove('about-screen');works()}openProject(data.announcement);return}if(route.startsWith('project/')){const p=projects().find(x=>slug(x)===route.slice(8));if(p){if(!app.querySelector('.wall, .ordered-archive,.about-page')){currentPage='home';works()}openProject(p);return}location.hash='works';return}if(route.startsWith('news/')){const n=data.news[Number(route.slice(5))];if(n&&n.published!==false){if(!app.querySelector('.wall,.about-page,.ordered-archive,.news-page')){currentPage='about';document.body.classList.add('about-screen');app.innerHTML=about();fitAbout()}openProject(n);return}location.hash='news';return}const wasOpen=dialog.open;if(wasOpen){if(light.open)light.close();dialog.close();panel.replaceChildren();document.body.classList.remove('modal-open');if(route===currentPage){lastTrigger?.focus();return}}if(route==='impressum'||route==='datenschutz'){currentPage=route;document.body.classList.remove('home-page','about-screen');app.innerHTML=legalPage(route);window.scrollTo(0,0);placeQuestion();return}currentPage=route==='news'?'about':['about','works','notebook'].includes(route)?route:'home';if(currentPage==='works')archiveCategory='All';if(currentPage==='news')newsFilter='All';document.body.classList.toggle('home-page',currentPage==='home');document.body.classList.toggle('about-screen',currentPage==='about');if(currentPage==='notebook')notebook();else if(currentPage==='about'){app.innerHTML=about();fitAbout();}else if(currentPage==='news')news();else works();window.scrollTo(0,0);placeQuestion()}
async function readContent(name){try{const r=await fetch(`content/${name}.json`,{cache:'no-cache'});if(!r.ok)throw new Error(`HTTP ${r.status}`);return await r.json()}catch(e){console.warn(`content/${name}.json: ${e.message}`);return null}}
const objectContent=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const listContent=(v,key)=>{const a=Array.isArray(v)?v:v?.[key];return Array.isArray(a)?a.filter(x=>x&&typeof x==='object').map(x=>({...x,title:String(x.title??'')})):[]};
Promise.all(['site','projects','news','home','about','notebook','settings','announcement','legal'].map(readContent)).then(async ([legacy,ps,ns,h,a,notes,settings,ann,lg])=>{legalData=objectContent(lg);const collections=await readCollections();if(collections){ps=collections.projects;ns=collections.news;notes=collections.notebook;}const site=objectContent(legacy);const home={portrait:site.portrait,short_bio:site.short_bio??site.bio,works_heading:site.works_heading,...objectContent(h)};const about={...site,about_portrait:site.about_portrait??site.portrait,full_bio:site.full_bio??site.bio,...objectContent(a)};data={site,home,about,announcement:objectContent(ann),settings:objectContent(settings),projects:listContent(ps,'projects'),news:listContent(ns,'news'),notebook:listContent(notes,'notebook')};{const ag=await readContent('auto-gallery');if(ag&&typeof ag==='object'){const key=t=>String(t||'').trim();for(const p of data.projects){const e=ag[key(p.title)];if(!e)continue;const strip=v=>String(v||'').replace(/^\//,'');if(!p.cover&&e.cover)p.cover=e.cover;const have=new Set([strip(p.cover),...(Array.isArray(p.gallery)?p.gallery:[]).map(g=>strip(g&&g.image))]);const add=(e.add||[]).filter(x=>!have.has(strip(x)));if(add.length)p.gallery=[...(Array.isArray(p.gallery)?p.gallery:[]),...add.map(x=>({image:x}))]}}}const used=new Set(data.projects.filter(p=>p.slug).map(p=>p.slug));for(const p of data.projects){if(p.slug)continue;const base=titleSlug(p.title);let id=base,i=2;while(used.has(id))id=base+'-'+i++;p._autoSlug=id;used.add(id);}applySettings(data.settings);const name='Dagmar von der Ahe';data.site={...site,name};const [first,...rest]=name.split(' ');document.querySelector('.brand').innerHTML=esc(first)+' <span class="surname">'+esc(rest.join(' '))+'</span>';document.querySelector('.brand').onclick=()=>{ordered=false;saveLayout('free');homeSample=pick();if(currentPage==='home'&&!dialog.open)works()};render();window.addEventListener('hashchange',render);if(ps===null||ns===null||(!h&&!a&&!legacy)){console.warn('Some portfolio content could not be loaded. Check the JSON files listed above.')}}).catch(e=>{console.error(e);app.innerHTML='<p class="error">Unable to display the archive: '+esc(e.message)+'</p>'});

// ¿? notebook: one open surface. Newest note starts in the middle, older ones further out; every note is there once.
// Drag to move, wheel or pinch to zoom, arrows and + / - on the keyboard.
function notebook(){
 const ns=(data.notebook||[]).filter(n=>n.published!==false).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 app.innerHTML=`<section class="notebook plane" tabindex="0" aria-label="Notebook"><div class="plane-world"><div class="plane-tile">${ns.map(n=>{const L=noteLink(n),pics=gallery(n).length,cap=n.title||(L&&L.name)||'';return `<article class="pin${L?' has-link':''}" data-size="${esc(n.size||'')}">${n.title&&!pics?`<h2>${esc(n.title)}</h2>`:''}${n.text?`<p>${esc(n.text)}</p>`:''}${youtube(n.youtube_url)}${gallery(n).map(g=>`<figure>${youtubeId(g.youtube_url)?youtube(g.youtube_url):g.video?video(g.video):`${L?`<a class="pin-link" href="${L.href}" target="_blank" rel="noopener">`:''}<div class="pin-photo">${image(g.image,n.title||'Drawing')}</div>${L?'</a>':''}`}</figure>`).join('')}${pics&&cap?`<h2 class="pin-hover-title">${esc(cap)}</h2>`:''}${n.show_date&&n.date?`<small>${esc(n.date)}</small>`:''}${projectLinks(n)}</article>`}).join('')}</div></div></section>`.replaceAll('loading="lazy"','');
 if(ns.length)startPlane(app.querySelector('.plane'));
}
// where the notebook's three clips sit: which side of the photo, how far along it, and their turn (kept for the visit)
const planeClips=[0,1,2].map(i=>({side:(i+Math.floor(Math.random()*3))%3,along:.15+Math.random()*.7,turn:Math.random()*360}));
function startPlane(box){
 const world=box.firstElementChild,first=world.firstElementChild,pins=[...first.children],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const MAX=14,clampZoom=z=>Math.min(MAX,Math.max(least,z));
 let least=.45,tw=0,th=0,cx=0,cy=0,z=1,goal=1,ax=0,ay=0,vx=0,vy=0,touched=false,moved=false,last=0;
 // the clips are part of the surface, held to the notes, so they move and zoom with the photos
 // phones: a quiet sign that the surface moves with the fingers, gone at the first touch that moves it
 if(!box.querySelector('.plane-hint')){const h=document.createElement('div');h.className='plane-hint';h.setAttribute('aria-hidden','true');h.innerHTML='<svg viewBox="0 0 60 60" width="60" height="60"><path class="hint-f1" d="M8 20V8H20M40 8H52V20M52 40V52H40M20 52H8V40" fill="none" stroke="#4930FF" stroke-width="3" stroke-linecap="round"/></svg>';box.append(h);h.addEventListener('animationend',e=>{if(e.target.classList.contains('hint-f1'))h.classList.add('gone')});h.addEventListener('transitionend',()=>h.remove());box.addEventListener('wheel',()=>h.classList.add('gone'),{passive:true,once:true})}
 silverfish(box,world,pins);{/* mouse: the name of the drawing shows in the bottom left corner of the screen */const cap=document.createElement('div');cap.className='plane-caption';cap.setAttribute('aria-live','polite');box.append(cap);pins.forEach(p=>{const t=p.querySelector('.pin-hover-title');if(!t)return;p.addEventListener('mouseenter',()=>{cap.textContent=t.textContent;cap.classList.add('on')});p.addEventListener('mouseleave',()=>cap.classList.remove('on'))})}const clips=planeClips.map(c=>{const e=document.createElement('img');e.src='images/sitio/clip.svg';e.alt='';e.className='plane-clip';e.style.transform=`translate(-50%,-50%) rotate(${c.turn}deg)`;world.append(e);return e});
 const holdNotes=()=>{
  const pictured=pins.filter(p=>p.querySelector('figure')),from=pictured.length>2?pictured:[...pictured,...pins.filter(p=>!pictured.includes(p))];
  clips.forEach((e,i)=>{if(!from.length)return;
   const p=from[i%from.length],f=p.querySelector('figure'),o=p.getBoundingClientRect(),b=(f||p).getBoundingClientRect(),c=planeClips[i];
   // measured on screen, so back to the size on the surface
   const x=(b.left-o.left)/z,y=(b.top-o.top)/z,w=b.width/z,h=b.height/z;
   e.style.left=p.offsetLeft+x+(c.side===0?0:c.side===1?w:w*c.along)+'px';
   e.style.top=p.offsetTop+y+(c.side===2?h:h*c.along)+'px'})};
 const arrange=()=>{
  // the surface starts right under the page header
  box.style.top='0px';
  const small=innerWidth<=700,scale=small?.6:1,gap=small?3:4,placed=[];
  const named={'extra-small':170,small:230,medium:320,large:460,'extra-large':600},cycle=[460,270,360,230,500,250,320,290];
  // an uneven wall: every drawing keeps its own size (Pages: small / medium / large) and proportion; each one drops into the lowest free spot, so the wall grows unevenly; newest first
  const sz=pins.map((p,i)=>{
   const pic=p.querySelector('.pin-photo img'),media=p.querySelector('figure,.youtube');
   let w=(named[p.dataset.size]||cycle[i%cycle.length])*scale;
   if(pic&&pic.naturalHeight>pic.naturalWidth)w*=.72;
   p.style.width=media?Math.round(w)+'px':'max-content';
   return {w:p.offsetWidth,h:p.offsetHeight}});
  const wg=small?3:4,U=6,area=sz.reduce((s,o)=>s+(o.w+wg)*(o.h+wg),0),minC=Math.ceil(Math.max(...sz.map(o=>o.w))/U)+1;
  const pack=cols=>{const hs=Array(cols).fill(0),out=[];let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};/* fixed "random", so the wall looks the same every visit */
   sz.forEach(o=>{const k=Math.min(cols,Math.ceil((o.w+wg)/U));const c=[];let lo=1e9;for(let x=0;x+k<=cols;x++){let m=0;for(let t=x;t<x+k;t++)m=Math.max(m,hs[t]);c.push([x,m]);lo=Math.min(lo,m)}const near=c.filter(q=>q[1]<=lo+15),snug=near.filter(q=>q[0]===0||hs[q[0]-1]>q[1]||q[0]+k===cols||hs[q[0]+k]>q[1]),ok=snug.length?snug:near,[bx,m]=ok[Math.floor(rnd()*ok.length)],by=m,sx=Math.floor(rnd()*(k*U-o.w-wg+1));out.push({x:bx*U+Math.max(0,sx),y:by,w:o.w,h:o.h});for(let t=bx;t<bx+k;t++)hs[t]=by+o.h+wg});
   const W=Math.max(...out.map(b=>b.x+b.w))-Math.min(...out.map(b=>b.x)),H=Math.max(...out.map(b=>b.y+b.h));return {out,r:Math.abs(Math.log(W/H))}};
  /* the whole wall as square as it gets */
  let best=null;const c0=Math.max(minC,Math.ceil(Math.sqrt(area)*.7/U));for(let cols=c0;cols<=Math.max(minC,Math.ceil(Math.sqrt(area)*2/U));cols++){const t=pack(cols);if(!best||t.r<best.r)best=t}
  placed.push(...best.out);
  const x0=Math.min(...placed.map(b=>b.x)),y0=Math.min(...placed.map(b=>b.y));
  tw=Math.max(...placed.map(b=>b.x+b.w))-x0;th=Math.max(...placed.map(b=>b.y+b.h))-y0;
  // zooming all the way out always shows every note
  least=Math.min(1,box.clientWidth/(tw+gap*2),box.clientHeight/(th+gap*2));
  placed.forEach((b,i)=>{pins[i].style.left=b.x-x0+'px';pins[i].style.top=b.y-y0+'px'});tw=Math.max(tw,...pins.map(p=>p.offsetLeft+p.offsetWidth));th=Math.max(th,...pins.map(p=>p.offsetTop+p.offsetHeight));least=Math.min(1,box.clientWidth/(tw+gap*2),box.clientHeight/(th+gap*2));
  draw();holdNotes();
  if(!touched){/* open close up on a different note and spot each time */box._pick=0;/* always opens on the newest drawing */const P=placed[box._pick],zz=clampZoom(Math.min(box.clientWidth*.95/P.w,box.clientHeight*1.45/P.h)*(small?2.3:1.5));if(box._jx==null){box._jx=(Math.random()-.5)*.35;box._jy=(Math.random()-.5)*.4}cx=P.w/2-x0+P.x+box._jx*P.w;cy=P.h/2-y0+P.y+box._jy*P.h;z=goal=zz;draw();holdNotes()}
  box.classList.add('ready')};
 const draw=()=>{
  // the middle of the screen stays over the notes, so nobody gets lost in the white
  cx=Math.max(0,Math.min(tw,cx));cy=Math.max(0,Math.min(th,cy));/* fully zoomed out: everything centred */if(tw&&z<=least*1.03){const k=Math.min(1,(z-least)/(least*.03));cx=tw/2+(cx-tw/2)*k;cy=th/2+(cy-th/2)*k}
  world.style.transform=`translate(${box.clientWidth/2-cx*z}px,${box.clientHeight/2-cy*z}px) scale(${z})`;world.style.setProperty('--iz',(1/z).toFixed(4));/* the words keep one size on screen at any zoom */};
 const zoomTo=(next,x,y)=>{const r=box.getBoundingClientRect(),dx=x-r.left-r.width/2,dy=y-r.top-r.height/2;next=clampZoom(next);cx+=dx/z-dx/next;cy+=dy/z-dy/next;z=next};
 const aim=(factor,x,y)=>{touched=true;vx=vy=0;goal=clampZoom(goal*factor);ax=x;ay=y;if(calm)zoomTo(goal,x,y)};
 const middle=()=>{const r=box.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
 const frame=t=>{if(!box.isConnected)return;const dt=Math.min(50,t-last);last=t;
  if(tw){if(Math.abs(goal/z-1)>.001)zoomTo(z*Math.pow(goal/z,1-Math.pow(.82,dt/16)),ax,ay);
   if(!down.size){cx+=vx*dt;cy+=vy*dt;const f=Math.pow(.94,dt/16);vx*=f;vy*=f}
   draw()}
  requestAnimationFrame(frame)};
 // one pointer drags, two pinch
 const down=new Map();let stamp=0;
 // a drag never counts as a click on a linked drawing
 box.addEventListener('click',e=>{if(moved&&e.target.closest('a')){e.preventDefault();e.stopPropagation()}},true);
 box.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('video,iframe'))return;if(!down.size)moved=false;touched=true;vx=vy=0;goal=z;down.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});stamp=e.timeStamp});
 const move=e=>{const p=down.get(e.pointerId);if(!p)return;
  if(!moved&&down.size<2&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<6)return;
  if(!moved){moved=true;box.classList.add('dragging');box.querySelector('.plane-hint')?.classList.add('gone')}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(down.size===1){cx-=dx/z;cy-=dy/z;const dt=Math.max(4,e.timeStamp-stamp);vx=vx*.4-dx/z/dt*.6;vy=vy*.4-dy/z/dt*.6;p.x=e.clientX;p.y=e.clientY}
  else{const o=[...down].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(p.x-o.x,p.y-o.y);cx-=dx/2/z;cy-=dy/2/z;p.x=e.clientX;p.y=e.clientY;if(before>0)zoomTo(z*Math.hypot(p.x-o.x,p.y-o.y)/before,(p.x+o.x)/2,(p.y+o.y)/2);goal=z;vx=vy=0}
  stamp=e.timeStamp};
 const up=e=>{if(!down.delete(e.pointerId))return;if(calm||e.type==='pointercancel'||e.timeStamp-stamp>70)vx=vy=0;if(!down.size)box.classList.remove('dragging')};
 const key=e=>{if(!box.isConnected||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;const pan={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(pan){e.preventDefault();touched=true;cx+=pan[0]*80/z;cy+=pan[1]*80/z}else if(e.key==='+'||e.key==='=')aim(1.3,...middle());else if(e.key==='-')aim(1/1.3,...middle())};
 const stop=new AbortController(),on=(n,f)=>addEventListener(n,e=>{if(!box.isConnected)return stop.abort();f(e)},{signal:stop.signal});
 on('pointermove',move);on('pointerup',up);on('pointercancel',up);on('keydown',key);
 let timer;on('resize',()=>{clearTimeout(timer);timer=setTimeout(arrange,120)});
 box.addEventListener('wheel',e=>{e.preventDefault();const unit=e.deltaMode===1?33:1;if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){touched=true;cx+=e.deltaX*unit/z;return}aim(Math.exp(-Math.max(-240,Math.min(240,e.deltaY*unit))*(e.ctrlKey?.01:.0018)),e.clientX,e.clientY)},{passive:false});
 box.addEventListener('dragstart',e=>e.preventDefault());
 // letting go after a drag must not open the link or video underneath (photos do nothing on click)
 box.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();e.stopPropagation();moved=false}},true);
 // one photo, another one each time the page opens, cracks in two when the cursor passes over it, the halves barely apart
 const photos=[...first.querySelectorAll('.pin-photo img')],fragile=photos[Math.floor(Math.random()*photos.length)];
 const tear=e=>{if(e.pointerType==='touch'||down.size||!fragile.naturalWidth)return;fragile.removeEventListener('pointermove',tear);
  // a fine line across the short side, near the middle: it wanders a little and has tiny teeth (sizes in px)
  const wide=fragile.offsetWidth>=fragile.offsetHeight,long=wide?fragile.offsetWidth:fragile.offsetHeight,short=wide?fragile.offsetHeight:fragile.offsetWidth;
  const from=40+Math.random()*20,to=from+Math.random()*12-6,steps=Math.max(20,Math.round(short/3.5)),line=[];let drift=0;
  for(let i=0;i<=steps;i++){drift=drift*.93+(Math.random()-.5)*2.2;line.push([from+(to-from)*i/steps+(drift+(Math.random()-.5)*2.4)/long*100,i/steps*100])}
  const shape=edge=>'polygon('+[[edge,0],...line,[edge,100]].map(([a,b])=>wide?`${a}% ${b}%`:`${b}% ${a}%`).join()+')';
  const halves=[0,100].map((edge,i)=>{const h=fragile.cloneNode();h.alt='';h.removeAttribute('id');h.className='torn';h.style.clipPath=shape(edge);fragile.after(h);
   const s=i?1:-1,away=(.6+Math.random()*.3)/long*100,slip=s*.5/short*100,turn=s*(.04+Math.random()*.08);return[h,wide?`translate(${s*away}%,${slip}%) rotate(${turn}deg)`:`translate(${slip}%,${s*away}%) rotate(${turn}deg)`]});
  fragile.style.visibility='hidden';halves[0][0].offsetWidth;for(const[h,t]of halves)h.style.transform=t};
 fragile?.addEventListener('pointermove',tear);
 // tabbing to a note brings it to the middle
 box.addEventListener('focusin',e=>{const p=e.target.closest('.pin');if(!p||!first.contains(p)||!e.target.matches(':focus-visible'))return;touched=true;vx=vy=0;cx=p.offsetLeft+p.offsetWidth/2;cy=p.offsetTop+p.offsetHeight/2});
 const imgs=[...first.querySelectorAll('img')],settled=Promise.all([document.fonts?.ready,...imgs.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))]);
 const place=()=>{if(box.isConnected)arrange()};
 Promise.race([settled,new Promise(r=>setTimeout(r,2500))]).then(place);settled.then(place);
 requestAnimationFrame(t=>{last=t;frame(t)});
}
const wandering=document.createElement('a');wandering.className='wandering';wandering.href='#notebook';wandering.textContent='¿?';wandering.setAttribute('aria-label','Discover notebook');wandering.hidden=true;document.body.append(wandering);
function questionClear(x,y){const r={left:x-15,top:y-15,right:x+28+15,bottom:y+24+15};return [...document.querySelectorAll('header,.wall-bio,.wall-tools,.home-announcement,.wall-card,.grid-project,.note,.news-row,.about-top,.cv-section,.category-filters,main h1,main h2,main p,main a,main button,main img')].filter(el=>el!==wandering&&!el.hidden&&getComputedStyle(el).visibility!=='hidden').every(el=>{const b=el.getBoundingClientRect();return !b.width||!b.height||r.right<=b.left||r.left>=b.right||r.bottom<=b.top||r.top>=b.bottom})}
function validateQuestion(){if(!wandering.hidden&&!questionClear(parseFloat(wandering.style.left),parseFloat(wandering.style.top)))wandering.hidden=true}
function placeQuestion(){wandering.hidden=true;if(currentPage==='notebook'||data.settings.floating_question===false)return;for(let i=0;i<240;i++){const x=20+Math.random()*Math.max(0,innerWidth-70),y=70+Math.random()*Math.max(0,innerHeight-115);if(questionClear(x,y)){wandering.style.left=x+'px';wandering.style.top=y+'px';wandering.hidden=false;return}}}
const lightImg=document.querySelector('#light-image');function lightControls(){if(!light.open)return;const r=lightImg.getBoundingClientRect();const close=document.querySelector('#light-close'),prev=document.querySelector('#light-prev'),next=document.querySelector('#light-next');if(innerWidth<=700)Object.assign(close.style,{left:Math.min(innerWidth-44,r.right+4)+'px',top:Math.max(0,r.top-8)+'px',right:'auto'});Object.assign(prev.style,{left:(r.left-30)+'px',top:(r.top+r.height/2-12)+'px'});Object.assign(next.style,{left:(r.right+8)+'px',top:(r.top+r.height/2-12)+'px',right:'auto'})}lightImg.addEventListener('load',lightControls);window.addEventListener('resize',lightControls);

// Discourage casual image saving, without affecting links or gallery controls.
document.addEventListener('contextmenu',e=>{if(e.target.closest('img'))e.preventDefault()});document.addEventListener('dragstart',e=>{if(e.target.closest('img'))e.preventDefault()});

app.addEventListener('click',e=>{if(e.target.id==='year-toggle'){chronologicalView=true;archiveCategory='All';works()}});
function applySettings(s){const r=document.documentElement;const clamp=(v,d,min,max)=>Number.isFinite(Number(v))&&v!==null?Math.min(max,Math.max(min,Number(v))):d;r.style.setProperty('--v17-margin',clamp(s.page_margin,3,1,10)+'vw');r.style.setProperty('--v17-gap',clamp(s.image_gap,6,0,30)+'px');r.style.setProperty('--v17-white',clamp(s.gallery_white,50,0,100)/100);r.style.setProperty('--v17-cols',Math.round(clamp(s.works_columns,4,2,5)));document.body.classList.toggle('normal-cursor',s.custom_cursor===false)}
async function readCollections(){const marker=await readContent('collections-ready');if(!marker?.enabled)return null;try{const r=await fetch('collection-index.json',{cache:'no-cache'});if(!r.ok)throw Error('Index unavailable');const index=await r.json();const keys=['projects','news','notebook'];const result={};for(const k of keys){if(!Array.isArray(index[k]))throw Error('Invalid collection index');result[k]=await Promise.all(index[k].map(async path=>{const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path);return r.json()}))}return result}catch(e){console.error('Collection loading failed; showing legacy backup.',e);return null}}

function readLayout(){try{return sessionStorage.getItem('portfolio-layout')}catch{return null}}function saveLayout(v){try{sessionStorage.setItem('portfolio-layout',v)}catch{}}


// Replace the visible cover only while a mouse is over it; never preload gallery images.
app.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse')return;const a=e.target.closest('.wall-card,.grid-project');if(!a||a.contains(e.relatedTarget))return;
 const p=projects().find(p=>slug(p)===a.dataset.project),frame=a.querySelector('.wall-photo,.square-cover');
 if(!p||!frame)return;const paths=gallery(p).filter(g=>g.image&&!g.video&&!youtubeId(g.youtube_url)).map(g=>g.image);
 const cover=p.cover||p.home_cover;const normalized=v=>{try{return new URL(v,location.href).href}catch{return v}};const path=paths.find(v=>normalized(v)!==normalized(cover));if(!path)return;const im=new Image();im.className='random-hover';im.alt='';im.onload=()=>{if(a.matches(':hover')&&a.isConnected&&!frame.querySelector('.random-hover')){if(frame.matches('.wall:not(.home-grid) .wall-photo')&&frame.offsetWidth>frame.offsetHeight&&im.naturalHeight>im.naturalWidth){const W=frame.offsetWidth,H=W*im.naturalHeight/im.naturalWidth;frame.style.height=H+'px';frame.classList.add('swap');const r=frame.getBoundingClientRect(),over=r.top+H-(innerHeight-12);if(over>0)frame.style.transform=`translateY(${-Math.min(over,Math.max(0,r.top-12))}px)`}frame.append(im)}};im.src=path;
});
app.addEventListener('pointerout',e=>{const a=e.target.closest('.wall-card,.grid-project');if(a&&!a.contains(e.relatedTarget)){a.querySelector('.random-hover')?.remove();a.querySelectorAll('.swap').forEach(f=>{f.classList.remove('swap');f.style.height='';f.style.transform=''})}});

function setupZoom(box,next){
 if(!box)return;const im=box.querySelector('img');if(!im)return;
 let z=1,x=0,y=0,points=new Map(),moved=false,pinch=0,last=null,clickTime=0,clickTimer=0;
 function draw(){const mx=Math.max(0,(im.offsetWidth*z-box.clientWidth)/2),my=Math.max(0,(im.offsetHeight*z-box.clientHeight)/2);x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y));im.style.transform=`translate(${x}px,${y}px) scale(${z})`;box.classList.toggle('zoomed',z>1)}
 function zoom(value,cx,cy){const old=z;z=Math.max(1,Math.min(4,value));const r=box.getBoundingClientRect(),dx=cx-r.left-r.width/2,dy=cy-r.top-r.height/2;x=dx-(dx-x)*z/old;y=dy-(dy-y)*z/old;if(z===1)x=y=0;draw()}
 box.addEventListener('wheel',e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*.002),e.clientX,e.clientY)},{passive:false});
 box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size===1){last={x:e.clientX,y:e.clientY};moved=false;pinch=0}else if(points.size===2){const [a,b]=points.values();pinch=Math.hypot(a.x-b.x,a.y-b.y);moved=true}});
 box.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;const prev=points.get(e.pointerId),cur={x:e.clientX,y:e.clientY};points.set(e.pointerId,cur);if(points.size===2){const [a,b]=points.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoom(z*d/pinch,(a.x+b.x)/2,(a.y+b.y)/2);pinch=d;return}if(last&&Math.hypot(cur.x-last.x,cur.y-last.y)>6)moved=true;if(z>1&&moved){x+=cur.x-prev.x;y+=cur.y-prev.y;draw()}});
 box.addEventListener('pointerup',e=>{if(!points.has(e.pointerId))return;points.delete(e.pointerId);if(points.size)return;if(moved){if(z===1&&last&&Math.abs(e.clientX-last.x)>45&&Math.abs(e.clientY-last.y)<Math.abs(e.clientX-last.x)) {const step=e.clientX<last.x?1:-1;panel.querySelector('[data-step="'+step+'"]')?.click()}return}const now=Date.now();if(now-clickTime<260){clearTimeout(clickTimer);z=1;x=y=0;draw();clickTime=0;return}clickTime=now;const cx=e.clientX,cy=e.clientY;clickTimer=setTimeout(()=>{if(!box.isConnected)return;if(z===1){if(innerWidth<=700)next()}else{z=1;x=y=0;draw()}},270)});
 box.addEventListener('pointercancel',()=>{points.clear();moved=true});
 box.tabIndex=0;box.setAttribute('aria-label','Photo: click the left or right half to change photo, wheel to zoom');box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next()}else if(e.key==='+'||e.key==='-'||e.key==='0'){const r=box.getBoundingClientRect();zoom(e.key==='0'?1:z*(e.key==='+'?1.2:1/1.2),r.left+r.width/2,r.top+r.height/2)}});
}

// phones: swiping sideways inside a project no longer jumps to another project (Dagi found it confusing)

// v30: on the home page, hovering an image marks its title in the list (blue), with no caption under the image.
app.addEventListener('pointerover',e=>{const a=e.target.closest('.home-images .wall-card');if(!a||a.contains(e.relatedTarget))return;app.querySelectorAll('.bio-works a[data-project]').forEach(l=>l.classList.toggle('is-linked',l.dataset.project===a.dataset.project))});
app.addEventListener('pointerout',e=>{const a=e.target.closest('.home-images .wall-card');if(a&&!a.contains(e.relatedTarget))app.querySelectorAll('.bio-works a.is-linked').forEach(l=>l.classList.remove('is-linked'))});
app.addEventListener('pointerover',e=>{const l=e.target.closest('.bio-works a[data-project]');if(!l||l.contains(e.relatedTarget))return;app.querySelectorAll('.home-images .wall-card').forEach(c=>c.classList.toggle('is-linked',c.dataset.project===l.dataset.project))});
app.addEventListener('pointerout',e=>{const l=e.target.closest('.bio-works a[data-project]');if(l&&!l.contains(e.relatedTarget))app.querySelectorAll('.home-images .wall-card.is-linked').forEach(c=>c.classList.remove('is-linked'))});
// v30: mark the current page in the menu
function markNav(){const h=location.hash.slice(1).split('/')[0]||'home';document.querySelectorAll('header nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash.slice(1)===h))}
addEventListener('hashchange',markNav);markNav();

{const c=document.createElement('img');c.src='images/sitio/clip.svg';c.alt='';c.className='floating-clip';window.pinClip=()=>{c.classList.toggle('clip-off',innerWidth<=700&&!/^#?(home)?$/.test(location.hash));if(c.classList.contains('pinned')){c.classList.remove('pinned');c.src='images/sitio/clip.svg'}return;const an=document.querySelector('.wall .home-announcement:not([hidden])');if(an&&innerWidth>700&&(location.hash||'#home')==='#home'){if(!an.dataset.grip&&an.offsetWidth>40){const R=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;const gx=Math.round(24+R()*Math.max(10,an.offsetWidth*.7-24)),side=gx>an.offsetWidth/2?-1:1;an.dataset.grip=gx;an.dataset.tilt=(side*(2.5+R()*4.5)).toFixed(1);an.dataset.ct=(R()*16-8).toFixed(1);an.style.transformOrigin=gx+'px 0';an.style.transform='rotate('+an.dataset.tilt+'deg)'}const gx=+an.dataset.grip||36,op=an.offsetParent,pr=op?op.getBoundingClientRect():{left:0,top:0},ax=pr.left+an.offsetLeft+gx,ay=pr.top+an.offsetTop;c.style.setProperty('--ct',an.dataset.ct+'deg');c.classList.add('pinned');c.src='images/sitio/clip-held.svg';c.style.setProperty('--pl',(ax-14)+'px');c.style.setProperty('--pt',(ay-21)+'px')}else{c.classList.remove('pinned');c.src='images/sitio/clip.svg'}};addEventListener('scroll',()=>c.classList.contains('pinned')&&pinClip(),{passive:true});addEventListener('resize',()=>setTimeout(pinClip,120));c.setAttribute('aria-hidden','true');document.body.append(c); // one place per visit: it does not jump between pages or on reload
 let spot;try{spot=JSON.parse(sessionStorage.getItem('clip-spot'))}catch{}if(!Array.isArray(spot)||spot.length!==3||!spot.every(Number.isFinite)){spot=[55+Math.random()*35,18+Math.random()*55,Math.random()*70-35];try{sessionStorage.setItem('clip-spot',JSON.stringify(spot))}catch{}}
 c.style.left=spot[0]+'vw';c.style.top=spot[1]+'vh';c.style.setProperty('--r',spot[2]+'deg');
 // it lives in a top layer, raised again whenever a project or photo opens, so it is always over the images
 const layer=document.createElement('div');layer.className='clip-layer';layer.setAttribute('aria-hidden','true');layer.append(...document.querySelectorAll('.floating-clip'));document.body.append(layer);
 // pinching the page in or out leaves it the same size and in the same place
 const vv=window.visualViewport;if(vv){const hold=()=>{layer.style.transform=vv.scale>1.001?`translate(${vv.offsetLeft}px,${vv.offsetTop}px) scale(${1/vv.scale})`:''};vv.addEventListener('resize',hold);vv.addEventListener('scroll',hold);hold()}
 if(layer.showPopover){layer.popover='manual';const raise=()=>{if(layer.matches(':popover-open'))layer.hidePopover();layer.showPopover()};raise();new MutationObserver(l=>{if(l.some(m=>m.target.matches('dialog[open]')))raise()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})}
 addEventListener('hashchange',()=>setTimeout(()=>window.pinClip&&pinClip(),50))}

function placeArrows(){const d=document.getElementById('project-dialog');if(!d)return;const pv=d.querySelector('.stage-prev'),nx=d.querySelector('.stage-next');if(!pv||!nx)return;pv.style.left=pv.style.right=nx.style.left=nx.style.right='';if(innerWidth<=700)return;const im=d.querySelector('.stage-photo img'),w=pv.offsetParent;if(!im||!w||!im.naturalWidth)return;const b=im.getBoundingClientRect(),W=w.getBoundingClientRect(),k=Math.min(b.width/im.naturalWidth,b.height/im.naturalHeight),iw=im.naturalWidth*k,ih=im.naturalHeight*k,l=b.left+(b.width-iw)/2,bt=b.top+(b.height+ih)/2,st=d.querySelector('.project-strip');let g=st&&st.offsetParent?st.getBoundingClientRect().top-bt:24;if(!(g>4&&g<80))g=24;pv.style.left=(l-g-pv.offsetWidth-W.left)+'px';pv.style.right='auto';nx.style.left=(l+iw+g-W.left)+'px';nx.style.right='auto'}
function fitToSecond(){}
document.addEventListener('load',e=>{if(e.target.closest&&e.target.closest('#project-dialog .stage-photo'))requestAnimationFrame(()=>{fitToSecond();requestAnimationFrame(placeArrows)});else if(e.target.closest&&e.target.closest('#project-dialog .media-thumb'))requestAnimationFrame(()=>{fitToSecond();requestAnimationFrame(placeArrows)})},true);addEventListener('resize',()=>requestAnimationFrame(fitToSecond));addEventListener('resize',()=>requestAnimationFrame(()=>requestAnimationFrame(placeArrows)));
{const d=document.getElementById('project-dialog');if(d)d.addEventListener('click',e=>{if(!d.open||e.target===d||!e.isTrusted)return;if(innerWidth>700&&!d.classList.contains('is-announcement')&&d.querySelector('.project-stage')){const inf=d.querySelector('.project-info');if(inf&&e.clientX<inf.getBoundingClientRect().left-6&&!e.target.closest('a,button'))closeProject();return}if(innerWidth<=700&&(e.target.closest('.dialog-head')||d.querySelector('.stage-photo img,.stage-photo iframe,.stage-photo video,.media-thumb')))return;if(String(getSelection())!=='')return;const x=e.clientX,y=e.clientY;for(const t of document.elementsFromPoint(x,y)){if(!d.contains(t))break;if(t.closest('a,button,input,textarea,select,label,video,iframe,p,h1,h2,h3,h4,h5,li,dt,dd,figcaption,small,strong,em,.media-thumb'))return;if([...t.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return}const im=d.querySelector('.stage-photo img');if(im&&im.naturalWidth){const b=im.getBoundingClientRect(),k=Math.min(b.width/im.naturalWidth,b.height/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k,l=innerWidth>700?b.right-w:b.left+(b.width-w)/2,t=innerWidth>700?b.top:b.top+(b.height-h)/2;if(x>=l&&x<=l+w&&y>=t&&y<=t+h)return}closeProject()})}

window.brandNews=route=>{const h=document.querySelector('header');if(!h||typeof data==='undefined'||!data)return;let el=h.querySelector('.brand-news');const n=data.announcement;if(!n||!n.published||!n.title||route==='home'||route===''){if(el)el.hidden=true;return}if(!el){el=document.createElement('a');el.className='brand-news';el.href='#announcement';h.querySelector('.brand').after(el)}el.textContent=[n.title,n.date].filter(Boolean).join(' · ');el.hidden=false};

{const d=document.getElementById('project-dialog'),bar=d&&d.querySelector('.dialog-bar'),hd=document.querySelector('body>header');if(bar&&hd&&!bar.querySelector('.dialog-head')){const k=document.createElement('header');k.className='dialog-head';k.innerHTML=hd.innerHTML;k.querySelectorAll('.brand-news').forEach(e=>e.remove());bar.prepend(k);k.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();closeProject();setTimeout(()=>{location.hash=a.getAttribute('href')},30)}});const fit=()=>{const r=hd.getBoundingClientRect();let L=r.left,W=r.width;const sp=d.open&&innerWidth<=700&&d.querySelector('.project-split');if(sp){const q=sp.getBoundingClientRect(),c=getComputedStyle(sp),l=q.left+parseFloat(c.paddingLeft);if(q.width>0&&l>0&&l<innerWidth/3){L=l;W=d.clientWidth-2*l}}d.style.setProperty('--hl',L+'px');d.style.setProperty('--hw',W+'px');d.style.setProperty('--hr',Math.max(0,innerWidth-L-W-4)+'px');const tt=d.open&&innerWidth<=700&&[...d.querySelectorAll('h1,h2')].find(e=>e.getBoundingClientRect().width>0),xb=document.getElementById('close-project');const noMedia=!d.querySelector('.stage-photo img,.stage-photo iframe,.stage-photo video,.media-thumb');if(noMedia&&xb){d.style.setProperty('--xt',(hd.offsetTop+hd.offsetHeight+6)+'px')}else if(tt&&xb){const q=tt.getBoundingClientRect();d.style.setProperty('--xt',Math.round(q.top+q.height/2-xb.offsetHeight/2)+'px')}d.style.setProperty('--ht',(hd.offsetTop)+'px');d.style.setProperty('--hh',(hd.offsetTop+hd.offsetHeight)+'px')};d.addEventListener('toggle',fit);new MutationObserver(()=>{fit();requestAnimationFrame(fit);setTimeout(fit,300)}).observe(d,{attributes:true,attributeFilter:['open']});fit();addEventListener('resize',fit)}}

{const d=document.getElementById('project-dialog');const f=()=>d&&d.classList.toggle('is-announcement',location.hash==='#announcement');addEventListener('hashchange',f);f()}
/* desktop project: text overlaps the photo a little */
(function(){const d=document.getElementById('project-dialog');if(!d)return;
function ov(){if(innerWidth<=700||d.classList.contains('is-announcement'))return;const info=d.querySelector('.project-info'),im=d.querySelector('.stage-photo img');if(!info||!im||!im.naturalWidth)return;
if(d.dataset.ovKey===String(innerWidth))return;const sw=d.querySelector('.stage-wrap').getBoundingClientRect(),W=Math.min(sw.width,(innerHeight-79)*4/3),L=sw.right-W;
info.style.transform='';const ir=info.getBoundingClientRect();const want=L+.08*W;let dx=want-ir.right;dx=Math.max(dx,120-ir.left);info.style.transform=`translateX(${dx}px)`;d.style.setProperty('--xl',(ir.left+dx-8)+'px');document.documentElement.style.setProperty('--xl',(ir.left+dx-8)+'px');d.dataset.ovKey=String(innerWidth)}
d.addEventListener('load',e=>{if(e.target.matches('.stage-photo img'))setTimeout(ov,30)},true);addEventListener('resize',()=>{delete d.dataset.ovKey;setTimeout(ov,60)});addEventListener('hashchange',()=>{delete d.dataset.ovKey;setTimeout(ov,400)});setInterval(()=>{if(d.open)ov()},500)})();
/* more works alineado con el texto y a la altura de la galeria */
(function(){const d=document.getElementById('project-dialog');if(!d)return;
function al(){const mw=d.querySelector('.more-works'),g=mw&&mw.querySelector('.related-grid'),info=d.querySelector('.project-info'),st=d.querySelector('.project-strip .media-thumb');if(!g||!info)return;if(innerWidth<=700||d.classList.contains('is-announcement')){mw.style.transform='';mw.classList.remove('mw-fixed');return}
mw.style.transform='';mw.classList.add('mw-fixed');const mr=mw.getBoundingClientRect(),gr=g.getBoundingClientRect(),ir=info.getBoundingClientRect();const L=ir.left-(gr.left-mr.left),T=(st?st.getBoundingClientRect().top:innerHeight-72)-(gr.top-mr.top);if(Math.abs(mr.left-L)>.5||Math.abs(mr.top-T)>.5){mw.style.left=L+'px';mw.style.top=T+'px'}}
setInterval(()=>{if(d.open)al()},300);addEventListener('resize',()=>setTimeout(al,80))})();
/* quiet gallery: click a project photo to open it; click right/left half of the photo for next/previous */
(function(){const d=document.getElementById('project-dialog'),L=document.getElementById('lightbox'),li=document.getElementById('light-image');if(!d||!L||!li)return;
const count=document.createElement('span');count.id='light-count';L.append(count);
function upd(){count.textContent=lightPhotos.length>1?(lightIndex+1)+' / '+lightPhotos.length:''}
li.addEventListener('load',upd);
function zone(e){if(innerWidth<=700||d.classList.contains('is-announcement'))return null;const sw=d.querySelector('.stage-wrap');if(!sw||!e.target.closest||e.target.closest('.youtube,iframe,video,button,a,.more-works,.project-strip'))return null;const A=sw.getBoundingClientRect(),H=Math.min(A.height,innerHeight-79);if(e.clientY>A.top+H||e.clientX<A.left)return null;const inText=e.target.closest('.project-info');if(!inText&&!e.target.closest('.stage-wrap'))return null;if(inText&&e.type==='click'&&String(getSelection())!=='')return null;const im=d.querySelector('.stage-photo img');if(im&&im.naturalWidth){const b=im.getBoundingClientRect(),k=Math.min(b.width/im.naturalWidth,b.height/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k,l=b.right-w,t=b.top,m=Math.min(w,h)*.12;if(Math.abs(e.clientX-(l+w/2))<m&&Math.abs(e.clientY-(t+h/2))<m)return 'big'}return e.clientX<A.left+A.width/2?'prev':'next'}
d.addEventListener('click',e=>{const z=zone(e);if(!z)return;e.stopImmediatePropagation();if(z==='big'){if(!lightPhotos.length)return;const im=d.querySelector('.stage-photo img'),src=im.getAttribute('src');let i=lightPhotos.findIndex(g=>g.image===src||(g.image&&src&&src.endsWith(String(g.image).replace(/^\//,''))));showLight(i<0?0:i);upd();return}d.querySelector(z==='prev'?'.stage-prev':'.stage-next')?.click()},true);
d.addEventListener('mousemove',e=>{const z=zone(e);d.classList.toggle('z-prev',z==='prev');d.classList.toggle('z-next',z==='next');d.classList.toggle('z-big',z==='big')});
li.addEventListener('mousemove',e=>{const r=li.getBoundingClientRect();li.classList.toggle('go-prev',lightPhotos.length>1&&e.clientX<r.left+r.width/2);li.classList.toggle('go-next',lightPhotos.length>1&&e.clientX>=r.left+r.width/2)});
li.addEventListener('click',e=>{if(lightPhotos.length<2){L.close();return}const r=li.getBoundingClientRect();showLight(lightIndex+(e.clientX<r.left+r.width/2?-1:1));upd()});
L.addEventListener('keydown',()=>setTimeout(upd,0))})();
/* place the arrows right beside the first and last thumbnail */
(function(){const d=document.getElementById('project-dialog');if(!d)return;setInterval(()=>{if(!d.open||innerWidth<=700||d.classList.contains('is-announcement'))return;const t=d.querySelectorAll('.project-strip .media-thumb'),pv=d.querySelector('.stage-prev'),nx=d.querySelector('.stage-next');if(!t.length||!pv||!nx)return;const rs=[...t].map(x=>x.getBoundingClientRect()),sr=t[0].parentElement.getBoundingClientRect(),a={left:Math.max(sr.left,Math.min(...rs.map(r=>r.left))),bottom:rs[0].bottom},z={right:Math.min(sr.right,Math.max(...rs.map(r=>r.right)))};pv.style.setProperty('right',(innerWidth-a.left+4)+'px','important');nx.style.setProperty('right',(innerWidth-z.right-34)+'px','important');pv.style.setProperty('bottom',(innerHeight-a.bottom)+'px','important');nx.style.setProperty('bottom',(innerHeight-a.bottom)+'px','important')},250)})();

// desktop: when a project has many photos, the row of small photos slides (mouse wheel or trackpad over it, or the arrows)
document.addEventListener('wheel',e=>{const st=e.target.closest&&e.target.closest('#project-dialog .project-strip');if(!st||innerWidth<=700||st.scrollWidth<=st.clientWidth+1)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;e.preventDefault();e.stopPropagation();st.scrollBy({left:(e.deltaMode===1?d*16:d)*3,behavior:'auto'})},{passive:false,capture:true});

// desktop home: very wide pictures are shown at most 4:3 (cropped at the sides); inside projects and on phones nothing is cropped
document.addEventListener('load',e=>{const im=e.target;if(im.tagName!=='IMG'||!im.closest('#app .home-images'))return;im.classList.toggle('wide',im.naturalWidth/im.naturalHeight>4/3+.01)},true);
// phones, works: mark the project in the middle of the screen (blue title), like the hover on a computer
(function(){if(matchMedia('(hover:hover)').matches)return;let raf=0;const mark=()=>{raf=0;const g=[...document.querySelectorAll('#app .grid-project')];if(!g.length)return;const mid=innerHeight/2;let best=null,bd=1e9;for(const a of g){const r=a.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;const d=Math.abs((r.top+r.bottom)/2-mid);if(d<bd){bd=d;best=a}}g.forEach(a=>a.classList.toggle('is-current',a===best))};const q=()=>{if(!raf)raf=requestAnimationFrame(mark)};addEventListener('scroll',q,{passive:true,capture:true});addEventListener('hashchange',()=>setTimeout(mark,300));new MutationObserver(q).observe(document.getElementById('app')||document.body,{childList:true});q()})();

// the small photo of the picture you are looking at always stays in view: the row slides to it when it is outside
function showThumb(strip,thumb){const s=strip.getBoundingClientRect(),t=thumb.getBoundingClientRect();if(!s.width)return;const pad=24;if(t.left<s.left+pad||t.right>s.right-pad){const x=strip.scrollLeft+(t.left-s.left)-(s.width-t.width)/2;if(strip.scrollWidth>strip.clientWidth+1)strip.scrollTo({left:Math.max(0,x),behavior:'smooth'});else if(strip.closest('#project-dialog')&&innerWidth<=700)thumb.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}}
// also keep it in view after the big gallery view, resizing, or a jump from anywhere else
setInterval(()=>{const d=document.getElementById('project-dialog');if(!d||!d.open)return;const st=d.querySelector('.project-strip'),t=st&&st.querySelector('.media-thumb[aria-pressed="true"]');if(!t||st.matches(':hover'))return;showThumb(st,t)},600);
// closing the big gallery view leaves the project on the picture you were looking at (and its small photo in view)
(function(){const lb=document.getElementById('lightbox');if(!lb)return;lb.addEventListener('close',()=>{const li=document.getElementById('light-image');const d=document.getElementById('project-dialog');if(!li||!d||!d.open)return;const name=s=>decodeURIComponent(String(s||'').split('?')[0].split('/').pop());const want=name(li.currentSrc||li.src);const b=[...d.querySelectorAll('.project-strip .media-thumb')].find(t=>{const im=t.querySelector('img');return im&&name(im.currentSrc||im.src)===want});if(b&&b.getAttribute('aria-pressed')!=='true')b.click()})})();

// Impressum + Datenschutz: text from content/legal.json (Pages: "Impressum y privacidad")
let legalData={};
function legalText(t){return String(t||'').trim().split(/\n\s*\n/).map(b=>b.startsWith('## ')?`<h2>${esc(b.slice(3).split('\n')[0])}</h2>${b.includes('\n')?`<p>${linkify(b.slice(b.indexOf('\n')+1))}</p>`:''}`:`<p>${linkify(b)}</p>`).join('')}
function linkify(t){return esc(t).replace(/\n/g,'<br>').replace(/https:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)}
function legalPage(which){const L=legalData||{};const br=v=>esc(String(v||'').trim()).replace(/\n/g,'<br>');
 if(which==='impressum')return `<section class="legal-page"><h1>Impressum</h1><p>Angaben gemäß § 5 DDG</p><p>${br(L.name)}<br>${L.address?br(L.address):'<span class="legal-missing">[Straße Nr., PLZ Ort]</span>'}</p><h2>Kontakt</h2><p>${L.email?`E-Mail: <a href="mailto:${esc(L.email)}">${esc(L.email)}</a>`:''}${L.phone?`<br>Telefon: ${esc(L.phone)}`:''}</p>${L.ust_id?`<h2>Umsatzsteuer-ID</h2><p>Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG: ${esc(L.ust_id)}</p>`:''}<h2>Verantwortlich für den Inhalt</h2><p>${L.responsible?br(L.responsible):br(L.name)+(L.address?'<br>'+br(L.address):'')}</p></section>`;
 return `<section class="legal-page"><h1>Datenschutzerklärung</h1>${legalText(L.datenschutz)}</section>`}
(function legalLinks(){const f=document.createElement('nav');f.className='legal-links';f.setAttribute('aria-label','Rechtliches');f.innerHTML='<a href="#impressum">impressum</a> <a href="#datenschutz">datenschutz</a>';document.body.append(f)})();

// ¿?: a tiny silverfish (clip scale) wanders over the drawings and eats winding white trails into them.
// Only a drawing on top of the page: the photo files are never touched. New trails on every visit.
function silverfish(box,world,pins){
 const NS='http://www.w3.org/2000/svg',small=innerWidth<700,L=small?8:10;
 const trail=document.createElementNS(NS,'svg');trail.setAttribute('class','plane-eaten');trail.setAttribute('aria-hidden','true');
 const bug=document.createElementNS(NS,'svg');bug.setAttribute('class','plane-bug');bug.setAttribute('aria-hidden','true');bug.innerHTML='<path class="bug-legs"/><path class="bug-body"/>';const bodyP=bug.lastChild,legsP=bug.firstChild;
 world.append(trail,bug);
 const area=p=>{const f=p.querySelector('.pin-photo img,figure img')||p.querySelector('figure')||p;let x=p.offsetLeft,y=p.offsetTop,e=f;while(e&&e!==p){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return {x,y,w:f.offsetWidth||p.offsetWidth,h:f.offsetHeight||p.offsetHeight}};
 const pictured=()=>pins.filter(p=>p.querySelector('figure img'));
 let hist=[],pin=null,r=null,x=0,y=0,a=Math.random()*6.28,line=null,pts=[],total=0,stay=0,walk=true,left=1.2,loop=0,loopDir=1,phase=Math.random()*9,t0=0,last=0,trip=null;
 let bites='',nb=0;const newLine=()=>{line=document.createElementNS(NS,'path');trail.append(line);bites='';nb=0;pts=[]};
 const bite=(bx,by,br)=>{bites+=`M${(bx-br).toFixed(2)} ${by.toFixed(2)}a${br.toFixed(2)} ${br.toFixed(2)} 0 1 0 ${(2*br).toFixed(2)} 0a${br.toFixed(2)} ${br.toFixed(2)} 0 1 0 ${(-2*br).toFixed(2)} 0`;nb++};
 const put=()=>{pts.push(x.toFixed(1)+','+y.toFixed(1));/* nibbled: bites of different sizes, a bit off the path, now and then a bigger one */const W=small?.85:1,n=1+(Math.random()<.5);for(let i=0;i<n;i++){const s=Math.random();bite(x+(Math.random()-.5)*1.6*W,y+(Math.random()-.5)*1.6*W,(s<.06?1.9+Math.random()*.9:.55+Math.random()*1.05)*W)}line.setAttribute('d',bites);if(nb>260){const k=pts[pts.length-1];newLine();pts.push(k)}};
 const choose=first=>{const ps=pictured();if(!ps.length)return false;const next=first?ps[0]:ps.filter(p=>p!==pin).sort((p,q)=>{const d=o=>{const b=area(o);return Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y)};return d(p)-d(q)})[Math.floor(Math.random()*Math.min(3,ps.length-1))]||ps[0];pin=next;r=area(pin);stay=25+Math.random()*35;return true};
 const start=()=>{if(!choose(true))return false;/* always starts on the lowest drawing of the wall, at a random spot near its bottom, walking up */const ps=pictured();pin=ps.slice().sort((p,q)=>(q.offsetTop+q.offsetHeight)-(p.offsetTop+p.offsetHeight))[0];{const im=[...pin.querySelectorAll('figure img')].pop();let ox=pin.offsetLeft,oy=pin.offsetTop,e=im;while(e&&e!==pin){ox+=e.offsetLeft;oy+=e.offsetTop;e=e.offsetParent}r={x:ox,y:oy,w:im.offsetWidth,h:im.offsetHeight}}x=r.x+r.w*(.12+Math.random()*.76);y=r.y+r.h*(.8+Math.random()*.12);a=-Math.PI/2+(Math.random()-.5)*1.2;newLine();put();return true};
 const step=t=>{if(!box.isConnected)return;requestAnimationFrame(step);if(!box.classList.contains('ready'))return;if(!pin){if(!start())return;last=t}
  const dt=Math.min(.05,(t-last)/1000);last=t;t0+=dt;left-=dt;stay-=dt;
  if(left<=0){walk=!walk;left=walk?.8+Math.random()*2.6:.25+Math.random()*1.3;if(walk&&Math.random()<.5){loop=.8+Math.random()*1.6;loopDir=Math.random()<.5?-1:1}}
  if(stay<=0&&!trip){r=area(pin);choose(false);trip=true}
  if(!walk)return;
  r=area(pin);const sp=(small?14:17)*(loop>0?.8:1);
  if(trip){const tx=r.x+r.w/2,ty=r.y+r.h/2,want=Math.atan2(ty-y,tx-x);let d=want-a;d=Math.atan2(Math.sin(d),Math.cos(d));a+=d*Math.min(1,dt*3)+Math.sin(t0*9)*dt*1.5;if(x>r.x+8&&x<r.x+r.w-8&&y>r.y+8&&y<r.y+r.h-8)trip=null}
  else{loop-=dt;a+=loop>0?loopDir*3.2*dt:(Math.sin(t0*1.7+phase)*2+Math.sin(t0*4.1)*1.6+(Math.random()-.5)*5)*dt;
   const m=7,out=x<r.x+m||x>r.x+r.w-m||y<r.y+m||y>r.y+r.h-m;if(out){const want=Math.atan2(r.y+r.h/2-y,r.x+r.w/2-x);let d=want-a;d=Math.atan2(Math.sin(d),Math.cos(d));a+=d*Math.min(1,dt*5);loop=0}}
  const nx=x+Math.cos(a)*sp*dt,ny=y+Math.sin(a)*sp*dt,onPhoto=!trip||(nx>r.x&&nx<r.x+r.w&&ny>r.y&&ny<r.y+r.h);
  x=nx;y=ny;total+=sp*dt;
  if(onPhoto){if(Math.hypot(x-+pts[pts.length-1].split(',')[0],y-+pts[pts.length-1].split(',')[1])>.9)put()}else if(pts.length>1){newLine();put()}else{pts=[];put()}
  drawBug(t)};
 /* a soft, bending body: it follows its own path like a little snake and wiggles while it walks */
 const HW=[.5,.92,1.05,1,.9,.76,.6,.45,.3],N=HW.length-1;
 const drawBug=t=>{const lh=hist[hist.length-1];if(!lh||Math.hypot(x-lh[0],y-lh[1])>.12)hist.push([x,y]);
  const sp=[[x,y]];let need=L/N,k=hist.length-1,px=x,py=y,acc=0;
  while(sp.length<=N){if(k<=0){sp.push([px-Math.cos(a)*need,py-Math.sin(a)*need]);px=sp[sp.length-1][0];py=sp[sp.length-1][1];continue}const q=hist[k-1],d=Math.hypot(q[0]-px,q[1]-py);if(acc+d>=need){const f=(need-acc)/d;px+= (q[0]-px)*f;py+=(q[1]-py)*f;sp.push([px,py]);acc=0}else{acc+=d;px=q[0];py=q[1];k--}}
  if(k>2)hist.splice(0,k-2);
  const wig=walk?Math.sin(t/1000*16):0,L2=[],R2=[];
  for(let i=0;i<=N;i++){const p=sp[i],q=sp[Math.min(N,i+1)],o=sp[Math.max(0,i-1)],dx=(o[0]-q[0])||Math.cos(a),dy=(o[1]-q[1])||Math.sin(a),dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl,w=HW[i]*L/10,sway=wig*Math.sin(i*.8)*.045*L*(i/N);
   L2.push([p[0]+nx*(w+sway),p[1]+ny*(w+sway)]);R2.push([p[0]-nx*(w-sway),p[1]-ny*(w-sway)])}
  const f=v=>v.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' L');
  bodyP.setAttribute('d','M'+f(L2)+' L'+f(R2.reverse())+'Z');
  const ang=(p,q)=>Math.atan2(p[1]-q[1],p[0]-q[0]),ha=ang(sp[0],sp[1]),ta=ang(sp[N],sp[N-1]),ln=(px,py,an,len,bend)=>`M${px.toFixed(2)} ${py.toFixed(2)}Q${(px+Math.cos(an)*len*.55).toFixed(2)} ${(py+Math.sin(an)*len*.55).toFixed(2)} ${(px+Math.cos(an+bend)*len).toFixed(2)} ${(py+Math.sin(an+bend)*len).toFixed(2)}`;
  const tw=Math.sin(t/1000*7)*.25;
  legsP.setAttribute('d',ln(x,y,ha+.42,L*.42,.35+tw)+ln(x,y,ha-.42,L*.42,-.35-tw)+ln(sp[N][0],sp[N][1],ta+.55,L*.34,.2)+ln(sp[N][0],sp[N][1],ta,L*.38,tw*.5)+ln(sp[N][0],sp[N][1],ta-.55,L*.34,-.2))};
 requestAnimationFrame(step)}
