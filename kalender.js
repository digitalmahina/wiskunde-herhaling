// Календарь на главной: лента до лета и сетка по дням от каникул до каникул. Все даты лежат в kalender.json.
const KAL=(()=>{
  const {esc,dn,dd,meerv,nice,VAK}=R; let K=null, C=null, nu=0, deel=0, keuze=0;
  const ma=x=>x-(x+3)%7, week=x=>(x+3)%7, in_=(r,x)=>x>=r.van&&x<=r.tot; // понедельник недели и номер дня, 0 – понедельник
  const vrij=x=>K.vakanties.find(v=>in_(v,x))||K.vrij.find(v=>in_(v,x)), school=x=>week(x)<5&&!vrij(x), examen=x=>in_(K.examens,x)&&school(x), klaar=x=>x>=K.examens.klaar&&x<K.examens.van;
  // null – календаря на сегодня нет: учебный год кончился или файл не открылся
  async function laad(){ try{ const j=await (await fetch("kalender.json",{cache:"no-cache"})).json(), n=r=>({...r,van:dn(r.van),tot:dn(r.tot)}); nu=dn(R.today());
      K={start:dn(j.start),vakanties:j.vakanties.map(n),vrij:j.vrij.map(n),examens:{...n(j.examens),klaar:dn(j.examens.klaar)}}; return nu>=K.start&&nu<K.vakanties[K.vakanties.length-1].van }catch(e){ return false } }
  const dagen=(a,b)=>{ let n=0; for(let x=a;x<b;x++) if(school(x)) n++; return n };
  const nog=n=>{ const w=Math.round(n/5); return n<10?`${n} ${meerv(n,"dag","dagen")} les`:`${w} ${meerv(w,"week","weken")} les` };
  const reeks=(a,b)=>{ const [d1,m1]=nice(dd(a)).split(" "), [d2,m2]=nice(dd(b)).split(" "); return `van ${d1}${m1===m2?"":" "+m1} tot en met ${d2} ${m2}` };
  function tekst(){ const E=K.examens, V=K.vakanties.find(v=>in_(v,nu)), W=K.vakanties.find(v=>v.van>nu), laatste=W===K.vakanties[K.vakanties.length-1];
    if(in_(E,nu)) return `Examens tot en met ${nice(dd(E.tot))}.`;
    if(nu>E.tot) return `De examens zijn gedaan. Vakantie vanaf ${nice(dd(W.van))}.`;
    const n=dagen(nu,E.van), m=dagen(nu,W.van), e=E.van-nu===1?"Morgen beginnen de examens.":laatste?`Nog ${nog(n)} tot de examens.`:!m?`${W.naam} vanaf ${nice(dd(W.van))}. Nog ${nog(n)} tot de examens.`:`Nog ${nog(m)} tot de ${W.naam}, ${m<10?nog(n):Math.round(n/5)} tot de examens.`;
    return (V?`${V.naam} tot en met ${nice(dd(V.tot))}. `:"")+e }
  function strook(){ const a=K.start, b=K.vakanties[K.vakanties.length-1].van+7, p=x=>(100*(x-a)/(b-a)).toFixed(2), blok=(r,k)=>`<i class="${k}" style="left:${p(r.van)}%;width:${(100*(r.tot-r.van+1)/(b-a)).toFixed(2)}%"></i>`;
    const E=K.examens, namen=K.vakanties.slice(0,-1);
    return `<button type="button" class="strook" id="strook"><span class="baan" aria-hidden="true"><span>${blok({van:E.klaar,tot:E.van-1},"k")}${K.vakanties.map(v=>blok({van:v.van,tot:Math.min(v.tot,b-1)},"v")).join("")}${blok(E,"e")}</span><b style="left:${p(nu+.5)}%"></b></span>
      <span class="namen" aria-hidden="true">${namen.map((v,i)=>`<span style="${i?`left:${p((v.van+v.tot+1)/2)}%;transform:translateX(-50%)`:"left:0"}">${v.kort}</span>`).join("")}<span style="right:0">Examens</span></span><span class="uitleg">${tekst()}</span></button>` }
  const punten=x=>{ const L=(C.blokken[x]||[]).map(b=>{const s=C.stand(b); return [b.vak,s.af||!!s.run]}); if(C.gedaan.has(x)) L.push(["h",true]); else if(C.straks[x]) L.push(["h",false]); return L };
  function rooster(){ const v=K.vakanties[deel], w=K.vakanties[deel+1], a=ma(v.van), zomer=deel===K.vakanties.length-2, b=zomer?ma(w.van)+6:w.tot, soort=x=>examen(x)?"e":vrij(x)?"v":klaar(x)?"k":"";
    let o="", heeft=new Set(); for(let x=a;x<=b;x++){ const s=soort(x), P=punten(x), d=+dd(x).slice(8), t=d===1?`1 ${new Date(x*864e5).toLocaleDateString("nl",{month:"short",timeZone:"UTC"}).replace(".","")}`:d; if(s) heeft.add(s); P.forEach(p=>heeft.add(p[0]));
      const kl=["c",s,s&&(week(x)===0||soort(x-1)!==s)?"l":"",s&&(week(x)===6||soort(x+1)!==s)?"r":"",x===nu?"nu":"",x<nu?"oud":"",week(x)>4?"we":"",d===1?"m":""].filter(Boolean).join(" ");
      const in1=`<span>${t}</span><span class="punten">${P.slice(0,4).map(([vak,af])=>`<i data-vak="${vak}"${af?"":` class="o"`}></i>`).join("")}</span>`;
      const zeg=[nice(dd(x)),x===nu?"vandaag":"",s==="e"?"examens":s==="v"?vrij(x).naam:"",...P.map(([vak,af])=>`${vak==="h"?"herhaling":VAK[vak]||vak}, ${af?"klaar":"nog niet klaar"}`)].filter(Boolean).join(", ");
      o+=P.length||s==="e"?`<button type="button" class="${kl}" data-x="${x}" aria-pressed="${x===keuze}" aria-label="${esc(zeg)}">${in1}</button>`:`<span class="${kl}"${s||x===nu?` aria-label="${esc(zeg)}" role="img"`:""}>${in1}</span>` }
    const L=[["v","Vakantie"],["k","Voorbereiding"],["e","Examens"]].filter(([s])=>heeft.has(s)).map(([s,n])=>`<span><i class="vlak ${s}"></i>${n}</span>`), D=["wi","nl","fr","ge","h"].filter(s=>heeft.has(s)).map(s=>`<span><i class="punt" data-vak="${s}"></i>${s==="h"?"Herhaling":VAK[s]}</span>`);
    return `<div class="kop"><button type="button" data-ga="-1" aria-label="Vorige periode"${deel?"":" disabled"}>‹</button><h2>Van ${v.kort} tot ${w.kort}</h2><button type="button" data-ga="1" aria-label="Volgende periode"${zomer?" disabled":""}>›</button></div>
      <div class="kal">${["ma","di","wo","do","vr","za","zo"].map(d=>`<span class="wd" aria-hidden="true">${d}</span>`).join("")}${o}</div><div class="day dagje" role="status">${dagje()}</div><p class="uitleg legenda">${[...L,...D].join("")}${D.length?`<span><i class="punt o"></i>nog niet klaar</span>`:""}</p>` }
  function dagje(){ const E=K.examens; if(!keuze) return deel===K.vakanties.length-2?`<p>Examens ${reeks(E.van,E.tot)}. De voorbereiding begint op ${nice(dd(E.klaar))}. Welk vak op welke dag komt, weten we nog niet.</p>`:"";
    const x=keuze, B=C.blokken[x]||[], n=C.straks[x]||0, s=examen(x)?`Examens ${reeks(E.van,E.tot)}. Welk vak op welke dag komt, weten we nog niet.`:vrij(x)?vrij(x).naam+".":"";
    return `<p><b>${new Date(x*864e5).toLocaleDateString("nl",{weekday:"long",timeZone:"UTC"}).replace(/^./,c=>c.toUpperCase())} ${nice(dd(x))}.</b> ${s}</p>${B.map(b=>C.lijn(b,(b.tijd||"").replace(/^./,c=>c.toUpperCase()))).join("")}${C.gedaan.has(x)?`<p>De herhaling is klaar.</p>`:n?`<p>Herhaling: ${n} ${meerv(n,"onderdeel","onderdelen")}.</p>`:""}` }
  // ctx: blokken, stand, lijn – из главной; M – память по темам; runs – сделанные повторения
  function kaart({ix,stand,lijn,M,runs}){ const eind=K.vakanties[K.vakanties.length-1].van+7; C={stand,lijn,blokken:{},straks:{},gedaan:new Set(runs.map(r=>dn(R.dayOf(r.t))))};
    ix.forEach(b=>{const x=dn(b.id.slice(0,10)); (C.blokken[x]=C.blokken[x]||[]).push(b)}); M.forEach(s=>R.planned(s,nu,eind).rep.forEach(x=>{C.straks[x]=(C.straks[x]||0)+1}));
    keuze=0; deel=Math.max(0,K.vakanties.slice(0,-1).reduce((a,v,i)=>v.van<=nu?i:a,0)); return `<section class="card kalender" id="kalender" aria-label="Planner">${rooster()}</section>` }
  function bind(){ const k=document.getElementById("kalender"), s=document.getElementById("strook"); if(!k) return;
    s.onclick=()=>k.scrollIntoView();
    k.onclick=e=>{ const g=e.target.closest("[data-ga]"), c=e.target.closest("[data-x]"); if(!g&&!c) return; if(g){ deel+=+g.dataset.ga; keuze=0 } else keuze=keuze===+c.dataset.x?0:+c.dataset.x; k.innerHTML=rooster();
      const f=g?k.querySelector(`[data-ga="${g.dataset.ga}"]:not(:disabled)`)||k.querySelector("[data-ga]:not(:disabled)"):k.querySelector(`[data-x="${c.dataset.x}"]`); if(f) f.focus({preventScroll:true}) } }
  return {laad,strook,kaart,bind};
})();
