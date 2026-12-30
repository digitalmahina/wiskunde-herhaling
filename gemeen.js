// Общее для главной страницы и страниц дня: память устройства, ключ, журнал результатов.
const R=(()=>{
  // Язык: у ученика нидерландский (lang="nl" у страницы), на странице для взрослых и в сообщениях Telegram русский.
  let spraak=typeof document!=="undefined"&&document.documentElement.lang==="nl"?"nl":"ru";
  const zeg=(ru,nl)=>spraak==="nl"?nl:ru, inRu=fn=>{ const oud=spraak; spraak="ru"; try{ return fn() }finally{ spraak=oud } }, meerv=(n,a,b)=>n===1?a:b;
  const TIJD="tijd-v1", STIL=60, MAXSTIL=900, PLEK=/^(l|h|w|n|x|t~[\w-]{10,13}|d~[\w-]{10,13}~\d{1,3})$/, FILM=/^[\w-]{10,13}~\d{1,3}$/, FILMSITE="https://www.youtube-nocookie.com";
  const PKEY="acht-2026-12-21-k", DAGEN="dagen-v1", TOETS="toets-v1", WISK="acht-2026-12-21";
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const write=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const today=()=>iso(new Date()), dayOf=t=>iso(new Date(t*60000)), now=()=>Math.floor(Date.now()/60000);
  const parse=day=>{const [y,m,d]=day.split("-").map(Number);return new Date(y,m-1,d)};
  const nice=day=>parse(day).toLocaleDateString(spraak,{day:"numeric",month:"long"});
  const hm=t=>new Date(t*60000).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"});
  function named(id){const day=id.slice(0,10), y=new Date();y.setDate(y.getDate()-1);return day===today()?`${zeg("Сегодня","Vandaag")}, ${nice(day)}`:day===iso(y)?`${zeg("Вчера","Gisteren")}, ${nice(day)}`:nice(day).replace(/^./,c=>c.toUpperCase())}
  const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c;
  const level=(n,of)=>n/of>=.8?"g":n/of>=.5?"y":"r";
  const isId=s=>/^(\d{4}-\d\d-\d\d(-[a-z]{2})?|zapas-[a-z]{2})$/.test(s); // дата, а у второго блока за день ещё и предмет: 2026-12-23-wi
  // сравнение написанного: регистр, лишние пробелы, многоточия и точка в конце не важны
  const norm=s=>String(s??"").normalize("NFC").toLowerCase().replace(/ĳ/g,"ij").replace(/[’‘ʼ`´]/g,"'").replace(/' +/g,"'").replace(/…|\.{2,}/g," ").replace(/[.,!?;:\s]+$/,"").replace(/\s+/g," ").trim();

  // предметы: название, язык заданий
  const VAK={get wi(){return zeg("Математика","Wiskunde")},get nl(){return zeg("Нидерландский","Nederlands")},get fr(){return zeg("Французский","Frans")},get ge(){return zeg("История","Geschiedenis")}}, taal=vak=>vak==="fr"?"fr":"nl";
  // ошибка только в знаках над буквами: etes вместо êtes
  const kaal=s=>norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g,""), bijna=(v,g)=>!v.mark&&!v.soort&&!v.opties&&!!g&&v.ok.some(o=>kaal(o)===kaal(g));
  // французские буквы под полем, в котором сейчас пишут
  // Буквы, которых нет на клавиатуре. Тот же список стоит в «Словарь/скрипты/pagina.html»; сборки проверяют, что в нём есть все буквы ответов.
  const LETTERS={fr:"éèêëàâçîïôùûœ",nl:"éëêï"};
  function tekens(root,aan){ // aan: нет, предмет (fr, nl) или сами знаки
    // узкое поле рядом с подписью (.short) или в двух колонках (.two): буквы во всю ширину под строкой
    const naast=i=>{ const s=i.closest(".short"), c=i.closest(".two>*"); return s?s.lastElementChild:c?([...c.parentElement.children].indexOf(c)%2?c:c.nextElementSibling||c):i };
    root.addEventListener("focusin",e=>{ const i=e.target; if(!["INPUT","TEXTAREA"].includes(i.tagName)||i.disabled||i.inputMode==="decimal") return; const a=i.dataset.tek||aan(i); if(!a) return; const T=[...(LETTERS[a]||a)].map(c=>[c,({"°":"graden","ℕ":"natuurlijke getallen","ℤ":"gehele getallen"})[c]||c]); if([...root.querySelectorAll(".tekens")].some(d=>d.veld===i)) return;
      root.querySelectorAll(".tekens").forEach(x=>x.remove()); const d=document.createElement("div"); d.className="tekens"; d.veld=i; d.innerHTML=T.map(([c,t])=>`<button type="button" tabindex="-1" aria-label="${t}">${c}</button>`).join(""); naast(i).after(d) });
    root.addEventListener("mousedown",e=>{ if(e.target.closest(".tekens")) e.preventDefault() });
    root.addEventListener("click",e=>{ const b=e.target.closest(".tekens button"); if(!b) return; e.stopImmediatePropagation(); const i=b.parentElement.veld; i.focus(); i.setRangeText(b.textContent,i.selectionStart,i.selectionEnd,"end"); i.dispatchEvent(new Event("input",{bubbles:true})) },true);
  }

  // ---------- банк ----------
  let index=null, key; const banks={};
  async function getIndex(){ if(!index){ const j=await (await fetch("bank/index.json",{cache:"no-cache"})).json(); j.zapas=j.zapas||[];
    for(const b of [...j.blokken,...j.zapas]) if(b.naamRu){ const nl=b.naam, ru=b.naamRu; Object.defineProperty(b,"naam",{get:()=>zeg(ru,nl),enumerable:true}) } index=j } return index }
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
      else r.vakken.forEach((v,vi)=>L.push({di,ri,vi,label:r.label||d.kop||"",nr:r.nr,kop:v.kop||"",ok:v.ok||[""],opties:v.opties,cijfer:!v.opties&&!!v.ok&&v.ok.every(o=>/^\d+([.,]\d+)?$/.test(o)),een:r.vakken.length===1,...(v.tek?{tek:v.tek}:{}),...(v.soort?{soort:v.soort,moet:v.moet,hint:v.hint}:{})})) }));
    return L;
  }

  // ---------- написанное целиком ----------
  // soort: "zin" – определение слово в слово, "antwoord" – предложение, где должны быть слова из moet, "werk" – записанное решение, "veld" – шесть цветов на поле 5 × 5.
  // Слова сравниваются по порядку. Регистр, точки, знаки ударения и цифра вместо слова не важны, опечатка в длинном слове ошибкой не считается.
  const GETAL={"0":"nul","1":"een","2":"twee","3":"drie"};
  const tok=(s,echt)=>(echt?String(s??"").normalize("NFC"):String(s??"").normalize("NFC").toLowerCase().replace(/ℕ/g,"n").replace(/ℤ/g,"z")).replace(/ĳ/g,"ij").replace(/\|(?=n\b)/gi,"").replace(/(\d)\s*(°|graden\b|º)/gi,"$1°").replace(/[-–‑]/g," ").replace(/[^\p{L}\p{N}\p{M}°,\s]/gu," ").replace(/(\d),(?=\d)/g,"$1§").replace(/,/g," ").replace(/§/g,",").split(/\s+/).filter(Boolean);
  const canon=w=>{ const x=w.normalize("NFD").replace(/[\u0300-\u036f]/g,""); return GETAL[x]||x };
  function afstand(a,b){ let p=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){ const q=[i]; for(let j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q } return p[b.length] }
  const lijkt=(a,b)=>{ a=canon(a); b=canon(b); if(a===b) return 2; const n=Math.min(a.length,b.length); return n>=5&&!/\d/.test(a+b)&&afstand(a,b)<=(n>=9?2:1)?1:0 }; // 2 – то же слово, 1 – опечатка
  function woorden(ok,g){ // ответ и образец рядом: [вид, слово ответа, слово образца]; вид: ok, typ – опечатка, extra – лишнее, mis – пропущено
    const A=tok(g), E=tok(g,1), B=tok(ok), n=A.length, m=B.length, D=[...Array(n+1)].map(()=>Array(m+1).fill(0)); // сколько слов совпало с конца
    for(let i=n;i>=0;i--) for(let j=m;j>=0;j--){ if(i===n||j===m){ D[i][j]=0; continue } const k=lijkt(A[i],B[j]); D[i][j]=Math.max(D[i+1][j],D[i][j+1],k?D[i+1][j+1]+(k===2?1:.9):0) }
    const R=[]; let i=0,j=0; while(i<n||j<m){ const k=i<n&&j<m?lijkt(A[i],B[j]):0; if(k&&Math.abs(D[i][j]-(D[i+1][j+1]+(k===2?1:.9)))<1e-6){ R.push([k===2?"ok":"typ",E[i++],B[j++]]) } else if(j>=m||(i<n&&D[i+1][j]>=D[i][j+1])) R.push(["extra",E[i++],""]); else R.push(["mis","",B[j++]]) }
    const raak=R.filter(x=>x[0]==="ok"||x[0]==="typ").length; return {R,raak,of:m,goed:raak===m&&n===m,deel:raak/Math.max(n,m,1)} }
  const beste=(L,g)=>L.map(o=>({...woorden(o,g),o})).sort((a,b)=>b.deel-a.deel)[0];
  const ontbreekt=(v,g)=>{ const A=tok(g), L=v.moet.filter(m=>!m.w.some(w=>A.some(a=>lijkt(a,w)))).map(m=>m.n); if(A.length<4) L.unshift(zeg("полное предложение","een volledige zin")); return L };
  const rijenVan3=g=>{ const P=String(g||"").split(",").filter(Boolean).map(Number), S=new Set(), xy=i=>[i%5,Math.floor(i/5)]; for(const a of P) for(const b of P) if(a<b){ const [x,y]=xy(a),[u,w]=xy(b), L=P.filter(c=>{const [p,q]=xy(c);return (u-x)*(q-y)===(w-y)*(p-x)}); if(L.length===3) S.add(L.sort((m,n)=>m-n).join()) } return [...S] };
  const goedSoort=(v,g)=>v.soort==="zin"?!!g&&beste(v.ok,g).goed:v.soort==="antwoord"?!!g&&!ontbreekt(v,g).length:v.soort==="veld"?String(g||"").split(",").filter(Boolean).length===6&&rijenVan3(g).length>=3:g===PAPIER||(tok(g).length>=2&&/\d/.test(g));
  const PAPIER="op papier";
  // Показать разницу. toon=false: лишнее зачёркнуто, на месте пропуска квадратик, само слово не подсказано. toon=true: образец, пропущенные слова жирные.
  const verschil=(v,g,toon)=>{ const b=beste(v.ok,g); if(toon){ const S=b.o.split(" "), mis=b.R.filter(x=>x[0]==="mis").map(x=>x[2]), T=b.R.filter(x=>x[2]).map(x=>x[0]==="mis"); let k=0; return S.map(w=>{ const n=tok(w).length, m=T.slice(k,k+n).some(Boolean); k+=n; return m?`<b>${esc(w)}</b>`:esc(w) }).join(" ") }
    return b.R.map(([k,a])=>k==="ok"?esc(a):k==="typ"?`<u>${esc(a)}</u>`:k==="extra"?`<s>${esc(a)}</s>`:`<i class="gat" aria-label="${zeg("пропущено слово","hier ontbreekt een woord")}">▢</i>`).join(" ") };
  // Проверка равенств в записанном решении: 3 + 3 = 6 − 2 = 4 – знак = стоит неверно. Только замечание, на оценку не влияет.
  function gelijkheden(g){ const uit=[]; for(let z of String(g||"").replace(/(\d),(?=\d)/g,"$1.").split(/[\n;,]/)){ z=z.replace(/^\s*\d+[).]\s+/,"").replace(/[a-zà-ÿ]+\s*\d+\s*:/gi," ").replace(/(\d)\s*[xX×*•]\s*(?=\d)/g,"$1·").replace(/[−–]/g,"-").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[a-zà-ÿ€°%]+/gi," ");
      const P=z.split("="); for(let i=0;i+1<P.length;i++){ const a=/((?:-?\s*\(?\s*\d+(?:[.,]\d+)?(?:\^\d)?\s*\)?\s*[+\-·:/]\s*)*-?\s*\(?\s*\d+(?:[.,]\d+)?(?:\^\d)?\s*\)?)\s*$/.exec(P[i]), b=/^\s*((?:-?\s*\(?\s*\d+(?:[.,]\d+)?(?:\^\d)?\s*\)?\s*[+\-·:/]\s*)*-?\s*\(?\s*\d+(?:[.,]\d+)?(?:\^\d)?\s*\)?)/.exec(P[i+1]); if(!a||!b) continue; const x=reken(a[1]), y=reken(b[1]); if(x!==null&&y!==null&&Math.abs(x-y)>.011*Math.max(1,Math.abs(y)/1000)) uit.push(`${a[1].trim()} = ${b[1].trim()}`.replace(/-/g,"−").replace(/\./g,",").replace(/\s+/g," ")) } } return uit }
  function reken(s){ const T=s.replace(/,/g,".").match(/\d+(?:\.\d+)?|[+\-·:/()^]/g)||[]; let i=0; const kop=()=>T[i], atoom=()=>{ if(kop()==="-"){ i++; return -macht() } if(kop()==="("){ i++; const v=som(); if(T[i++]!==")") throw 0; return v } const t=T[i++]; if(!/^\d/.test(t||"")) throw 0; return +t }, macht=()=>{ let v=atoom(); if(kop()==="^"){ i++; v=v**+T[i++] } return v }, prod=()=>{ let v=macht(); while(["·",":","/"].includes(kop())){ const o=T[i++], w=macht(); v=o==="·"?v*w:v/w } return v }, som=()=>{ let v=prod(); while(["+","-"].includes(kop())){ const o=T[i++], w=prod(); v=o==="+"?v+w:v-w } return v }; try{ const v=som(); return i===T.length&&isFinite(v)?v:null }catch(e){ return null } }
  // Тот же порядок для того же числа: перемешать можно заново, но пока задание открыто, строки стоят на местах.
  function meng(L,zaad){ let h=2166136261; for(const c of String(zaad)) h=Math.imul(h^c.charCodeAt(0),16777619); const w=()=>{ h=Math.imul(h^h>>>15,2246822507); h=Math.imul(h^h>>>13,3266489909); h^=h>>>16; return (h>>>0)/4294967296 }, A=[...L]; w(); for(let i=A.length-1;i>0;i--){ const j=Math.floor(w()*(i+1)); [A[i],A[j]]=[A[j],A[i]] } return A }
  // Где ждём число, важно значение, а не запись: 1,50 = 1,5 и drie = 3.
  const TELWOORD="nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig".split(" ");
  const waarde=g=>{ const s=norm(g).replace(/é/g,"e"), i=TELWOORD.indexOf(s); return i>=0?i:/^\d+([.,]\d+)?$/.test(s)?Number(s.replace(",",".")):NaN };
  const good=(v,g)=>v.soort?goedSoort(v,g):v.mark?g===v.ok[0]:v.opties?v.ok.includes(g):v.ok.some(o=>norm(o)===norm(g)||v.cijfer&&waarde(o)===waarde(g)); // вариант сравниваем точно: Christendom и christendom – разное
  const show=(v,g)=>v.soort==="veld"?zeg("цветов {a}, рядов по три {b}","zonnebloemen: {a}, rijen van drie: {b}").replace("{a}",String(g||"").split(",").filter(Boolean).length).replace("{b}",rijenVan3(g).length):v.mark?(g?g.split(",").map(i=>v.W[+i]?v.W[+i].t.replace(/[.,!?]$/,""):"").join(" "):zeg("не отмечено","niets aangeduid")):(g||zeg("пусто","leeg"));

  // ---------- проверка из toets.html ----------
  const points=a=>a.res===2?(a.sure?1:.5):a.res===1?.5:0, avg=U=>Math.round(100*U.reduce((s,a)=>s+points(a),0)/U.length), percent=as=>avg(fold(as));
  // Строка задания под роликом – отдельный ответ с номером 1000·тема + место. В оценке все строки одной темы считаются как один вопрос.
  const RIJ=1000, isRow=id=>id>=RIJ, themaOf=(B,id)=>isRow(id)?Math.floor(id/RIJ):(B.vragen.find(v=>v.id===id)||{}).thema;
  function fold(as){ const U=[],C={}; for(const a of as){ if(!isRow(a.id)){U.push(a);continue} const th=Math.floor(a.id/RIJ); if(!C[th]) U.push(C[th]={id:th*RIJ,rows:[],sure:1,g:[]}); C[th].rows.push(a); if(!a.sure) C[th].sure=0 }
    for(const u of Object.values(C)){ const n=u.rows.filter(a=>a.res===2).length; u.res=n===u.rows.length?2:n>=u.rows.length/2?1:0 } return U }
  // по кускам: Safari не принимает больше 65 тысяч знаков за один раз
  const tekst8=b=>{ let s=""; for(let i=0;i<b.length;i+=8192) s+=String.fromCharCode(...b.subarray(i,i+8192)); return s };
  const b64=s=>btoa(tekst8(new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
  const packRun=r=>b64(JSON.stringify([r.b,r.t,r.m,r.a.map(a=>[a.id,a.res,a.sure,a.g])]));

  // ---------- проверка ответа ----------
  const num=s=>{s=String(s??"").trim().replace(/[−–—]/g,"-").replace(",",".").replace(/[°\s]/g,"");return /^-?\d+(\.\d+)?$/.test(s)?Number(s):null};
  const okText=(r,g)=>r.ok.some(o=>norm(o)===norm(g));
  const okRow=(q,r,g)=>q.type==="zin"?!!g&&beste(r.ok,g).goed:q.type==="fill"?r.ok.includes(g):q.type==="text"?!!g&&okText(r,g):num(g)!==null&&Math.abs(num(g)-r.ok)<=r.marge;
  function check(q,given){ // 2 верно, 1 частично, 0 неверно
    if(q.type==="zin"){ const D=q.rijen.map((r,i)=>given[i]?beste(r.ok,given[i]):{deel:0}); return D.every(d=>d.goed)?2:D.reduce((s,d)=>s+d.deel,0)/D.length>=.7?1:0 } // определение почти слово в слово – частично
    if(q.rijen){const n=q.rijen.filter((r,i)=>okRow(q,r,given[i])).length;return n===q.rijen.length?2:n>=q.rijen.length/2?1:0}
    const s=new Set(given.filter(Boolean)), okN=q.ok.filter(o=>s.has(o)).length, wrong=[...s].filter(o=>!q.ok.includes(o)).length;
    if(okN===q.ok.length&&!wrong) return 2; return q.type==="multi"&&okN>0&&!wrong?1:0;
  }
  // Если в банке исправлен ответ, старые результаты пересчитываются. Только вверх: длинные ответы в ссылках обрезаны.
  async function regrade(runs){ let n=0; for(const r of runs){ const b=await bank(r.b).catch(()=>null); if(!b) continue;
    for(const a of r.a){ if(a.res===2||!a.g.length) continue; const o=isRow(a.id)&&b.opdrachten&&b.opdrachten[Math.floor(a.id/RIJ)], p=o&&vakken(o)[a.id%RIJ], q=b.vragen.find(x=>x.id===a.id), v=p?(good(p,a.g[0])?2:0):q?check(q,a.g):0; if(v>a.res){a.res=v;n++} } } return n }
  async function regradeOwn(){ const st=read(TOETS,{runs:[]}); if((st.runs||[]).length&&await regrade(st.runs)) write(TOETS,st) }

  // ---------- кривая забывания ----------
  // Срок есть у темы, а не у вопроса. Ступени: 1, 3, 7, 16, 35 дней, дальше раз в 35. В день повторения расчёт даёт 80 %.
  // Форма R = 1/√(1 + c·дни/ступень), такая же степенная кривая в алгоритме FSRS (Anki).
  // После ошибки или сомнения: ступень 1 и старт с 80 %, а не со 100 %.
  const STEPS=[0,1,3,7,16,35], GOAL=.8, C=1/(GOAL*GOAL)-1, SESSIE=12, VAST=3;
  const dn=day=>{const [y,m,d]=day.split("-").map(Number);return Date.UTC(y,m-1,d)/864e5}, dd=n=>new Date(n*864e5).toISOString().slice(0,10);
  const curve=(g,x)=>g.k/Math.sqrt(1+C*Math.max(0,x-g.x)/g.iv);
  // Ошибки из заданий под роликами: тема попадает в повторение после первой ошибки. Верный ответ в тот же день не считается.
  function fromWork(d){ const out=[]; for(const b in d) for(const th in d[b]){ const seen={}; if(((blok(b)||{themas:[]}).themas.find(t=>t.id===+th)||{}).los) continue; // los – задача: в повторение не идёт
      for(const a of [...d[b][th]].sort((x,y)=>x.t-y.t)){ const x=dn(dayOf(a.t)), bad=new Map(a.w||[]), L=[]; bad.forEach((g,i)=>{seen[i]=x; L.push({id:th*RIJ+i,res:0,sure:1,g:[g]})});
        for(const i in seen) if(!bad.has(+i)&&x>seen[i]) L.push({id:th*RIJ+ +i,res:2,sure:1,g:[]}); if(L.length) out.push({b,t:a.t,m:"d",a:L}) } } return out }
  const events=j=>[...j.r,...fromWork(j.d),...fromExtra(j.x||[])];
  const blok=id=>index.blokken.find(b=>b.id===id)||index.zapas.find(b=>b.id===id);
  // Одна тема может прийти из двух блоков. Тема запаса их объединяет: uit – [[блок, тема], …].
  function tema(b,th){
    for(const z of index.zapas) for(const t of z.themas) if(z.id===b?t.id===th:t.uit.some(u=>u[0]===b&&u[1]===th)) return {k:z.id+"/"+t.id,b:z.id,th,t,vak:z.vak,nw:z.vragen.filter(q=>q.thema===t.id)};
    const B=blok(b), t=B&&B.themas.find(x=>x.id===th); return t?{k:b+"/"+th,b,th,t,vak:B.vak,nw:B.vragen.filter(q=>q.thema===th)}:null }
  function memory(runs){
    const M={}; for(const r of [...runs].sort((a,b)=>a.t-b.t)){ const B=blok(r.b), x=dn(dayOf(r.t)); if(!B) continue;
      for(const a of fold(r.a)){ const v=tema(r.b,themaOf(B,a.id)); if(!v) continue; const s=M[v.k]=M[v.k]||{...v,days:[]}; let d=s.days[s.days.length-1]; if(!d||d.x!==x) s.days.push(d={x,L:[]}); d.L.push({q:r.b+"/"+a.id,p:points(a),m:r.m}) } }
    return Object.values(M).map(s=>{ let box=0,due=null; const segs=[],ev=[],seen=new Map(); let ok;
      for(const {x,L} of s.days){ const prev=segs[segs.length-1]; ok=L.every(a=>a.p===1); // день удался, если по теме всё верно и уверенно
        for(const a of L){ const old=seen.get(a.q); if(prev&&a.m!=="d") ev.push({gap:x-prev.x,ok:a.p===1,p:curve(prev,x),nieuw:!old}); seen.set(a.q,{x,ok:a.p===1,mis:a.p<1||!!(old&&old.mis)}) }
        if(!ok) box=1; else if(!box||due<=x) box=Math.min(5,box+1);
        due=x+STEPS[box]; segs.push({x,k:ok?1:GOAL,iv:STEPS[box]}) }
      // mis – сколько дней подряд до сегодняшнего не вышло. Застряла – 3 дня подряд, а после окна «Extra» уже со второго. raam – окно, если оно написано.
      const mis=s.days.reduce((n,d)=>d.L.every(a=>a.p===1)?0:n+1,0), vast=mis>=(s.days.some(d=>d.L.some(a=>a.m==="x"))?VAST-1:VAST), raam=vast&&((index.extra||[]).find(e=>e[1]===s.k)||[])[0]||"";
      const L=s.days[s.days.length-1].L; return {...s,mis,vast,raam,laag:mean(s.days.slice(-VAST).map(d=>mean(d.L.map(a=>a.p)))),box,due,segs,ev,seen,ok,score:mean(L.map(a=>a.p)),nw:s.nw.filter(q=>!seen.has(s.b+"/"+q.id)),w:1} });
  }
  const recall=(s,x)=>curve(s.segs[s.segs.length-1],x);
  const mean=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:0, wmean=(L,f)=>{const w=L.reduce((a,s)=>a+s.w,0);return w?L.reduce((a,s)=>a+s.w*f(s),0)/w:0};
  // Что дать по теме сегодня. Через день – следующее новое задание, через 3 дня – с письменным ответом, с 7 дней – смешанное.
  // Через 16 и 35 дней к новому добавляется старый вопрос для сравнения. После ошибки – второе новое, если запас позволяет.
  function kaarten(s){
    // через 3 дня сначала s:2 – написать определение целиком
    const N=[...s.nw], voor=s.box===2?q=>q.s:s.box>=3?q=>q.x:null; if(voor){ let i=s.box===2?N.findIndex(q=>q.s===2):-1; if(i<0) i=N.findIndex(voor); if(i>0) N.unshift(...N.splice(i,1)) }
    const old=[...s.seen].map(([k,v])=>{const i=k.lastIndexOf("/");return {b:k.slice(0,i),id:+k.slice(i+1),...v}}).filter(o=>!isRow(o.id)&&(blok(o.b)||{vragen:[]}).vragen.some(q=>q.id===o.id)).sort((a,b)=>a.x-b.x||(a.b+a.id<b.b+b.id?-1:1));
    const vgl=[...old].sort((a,b)=>b.mis-a.mis)[0], K=o=>[o.b,o.id], nieuw=q=>[s.b,q.id], out=[];
    if(N.length) out.push(nieuw(N[0])); else if(old.length) out.push(K(old[0])); // запас кончился: то, что не видели дольше всего
    if(s.box>=4){ const o=N.length?vgl:old[1]; if(o) out.push(K(o)) } else if(!s.ok&&N.length>2) out.push(nieuw(N[1]));
    return out }
  // Пара «новое + старое для сравнения» идёт целиком. Второе новое после ошибки – только если осталось место.
  function sessie(L){ const out=[], extra=[]; for(const s of L){ const p=kaarten(s), v=s.box>=4?p:p.slice(0,1); if(out.length+v.length>SESSIE) break; out.push(...v); if(s.box<4&&p[1]) extra.push(p[1]) }
    return [...out,...extra].slice(0,SESSIE) }
  // Что внутри: всё новое или есть и старые вопросы.
  const wat=L=>{ const S=sessie(L), n=S.filter(([b,id])=>L.some(s=>s.b===b&&s.nw.some(q=>q.id===id))).length; return n===S.length?"De opdrachten zijn nieuw, de regels zijn dezelfde.":`Nieuwe opdrachten: ${n}, oude vragen: ${S.length-n}.` };
  // Темы с окном «Extra» в повторение не идут: сначала понять, потом повторять. rooster – темы, у которых есть срок.
  const rooster=M=>M.filter(s=>!s.raam), due=(M,x=dn(today()))=>rooster(M).filter(s=>s.due<=x).sort((a,b)=>recall(a,x)-recall(b,x)||a.score-b.score||a.due-b.due);
  // прогноз: каждое повторение вовремя и верно
  function planned(s,x0,x1){ const segs=[...s.segs], rep=[]; let box=s.box,d=Math.max(s.due,x0); while(d<=x1){ box=Math.min(5,box+1); segs.push({x:d,k:1,iv:STEPS[box]}); rep.push(d); d+=STEPS[box] } return {segs,rep} }

  // ---------- слова из «Vul de zinnen aan» в кривой забывания ----------
  // Срок есть у слова, а во французском у каждого предложения: je suis и tu es – разные вещи. Ступени те же, что у тем.
  // Отличие одно: слово, написанное верно в самый первый раз, уже было известно и ждёт сразу 3 дня. Ошибка в букве тоже ошибка: слово приходит завтра.
  // Stevig – ступень 3 и выше: верно после перерыва в 3 дня. Это же правило и для тем.
  const STEVIG=3, PORTIE=20, MINW=8, RONDEW="woorden-ronde-v1";
  const woordKey=i=>{ const [v,w,n]=i.split("|"); return v==="fr"?`${v}|${w}|${n}`:`${v}|${w}` };
  function woordGeheugen(S=read(WOORDEN,{})){ const M={};
    for(const i in S){ if(!WID.test(i)||!Array.isArray(S[i])) continue; const k=woordKey(i), s=M[k]=M[k]||{k,vak:i.slice(0,2),t:{nl:i.split("|")[1]},w:1,D:{}}; for(const [t,c] of S[i]){ const x=dn(dayOf(Math.floor(t/60000))); (s.D[x]=s.D[x]||[]).push(c==="ok") } }
    return Object.values(M).filter(s=>Object.keys(s.D).length).map(({D,...s})=>{ let box=0,due=null; const segs=[],ev=[];
      for(const x of Object.keys(D).map(Number).sort((a,b)=>a-b)){ const ok=D[x].every(Boolean), prev=segs[segs.length-1]; if(prev) ev.push({gap:x-prev.x,ok,p:curve(prev,x)});
        if(!ok) box=1; else if(!box) box=2; else if(due<=x) box=Math.min(5,box+1);
        due=x+STEPS[box]; segs.push({x,k:ok?1:GOAL,iv:STEPS[box]}) }
      return {...s,box,due,segs,ev} }) }
  // Всё, что можно спросить: предметы по очереди, внутри предмета по одному слову из каждой темы. Темы «для второго полугодия» в повторение не идут.
  const vraagt=z=>["W","D"].filter(k=>!(z[3]||"").includes(k)&&(k==="W"?/\*[^*]+\*/:/~[^~]+~/).test(z[0]));
  function woordLijst(b){ const V={}, plaats={};
    for(const w of b.woorden){ if(b.themas[w.t].later) continue; const Z=w.z.map((z,i)=>i).filter(i=>vraagt(w.z[i]).length); for(const i of w.v==="fr"?Z:Z.slice(0,1)){ const n=plaats[w.t]=(plaats[w.t]||0)+1; (V[w.v]=V[w.v]||[]).push({k:woordKey(`${w.v}|${w.w}|${i}|W`),vak:w.v,w:w.w,n,t:w.t}) } }
    return Object.values(V).flatMap(L=>L.sort((a,b)=>a.n-b.n||a.t-b.t).map((o,i)=>[i,o])).sort((a,b)=>a[0]-b[0]).map(x=>x[1]) } // sort устойчив: порядок предметов сохраняется
  // На сегодня: сначала то, что забывается сильнее всего, и не меньше четверти новых. Если слов с ошибкой набралось на целый круг, новые ждут.
  function woordPlan(L,G,n,x=dn(today())){ const D=L.map(o=>G.get(o.k)).filter(s=>s&&s.due<=x).sort((a,b)=>recall(a,x)-recall(b,x)||a.box-b.box), N=L.filter(o=>!G.has(o.k)), nw=Math.min(N.length,Math.max(n-D.length,D.filter(s=>s.box===1).length<n?Math.ceil(n/4):0));
    return [...D.slice(0,n-nw).map(s=>s.k),...N.slice(0,nw).map(o=>o.k)] }
  // Заданий и слов вместе 20, но слов не меньше 8. По пятницам слов нет.
  async function woordenVandaag(j=local()){ const b=await bank("../woorden").catch(()=>null); if(!b) return null;
    const G=new Map(woordGeheugen().map(s=>[s.k,s])), L=woordLijst(b), M=L.map(o=>G.get(o.k)).filter(Boolean), o={L,M,G}, R=read(RONDEW,{}), S=read(WOORDEN,{}), bekend=new Set(b.woorden.map(w=>w.v+"|"+w.w));
    if(R.d===today()&&Array.isArray(R.ids)){ const A=R.ids.filter(i=>bekend.has(i.split("|").slice(0,2).join("|"))).map(i=>[i,(S[i]||[]).find(a=>a[0]>=R.t)]); return {...o,A,open:A.filter(a=>!a[1]).length,klaar:A.length>0&&A.every(a=>a[1]),ok:A.filter(a=>a[1]&&a[1][1]==="ok").length,of:A.length,bezig:true} }
    const h=j.r.filter(r=>r.m==="h"&&dayOf(r.t)===today()).reduce((n,r)=>n+fold(r.a).length,0), n=Math.max(MINW,PORTIE-Math.max(h,sessie(due(memory(events(j)))).length)), plan=new Date().getDay()===5?[]:woordPlan(L,G,n);
    return {...o,plan,open:plan.length,klaar:false,ok:0,of:plan.length} }
  const stevig=M=>M.filter(s=>s.box>=STEVIG).length;

  // ---------- новое понятие дня (nieuw.html) ----------
  // Темы, которых в классе ещё не было: одно понятие в день, по порядку из nieuw.bin. Пропущенный день ничего не съедает: очередь просто сдвигается.
  // На устройстве: [id, минута, 0 – первое знакомство | 1 – вопрос «Weet je nog?», верно, всего, [[номер вопроса, ответ], …]].
  // Срок: завтра, потом 3, 7, 16, 35 дней; ошибка возвращает на завтра. Первое знакомство сроком не награждает: объяснение только что было перед глазами.
  const NIEUW="nieuw-v1", NID=/^(wi|nl|fr|ge)-[a-z]{1,12}$/, OUDN=3;
  function nieuwStand(L){ const M={}; for(const [k,t,wat,ok,of] of [...L].sort((a,b)=>a[1]-b[1])){ const x=dn(dayOf(t)), goed=ok===of, s=M[k]=M[k]||{k,vak:k.slice(0,2),box:0,due:null,n:0,w:1,t,ok,of};
      if(!wat||!goed||!s.box) s.box=1; else if(s.due<=x) s.box=Math.min(5,s.box+1); if(wat) s.n++; s.due=x+STEPS[s.box]; s.segs=[{x,k:goed?1:GOAL,iv:STEPS[s.box]}] }
    return Object.values(M) }
  async function nieuwVandaag(j=local()){ const b=await bank("../nieuw").catch(()=>null); if(!b||today()<b.van) return null;
    const L=j.n||[], x=dn(today()), S=nieuwStand(L), had=new Set(L.filter(a=>!a[2]).map(a=>a[0])), dag=L.filter(a=>dayOf(a[1])===today()), klaar=dag.some(a=>!a[2]), unit=klaar?null:b.L.find(u=>!had.has(u.id))||null;
    const oud=klaar?[]:S.filter(s=>s.due<=x&&b.L.some(u=>u.id===s.k)).sort((p,q)=>recall(p,x)-recall(q,x)||p.due-q.due).slice(0,Math.max(0,OUDN-dag.filter(a=>a[2]).length));
    return {b,S,L,dag,had,unit,oud,klaar,open:!!unit||oud.length>0} }

  // ---------- тема, которая не получается (extra.html) ----------
  // Застрявшая тема уходит из повторения в окно: объяснение по шагам на двух языках и задания, которые каждый раз новые.
  // На устройстве: [окно, минута, 0 – объяснение пройдено | 1 – проверка без подсказок, верно, всего, [[что спросили, ответ, верный ответ], …], [уходов, секунд]].
  // Объяснение только что было перед глазами, поэтому верные ответы сразу после него ничего не доказывают. Проверка на другой день: 5 из 6 – тема сдвинулась и возвращается в повторение, меньше – объяснение снова.
  const EXTRA="extra-v1", XID=/^[a-z]{2,12}$/, raak=a=>a[3]>=a[4]-1;
  function fromExtra(L){ return L.filter(a=>a[2]).flatMap(a=>{ const e=(index.extra||[]).find(e=>e[0]===a[0]); if(!e) return []; const [b,th]=e[1].split("/"), g=raak(a); return [{b,t:a[1],m:"x",a:[...Array(a[4])].map((_,i)=>({id:th*RIJ+i,res:g||i<a[3]?2:0,sure:1,g:[]}))}] }) }
  // kijk – проверить без подсказок, leer – объяснить. В день не больше одной проверки и одного объяснения. Первой идёт самая слабая тема, у которой объяснения ещё не было.
  // После неудачной проверки следующая не завтра, а через 2 дня; после второй подряд – через неделю, взрослым уже сказано разобрать вместе. Иначе трудные темы заняли бы все дни, и до остальных очередь не дошла бы.
  const extraWacht=(L,id)=>[1,2,7][Math.min(2,extraMis(L,id))];
  function extraStand(j=local(),M=memory(events(j))){ const L=j.x||[], X=M.filter(s=>s.raam).sort((a,b)=>a.laag-b.laag||b.mis-a.mis).map(s=>({s,id:s.raam,L:L.filter(a=>a[0]===s.raam)})), dag=L.filter(a=>dayOf(a[1])===today()), x0=dn(today());
    for(const o of X){ const a=o.L[o.L.length-1], i=o.L.map(a=>!!a[2]).lastIndexOf(true), e=o.L[i+1]||a; o.t=e?e[1]:0; o.wat=!a||a[2]&&!raak(a)?"leer":x0-dn(dayOf(o.t))>=(a[2]?1:extraWacht(L,o.id))?"kijk":"" }
    const kijk=X.filter(o=>o.wat==="kijk").sort((a,b)=>a.t-b.t), leer=X.filter(o=>o.wat==="leer").sort((a,b)=>!!b.t-!!a.t);
    return {X,dag,kijk,leer,nu:[...(dag.some(a=>a[2])?[]:kijk.slice(0,1)),...(dag.some(a=>!a[2])?[]:leer.slice(0,1))]} }
  // сколько проверок подряд не вышло после объяснения: со второй пора объяснять вживую
  const extraMis=(L,id)=>{ const K=L.filter(a=>a[0]===id&&a[2]); let n=0; while(n<K.length&&!raak(K[K.length-1-n])) n++; return n };

  // ---------- журнал ----------
  // {d:{блок:{тема:[попытка]}}, r:[проверка], w:"отметки математики 21 декабря"}; попытка {t,n,of,n2,w:[[место,ответ]]}
  const marks=s=>{const p=String(s||"").split("."); if(p.length!==8) return []; return p.map((q,i)=>{const k=/^([gyr])([0-9a-z]{1,7})$/.exec(q);return k?{i,c:k[1],t:parseInt(k[2],36)}:null}).filter(Boolean)};
  // «Vul de zinnen aan» (zinnen.html): на устройстве все ответы, отправляется последний на каждое предложение: [номер, минута, оценка, что написано]
  const WOORDEN="woorden-v1", WCODE=["nee","her","sp","ok"], WID=/^(wi|nl|fr)\|[^|]{1,90}\|\d{1,2}\|[WD]$/;
  const woordenKort=()=>Object.entries(read(WOORDEN,{})).flatMap(([i,L])=>{ const a=Array.isArray(L)&&L[L.length-1]; return a&&WID.test(i)&&WCODE.includes(a[1])?[[i,Math.floor(a[0]/60000),WCODE.indexOf(a[1]),a[1]==="ok"?"":String(a[2]||"").slice(0,80)]]:[] });
  function local(){ let w=""; try{w=localStorage.getItem(WISK)||""}catch(e){} return {d:read(DAGEN,{}),r:read(TOETS,{runs:[]}).runs||[],w,T:read(TIJD,{}),q:woordenKort(),g:woordGeheugen().map(s=>[s.k,s.box,s.due,s.segs[s.segs.length-1].x,s.segs[s.segs.length-1].k===1?1:0]),n:read(NIEUW,[]),x:read(EXTRA,[])} }
  function pack(j,tijd){ // tijd: добавить время. В ссылку «Отправить результаты» оно не входит
    const from=now()-14*1440, d={}; for(const b in j.d) for(const t in j.d[b]){const A=j.d[b][t].filter(a=>a.t>=from), D=A.map(a=>dayOf(a.t)), L=A.filter((a,i)=>D.indexOf(D[i])===i||D.lastIndexOf(D[i])===i).slice(-6); // первая и последняя попытка дня
      if(L.length)(d[b]=d[b]||{})[t]=L.map(a=>[a.t,a.n,a.of,a.n2??-1,a.w||[],...(tijd&&a.u?a.u:[])])}
    const r=j.r.filter(x=>x.t>=from).slice(-40).map(x=>[x.b,x.t,x.m,x.a.map(a=>[a.id,a.res,a.sure,a.res===2?[]:a.g,...(tijd&&(a.s>=0||a.u)?[a.s??-1,...(a.u||[])]:[])])]); // верные ответы не пересылаем: они есть в банке
    if(!tijd) return b64(JSON.stringify([1,d,r,j.w]));
    const z={}, van=dayOf(from), R0=Math.round; for(const k in j.T||{}) if(k>=van){ const D=j.T[k]; z[k]=[Object.entries(D.s).map(([p,[a,b]])=>[p,R0(a),R0(b)]),Object.entries(D.v).map(([p,[a,m]])=>[p,R0(a),m]),[0,1,2,3,4,5].map(i=>R0(D.w[i]||0))] }
    return b64(JSON.stringify([1,d,r,j.w,z,(j.q||[]).filter(x=>x[1]>=from),j.g||[],(j.n||[]).slice(-600).map(x=>x[1]>=from?x:x.slice(0,5)),(j.x||[]).slice(-400).map(x=>x[1]>=from?x:x.slice(0,5))]));
  }
  function unpack(s){ try{
    const [v,d,r,w,z,q,g,nw,ex]=JSON.parse(unb64(s)); if(v!==1) return null; const int=(x,m)=>Number.isInteger(x)&&x>=-1&&x<=m, uit=(n,z)=>int(n,999)&&n>=0&&int(z,86400)&&z>=0?{u:[n,z]}:{}, D={};
    for(const b in d){ if(!isId(b)) return null; D[b]={}; for(const t in d[b]) D[b][+t]=d[b][t].slice(0,8).map(([t0,n,of,n2,L,un,uz])=>{ if(!int(t0,1e8)||!int(n,200)||!int(of,200)||of<1||!int(n2,200)||!Array.isArray(L)) throw 0; return {t:t0,n,of,n2:n2<0?null:n2,w:L.slice(0,60).map(([i,g])=>[+i,String(g).slice(0,240)]),...uit(un,uz)} }) }
    const Rr=r.slice(0,60).map(([b,t,m,a])=>{ if(!isId(b)||!int(t,1e8)||!["o","h"].includes(m)||!a.length||a.length>150) throw 0; return {b,t,m,a:a.map(([id,res,sure,g,s,un,uz])=>({...(int(s,3600)&&s>=0?{s}:{}),...uit(un,uz),id:+id,res:[0,1,2].includes(res)?res:0,sure:sure?1:0,g:Array.isArray(g)?g.slice(0,12).map(x=>String(x).slice(0,240)):[]}))} });
    const T={}; for(const k of Object.keys(z||{}).slice(0,20)){ const [S,V,W]=z[k]; if(!/^\d{4}-\d\d-\d\d$/.test(k)||!W.every(x=>int(x,86400)&&x>=0)) throw 0; const D=T[k]={s:{},v:{},w:[0,1,2,3,4,5].map(i=>W[i]||0)};
      for(const [p,a,b] of S.slice(0,99)) if(PLEK.test(p)&&int(a,86400)&&int(b,86400)) D.s[p]=[a,b]; for(const [p,a,m] of V.slice(0,99)) if(FILM.test(p)&&int(a,86400)&&int(m,1048575)) D.v[p]=[a,m] }
    return {d:D,r:Rr,w:String(w||"").slice(0,120),T,q:(Array.isArray(q)?q:[]).slice(0,1500).filter(x=>Array.isArray(x)&&WID.test(x[0])&&int(x[1],1e8)&&x[1]>0&&int(x[2],3)&&x[2]>=0).map(x=>[x[0],x[1],x[2],String(x[3]||"").slice(0,80)]),
      g:(Array.isArray(g)?g:[]).slice(0,1500).filter(x=>Array.isArray(x)&&/^(wi|nl|fr)\|[^|]{1,90}(\|\d{1,2})?$/.test(x[0])&&int(x[1],5)&&x[1]>0&&int(x[2],1e5)&&int(x[3],1e5)).map(([k,box,due,x,ok])=>({k,vak:k.slice(0,2),box,due,w:1,segs:[{x,k:ok?1:GOAL,iv:STEPS[box]}]})),
      n:(Array.isArray(nw)?nw:[]).slice(0,600).filter(x=>Array.isArray(x)&&NID.test(x[0])&&int(x[1],1e8)&&x[1]>0&&[0,1].includes(x[2])&&int(x[3],9)&&x[3]>=0&&int(x[4],9)&&x[4]>=x[3]).map(x=>[...x.slice(0,5),(Array.isArray(x[5])?x[5]:[]).slice(0,9).map(([i,g])=>[+i||0,String(g).slice(0,80)])]),
      x:(Array.isArray(ex)?ex:[]).slice(0,400).filter(x=>Array.isArray(x)&&XID.test(x[0])&&int(x[1],1e8)&&x[1]>0&&[0,1].includes(x[2])&&int(x[3],99)&&x[3]>=0&&int(x[4],99)&&x[4]>=x[3]).map(x=>[...x.slice(0,5),(Array.isArray(x[5])?x[5]:[]).slice(0,12).filter(Array.isArray).map(f=>[0,1,2].map(i=>String(f[i]??"").slice(0,80))),uit(...(Array.isArray(x[6])?x[6]:[])).u||[0,0]])} }catch(e){return null} }

  // ---------- время ----------
  // {день:{s:{место:[активно,пауза]}, v:{"блок~тема":[секунды,доли]}, w:[уходы,секунды,секунды на YouTube по ссылке,круги помидоро,секунды перерывов,из них опоздания]}}, всё в секундах.
  // Место: d~блок~тема – задание под роликом, t~блок – проверка, h – повторение, l – остальное (главная, чтение, разбор).
  // Активно – было нажатие за последнюю минуту. Пауза – страница открыта, но нажатий нет дольше минуты: думает, пишет на бумаге или отвлёкся.
  // Доли – какие двадцатые части ролика показаны (20 битов). Другие программы и сайты отсюда не видны, видно только, что со страницы ушли.
  let T=null, plekNu="l", inp=Date.now(), tik=inp, weg=0, naarFilm=false, film=null, sec=0, bew=inp, tijdAan=true;
  const dagT=()=>{ T=T||read(TIJD,{}); const d=today(); return T[d]=T[d]||{s:{},v:{},w:[0,0,0,0,0,0]} };
  function bewaar(){ bew=Date.now(); if(!tijdAan) return; const L=les(); if(L){ L.a=bew; ronde(L); write(LES,L) } if(!T) return; const K=Object.keys(T).sort(); while(K.length>60) delete T[K.shift()]; write(TIJD,T) }
  function tel(){ const n=Date.now(), dt=Math.min(3,(n-tik)/1000); if(n-slag>90000) sinds=n; slag=tik=n; if(!tijdAan) return; if(rust(n)||document.hidden) return; wakker(); teken();
    if(document.hasFocus()){ los=0; if(weg) terug() } else{ los=los||n; if(!weg&&n-los>10000) gaWeg(los) } // открыта рядом, но работают в другом окне
    if(weg) return; sec+=dt; if(pomo()&&(film&&film.aan||n-inp<STILP)){ const L=les(); if(L){ rs+=dt; if(Math.floor(((L.r||0)+rs)/RONDE)>Math.floor((L.r||0)/RONDE)) bewaar() } } const r=x=>Math.round(x*10)/10;
    if(film&&!film.f.isConnected) film=null;
    if(film&&film.aan){ const D=dagT(), v=D.v[film.k]=D.v[film.k]||[0,0]; v[0]=r(v[0]+dt); if(film.duur) v[1]|=1<<Math.min(19,Math.floor(20*film.op/film.duur)); inp=n }
    else{ const q=(n-inp)/1000; if(q<MAXSTIL){ const D=dagT(), s=D.s[plekNu]=D.s[plekNu]||[0,0], i=q<STIL?0:1; s[i]=r(s[i]+dt) } }
    if(n-bew>5000) bewaar() }
  const plek=p=>{ plekNu=PLEK.test(p)?p:"l"; vraagK=""; inp=Date.now(); if(plekNu!=="l") begin() };
  // Вопрос на экране. Уходы (от 3 секунд), пока он открыт и без ответа, записываются и к нему: {ключ:[раз, секунд]}.
  // Хранится, а не держится в памяти: планшет может выгрузить страницу, пока её не видно. Открытие YouTube по ссылке и перерыв сюда не входят.
  const VRAAG="vraag-v1", VMAX=30; let vraagK="";
  const vraag=k=>{ vraagK=k||"" }, vraagWeg=k=>{ if(weg) terug(); const V=read(VRAAG,{}), u=V[k]||[0,0]; if(V[k]){ delete V[k]; write(VRAAG,V) } if(vraagK===k) vraagK=""; return u };
  const bijVraag=(k,d)=>{ const V=read(VRAAG,{}), u=V[k]||[0,0]; delete V[k]; V[k]=[Math.min(999,u[0]+1),Math.min(86400,u[1]+Math.round(d))]; const K=Object.keys(V); while(K.length>VMAX) delete V[K.shift()]; write(VRAAG,V) };
  // Плеер YouTube сам сообщает странице, играет ли ролик и на какой он секунде.
  function kijk(f,k){ const me=film={f,k,aan:false,op:0,duur:0}; let n=0; const vraag=()=>{ if(film!==me||me.duur||n++>40) return; try{f.contentWindow.postMessage(JSON.stringify({event:"listening",id:1,channel:"widget"}),FILMSITE)}catch(e){} setTimeout(vraag,500) }; f.addEventListener("load",vraag); begin() }
  function vanFilm(e){ if(e.origin!==FILMSITE||!film||e.source!==film.f.contentWindow) return; let i; try{i=JSON.parse(e.data).info}catch(x){} if(!i||typeof i!=="object") return;
    if(i.duration>0) film.duur=i.duration; if(i.currentTime>=0) film.op=i.currentTime; if("playerState" in i) film.aan=i.playerState===1 }
  function zicht(){ if(document.hidden){ if(!weg) gaWeg(Date.now()); stuur() } else{ T=null; terug() } }

  // ---------- занятие и сигнал взрослым ----------
  // Занятие начинается кнопкой «Старт» или с первым роликом, заданием, проверкой и идёт до кнопки «Закончить».
  // Пока оно идёт, уход со страницы дольше 15 секунд даёт взрослым сообщение: свернули, закрыли, перешли в другое окно, погасили экран.
  // Что открыто вместо страницы, отсюда не видно. Ребёнок видит справа вверху, что занятие идёт и что сообщение ушло.
  const LES="les-v1", WEG="weg-v1", WACHT=15, UUR3=10800e3, bezigMet=()=>film&&film.f.isConnected?"rolik":plekNu[0]==="d"||plekNu==="n"||plekNu==="x"?"opdracht":plekNu[0]==="t"?"toets":plekNu==="h"||plekNu==="w"?"herhaling":"pagina";
  let los=0, binnen=false, lamp=null, lampFout=0, melding="", open=false; const seinen=[]; let sein=null;
  const les=()=>{ const L=read(LES,null); return L&&Date.now()-L.a<UUR3?L:null }, nieuwNr=()=>b8(crypto.getRandomValues(new Uint8Array(6)));
  const tekst=(n,e,w,x)=>[sein,n,e,w,...x.map(v=>Math.min(99999,Math.floor(v)))].join(".");
  function meld(n,e,w,...x){ if(!POST.url) return; if(!sein){ seinen.push([n,e,w,...x]); return } navigator.sendBeacon(POST.url+"/s",tekst(n,e,w,x)) } // пропуск ещё готовится – подождёт
  function begin(){ if(!tijdAan||les()||!read(PK,{}).id&&!sein) return; const n=Date.now(); rs=0; write(LES,{t:n,a:n,u:0,z:0}); meld(nieuwNr(),"start","pagina",0); melding=""; teken() }
  function eind(){ const L=les(); if(!L) return; write(LES,null); meld(nieuwNr(),"eind","pagina",(Date.now()-L.t)/1000,L.u,L.z); bewaar(); stuur(); open=false; teken(); dispatchEvent(new Event("les")) }
  function gaWeg(t){ weg=t; bewaar(); if(!tijdAan||binnen) return; const L=les(); if(!L||L.p) return; const n=nieuwNr(), w=naarFilm?"youtube":bezigMet(); write(WEG,{n,t,w,q:vraagK}); meld(n,"weg",w,0) }
  function terug(){ const n=Date.now(), o=read(WEG,null), t=o?o.t:weg, d=(n-t)/1000, L=read(LES,null); weg=0; los=0; naarFilm=binnen=false; tik=inp=n;
    if(!o) return; write(WEG,null); if(!L||!tijdAan) return; if(d*1000>=UUR3){ write(LES,null); teken(); return }
    const W=dagT().w; if(o.w==="youtube") W[2]+=Math.round(d); else if(d>=3){ W[0]++; W[1]+=Math.round(d); L.u++; L.z+=Math.round(d); if(o.q) bijVraag(o.q,d) } L.a=n; write(LES,L); bewaar();
    if(d<WACHT||!sein){ meld(o.n,"terug",o.w,d); teken(); return }
    const wat=`${hm(Math.floor(o.t/60000))}, ${d<60?Math.floor(d)+" seconden":Math.round(d/60)+" "+meerv(Math.round(d/60),"minuut","minuten")} weg`; melding=`Genoteerd: ${wat}`; teken();
    fetch(POST.url+"/s",{method:"POST",body:tekst(o.n,"terug",o.w,[d])}).then(r=>r.json()).then(r=>{ if(r.ok){ melding=`Je ouders hebben een bericht gekregen: ${wat}`; teken() } }).catch(()=>{}) }
  // Окошко справа вверху.
  const LESCSS=`body.metles{padding-top:52px}#les{position:fixed;z-index:5;top:calc(8px + env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:grid;justify-items:end;gap:8px;max-width:min(320px,calc(100vw - 24px))}#les .pil{min-height:44px;padding:6px 16px;border-radius:22px;background:var(--act);border-color:var(--act);color:var(--on-act);font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}#les .bel{background:var(--r-bg);color:var(--r);border:1.5px solid var(--r);border-radius:14px;padding:12px 14px;font-size:16px;font-weight:650} #les .bel p{margin:0 0 10px} #les .bel button{width:100%;border-color:currentColor;color:inherit}#les .rustig{background:var(--card);color:var(--ink);border-color:var(--line);font-weight:400} #les .rustig button+button{margin-top:8px} #les .rustig .main{background:var(--act);border-color:var(--act);color:var(--on-act);font-weight:700} #les .quiet,#pauze .quiet{border:0;background:none;color:var(--soft);min-height:44px;text-decoration:underline;text-underline-offset:3px} #les .pil{display:inline-flex;align-items:center;gap:8px} #les .pil .tom{margin:-2px 0 0 -5px;flex:none}`;
  function teken(){ if(typeof document!=="object"||!document.body||!tijdAan) return; const L=les(); let b=document.getElementById("les"); pauzeScherm(L); document.body.classList.toggle("metles",!!L); if(!L||L.p){ if(b) b.remove(); return }
    if(!b){ b=document.createElement("div"); b.id="les"; stijl(); document.body.append(b); b.addEventListener("click",e=>{ const x=e.target.closest("button"); if(!x) return; const w=x.dataset.les; if(w==="eind") return eind(); if(w==="pauze") return neemPauze(); if(w==="ok") melding=""; else{ const L=les(), k=L&&pomo()&&L.r>=RONDE; if(k){ L.k=w==="later"||open||!L.k?1:0; open=false; write(LES,L) } else open=!open } teken() }) }
    const min=Math.floor((Date.now()-L.t)/60000), P=pomo(), vrij=P&&L.r>=RONDE, s=Math.min(RONDE,(L.r||0)+rs), kaart=vrij&&!L.k, over=Math.max(1,Math.ceil((RONDE-s)/60)), nr=(L.n||0)+1, duur=pauzeDuur(L)/60, uit=open||kaart;
    const kop=!P?`Les bezig, ${min} min.`:vrij?`${tomaat(1)}Pauze: ${duur} min.`:`${tomaat(Math.floor(20*s/RONDE)/20)}Ronde ${nr}, nog ${over} min.`, blijf=`Blijf op deze pagina. Ben je meer dan ${WACHT} seconden weg, dan krijgen je ouders een bericht. Bij elke vraag zien ze ook hoe vaak je weg was.`, stop=`<button type="button" ${P?`class="quiet" `:""}data-les="eind">Einde van de les</button>`;
    const h=`<button type="button" class="pil${vrij?" pom":""}" data-les="open" aria-expanded="${!!uit}">${kop}</button>${melding?`<div class="bel" role="alert"><p>${esc(melding)}.</p><button type="button" data-les="ok">Begrepen</button></div>`:""}${vrij&&uit?`<div class="bel rustig pom" role="status"><p><b>Ronde ${L.n||1} is klaar.</b> Maak eerst je vraag af. Dan heb je ${duur} minuten pauze en mag je weg van deze pagina.</p><button type="button" class="main" data-les="pauze">Neem pauze</button><button type="button" data-les="later">Later</button>${stop}</div>`:open?`<div class="bel rustig"><p>${blijf}</p>${P?`<p>Na ronde ${nr} heb je ${pauzeDuur({q:(L.q||0)+1})/60} minuten pauze. De klok telt alleen als je op deze pagina werkt.</p>`:""}${stop}</div>`:""}`;
    if(b.dataset.h!==h){ b.dataset.h=h; b.innerHTML=h } }
  // ---------- помидоро: 25 минут работы, 5 минут перерыва, после четвёртого круга 15 ----------
  // Круг считает только время на странице: ушли или пять минут ничего не нажимали – часы стоят. Перерыв надо заработать, раньше его не взять.
  // В перерыве можно уйти со страницы, сигнала об уходе нет. Взрослым приходит: круг сделан и до какого часа перерыв; не вернулись вовремя (если страница ещё открыта); вернулись с опозданием.
  // В занятии (LES): r – секунды круга, n – кругов сделано, q – кругов после длинного перерыва, k – перерыв отложили, p – идёт перерыв {t – начало, e – конец, g – об опоздании сообщили}.
  const POMO="pomodoro-v1", RONDE=1500, STILP=300e3, LAAT=120; let rs=0, slag=Date.now(), sinds=slag, klok=null, titel="", kopje="";
  const pomo=()=>!read(POMO,{}).uit, zetPomo=aan=>{ bewaar(); write(POMO,{uit:aan?0:1}); teken() }, pauzeDuur=L=>(L.q||0)>=4?900:300, uurMin=ms=>hm(Math.floor(ms/60000));
  // Помидор одного цвета, как карточки предметов: оттенок свой, светлота и насыщенность те же. Листики – скруглённые полоски, как у прогресса, в цвет фона (--gat).
  // deel – насколько полон: за круг наполняется, за перерыв пустеет. tijd – часы внутри: на границе цифры меняют цвет, поэтому нарисованы в обоих слоях.
  const LIJF=`<path d="M50 23C70 17 97 22 97 58 97 84 76 97 50 97S3 84 3 58C3 22 30 17 50 23Z"`, peil=d=>`inset(${d>=1?0:d<=0?100:Math.round(200+770*(1-d))/10}% 0 0 0)`;
  const tomaat=(deel=1,tijd="")=>{ const c=tijd?`<text x="50" y="79">${tijd}</text>`:"", w=tijd?8.5:11, steel=`<path class="steel" stroke-linecap="round" stroke-width="${w}" d="M50 26V12"/>`; return `<span class="tom" aria-hidden="true"><svg viewBox="0 0 100 100"><g opacity=".24">${LIJF}/>${steel}</g>${c}</svg><svg viewBox="0 0 100 100" class="vol" style="clip-path:${peil(deel)}">${LIJF}/>${c}</svg><svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-width="${w}"><path class="blad" d="M50 27 27 32M50 27 73 32M50 27 40 45M50 27 60 45"/>${deel?steel:""}</svg></span>` };
  const TOMCSS=`.pom{--act:#9e2e21;--pick:#fee1d7}@media (prefers-color-scheme:dark){.pom{--act:#faa495;--pick:#532620}}
.tom{--k:var(--act);--gat:var(--bg);position:relative;display:inline-block;width:24px;height:24px}.tom svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--k)}.tom svg:last-child{fill:none}.tom .blad{stroke:var(--gat)}.tom .steel{stroke:var(--k)}.tom text{font-size:27px;font-weight:800;letter-spacing:-.04em;font-variant-numeric:tabular-nums;text-anchor:middle}.tom .vol text{fill:var(--gat)}
.pil .tom{--k:var(--on-act);--gat:var(--act);width:22px;height:22px}
#pauze{position:fixed;inset:0;z-index:9;overflow:auto;background:var(--pick);color:var(--ink);display:grid;place-items:center;text-align:center;padding:16px max(20px,env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left))}#pauze>div{max-width:400px;width:100%}#pauze .tom{--gat:var(--pick);width:min(290px,72vw,40vh);height:min(290px,72vw,40vh)}#pauze .vol{transition:clip-path 1s linear}@media (prefers-reduced-motion:reduce){#pauze .vol{transition:none}}#pauze h2{font-size:clamp(25px,7vw,32px);line-height:1.12;letter-spacing:-.01em;margin:10px 0 6px;color:var(--act)}#pauze p{margin:8px 0;font-size:18px;text-wrap:balance}#pauze button{width:100%;margin-top:14px;border-color:var(--act);color:var(--act);background:none;font-weight:700}#pauze button.main{background:var(--act);color:var(--on-act);min-height:54px;font-size:19px}#pauze button.quiet{margin-top:6px;border:0;color:var(--ink);font-weight:400}#pauze .laat{font-size:16px}
@media (max-height:480px) and (min-width:600px){#pauze>div{max-width:680px;display:grid;grid-template-columns:min(290px,72vh) 1fr;column-gap:28px;align-items:center}#pauze .tom{width:min(290px,72vh);height:min(290px,72vh)}}`;
  const RUSTTIP=["Sta op en drink iets.","Loop een paar minuten rond.","Kijk een paar minuten naar buiten."];
  // Копит секунды круга; круг полный – отметить, позвать звуком. Пропустили перерыв – через следующие 25 минут позвать снова.
  function ronde(L){ if(!rs) return; const oud=Math.floor((L.r||0)/RONDE); L.r=Math.round(((L.r||0)+rs)*10)/10; rs=0; if(Math.floor(L.r/RONDE)>oud){ L.n=(L.n||0)+1; L.q=(L.q||0)+1; L.k=0; const W=dagT().w; W[3]=(W[3]||0)+1; bel(0) } }
  // Звонок ставится в очередь звуковой системы заранее: так он звучит и тогда, когда открыто другое окно и часы страницы замедлены.
  function bel(na){ stilBel(); if(navigator.userActivation&&!navigator.userActivation.hasBeenActive) return; try{ const c=klok=new (window.AudioContext||window.webkitAudioContext)(); if(c.state==="suspended") c.resume().catch(()=>{}); [660,880,660,880].forEach((f,i)=>{ const o=c.createOscillator(), g=c.createGain(), t=c.currentTime+na+i*.32; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.16,t+.03); g.gain.exponentialRampToValueAtTime(.001,t+.3); o.connect(g).connect(c.destination); o.start(t); o.stop(t+.31) }) }catch(e){ klok=null } }
  function stilBel(){ if(klok) klok.close().catch(()=>{}); klok=null }
  function neemPauze(){ bewaar(); const L=les(); if(!L||L.p||!(L.r>=RONDE)) return; const n=Date.now(), s=pauzeDuur(L); if(s>300) L.q=0; L.p={t:n,e:n+s*1000,d:s}; L.r=0; L.k=0; L.a=n; write(LES,L); open=false; melding="";
    if(film&&film.aan&&film.f.isConnected) try{ film.f.contentWindow.postMessage(JSON.stringify({event:"command",func:"pauseVideo",args:[]}),FILMSITE); film.aan=false }catch(e){}
    bel(s); bericht({x:`${uurMin(n)}. Круг ${L.n} сделан: 25 минут работы. Перерыв ${s/60} минут, до ${uurMin(L.p.e)}.`}); teken(); stuur() }
  function eindPauze(L){ const n=Date.now(), P=L.p, laat=Math.max(0,Math.round((n-P.e)/1000)), W=dagT().w; W[4]=(W[4]||0)+Math.min(86400,Math.round((n-P.t)/1000)); if(laat>=LAAT) W[5]=(W[5]||0)+Math.min(86400,laat); L.p=null; L.a=n; weg=0; los=0; rs=0; tik=inp=n; write(LES,L); stilBel(); return laat }
  function verder(){ const L=les(); if(!L||!L.p) return; const laat=eindPauze(L); bewaar(); if(laat>=LAAT) bericht({x:`${uurMin(Date.now())}. Снова за работой, на ${Math.round(laat/60)} мин позже срока.`}); teken(); stuur() }
  // Идёт ли перерыв. Заодно следит за сроком: страница открыта, а за работу не сели – сообщить взрослым один раз.
  function rust(n){ const L=les(); if(!L||!L.p) return false; if(n-L.p.e>LAAT*1000&&!L.p.g&&n-sinds>30000){ L.p.g=1; write(LES,L); bericht({x:`${uurMin(n)}. Перерыв закончился в ${uurMin(L.p.e)}, за работу пока не сели.`}) } if(!document.hidden) wakker(); teken(); return true }
  function pauzeScherm(L){ let b=document.getElementById("pauze"); const m=document.querySelector("main"), P=L&&L.p; if(!P){ if(b){ b.remove(); if(m) m.inert=false; if(document.title===kopje) document.title=titel } return }
    if(!b){ stijl(); b=document.createElement("div"); b.id="pauze"; b.className="pom"; b.setAttribute("role","dialog"); b.setAttribute("aria-modal","true"); b.setAttribute("aria-label","Pauze"); document.body.append(b); if(m) m.inert=true; b.addEventListener("click",e=>{ const x=e.target.closest("button"); if(!x) return; if(x.dataset.les==="eind"){ const L=les(); if(L&&L.p) eindPauze(L); eind() } else verder() }) }
    const s=Math.max(0,Math.ceil((P.e-Date.now())/1000)), nr=(L.n||0)+1, tijd=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`, stand=s?"rust":"om", stop=`<button type="button" class="quiet" data-les="eind">Einde van de les</button>`;
    if(b.dataset.stand!==stand){ b.dataset.stand=stand; b.innerHTML=s?`<div><div class="klok" role="timer">${tomaat(s/P.d,tijd)}</div><div><h2>${P.d>300?"Lange pauze":"Pauze"}</h2><p>${RUSTTIP[(nr+1)%3]} Je mag nu weg van deze pagina. Om ${uurMin(P.e)} ga je verder met ronde ${nr}.</p><p class="laat">Kom je te laat terug, dan krijgen je ouders een bericht.</p><button type="button" data-les="verder">Ga nu al verder</button>${stop}</div></div>`
        :`<div role="alert"><div class="klok">${tomaat(0,"25:00")}</div><div><h2>De pauze is voorbij</h2><p>Klaar voor ronde ${nr}? Je werkt weer 25 minuten.</p><button type="button" class="main" data-les="verder">Start ronde ${nr}</button>${stop}</div></div>`; b.querySelector("button").focus({preventScroll:true}) }
    if(s){ b.querySelectorAll("text").forEach(x=>{ x.textContent=tijd }); b.querySelector(".vol").style.clipPath=peil(s/P.d); b.querySelector(".klok").setAttribute("aria-label",`Nog ${Math.ceil(s/60)} ${meerv(Math.ceil(s/60),"minuut","minuten")}`) }
    if(document.title!==kopje) titel=document.title; document.title=kopje=s?`${tijd} Pauze`:"Verder werken" }
  let gestijld=false; const stijl=()=>{ if(gestijld) return; gestijld=true; const st=document.createElement("style"); st.textContent=LESCSS+TOMCSS; document.head.append(st) };
  // Пока идёт занятие, экран сам не гаснет: иначе каждая задача на бумаге выглядела бы как уход.
  async function wakker(){ if(!navigator.wakeLock||lampFout>2) return; const L=les(), nodig=!!L&&Date.now()-Math.max(inp,L.p?L.p.e:0)<600000; if(nodig&&!lamp){ lamp={}; try{ const l=await navigator.wakeLock.request("screen"); l.addEventListener("release",()=>{lamp=null}); lamp=l }catch(e){ lamp=null; lampFout++ } } else if(!nodig&&lamp&&lamp.release) lamp.release() }
  const gezien=k=>{ const m=Object.values(read(TIJD,{})).reduce((s,D)=>s|((D.v[k]||[0,0])[1]),0); let n=0; for(let i=0;i<20;i++) n+=m>>i&1; return n*5 }; // сколько процентов ролика показано за все дни
  // tekst – функция, которая по проценту ролика составляет итог для Telegram: {x – текст, r – строка для картинок бота}. Нет текста – уходит короткий сигнал без результата.
  const klaar=(w,k,tekst)=>{ bewaar(); const p=k?gezien(k):0; let t=null; try{ t=tekst?inRu(()=>tekst(p)):null }catch(e){} if(t&&t.x) bericht(t); else if(les()) meld(nieuwNr(),"klaar",w,p) };
  // ---------- итог в Telegram ----------
  // Процент, темы и ошибки, без имени. Итог ждёт в очереди, пока сервер не ответит, что сообщение дошло; старше двух суток не отправляется.
  const RIJB="bericht-v1", RUST=90000, HOOG="⁰¹²³⁴⁵⁶⁷⁸⁹", LAAG="₀₁₂₃₄₅₆₇₈₉", kort=(s,n)=>s.length>n?s.slice(0,n-1)+"…":s;
  // Простой текст: степени и индексы настоящими знаками, подчёркнутое слово в кавычках.
  const plat=s=>String(s).replace(/<su([pb])>(.*?)<\/su[pb]>/g,(_,a,x)=>[...x].map(c=>/\d/.test(c)?(a==="p"?HOOG:LAAG)[c]:c==="+"?"⁺":/[−-]/.test(c)?"⁻":c).join("")).replace(/<u>(.*?)<\/u>/g,"«$1»").replace(/<br\s*\/?>/g," ").replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
  const foutRij=(label,g,ok)=>`• ${kort(plat(label).replace("{}","___"),110)} ❌ ${kort(String(g||"пусто"),50)} ✅ ${kort(String(ok),70)}`;
  // Ошибка в определении: сколько слов на месте и чего не хватает, а не весь текст дважды.
  const foutVak=(v,g)=>{ if(!v.soort) return foutRij(v.label+(v.kop?` (${v.kop})`:""),g?show(v,g):"",show(v,v.ok[0])); const kop=`• ${kort(plat(v.label),60)}: `; if(!g) return kop+"не написано"; if(v.soort==="antwoord") return kop+`«${kort(g,140)}». Не хватает: ${ontbreekt(v,g).join(", ")}`; if(v.soort!=="zin") return kop+(v.soort==="veld"?show(v,g):`«${kort(g,140)}»`);
    const b=beste(v.ok,g), W=k=>b.R.filter(x=>x[0]===k).map(x=>x[1]||x[2]), m=W("mis"), e=W("extra"); return kop+`${b.raak} из ${b.of} слов.${m.length?` Пропущено: ${kort(m.join(", "),90)}.`:""}${e.length?` Лишнее: ${kort(e.join(", "),60)}.`:""}` };
  const foutHtml=(v,g)=>{ if(v.soort==="zin"&&g){ const b=beste(v.ok,g); return `${b.raak} ${zeg("из","van")} ${b.of} ${zeg("слов","woorden")}. ${verschil(v,g,false)} → ${verschil(v,g,true)}` } if(v.soort==="antwoord"&&g) return `${esc(g)} <b>${zeg("Не хватает","Dit ontbreekt")}: ${esc(ontbreekt(v,g).join(", "))}</b>`; return `<s>${esc(show(v,g))}</s> → <b>${esc(show(v,v.ok[0]))}</b>` };
  const foutTekst=(L,max=12)=>L.length?`\n\nОшибки (❌ ответ, ✅ верно):\n${L.slice(0,max).join("\n")}${L.length>max?`\n…и ещё ${L.length-max}. Все есть на странице для взрослых.`:""}`:"";
  // Уходы во время вопросов. b – блок банка или null (тогда видна только тема). Верный ответ после ухода сам по себе ничего не доказывает: считаем, но не судим.
  const duurRu=s=>s<90?`${Math.round(s)} с`:`${Math.round(s/60)} мин`, keer=u=>`${u[0]} ${plural(u[0],"раз","раза","раз")}, ${duurRu(u[1])}`;
  const vraagNaam=(b,id,n=70)=>{ const m=b&&b.themas.find(t=>t.id===(isRow(id)?Math.floor(id/RIJ):(b.vragen.find(q=>q.id===id)||{}).thema)), q=b&&!isRow(id)&&b.vragen.find(q=>q.id===id), r=q&&q.rijen&&q.rijen[0], l=q?plat(["text","num","zin"].includes(q.type)&&r?r.label:q.vraag).replace("{}","___").replace(/^[–—-]\s+/,""):isRow(id)?"ошибки из задания":""; return {t:m?m.nl:"",l:kort(l,n),ru:isRow(id)} };
  // все вопросы проверки или повторения, где счёт уже был: сколько их, сколько с уходами
  const uitVragen=L=>{ const A=L.flatMap(r=>fold(r.a).map(a=>({...a,b:r.b,t:r.t,m:r.m,u:a.rows?(a.rows.find(x=>x.u)||{}).u:a.u})).filter(a=>a.u)), W=A.filter(a=>a.u[0]); return {n:A.length,W,k:W.reduce((s,a)=>s+a.u[0],0),z:W.reduce((s,a)=>s+a.u[1],0),goed:W.filter(a=>a.res===2).length} };
  const uitUitslag=a=>a.res===2?"верно":a.rows||a.g.length?"с ошибкой":"не знаю";
  const uitTekst=(L,BK)=>{ const U=uitVragen(L); if(!U.n) return ""; if(!U.W.length) return "\nПока отвечали, со страницы не уходили."; const M=[...U.W].sort((x,y)=>y.u[1]-x.u[1]);
    return `\nУходили во время ${U.W.length} ${plural(U.W.length,"вопроса","вопросов","вопросов")} из ${U.n}: ${keer([U.k,U.z])}. Верных ответов среди них: ${U.goed}.\n${M.slice(0,6).map(a=>{ const v=vraagNaam(BK[a.b],a.id,60); return `• ${v.t}${v.l?` – ${v.l}`:""}: ${keer(a.u)}, ${uitUitslag(a)}` }).join("\n")}${M.length>6?`\n…и ещё ${M.length-6}.`:""}` };
  function bericht({x,r}){ if(!POST.url) return; write(RIJB,[...read(RIJB,[]),{n:nieuwNr(),t:Date.now(),p:0,x:x.slice(0,3500),r}].slice(-12)); return zend() }
  let zendt=false;
  async function zend(){ if(zendt||!sein) return; zendt=true; let later=false; const zet=(n,o)=>write(RIJB,read(RIJB,[]).flatMap(q=>q.n!==n?[q]:o?[{...q,...o}]:[]));
    try{ for(;;){ const n=Date.now(), Q=read(RIJB,[]); Q.filter(q=>n-q.t>1728e5).forEach(q=>zet(q.n)); const q=Q.find(q=>n-q.t<=1728e5&&Math.abs(n-q.p)>RUST); if(!q){ later=Q.some(q=>n-q.t<=1728e5); break } // отправлен меньше полутора минут назад, ответа не видели: подождать, чтобы не прислать дважды
        zet(q.n,{p:n}); let r=null; try{ r=await fetch(POST.url+"/b",{method:"POST",body:`${sein}.${q.n}\n${q.r?`#${JSON.stringify(q.r)}\n`:""}${q.x}`,keepalive:true}) }catch(e){} const j=r&&r.ok?await r.json().catch(()=>null):null;
        if(j&&j.ok) zet(q.n); else{ if(r) zet(q.n,{p:0}); break } } }finally{ zendt=false } if(later) setTimeout(zend,RUST+2000) }

  const LAB={get g(){return zeg("без ошибок","geen fouten")},get y(){return zeg("получается","het lukt")},get r(){return zeg("много ошибок","veel fouten")}};
  async function journal(j,shared){
    const ix=(await getIndex()).blokken, days={}, put=(day,o)=>(days[day]=days[day]||[]).push(o);
    for(const b in j.d){ const B=ix.find(x=>x.id===b); if(!B) continue; const per={};
      for(const th in j.d[b]) for(const a of j.d[b][th]){const k=dayOf(a.t);((per[k]=per[k]||{})[th]=per[k][th]||[]).push(a)}
      for(const day in per) put(day,{k:"d",B,th:per[day],t:Math.max(...Object.values(per[day]).flat().map(a=>a.t))}) }
    const H={}; for(const r of j.r){ const B=blok(r.b); if(!B||!r.a.length) continue; if(r.m==="o"){put(dayOf(r.t),{k:"r",naam:B.naam,L:[r],t:r.t});continue} if(!H[r.t]) put(dayOf(r.t),H[r.t]={k:"r",L:[],V:new Set(),t:r.t}); H[r.t].L.push(r); H[r.t].V.add(VAK[B.vak]||B.vak) } // повторение по трём предметам – одна строка
    { const M=marks(j.w), B=ix.find(x=>x.id==="2026-12-21"), per={}; if(B) M.forEach(m=>{const k=dayOf(m.t);(per[k]=per[k]||[]).push(m)}); for(const day in per) put(day,{k:"w",B,M:per[day],t:Math.max(...per[day].map(m=>m.t))}) }
    let h=""; for(const day of Object.keys(days).sort().reverse()){
      h+=`<section class="day"><h3>${esc(named(day))}</h3>`;
      for(const e of days[day].sort((x,y)=>x.t-y.t)){
        if(e.k==="r"){ const p=avg(e.L.flatMap(r=>fold(r.a))); h+=`<a class="line" href="toets.html#${shared?"r="+e.L.map(packRun).join("."):`t=${e.V?"h":e.L[0].b}~${e.t}`}"><span><b>${e.V?zeg("Повторение","Herhaling"):zeg("Проверка","Toets")}.</b> ${esc(e.V?[...e.V].join(", "):e.naam)}, ${hm(e.t)}</span><span class="tag ${level(p,100)}">${p} %</span></a>` }
        if(e.k==="w"){ const c=k=>e.M.filter(m=>m.c===k).length; h+=`<details><summary><span><b>${zeg("Ролики","Films")}.</b> ${esc(e.B.naam)}, ${zeg("сделано {n} из 8","{n} van 8 klaar").replace("{n}",e.M.length)}</span></summary><ul>${e.M.map(m=>`<li><span lang="nl">${esc(e.B.themas[m.i].nl)}</span><span class="tag ${m.c}">${LAB[m.c]}</span></li>`).join("")}</ul></details>` }
        if(e.k==="d"){ const T=e.B.themas.filter(t=>e.th[t.id]), first=T.map(t=>e.th[t.id][0]), n=first.reduce((s,a)=>s+a.n,0), of=first.reduce((s,a)=>s+a.of,0);
          const b=e.B.vak&&await bank(e.B.id).catch(()=>null);
          h+=`<details ${day===today()||shared?"open":""}><summary><span><b>${zeg("Задания","Opdrachten")}.</b> ${esc(e.B.naam)}, ${zeg("сделано {n}","{n} klaar").replace("{n}",`${T.length} ${zeg("из","van")} ${e.B.themas.length}`)}</span><span class="tag ${level(n,of)}">${n} ${zeg("из","van")} ${of}</span></summary><ul>`;
          for(const t of T){ const A=e.th[t.id], a=A[0], z=A[A.length-1], V=b?vakken(b.opdrachten[t.id]):null;
            h+=`<li><span><span lang="${taal(e.B.vak)}">${esc(t.nl)}</span><small>${a.n===a.of?"":a.n2!=null?`${zeg("после исправления","na de verbetering")} ${a.n2} ${zeg("из","van")} ${a.of}`:zeg("ошибки не исправлены","de fouten zijn nog niet verbeterd")}${A.length>1?`${a.n<a.of?", ":""}${zeg("ещё попытка","nog een keer")}: ${z.n} ${zeg("из","van")} ${z.of}`:""}</small></span><span class="tag ${level(a.n,a.of)}">${a.n} ${zeg("из","van")} ${a.of}</span></li>`;
            if(V&&a.w&&a.w.length) h+=`<li class="err"><ul lang="${taal(e.B.vak)}">${a.w.filter(([i])=>V[i]).map(([i,g])=>`<li>${V[i].label.replace("{}","…")}${V[i].kop?` <i>${esc(V[i].kop)}</i>`:""}: ${foutHtml(V[i],g)}</li>`).join("")}</ul></li>` }
          h+=`</ul></details>` }
      }
      h+=`</section>`;
    }
    return h;
  }
  async function share(hint){
    const url=location.origin+location.pathname.replace(/[^/]*$/,"")+"#j="+pack(local());
    if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({title:"Resultaten",text:"Resultaten van de herhaling",url});return}catch(e){if(e.name==="AbortError")return}}
    try{await navigator.clipboard.writeText(url);hint("Je hebt nu een kopie van de link.")}catch(e){prompt("Neem deze link over:",url)}
  }
  // ---------- отправка взрослым ----------
  // Снимок журнала за две недели шифруется здесь открытым ключом и уходит в почтовый ящик. Прочитать его может только ключ взрослых.
  const POST={url:"https://herhaling-post.pages.dev",x:"U-nJ2hOFqPwDTvKaAK5cX3gSMh0u05VxJIQfdsxcAxw",y:"MPwczjZSB-EW5RPks0ddnwVm9cB6zqnWV8aN5iGcAeE"}, PK="post-v1", CURVE={name:"ECDH",namedCurve:"P-256"};
  if(location.hostname==="localhost") POST.url="http://localhost:8872"; // проверка на своём компьютере
  const u8=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)), b8=b=>btoa(tekst8(new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const pas=async(k,w)=>b8(await crypto.subtle.sign("HMAC",await crypto.subtle.importKey("raw",u8(k),{name:"HMAC",hash:"SHA-256"},false,["sign"]),new TextEncoder().encode(w)));
  const slot=async(priv,pub,use)=>crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:new Uint8Array(32),info:new TextEncoder().encode("herhaling post v1")},await crypto.subtle.importKey("raw",await crypto.subtle.deriveBits({name:"ECDH",public:pub},priv,256),"HKDF",false,["deriveKey"]),{name:"AES-GCM",length:256},false,[use]);
  const leeg=j=>!(j.q||[]).length&&!(j.n||[]).length&&!(j.x||[]).length&&!Object.values(j.T||{}).some(D=>Object.keys(D.v).length||Object.keys(D.s).some(p=>p!=="l"))&&!j.r.length&&!marks(j.w).length&&!Object.values(j.d).some(b=>Object.values(b).some(A=>A.length));
  const toestel=()=>{ const st=read(PK,{}); if(!/^[\w-]{16}$/.test(st.id||"")){ st.id=b8(crypto.getRandomValues(new Uint8Array(12))); write(PK,st) } return st.id }; // случайный номер устройства, без имени
  let bezig=null, nogEens=false;
  // Ответ: "uit" – отправка выключена, "leeg" – нечего слать, "al" – уже отправлено, "ok", "fout" – не вышло, повторится при следующем открытии.
  function stuur(){ if(bezig){nogEens=true;return bezig} return bezig=stuurNu().catch(()=>"fout").then(r=>{ bezig=null; if(nogEens){nogEens=false;return stuur()} return r }) }
  async function stuurNu(){
    const s=await getKey(); if(!POST.url||!s) return "uit"; const L=local(), p=pack(L,true), j=unpack(p); if(!j||leeg(j)) return "leeg";
    const st=read(PK,{}), h=b8(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(p))); if(st.h===h) return "al";
    const hr=pack(L).length+"."+L.r.length+"."+L.q.length+"."+L.q.reduce((n,x)=>n+4*x[1]+x[2],0)+"."+L.n.length+"."+L.x.length; if(st.hr===hr&&Date.now()-(st.ms||0)<180000) return "al"; // изменилось только время: не чаще раза в три минуты
    st.id=toestel();
    const e=await crypto.subtle.generateKey(CURVE,true,["deriveBits"]), pub=await crypto.subtle.importKey("jwk",{kty:"EC",crv:"P-256",x:POST.x,y:POST.y},CURVE,false,[]), iv=crypto.getRandomValues(new Uint8Array(12));
    const c=await crypto.subtle.encrypt({name:"AES-GCM",iv},await slot(e.privateKey,pub,"encrypt"),new TextEncoder().encode(p));
    const body=["v1",b8(await crypto.subtle.exportKey("raw",e.publicKey)),b8(iv),b8(c)].join(".");
    const r=await fetch(`${POST.url}/r/${st.id}`,{method:"PUT",headers:{authorization:"Bearer "+await pas(s.k,"schrijf v1"),"content-type":"text/plain"},body,keepalive:body.length<6e4}); if(!r.ok) return "fout";
    write(PK,{...st,h,hr,ms:Date.now(),t:now()}); return "ok" }
  // Для взрослых: d – секретная часть ключа. Собирает снимки всех дней и устройств в один журнал.
  async function haal(d){
    if(!/^[\w-]{43}$/.test(d||"")) return null; const priv=await crypto.subtle.importKey("jwk",{kty:"EC",crv:"P-256",x:POST.x,y:POST.y,d},CURVE,false,["deriveBits"]);
    const r=await fetch(POST.url+"/r",{headers:{authorization:"Bearer "+await pas(d,"lees v1")}}); if(!r.ok) throw new Error("net");
    const L=[]; for(const k of await r.json()){ try{ const [,e,iv,c]=k.post.split("."); const j=unpack(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:u8(iv)},await slot(priv,await crypto.subtle.importKey("raw",u8(e),CURVE,false,[]),"decrypt"),u8(c)))); if(j) L.push({...k,j}) }catch(x){} }
    L.sort((a,b)=>a.t-b.t); const P={}, T={}; for(const x of L) for(const k in x.j.T) P[k+x.wie]=[k,x.j.T[k]]; // с каждого устройства – последний счёт за день
    for(const [k,D] of Object.values(P)){ const Q=T[k]=T[k]||{s:{},v:{},w:[0,0,0,0,0,0]}; for(const p in D.s) Q.s[p]=(Q.s[p]||[0,0]).map((v,i)=>v+D.s[p][i]); for(const p in D.v){ const v=Q.v[p]||[0,0]; Q.v[p]=[v[0]+D.v[p][0],v[1]|D.v[p][1]] } Q.w=Q.w.map((v,i)=>v+(D.w[i]||0)) }
    return {...voeg(L.map(x=>x.j)),T,laatst:L.length?Math.max(...L.map(x=>x.t)):null,toestellen:new Set(L.map(x=>x.wie)).size} }
  // Telegram: GET – подключён ли, POST код – найти чат, где этот код написали боту, DELETE – отключить.
  async function tg(d,method,code){ const r=await fetch(POST.url+"/tg",{method,headers:{authorization:"Bearer "+await pas(d,"lees v1")},...(code?{body:code}:{})}); if(!r.ok) throw new Error("net"); return r.json() }
  async function wis(d){ const r=await fetch(POST.url+"/r",{method:"DELETE",headers:{authorization:"Bearer "+await pas(d,"lees v1")}}); if(!r.ok) throw new Error("net"); return +await r.text() }
  function voeg(L){ const r=new Map(), D={}, Q=new Map(), G=new Map(), N=new Map(), X=new Map(); let w=""; for(const j of L){ for(const s of j.g||[]) if(!G.has(s.k)||G.get(s.k).segs[0].x<=s.segs[0].x) G.set(s.k,s); for(const x of j.n||[]) N.set(x[0]+x[1]+x[2],x); for(const x of j.x||[]) X.set(x[0]+x[1]+x[2],x); for(const x of j.q||[]) if(!Q.has(x[0])||Q.get(x[0])[1]<=x[1]) Q.set(x[0],x); // предложения: последний ответ со всех устройств
      for(const x of j.r) r.set(x.b+x.t+x.m,x); if(marks(j.w).length>=marks(w).length) w=j.w;
      for(const b in j.d) for(const t in j.d[b]) for(const a of j.d[b][t]) ((D[b]=D[b]||{})[t]=D[b][t]||new Map()).set(a.t,a) }
    const d={}; for(const b in D){ d[b]={}; for(const t in D[b]) d[b][t]=[...D[b][t].values()].sort((x,y)=>x.t-y.t) } return {d,r:[...r.values()].sort((x,y)=>x.t-y.t),w,q:[...Q.values()],g:[...G.values()],n:[...N.values()].sort((x,y)=>x[1]-y[1]),x:[...X.values()].sort((x,y)=>x[1]-y[1])} }
  if(typeof document==="object"&&document.addEventListener){ setInterval(tel,1000); addEventListener("message",vanFilm); document.addEventListener("visibilitychange",zicht); addEventListener("pagehide",bewaar);
    for(const e of ["pointerdown","keydown","input","wheel","touchmove","scroll"]) addEventListener(e,()=>{inp=Date.now()},{passive:true,capture:true});
    document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("a"); if(!a) return; if(/^https:\/\/www\.youtube\.com\/watch/.test(a.href)) naarFilm=true; else if(a.origin===location.origin&&!a.target){ binnen=true; setTimeout(()=>{binnen=false},4000) } },true);
    addEventListener("load",()=>{ setTimeout(stuur,1200); getKey().then(async s=>{ if(s&&tijdAan){ sein=[await pas(s.k,"schrijf v1"),toestel()].join("."); for(const x of seinen.splice(0)) meld(...x); zend() } if(!document.hidden) terug(); teken() }) }); addEventListener("online",()=>{ stuur(); zend() }) }
  return {EXTRA,VAST,raak,extraStand,extraMis,extraWacht,rooster,LETTERS,NIEUW,nieuwStand,nieuwVandaag,woordKey,woordGeheugen,woordLijst,woordPlan,woordenVandaag,stevig,STEVIG,RONDEW,zeg,inRu,meerv,begin,eind,les,WACHT,pomo,zetPomo,tomaat,stijl,RONDE,tg,klaar,plat,foutRij,foutTekst,gezien,plek,vraag,vraagWeg,uitVragen,uitUitslag,uitTekst,vraagNaam,keer,kijk,sec:()=>sec,geenTijd:()=>{tijdAan=false; const b=document.getElementById("les"); if(b) b.remove()},stuur,haal,wis,voeg,postAan:()=>!!POST.url,postTijd:()=>read(PK,{}).t,VAK,taal,bijna,tekens,avg,fold,isRow,RIJ,themaOf,events,wmean,blok,tema,kaarten,sessie,wat,check,num,okText,okRow,points,regrade,regradeOwn,STEPS,SESSIE,dn,dd,curve,memory,recall,mean,due,planned,DAGEN,TOETS,esc,read,write,today,dayOf,now,nice,hm,named,plural,level,norm,getIndex,getKey,bank,words,vakken,good,show,beste,verschil,ontbreekt,rijenVan3,gelijkheden,meng,PAPIER,foutVak,percent,local,pack,unpack,journal,share,marks};
})();
