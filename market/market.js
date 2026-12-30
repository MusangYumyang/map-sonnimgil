/* 손님길 상권지도: 기준 자리 + 반경 + 업종으로 찾고, 지도, 목록, 큰 숫자가 같은 결과를 씁니다 */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nz=s=>s.toLowerCase().replace(/[\s()·.,&'"-]/g,'');
const CITY={jeonju:'전주시',gunsan:'군산시',iksan:'익산시',jeongeup:'정읍시',namwon:'남원시',gimje:'김제시',wanju:'완주군',jinan:'진안군',muju:'무주군',jangsu:'장수군',imsil:'임실군',sunchang:'순창군',gochang:'고창군',buan:'부안군'};
const BIG=['음식','소매','수리·개인','교육','예술·스포츠','숙박','보건의료','과학·기술','시설관리·임대','부동산'];
const COL=['#B8321A','#1F6660','#C98500','#3B5BA5','#8A3F8F','#5B7F1E','#D0567A','#5F6472','#8B6A3E','#3A3A3A'];
let id='jeonju',D=null,R=500,at=null,me=null,cat='',res=[],shown=0;
/* 쿠폰 고르기: 손님길에서 후기를 쓰고 넘어왔을 때만 켜진다. 병원과 약국처럼 쿠폰을 주기 어려운 업종은 뺀다 */
const TOK=(new URLSearchParams(location.search).get('coupon')||'').replace(/[^a-z0-9]/g,'').slice(0,16),CP=TOK.length>7;
const canC=k=>k[1]<6&&!/안마|마사지|약국|의약|의료|유흥|무도|담배|주류|복권|전당/.test(k[0]);
/* 업종 이름만으로 안 걸리는 곳은 가게 이름으로 한 번 더 거른다 */
const canS=s=>canC(D.k[s[1]])&&!/단란|유흥|룸싸롱|룸살롱|안마|전자담배/.test(s[0]);
let tk=null;try{const o=JSON.parse(localStorage.getItem('sonnimgil-mcoupon'));if(o&&o.tok===TOK)tk=o}catch(e){}
const map=L.map('map',{scrollWheelZoom:false,preferCanvas:true,zoomControl:true});
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
let okT=0,badT=0;tiles.on('tileload',()=>{okT++;$('#tileerr').hidden=true});tiles.on('tileerror',()=>{if(++badT>3&&!okT)$('#tileerr').hidden=false});
const canvas=L.canvas({padding:.3,tolerance:8}),dots=L.layerGroup().addTo(map);let ring,pin;
const load=c=>SG[c]?Promise.resolve(SG[c]):new Promise((y,n)=>{const s=document.createElement('script');s.src='market/data/'+c+'.js';s.onload=()=>y(SG[c]);s.onerror=n;document.head.append(s)});
const dist=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371000};
const addr=s=>CITY[id]+' '+s[2];
const links=s=>`<a target="_blank" rel="noopener" href="https://map.kakao.com/link/search/${encodeURIComponent(s[0]+' '+addr(s))}">카카오맵</a><a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${encodeURIComponent(s[0]+' '+addr(s))}">네이버 지도</a>`;
const pop=g=>g.map(s=>`<div class="pp"><b>${esc(s[0])}</b>${esc(D.k[s[1]][0])}<br>${esc(s[2])}<br>${CP?`<button type="button" class="get" data-s="${D.d.indexOf(s)}">이 가게 쿠폰 받기</button><br>`:''}${links(s)}</div>`).join('');
function find(){
 const[la,lo]=at,dy=R/111000*1e5+5,dx=dy/Math.cos(la*Math.PI/180),A=la*1e5,B=lo*1e5,all=[];
 for(const s of D.d){if(CP&&!canS(s)||s===me||Math.abs(s[3]-A)>dy||Math.abs(s[4]-B)>dx)continue;const m=dist(la,lo,s[3]/1e5,s[4]/1e5);if(m<=R)all.push([m,s])}
 all.sort((a,b)=>a[0]-b[0]);
 res=cat===''?all:all.filter(([,s])=>cat[0]==='b'?D.k[s[1]][1]===+cat.slice(1):s[1]===+cat.slice(1));draw(all)}
function draw(all){
 dots.clearLayers();ring&&ring.remove();pin&&pin.remove();
 ring=L.circle(at,{radius:R,color:'#14213D',weight:3,fillColor:'#F2B84B',fillOpacity:.1,interactive:false,renderer:canvas}).addTo(map);
 const by=new Map();for(const[,s]of res){const k=s[3]+','+s[4];by.has(k)?by.get(k).push(s):by.set(k,[s])}
 for(const g of by.values())L.circleMarker([g[0][3]/1e5,g[0][4]/1e5],{renderer:canvas,radius:Math.min(13,4.5+Math.sqrt(g.length)*1.3),color:'#fffaf0',weight:1.5,fillColor:COL[D.k[g[0][1]][1]],fillOpacity:.92}).bindPopup(()=>pop(g),{maxWidth:290}).addTo(dots);
 pin=L.marker(at,{icon:L.divIcon({className:'',iconSize:[36,46],iconAnchor:[18,45],html:'<svg width="36" height="46" viewBox="0 0 36 46"><path d="M18 45C10 32 2 27 2 17a16 16 0 0 1 32 0c0 10-8 15-16 28Z" fill="#F2B84B" stroke="#14213D" stroke-width="3"/><circle cx="18" cy="17" r="6" fill="#14213D"/></svg>'}),keyboard:false,interactive:false}).addTo(map);
 $('#where').textContent=(me?me[0]:where)+' 둘레 '+(R<1000?R+'m':'1km')+(cat===''?'':', '+$('#cat').selectedOptions[0].dataset.n);
 $('#n').textContent=res.length.toLocaleString();
 const sm=$('#same');sm.hidden=!me;if(me){const n=all.filter(x=>x[1][1]===me[1]).length;sm.textContent=n?`같은 업종(${D.k[me[1]][0]})은 우리 가게 말고 ${n.toLocaleString()}곳입니다.`:`같은 업종(${D.k[me[1]][0]})은 우리 가게뿐입니다.`}
 const c={};for(const[,s]of res){const k=cat===''?BIG[D.k[s[1]][1]]:D.k[s[1]][0];(c[k]=c[k]||[0,COL[D.k[s[1]][1]]])[0]++}
 let b=Object.entries(c).sort((x,y)=>y[1][0]-x[1][0]);if(b.length>10){const r=b.slice(9);b=b.slice(0,9);b.push([`그 밖 ${r.length}개 업종`,[r.reduce((t,x)=>t+x[1][0],0),r[0][1][1]]])}
 const mx=Math.max(1,...b.map(x=>x[1][0]));
 $('#bars').innerHTML=b.map(([k,[n,h]])=>`<div class="bar"><span>${esc(k)}</span><i style="width:${n/mx*100}%;background:${h}"></i><span>${n.toLocaleString()}</span></div>`).join('')||'<p>이 거리 안에는 없습니다. 거리를 넓히거나 업종을 바꿔 보세요.</p>';
 shown=0;$('#ls').innerHTML='';more()}
function more(){const p=res.slice(shown,shown+(CP?10:30));$('#ls').insertAdjacentHTML('beforeend',p.map(([m,s],i)=>`<li><button data-i="${shown+i}"><b>${esc(s[0])}</b><span>${Math.round(m)}m</span><span>${esc(D.k[s[1]][0])}, ${esc(s[2])}</span></button></li>`).join(''));shown+=p.length;$('#more').hidden=shown>=res.length;$('#more').textContent=`더 보기 (${(res.length-shown).toLocaleString()}곳 남음)`}
let where='';
function move(p,name,shop,keep){at=p;where=name;me=shop||null;find();if(!keep)fit()}
const fit=()=>map.fitBounds(L.latLng(at).toBounds(R*2.1),{animate:false});
function cats(){const n={},b={};for(const s of D.d){if(CP&&!canS(s))continue;n[s[1]]=(n[s[1]]||0)+1;const g=D.k[s[1]][1];b[g]=(b[g]||0)+1}
 $('#cat').innerHTML='<option value="">전체 업종</option>'+BIG.map((t,g)=>b[g]?`<optgroup label="${t}"><option value="b${g}" data-n="${t}">${t} 전체</option>${D.k.map((k,i)=>[k,i]).filter(([k,i])=>k[1]===g&&n[i]).sort((x,y)=>n[y[1]]-n[x[1]]).map(([k,i])=>`<option value="k${i}" data-n="${esc(k[0])}">${esc(k[0])}</option>`).join('')}</optgroup>`:'').join('');cat=''}
async function city(c,then){const run=city.t=(city.t||0)+1;$('#city').value=c;$('#where').textContent='가게 자료를 불러오고 있습니다…';let d;try{d=await load(c)}catch(e){if(run===city.t)$('#where').textContent='가게 자료를 불러오지 못했습니다. 화면을 새로 고쳐 주세요.';return}
 if(run!==city.t)return;id=c;D=d;cats();$('#q').value='';$('#hits').hidden=true;
 $('#dong').innerHTML='<option value="">동네 고르기</option>'+D.g.map((g,i)=>`<option value="${i}">${esc(g[0])}</option>`).join('');
 if(!(then&&then()))move([D.c[0]/1e5,D.c[1]/1e5],CITY[c]+'에서 가게가 가장 많은 곳')}
$('#city').innerHTML=Object.entries(CITY).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('#city').onchange=e=>city(e.target.value);
$('#dong').onchange=e=>{const g=D.g[e.target.value];g?move([g[1]/1e5,g[2]/1e5],g[0]+' 중심'):move([D.c[0]/1e5,D.c[1]/1e5],CITY[id]+'에서 가게가 가장 많은 곳')};
$('#cat').onchange=e=>{cat=e.target.value;at&&find()};
$('#rad').innerHTML=[300,500,1000].map(r=>`<button type="button" data-r="${r}" aria-pressed="${r===R}">${r<1000?r+'m':'1km'}</button>`).join('');
$('#rad').onclick=e=>{const b=e.target.closest('button');if(!b||!at)return;R=+b.dataset.r;for(const x of $('#rad').children)x.setAttribute('aria-pressed',x===b);find();fit()};
let hit=[],tm;$('#q').oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{const q=nz($('#q').value),h=$('#hits');if(!D||q.length<2){h.hidden=true;return}
 hit=[];for(const s of D.d){const v=nz(s[0]),i=v.indexOf(q);if(i>=0)hit.push([v===q?0:i?2:1,v.length,s])}hit=hit.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,20).map(x=>x[2]);
 h.innerHTML=hit.map((s,i)=>`<li><button type="button" data-i="${i}"><b>${esc(s[0])}</b><span>${esc(D.k[s[1]][0])}, ${esc(s[2])}</span></button></li>`).join('')||'<li><p>찾는 가게가 없습니다. 이름의 일부만 넣거나, 지도에서 가게 자리를 눌러 주세요.</p></li>';h.hidden=false},150)};
