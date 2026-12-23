// Общее для главной страницы и страниц дня: память устройства, ключ, журнал результатов.
const R=(()=>{
  const PKEY="acht-2026-12-21-k", DAGEN="dagen-v1", TOETS="toets-v1", WISK="acht-2026-12-21";
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const write=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const today=()=>iso(new Date()), dayOf=t=>iso(new Date(t*60000)), now=()=>Math.floor(Date.now()/60000);
  const parse=day=>{const [y,m,d]=day.split("-").map(Number);return new Date(y,m-1,d)};
  const nice=day=>parse(day).toLocaleDateString("ru",{day:"numeric",month:"long"});
  const hm=t=>new Date(t*60000).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"});
  function named(id){const day=id.slice(0,10), y=new Date();y.setDate(y.getDate()-1);return day===today()?`Сегодня, ${nice(day)}`:day===iso(y)?`Вчера, ${nice(day)}`:nice(day).replace(/^./,c=>c.toUpperCase())}
  const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;
  const level=(n,of)=>n/of>=.8?"g":n/of>=.5?"y":"r";
  const isId=s=>/^\d{4}-\d\d-\d\d(-[a-z]{2})?$/.test(s); // дата, а у второго блока за день ещё и предмет: 2026-12-23-wi
  // сравнение написанного: регистр, лишние пробелы, многоточия и точка в конце не важны
  const norm=s=>String(s??"").normalize("NFC").toLowerCase().replace(/ĳ/g,"ij").replace(/[’‘ʼ`´]/g,"'").replace(/' +/g,"'").replace(/…|\.{2,}/g," ").replace(/[.,!?;:]+$/,"").replace(/\s+/g," ").trim();

  // предметы: название, язык заданий
  const VAK={wi:"Математика",nl:"Нидерландский",fr:"Французский"}, taal=vak=>vak==="fr"?"fr":"nl";
  // ошибка только в знаках над буквами: etes вместо êtes
  const kaal=s=>norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g,""), bijna=(v,g)=>!v.mark&&!v.opties&&!!g&&v.ok.some(o=>kaal(o)===kaal(g));
  // французские буквы под полем, в котором сейчас пишут
  function tekens(root,aan){
    const T=[["é","e, знак вправо"],["è","e, знак влево"],["ê","e с домиком"],["ç","c с хвостиком"],["à","a, знак влево"]];
    root.addEventListener("focusin",e=>{ const i=e.target; if(i.tagName!=="INPUT"||i.disabled||i.inputMode==="decimal"||!aan()) return; const n=i.nextElementSibling; if(n&&n.className==="tekens") return;
      root.querySelectorAll(".tekens").forEach(x=>x.remove()); const d=document.createElement("div"); d.className="tekens"; d.innerHTML=T.map(([c,t])=>`<button type="button" tabindex="-1" aria-label="${t}">${c}</button>`).join(""); i.after(d) });
    root.addEventListener("mousedown",e=>{ if(e.target.closest(".tekens")) e.preventDefault() });
    root.addEventListener("click",e=>{ const b=e.target.closest(".tekens button"); if(!b) return; e.stopImmediatePropagation(); const i=b.parentElement.previousElementSibling; i.focus(); i.setRangeText(b.textContent,i.selectionStart,i.selectionEnd,"end"); i.dispatchEvent(new Event("input",{bubbles:true})) },true);
  }

  // ---------- банк ----------
  let index=null, key; const banks={};
  async function getIndex(){ return index=index||await (await fetch("bank/index.json",{cache:"no-cache"})).json() }
  async function getKey(){
    if(key!==undefined) return key;
    let k=new URLSearchParams(location.hash.slice(1)).get("k"); try{if(!k)k=localStorage.getItem(PKEY)}catch(e){}
    if(!k||!/^[\w-]{43}$/.test(k)) return key=null;
    const raw=Uint8Array.from(atob(k.replace(/-/g,"+").replace(/_/g,"/")+"="),c=>c.charCodeAt(0));
    return key={o:await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]),k};
  }
  async function bank(id){
    if(banks[id]) return banks[id]; const s=await getKey(); if(!s) return null;
    const r=await fetch(`bank/${id}.bin`,{cache:"no-cache"}); if(!r.ok) throw new Error("net");
    const b=new Uint8Array(await r.arrayBuffer());
    const t=await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},s.o,b.slice(12));
    try{localStorage.setItem(PKEY,s.k)}catch(e){}
    return banks[id]=JSON.parse(new TextDecoder().decode(t));
  }

  // ---------- задание под роликом: список мест для ответа ----------
  const words=zin=>zin.split(" ").map(w=>({t:w.replace(/^[@#]/,""),m:w[0]==="@"?"o":w[0]==="#"?"p":""}));
  function vakken(o){
    const L=[]; o.delen.forEach((d,di)=>d.rijen.forEach((r,ri)=>{
      if(d.type==="markeer"){ const W=words(r.zin); for(const m of ["o","p"]) L.push({di,ri,mark:m,label:W.map(w=>w.t).join(" "),nr:r.nr,kop:m==="o"?"onderwerp":"persoonsvorm",ok:[W.map((w,i)=>w.m===m?i:-1).filter(i=>i>=0).join(",")],W}) }
      else r.vakken.forEach((v,vi)=>L.push({di,ri,vi,label:r.label,nr:r.nr,kop:v.kop||"",ok:v.ok,opties:v.opties,cijfer:!v.opties&&v.ok.every(o=>/^\d+$/.test(o)),een:r.vakken.length===1})) }));
    return L;
  }
  const good=(v,g)=>v.mark?g===v.ok[0]:v.ok.some(o=>norm(o)===norm(g));
  const show=(v,g)=>v.mark?(g?g.split(",").map(i=>v.W[+i]?v.W[+i].t.replace(/[.,!?]$/,""):"").join(" "):"не отмечено"):(g||"пусто");

  // ---------- проверка из toets.html ----------
  const points=a=>a.res===2?(a.sure?1:.5):a.res===1?.5:0, avg=U=>Math.round(100*U.reduce((s,a)=>s+points(a),0)/U.length), percent=as=>avg(fold(as));
  // Строка задания под роликом – отдельный ответ с номером 1000·тема + место. В оценке все строки одной темы считаются как один вопрос.
  const RIJ=1000, isRow=id=>id>=RIJ, themaOf=(B,id)=>isRow(id)?Math.floor(id/RIJ):(B.vragen.find(v=>v.id===id)||{}).thema;
  function fold(as){ const U=[],C={}; for(const a of as){ if(!isRow(a.id)){U.push(a);continue} const th=Math.floor(a.id/RIJ); if(!C[th]) U.push(C[th]={id:th*RIJ,rows:[],sure:1,g:[]}); C[th].rows.push(a); if(!a.sure) C[th].sure=0 }
    for(const u of Object.values(C)){ const n=u.rows.filter(a=>a.res===2).length; u.res=n===u.rows.length?2:n>=u.rows.length/2?1:0 } return U }
  const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
  const packRun=r=>b64(JSON.stringify([r.b,r.t,r.m,r.a.map(a=>[a.id,a.res,a.sure,a.g])]));

  // ---------- проверка ответа ----------
  const num=s=>{s=String(s??"").trim().replace(/[−–—]/g,"-").replace(",",".").replace(/[°\s]/g,"");return /^-?\d+(\.\d+)?$/.test(s)?Number(s):null};
  const okText=(r,g)=>r.ok.some(o=>norm(o)===norm(g));
  const okRow=(q,r,g)=>q.type==="fill"?r.ok.includes(g):q.type==="text"?!!g&&okText(r,g):num(g)!==null&&Math.abs(num(g)-r.ok)<=r.marge;
  function check(q,given){ // 2 верно, 1 частично, 0 неверно
    if(q.rijen){const n=q.rijen.filter((r,i)=>okRow(q,r,given[i])).length;return n===q.rijen.length?2:n>=q.rijen.length/2?1:0}
    const s=new Set(given.filter(Boolean)), okN=q.ok.filter(o=>s.has(o)).length, wrong=[...s].filter(o=>!q.ok.includes(o)).length;
    if(okN===q.ok.length&&!wrong) return 2; return q.type==="multi"&&okN>0&&!wrong?1:0;
  }
  // Если в банке исправлен ответ, старые результаты пересчитываются. Только вверх: длинные ответы в ссылках обрезаны.
  async function regrade(runs){ let n=0; for(const r of runs){ const b=await bank(r.b).catch(()=>null); if(!b) continue;
    for(const a of r.a){ if(a.res===2||!a.g.length) continue; const o=isRow(a.id)&&b.opdrachten&&b.opdrachten[Math.floor(a.id/RIJ)], p=o&&vakken(o)[a.id%RIJ], q=b.vragen.find(x=>x.id===a.id), v=p?(good(p,a.g[0])?2:0):q?check(q,a.g):0; if(v>a.res){a.res=v;n++} } } return n }
  async function regradeOwn(){ const st=read(TOETS,{runs:[]}); if((st.runs||[]).length&&await regrade(st.runs)) write(TOETS,st) }

  // ---------- кривая забывания ----------
  // Ступени: 1, 3, 7, 16, 35 дней, дальше раз в 35. В день повторения расчёт даёт 80 %.
  // Форма R = 1/√(1 + c·дни/ступень), такая же степенная кривая в алгоритме FSRS (Anki).
  // После ошибки или сомнения: ступень 1 и старт с 80 %, а не со 100 %.
  const STEPS=[0,1,3,7,16,35], GOAL=.8, C=1/(GOAL*GOAL)-1, SESSIE=12;
  const dn=day=>{const [y,m,d]=day.split("-").map(Number);return Date.UTC(y,m-1,d)/864e5}, dd=n=>new Date(n*864e5).toISOString().slice(0,10);
  const curve=(g,x)=>g.k/Math.sqrt(1+C*Math.max(0,x-g.x)/g.iv);
  // Ошибки из заданий под роликами: строка попадает в повторение после первой ошибки. Верный ответ в тот же день не считается.
  function fromWork(d){ const out=[]; for(const b in d) for(const th in d[b]){ const seen={};
      for(const a of [...d[b][th]].sort((x,y)=>x.t-y.t)){ const x=dn(dayOf(a.t)), bad=new Map(a.w||[]), L=[]; bad.forEach((g,i)=>{seen[i]=x; L.push({id:th*RIJ+i,res:0,sure:1,g:[g]})});
        for(const i in seen) if(!bad.has(+i)&&x>seen[i]) L.push({id:th*RIJ+ +i,res:2,sure:1,g:[]}); if(L.length) out.push({b,t:a.t,m:"d",a:L}) } } return out }
  const events=j=>[...j.r,...fromWork(j.d)];
  function memory(runs){
    const M={}; for(const r of [...runs].sort((a,b)=>a.t-b.t)){ const x=dn(dayOf(r.t));
      for(const a of r.a){ const s=M[r.b+"/"+a.id]=M[r.b+"/"+a.id]||{b:r.b,id:a.id,box:0,due:null,segs:[],ev:[]}, ok=points(a)===1, prev=s.segs[s.segs.length-1];
        if(prev&&x>prev.x) s.ev.push({gap:x-prev.x,ok,p:curve(prev,x)});
        if(!ok) s.box=1; else if(!s.box||s.due<=x) s.box=Math.min(5,s.box+1);
        s.due=x+STEPS[s.box]; s.segs.push({x,k:ok?1:GOAL,iv:STEPS[s.box]}) } }
    const L=Object.values(M), n={}, k=s=>isRow(s.id)?s.b+"/"+Math.floor(s.id/RIJ):""; L.forEach(s=>{n[k(s)]=(n[k(s)]||0)+1}); L.forEach(s=>{s.w=isRow(s.id)?1/n[k(s)]:1}); // вес: строки темы вместе весят как один вопрос
    return L;
  }
  const recall=(s,x)=>curve(s.segs[s.segs.length-1],x);
  const mean=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:0, wmean=(L,f)=>{const w=L.reduce((a,s)=>a+s.w,0);return w?L.reduce((a,s)=>a+s.w*f(s),0)/w:0};
  // карточки: вопрос [блок,номер] или строки одной темы [блок,1000·тема,0,[места]], до 8 строк
  function cards(L){ const out=[],C={}; for(const s of L){ if(!isRow(s.id)){out.push([s.b,s.id]);continue} const th=Math.floor(s.id/RIJ),k=s.b+"/"+th; if(!C[k]||C[k][3].length>=8) out.push(C[k]=[s.b,th*RIJ,0,[]]); C[k][3].push(s.id%RIJ) } out.forEach(c=>c[3]&&c[3].sort((a,b)=>a-b)); return out }
  const sessie=L=>{const seen=new Set(); return cards(L).filter(c=>{const k=c[0]+"/"+c[1]; return seen.has(k)?false:seen.add(k)}).slice(0,SESSIE)};
  const due=(M,x=dn(today()))=>M.filter(s=>s.due<=x).sort((a,b)=>recall(a,x)-recall(b,x));
  // прогноз: каждое повторение вовремя и верно
  function planned(s,x0,x1){ const segs=[...s.segs], rep=[]; let box=s.box,d=Math.max(s.due,x0); while(d<=x1){ box=Math.min(5,box+1); segs.push({x:d,k:1,iv:STEPS[box]}); rep.push(d); d+=STEPS[box] } return {segs,rep} }

  // ---------- журнал ----------
  // {d:{блок:{тема:[попытка]}}, r:[проверка], w:"отметки математики 21 декабря"}; попытка {t,n,of,n2,w:[[место,ответ]]}
  const marks=s=>{const p=String(s||"").split("."); if(p.length!==8) return []; return p.map((q,i)=>{const k=/^([gyr])([0-9a-z]{1,7})$/.exec(q);return k?{i,c:k[1],t:parseInt(k[2],36)}:null}).filter(Boolean)};
  function local(){ let w=""; try{w=localStorage.getItem(WISK)||""}catch(e){} return {d:read(DAGEN,{}),r:read(TOETS,{runs:[]}).runs||[],w} }
  function pack(j){
    const from=now()-14*1440, d={}; for(const b in j.d) for(const t in j.d[b]){const A=j.d[b][t].filter(a=>a.t>=from), D=A.map(a=>dayOf(a.t)), L=A.filter((a,i)=>D.indexOf(D[i])===i||D.lastIndexOf(D[i])===i).slice(-6); // первая и последняя попытка дня
      if(L.length)(d[b]=d[b]||{})[t]=L.map(a=>[a.t,a.n,a.of,a.n2??-1,a.w||[]])}
    const r=j.r.filter(x=>x.t>=from).slice(-12).map(x=>[x.b,x.t,x.m,x.a.map(a=>[a.id,a.res,a.sure,a.res===2?[]:a.g])]); // верные ответы не пересылаем: они есть в банке
    return b64(JSON.stringify([1,d,r,j.w]));
  }
  function unpack(s){ try{
    const [v,d,r,w]=JSON.parse(unb64(s)); if(v!==1) return null; const int=(x,m)=>Number.isInteger(x)&&x>=-1&&x<=m, D={};
    for(const b in d){ if(!isId(b)) return null; D[b]={}; for(const t in d[b]) D[b][+t]=d[b][t].slice(0,8).map(([t0,n,of,n2,L])=>{ if(!int(t0,1e8)||!int(n,200)||!int(of,200)||of<1||!int(n2,200)||!Array.isArray(L)) throw 0; return {t:t0,n,of,n2:n2<0?null:n2,w:L.slice(0,60).map(([i,g])=>[+i,String(g).slice(0,60)])} }) }
    const Rr=r.slice(0,30).map(([b,t,m,a])=>{ if(!isId(b)||!int(t,1e8)||!["o","h"].includes(m)||!a.length||a.length>150) throw 0; return {b,t,m,a:a.map(([id,res,sure,g])=>({id:+id,res:[0,1,2].includes(res)?res:0,sure:sure?1:0,g:Array.isArray(g)?g.slice(0,12).map(x=>String(x).slice(0,60)):[]}))} });
    return {d:D,r:Rr,w:String(w||"").slice(0,120)} }catch(e){return null} }

  const LAB={g:"без ошибок",y:"получается",r:"много ошибок"};
  async function journal(j,shared){
    const ix=(await getIndex()).blokken, days={}, put=(day,o)=>(days[day]=days[day]||[]).push(o);
    for(const b in j.d){ const B=ix.find(x=>x.id===b); if(!B) continue; const per={};
      for(const th in j.d[b]) for(const a of j.d[b][th]){const k=dayOf(a.t);((per[k]=per[k]||{})[th]=per[k][th]||[]).push(a)}
      for(const day in per) put(day,{k:"d",B,th:per[day],t:Math.max(...Object.values(per[day]).flat().map(a=>a.t))}) }
    for(const r of j.r){ const B=ix.find(x=>x.id===r.b); if(B&&r.a.length) put(dayOf(r.t),{k:"r",B,r,t:r.t}) }
    { const M=marks(j.w), B=ix.find(x=>x.id==="2026-12-21"), per={}; if(B) M.forEach(m=>{const k=dayOf(m.t);(per[k]=per[k]||[]).push(m)}); for(const day in per) put(day,{k:"w",B,M:per[day],t:Math.max(...per[day].map(m=>m.t))}) }
    let h=""; for(const day of Object.keys(days).sort().reverse()){
      h+=`<section class="day"><h3>${esc(named(day))}</h3>`;
      for(const e of days[day].sort((x,y)=>x.t-y.t)){
        if(e.k==="r"){ const p=percent(e.r.a); h+=`<a class="line" href="toets.html#${shared?"r="+packRun(e.r):`t=${e.r.b}~${e.r.t}`}"><span><b>${e.r.m==="o"?"Проверка":"Повторение"}.</b> ${esc(e.B.naam)}, ${hm(e.t)}</span><span class="tag ${level(p,100)}">${p} %</span></a>` }
        if(e.k==="w"){ const c=k=>e.M.filter(m=>m.c===k).length; h+=`<details><summary><span><b>Ролики.</b> ${esc(e.B.naam)}, сделано ${e.M.length} из 8</span></summary><ul>${e.M.map(m=>`<li><span lang="nl">${esc(e.B.themas[m.i].nl)}</span><span class="tag ${m.c}">${LAB[m.c]}</span></li>`).join("")}</ul></details>` }
        if(e.k==="d"){ const T=e.B.themas.filter(t=>e.th[t.id]), first=T.map(t=>e.th[t.id][0]), n=first.reduce((s,a)=>s+a.n,0), of=first.reduce((s,a)=>s+a.of,0);
          const b=e.B.vak&&await bank(e.B.id).catch(()=>null);
          h+=`<details ${day===today()||shared?"open":""}><summary><span><b>Задания.</b> ${esc(e.B.naam)}, сделано ${T.length} из ${e.B.themas.length}</span><span class="tag ${level(n,of)}">${n} из ${of}</span></summary><ul>`;
          for(const t of T){ const A=e.th[t.id], a=A[0], z=A[A.length-1], V=b?vakken(b.opdrachten[t.id]):null;
            h+=`<li><span><span lang="${taal(e.B.vak)}">${esc(t.nl)}</span><small>${a.n===a.of?"":a.n2!=null?`после исправления ${a.n2} из ${a.of}`:"ошибки не исправлены"}${A.length>1?`${a.n<a.of?", ":""}ещё попытка: ${z.n} из ${z.of}`:""}</small></span><span class="tag ${level(a.n,a.of)}">${a.n} из ${a.of}</span></li>`;
            if(V&&a.w&&a.w.length) h+=`<li class="err"><ul lang="${taal(e.B.vak)}">${a.w.filter(([i])=>V[i]).map(([i,g])=>`<li>${V[i].label.replace("{}","…")}${V[i].kop?` <i>${esc(V[i].kop)}</i>`:""}: <s>${esc(show(V[i],g))}</s> → <b>${esc(show(V[i],V[i].ok[0]))}</b></li>`).join("")}</ul></li>` }
          h+=`</ul></details>` }
      }
      h+=`</section>`;
    }
    return h;
  }
  async function share(hint){
    const url=location.origin+location.pathname.replace(/[^/]*$/,"")+"#j="+pack(local());
    if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({title:"Результаты",text:"Результаты повторения",url});return}catch(e){if(e.name==="AbortError")return}}
    try{await navigator.clipboard.writeText(url);hint("Ссылка скопирована")}catch(e){prompt("Скопируй ссылку:",url)}
  }
  return {VAK,taal,bijna,tekens,avg,fold,isRow,RIJ,themaOf,events,wmean,cards,sessie,check,num,okText,okRow,points,regrade,regradeOwn,STEPS,SESSIE,dn,dd,curve,memory,recall,mean,due,planned,DAGEN,TOETS,esc,read,write,today,dayOf,now,nice,hm,named,plural,level,norm,getIndex,getKey,bank,words,vakken,good,show,percent,local,pack,unpack,journal,share,marks};
})();