const pick=s=>{$('#dong').value='';move([s[3]/1e5,s[4]/1e5],s[0],s)};
$('#hits').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=hit[b.dataset.i];$('#q').value=s[0];$('#hits').hidden=true;pick(s)};
map.on('click',e=>{if(D){$('#dong').value='';$('#q').value='';move([e.latlng.lat,e.latlng.lng],'지도에서 고른 자리',null,true)}});
$('#more').onclick=more;
$('#ls').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=res[b.dataset.i][1];if(CP)return ask(s);const p=[s[3]/1e5,s[4]/1e5];map.setView(p,Math.max(map.getZoom(),17),{animate:false});L.popup({maxWidth:290,offset:[0,-4]}).setLatLng(p).setContent(pop([s])).openOn(map);$('.mapbox').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
/* 쿠폰 받기 창 */
const dlg=$('#cp'),day=()=>{const d=new Date();return `오늘(${d.getMonth()+1}월 ${d.getDate()}일)까지`};
const open=h=>{dlg.innerHTML=`<button type="button" class="x" aria-label="닫기">×</button>${h}`;dlg.querySelector('.x').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const fake='<p class="fake">시연용입니다. 이 가게가 낸 쿠폰이 아니며 실제 가게에서는 쓸 수 없습니다.</p>';
function ask(s){if(tk)return ticket(true);open(`<h2>${esc(s[0])}</h2><p>${esc(D.k[s[1]][0])}<br>${esc(addr(s))}</p><p>이 가게의 쿠폰을 받을까요? 후기 하나에 쿠폰은 한 장이라, 받은 뒤에는 다른 가게로 바꿀 수 없습니다.</p>${fake}<div class="acts"><button type="button" class="go">쿠폰 받기</button><button type="button" class="no">다른 가게 고르기</button></div>`);
 dlg.querySelector('.no').onclick=()=>dlg.close();dlg.querySelector('.go').onclick=()=>{let o=null;try{o=JSON.parse(localStorage.getItem('sonnimgil-mcoupon'))}catch(e){}if(o&&o.tok===TOK)tk=o;if(tk)return ticket(true);tk={tok:TOK,name:s[0],kind:D.k[s[1]][0],addr:addr(s),no:String(Math.floor(1000+Math.random()*9000)),day:day()};try{localStorage.setItem('sonnimgil-mcoupon',JSON.stringify(tk));const d=new Date(),p=n=>String(n).padStart(2,'0');let a=[];try{a=JSON.parse(localStorage.getItem('sonnimgil-coupons'))}catch(e){}localStorage.setItem('sonnimgil-coupons',JSON.stringify([{name:tk.name,menu:tk.kind,addr:tk.addr,deal:'',no:tk.no,end:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`},...(Array.isArray(a)?a:[])].slice(0,50)))}catch(e){}bar();ticket()}}
function ticket(had){const q=encodeURIComponent(tk.name+' '+tk.addr);open(`<h2>${had?'이미 받은 쿠폰이 있습니다':'쿠폰을 받았습니다'}</h2><div class="tk"><span>시연용 쿠폰</span><strong>${esc(tk.name)}</strong><p>${esc(tk.kind)}<br>${esc(tk.addr)}</p><p class="no4">${esc(tk.no)}</p><p>${esc(tk.day)}</p><p>할인 내용은 가게 사장님이 정합니다</p></div>${fake}<div class="acts"><a class="go" target="_blank" rel="noopener" href="https://map.kakao.com/link/search/${q}">카카오맵에서 길 찾기</a><a class="no" href="./#/coupons">쿠폰함 보기</a></div>`)}
function bar(){const b=$('#got');b.hidden=!tk;if(tk){const k=$('.back');k.textContent='손님길 처음으로';k.href='./';k.onclick=null;b.innerHTML=`<b>${esc(tk.name)}</b> 쿠폰을 받았습니다. <button type="button">쿠폰 보기</button>`;b.querySelector('button').onclick=()=>ticket(true)}}
if(CP){document.body.classList.add('cp');$('h1').textContent='쿠폰 받을 가게 고르기';$('.top p').textContent='둘러볼 거리와 업종을 고른 뒤, 가까운 가게에서 원하는 곳을 누르세요. 쿠폰은 한 장만 받을 수 있습니다.';document.title='쿠폰 받을 가게 고르기 | 손님길';
 $('.res').append($('.list'));$('#q').parentNode.firstChild.textContent='기준이 될 가게나 장소 찾기';
 const b=$('.back');b.textContent='추천 쿠폰으로 돌아가기';b.href='./#/guest';b.onclick=e=>{if(history.length>1){e.preventDefault();history.back()}};
 $('#map').addEventListener('click',e=>{const g=e.target.closest('.get');if(g)ask(D.d[g.dataset.s])});bar()}
/* 손님길에서 등록한 우리 가게가 있으면 그 자리에서 시작 */
let mine=null;try{mine=JSON.parse(localStorage.getItem('sonnimgil-demo')).mine}catch(e){}
const mc=mine&&mine.region&&Object.keys(CITY).find(k=>mine.region.startsWith(CITY[k]));
map.setView([35.82,127.13],14);
city(mc||'jeonju',mc?()=>{const f=D.d.filter(s=>addr(s)===mine.addr),s=f.find(s=>s[0].slice(0,20)===mine.name);if(s){pick(s);return true}if(f[0]){move([f[0][3]/1e5,f[0][4]/1e5],mine.name);return true}}:null);
