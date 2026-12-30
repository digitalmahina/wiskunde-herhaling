// Задания по языкам для раздела «Extra». Здесь только правила: слова и предложения приходят из зашифрованного extra.bin (X.zet), источник – Extra/данные.mjs.
// Вопрос такой же, как в extra.js; ещё бывает письменный ответ: tekst – предмет (fr, nl), goed(g) – сверка, ok – что показать.
(()=>{
  const {int,een,meng,trek,kans}=X.hulp; let D=null; X.zet=d=>{ D=d };
  const Cap=s=>s.replace(/^((?:<[^>]+>)*)(.)/,(_,t,c)=>t+c.toUpperCase()), fr=s=>`<span lang="fr">${s}</span>`, i=s=>`<i>${s}</i>`, b=s=>`<b>${s}</b>`, gat='<span class="gat">…</span>', br=t=>t.replace(/<[^>]+>/g,"").replace(/\u00a0/g," ");
  const plat=s=>String(s??"").normalize("NFC").toLowerCase().replace(/[’‘ʼ`´]/g,"'").replace(/' +/g,"'").replace(/[.,!?;:\s]+$/,"").replace(/\s+/g," ").trim(), kaal=s=>plat(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const schrijf=(taal,v,ok,lab,uit,ook=[])=>({tekst:taal,v,ok,lab:br(lab),goed:g=>[ok,...ook].some(o=>plat(o)===plat(g)),uit:g=>uit(plat(g))});
  const plus=(U,nl,ru)=>({nl:`${nl} ${U.nl}`,ru:`${ru} ${U.ru}`}), anders=(L,vorig)=>{ let x; do x=een(L); while(L.length>1&&vorig&&x===vorig); return x };

  // ---------- французские глаголы ----------
  const UIT=["e","es","e","ons","ez","ent"], VNW=["je","tu","il","nous","vous","ils"], klinker=w=>/^[aeiouyhéèê]/i.test(w);
  const er=(v,p)=>v.slice(0,-2)+UIT[p], pa=(v,p)=>p<3?v.slice(0,-3)+"sst"[p]:v.slice(0,-2)+UIT[p]; // parler → parl-, dormir → dor- / dorm-
  const erP=v=>/[cg]er$/.test(v)?[0,1,2,4,5]:[0,1,2,3,4,5]; // nous mangeons, nous commençons – отдельное правило, здесь не спрашиваем
  const wie=(f=()=>1)=>{ const L=D.wie.filter(f), p=een([...new Set(L.map(w=>w[1]))]); return een(L.filter(w=>w[1]===p)) }; // сначала лицо, потом кто именно
  const naam=w=>w.length>2, passe=(w,z)=>!w[0].split(" ").some(x=>x.length>3&&z.includes(x));
  // предложение с пропуском: J’… la radio. / Tu … la télé ?
  function zinFr(w,v,z,vul=gat){ const je=w[1]===0&&klinker(v), vr=w[1]===1||w[1]===4; return `${je?"J’":Cap(w[0])+" "}${vul} ${z}${vr?"\u00a0?":"."}` }
  const metVnw=(w,ok)=>{ const p=w[2]||w[0], je=p==="je"&&klinker(ok); return [`${je?"j'":p+" "}${ok}`,`${w[0]} ${ok}`] };
  const isNl=w=>naam(w)?`${i(Cap(w[0]))} = ${i(w[2])}. `:"";
  // Разбор глагола на -ER: чья форма, цела ли основа, то ли окончание
  function uitEr(w,v,nl){ const p=w[1], ok=er(v,p), stam=v.slice(0,-2), vnw=w[2]||w[0], U={nl:`${isNl(w)}Bij ${i(vnw)} is de uitgang ${b("-"+UIT[p])}: ${stam} + ${UIT[p]} = ${b(ok)}.`,ru:`${isNl(w)}С ${i(vnw)} окончание ${b("-"+UIT[p])}: ${stam} + ${UIT[p]} = ${b(ok)}.`};
    if(nl) U.nl=`${Cap(nl[1])} is ${i(v)}. ${U.nl}`, U.ru=`${Cap(nl[2])} – ${i(v)}. ${U.ru}`;
    return g=>{ g=g.replace(/^(je |j'|tu |il |elle |on |nous |vous |ils |elles )/,""); if(!g||g===plat(ok)) return U;
      if(kaal(g)===kaal(ok)) return plus(U,"Controleer de tekens op de letters.","Проверь знаки над буквами."); if(g===plat(v)) return plus(U,"Dat is de infinitief. Die moet je nog vervoegen.","Это инфинитив. Его ещё нужно проспрягать.");
      const ander=nl&&D.er.find(e=>e[0]!==v&&VNW.some((_,q)=>plat(er(e[0],q))===g||plat(e[0])===g)); if(ander) return plus(U,`${i(ander[0])} betekent ${ander[1]}.`,`${i(ander[0])} значит «${ander[2]}».`);
      const q=[0,1,3,4,5].find(q=>plat(er(v,q))===g); if(q!==undefined) return plus(U,`Dat is de vorm bij ${i(VNW[q])}.`,`Это форма для ${i(VNW[q])}.`);
      if(kaal(g).startsWith(kaal(stam))) return plus(U,"De stam is juist, de uitgang niet.","Основа верная, окончание нет."); if(kaal(g).endsWith(UIT[p])&&kaal(g).slice(0,2)===kaal(stam).slice(0,2)) return plus(U,"De uitgang is juist. Kijk nog eens naar de stam.","Окончание верное. Посмотри ещё раз на основу.");
      return U } }
  const ER={
    // окончание: выбрать форму
    kies(vorig){ const v=anders(D.er,vorig&&vorig.e), w=wie(w=>!naam(w)&&erP(v[0]).includes(w[1])&&(!vorig||w[1]!==vorig.p)), z=een(v[3]), ok=er(v[0],w[1]), o=meng([ok,...trek(erP(v[0]).map(p=>er(v[0],p)).filter((x,n,L)=>x!==ok&&L.indexOf(x)===n),3)]); return {e:v,p:w[1],v:fr(zinFr(w,v[0],z)),onder:v[0],o,fr:1,ok,lab:br(zinFr(w,v[0],z,"…")),uit:uitEr(w,v[0])} },
    // имя вместо местоимения: решить, кто это, и написать
    wie(vorig){ const k=vorig?(vorig.k+1)%4:int(0,3), v=anders(D.er,vorig&&vorig.e), p=[2,5,3,4][k]===3&&!erP(v[0]).includes(3)?5:[2,5,3,4][k], w=een(D.wie.filter(w=>naam(w)&&w[1]===p)), z=een(v[3].filter(z=>passe(w,z)).concat(v[3].every(z=>!passe(w,z))?v[3]:[])), ok=er(v[0],p); return {k,e:v,...schrijf("fr",`${fr(zinFr(w,v[0],z))} (${v[0]})`,ok,`${zinFr(w,v[0],z,"…")} (${v[0]})`,uitEr(w,v[0]),metVnw(w,ok))} },
    // значение
    betekenis(vorig){ return vertaal(D.er.filter(e=>e[4]),vorig) },
    // всё вместе: перевести и написать форму
    samen(vorig){ const v=anders(D.er.filter(e=>e[4]),vorig&&vorig.e), w=wie(w=>erP(v[0]).includes(w[1])&&(!vorig||w[1]!==vorig.p)), z=een(v[3].filter(z=>passe(w,z)).concat(v[3].every(z=>!passe(w,z))?v[3]:[])), ok=er(v[0],w[1]); return {e:v,p:w[1],...schrijf("fr",`${fr(zinFr(w,v[0],z))} (${v[1]})`,ok,`${zinFr(w,v[0],z,"…")} (${v[1]})`,uitEr(w,v[0],v),metVnw(w,ok))} },
    toets(){ const q=(m,s,x)=>({...x,stap:s}), a=ER.kies(), c=ER.wie({k:int(0,3)}), d=ER.wie({k:c.k,e:c.e}), g=ER.betekenis(), h=ER.samen({e:g.e}); let k; do k=ER.samen({e:h.e,p:h.p}); while(k.e===g.e); return [q(0,0,a),q(0,1,c),q(0,1,d),q(0,2,g),q(0,3,h),q(0,3,k)] } };
  function vertaal(L,vorig){ const v=anders(L,vorig&&vorig.e), k=vorig?1-vorig.k:0, r=trek(L.filter(e=>e!==v),3), nl=een(v[1].split(", ")), U=()=>({nl:`${i(v[0])} betekent ${b(v[1])}.`,ru:`${i(v[0])} – ${b(v[2])}.`}), uit=g=>{ const a=r.find(e=>e[0]===g||e[1]===g); return a?plus(U(),`${i(a[0])} betekent ${a[1]}.`,`${i(a[0])} – ${a[2]}.`):U() };
    return k?{e:v,k,v:`Wat betekent ${b(fr(v[0]))}?`,o:meng([v[1],...r.map(e=>e[1])]),ok:v[1],lab:`${v[0]} betekent`,uit}:{e:v,k,v:`Welk werkwoord betekent ${b(nl)}?`,o:meng([v[0],...r.map(e=>e[0])]),fr:1,ok:v[0],lab:`${nl} in het Frans`,uit} }

  // Глаголы типа partir: в единственном числе последняя буква основы пропадает
  function uitPa(w,v,nl){ const p=w[1], ok=pa(v,p), kort=v.slice(0,-3), lang=v.slice(0,-2), vnw=w[2]||w[0], l=lang.slice(-1), t=p<3?"sst"[p]:UIT[p], U=p<3?{nl:`${isNl(w)}Enkelvoud: de ${b(l)} valt weg. ${kort} + ${t} = ${b(ok)}.`,ru:`${isNl(w)}Единственное число: буква ${b(l)} пропадает. ${kort} + ${t} = ${b(ok)}.`}:{nl:`${isNl(w)}Meervoud: de ${b(l)} blijft staan. ${lang} + ${t} = ${b(ok)}.`,ru:`${isNl(w)}Множественное число: буква ${b(l)} остаётся. ${lang} + ${t} = ${b(ok)}.`};
    if(nl) U.nl=`${Cap(nl[1])} is ${i(v)}. ${U.nl}`, U.ru=`${Cap(nl[2])} – ${i(v)}. ${U.ru}`;
    return g=>{ g=g.replace(/^(je |tu |il |elle |on |nous |vous |ils |elles )/,""); if(!g||g===ok) return U; if(g===v) return plus(U,"Dat is de infinitief. Die moet je nog vervoegen.","Это инфинитив. Его ещё нужно проспрягать.");
      const ander=nl&&D.pa.find(e=>e[0]!==v&&(g===e[0]||VNW.some((_,q)=>pa(e[0],q)===g))); if(ander) return plus(U,`${i(ander[0])} betekent ${ander[1]}.`,`${i(ander[0])} значит «${ander[2]}».`);
      if(new RegExp(`^${lang}(is|it|issons|issez|issent)$`).test(g)) return plus(U,"Zo gaat finir. Bij deze zes werkwoorden schrijf je geen i.","Так спрягается finir. У этих шести глаголов буквы i нет."); if(new RegExp(`^${lang}ir`).test(g)) return plus(U,"Dat is niet de tegenwoordige tijd.","Это не настоящее время.");
      if(p<3&&[lang+"s",lang+"t",lang+"e",lang+"es"].includes(g)) return plus(U,`Je liet de ${b(l)} staan.`,`Буква ${b(l)} осталась лишней.`); if(p>2&&[kort+"ons",kort+"ez",kort+"ent"].includes(g)) return plus(U,`Je bent de ${b(l)} vergeten.`,`Пропущена буква ${b(l)}.`);
      const q=[0,2,3,4,5].find(q=>pa(v,q)===g); if(q!==undefined) return plus(U,q===0?`Dat is de vorm bij ${i("je")} en ${i("tu")}.`:`Dat is de vorm bij ${i(VNW[q])}.`,q===0?`Это форма для ${i("je")} и ${i("tu")}.`:`Это форма для ${i(VNW[q])}.`); return U } }
  const zPa=(w,v)=>een(v[3].filter(z=>passe(w,z)));
  const PA={
    betekenis(vorig){ return vertaal(D.pa,vorig) },
    enkel(vorig){ const v=anders(D.pa,vorig&&vorig.e), w=wie(w=>w[1]<3&&(!vorig||w[1]!==vorig.p)), z=zPa(w,v), ok=pa(v[0],w[1]); return {e:v,p:w[1],...schrijf("fr",`${fr(zinFr(w,v[0],z))} (${v[0]})`,ok,`${zinFr(w,v[0],z,"…")} (${v[0]})`,uitPa(w,v[0]),metVnw(w,ok))} },
    // из единственного во множественное: буква возвращается
    meer(vorig){ const v=anders(D.pa,vorig&&vorig.e), p=anders([0,1,2],vorig&&vorig.p), [a,m]=p===2?een([["il","ils"],["elle","elles"]]):[["je","nous"],["tu","vous"]][p], W=x=>D.wie.find(w=>w[0]===x), z=een(v[3]), w=W(m), ok=pa(v[0],p+3); return {e:v,p,...schrijf("fr",`${fr(zinFr(W(a),v[0],z,b(pa(v[0],p))))}<br>→ ${fr(zinFr(w,v[0],z))}`,ok,`${zinFr(W(a),v[0],z,pa(v[0],p))} → ${Cap(m)} …`,uitPa(w,v[0]),metVnw(w,ok))} },
    samen(vorig){ const v=anders(D.pa,vorig&&vorig.e), w=wie(w=>!vorig||w[1]!==vorig.p), z=zPa(w,v), ok=pa(v[0],w[1]), nl=v[1].split(", ")[0]; return {e:v,p:w[1],...schrijf("fr",`${fr(zinFr(w,v[0],z))} (${nl})`,ok,`${zinFr(w,v[0],z,"…")} (${nl})`,uitPa(w,v[0],v),metVnw(w,ok))} },
    toets(){ const V=meng(D.pa), q=(s,f,v)=>{ let x; do x=f(); while(x.e!==v); return {...x,stap:s} }; return [q(0,()=>PA.betekenis(),V[0]),q(1,()=>PA.enkel(),V[1]),q(1,()=>PA.enkel(),V[2]),q(2,()=>PA.meer(),V[3]),q(3,()=>PA.samen(),V[4]),q(3,()=>PA.samen(),V[5])] } };

  // ---------- de stam ----------
  const dubbel=s=>/(aa|ee|oo|uu)[^aeiou]+$/.test(s); // loop, geef
  function uitStam([inf,ok],soort){ const l=ok.slice(-1), k=(/(aa|ee|oo|uu)/.exec(ok)||[])[0], half=inf.slice(0,-2), eind=/[vz]en$/.test(inf)?inf.slice(-3,-2):"";
    const V={gewoon:()=>/[dt]$/.test(ok)?[`Laat -en weg. De ${b(l)} blijft staan: ik ${b(ok)}.`,`Убери -en. Буква ${b(l)} остаётся: ik ${b(ok)}.`]:/[aeiou]?e[lnr]$/.test(ok)?[`Laat -en weg. Er blijft één e: ik ${b(ok)}.`,`Убери -en. Остаётся одна e: ik ${b(ok)}.`]:[`Laat -en weg: ik ${b(ok)}.`,`Убери -en: ik ${b(ok)}.`],
      klank:()=>dubbel(ok)?[`Je hoort een lange ${b(k[0])}. Dan schrijf je twee letters: ik ${b(ok)}.`,`Звук ${b(k[0])} долгий, поэтому две буквы: ik ${b(ok)}.`]:[`De klank is kort. Op het einde staat er maar één ${b(l)}: ik ${b(ok)}.`,`Звук короткий. На конце только одна ${b(l)}: ik ${b(ok)}.`],
      vz:()=>{ const a=dubbel(ok); return [`Op het einde wordt ${b(eind)} een ${b(l)}${a?`, en de lange ${b(k[0])} schrijf je met twee letters`:""}: ik ${b(ok)}.`,`На конце ${b(eind)} превращается в ${b(l)}${a?`, а долгую ${b(k[0])} пишут двумя буквами`:""}: ik ${b(ok)}.`] },
      twee:()=>{ const [s,d]=ok.split(" "); return [`Dit werkwoord heeft twee delen: ${b(d)} en ${inf.slice(d.length)}. Het eerste deel gaat naar achteren: ik ${b(ok)}.`,`Глагол из двух частей: ${b(d)} и ${inf.slice(d.length)}. Первая часть уходит в конец: ik ${b(ok)}.`] },
      bijz:()=>[inf==="zijn"?`Een bijzonder werkwoord: ik ${b(ok)}.`:`Een bijzonder werkwoord. Hier valt alleen de ${b("n")} weg${/aan$/.test(inf)?`, en er blijft één ${b("a")}`:""}: ik ${b(ok)}.`,inf==="zijn"?`Особый глагол: ik ${b(ok)}.`:`Особый глагол. Уходит только ${b("n")}${/aan$/.test(inf)?`, и остаётся одна ${b("a")}`:""}: ik ${b(ok)}.`]}[soort](), U={nl:V[0],ru:V[1]};
    return g=>{ g=g.replace(/^ik /,""); if(!g||g===ok) return U; if(g===inf) return plus(U,"Dat is nog de infinitief.","Это ещё инфинитив."); if(g===ok+"t") return plus(U,"Dat is de vorm bij hij. De stam is de ik-vorm.","Это форма для hij. А основа – форма для ik.");
      if(soort==="twee"){ const [s,d]=ok.split(" "); return g===s?plus(U,`Je bent ${b(d)} vergeten.`,`Пропущена часть ${b(d)}.`):g===d+s?plus(U,"Zo staat het niet in een gewone zin.","В обычном предложении так не говорят."):U }
      if(eind&&g.endsWith(eind)) return plus(U,`Een woord eindigt niet op ${b(eind)}.`,`Слово не кончается на ${b(eind)}.`); if(soort==="klank"&&!dubbel(ok)&&g===half) return plus(U,"Je schreef twee letters op het einde.","На конце осталось две буквы.");
      if(dubbel(ok)&&g===ok.replace(/(aa|ee|oo|uu)/,k[0])) return plus(U,"Er ontbreekt een letter.","Не хватает одной буквы."); if(soort!=="bijz"&&g[0]===ok[0]&&g!==half) return plus(U,"Vergelijk met de infinitief: de andere letters veranderen niet.","Сравни с инфинитивом: остальные буквы не меняются."); return U } }
  const stamV=(e,soort)=>({e,soort,...schrijf("nl",`${b(e[0])} → ik ${gat}`,e[1],`${e[0]} → ik …`,uitStam(e,soort),["ik "+e[1]])});
  const ST={
    gewoon:vorig=>stamV(anders(D.stam.gewoon,vorig&&vorig.e),"gewoon"),
    klank(vorig){ const k=vorig?1-vorig.k:int(0,1); return {k,...stamV(een(D.stam.klank.filter(e=>dubbel(e[1])===!!k)),"klank")} },
    vz(vorig){ const k=vorig?1-vorig.k:int(0,1); return {k,...stamV(anders(D.stam.vz.filter(e=>/v/.test(e[0].slice(-3))===!!k),vorig&&vorig.e),"vz")} },
    mix(vorig){ const L=["bijz","twee","bijz","klank","twee","vz"], n=vorig?vorig.n+1:0, s=L[n%6]; return {n,...stamV(anders(D.stam[s],vorig&&vorig.e),s)} },
    toets(){ const S=D.stam, K=d=>S.klank.filter(e=>dubbel(e[1])===d), q=(e,s,n)=>({...stamV(e,s),stap:n}), v=een(S.vz); return meng([q(een(S.gewoon),"gewoon",0),q(een(K(true)),"klank",1),q(een(K(false)),"klank",1),q(v,"vz",2),q(een(S.bijz),"bijz",3),q(een(S.twee),"twee",3)]) } };

  // ---------- onderwerp en persoonsvorm ----------
  const eigen=s=>/^[A-Z]/.test(s), klein=s=>eigen(s)?s:s[0].toLowerCase()+s.slice(1);
  function bouw(vorig,f=()=>1){ const F=anders(D.zin.filter(f),vorig&&vorig.F), mv=kans()<.5, soort=kans()<.4?"w":"g", O=D.O[mv?"m":"s"], S=een(O[soort]), [e,m,T,o,p,eind,welk,ev]=F; return {F,mv,soort,S,pv:mv?m:e,ander:mv?e:m,T:een(T),o,p,eind,welk,ev} }
  const rest=(z,...weg)=>[["T",z.T],["o",z.o],["p",z.p]].filter(([k])=>!weg.includes(k)).map(x=>x[1]).concat(z.eind||[]).join(" ");
  const zinNl=(z,eerst,S=z.S)=>eerst==="S"?`${Cap(S)} ${z.pv} ${rest(z)}.`:`${Cap(z[eerst])} ${z.pv} ${S} ${rest(z,eerst)}.`, janee=(z,S=z.S,pv=z.pv)=>`${Cap(pv)} ${S} ${rest(z)}?`;
  const vraagO=z=>`Wie ${z.F[0]}${z.eind?" "+z.eind:""}?`;
  const ND={
    pv(vorig){ const k=vorig?(vorig.k+1)%3:0, z=bouw(vorig,F=>k===2?!F[5]:F[5]), eerst=een(vorig&&vorig.eerst==="S"?["T","p","o"]:["S","T","p","o"]), tekst=zinNl(z,eerst), O=z.eind?[z.pv,z.eind,z.T,...(z.soort==="w"?[z.S]:[z.o.split(" ")[1]])]:[z.pv,z.T,z.o.split(" ")[1],...(z.soort==="w"?[z.S]:[])];
      return {k,F:z.F,eerst,z,v:`‘${tekst}’`,onder:"Wat is de persoonsvorm?",o:meng([...new Set(O)]),ok:z.pv,lab:`persoonsvorm: ${tekst}`,uit:g=>{ const vr=janee(z,z.S,b(z.pv)), a=z.eind&&g===z.eind, U={nl:`Maak een ja-neenvraag: ‘${vr}’ Het eerste woord is de persoonsvorm.`,ru:`Сделай вопрос с ответом «да» или «нет»: ‘${vr}’ Первое слово и есть persoonsvorm.`};
        return a?plus(U,`${i(Cap(z.eind))} staat op het einde en verandert niet als het onderwerp verandert.`,`${i(Cap(z.eind))} стоит в конце и не меняется, когда меняется подлежащее.`):g&&g!==z.pv?plus(U,`${i(Cap(g))} is geen werkwoord.`,`${i(Cap(g))} – не глагол.`):U }} },
    ond(vorig){ const L=["T","o","p"], eerst=vorig?L[(L.indexOf(vorig.eerst)+1)%3]:een(L), z=bouw(vorig), tekst=zinNl(z,eerst);
      return {F:z.F,eerst,z,v:`‘${tekst}’`,onder:"Wat is het onderwerp?",o:meng([z.S,klein(z.T),z.o,z.p]),ok:z.S,lab:`onderwerp: ${tekst}`,uit:uitOnd(z)} },
    // вопрос с вопросительным словом: чаще всего подлежащее стоит за глаголом, но бывает и само вопросительное слово
    vraagw(vorig){ const k=vorig?(vorig.k+1)%5:int(0,4), z=bouw(vorig); if(k===2||k===4){ const w=k===2?"wie":een(["welke leerling","wie van jullie"]), tekst=`${Cap(w)} ${z.F[0]} ${rest(z)}?`; return {F:z.F,k,z,v:`‘${tekst}’`,onder:"Wat is het onderwerp?",o:meng([w,z.T,z.o,z.p]),ok:w,lab:`onderwerp: ${tekst}`,uit:()=>({nl:`Wie ${z.F[0]}${z.eind?" "+z.eind:""}? Dat weten we niet: dat vraagt de zin juist. Het onderwerp is ${b(w)} zelf.`,ru:`Кто это делает? Неизвестно, об этом и спрашивают. Значит, подлежащее – само вопросительное слово: ${b(w)}.`})} }
      const w=k===0?"wanneer":k===1?"waar":een(["wat",z.welk]), weg=k===0?"T":k===1?"p":"o", tekst=`${Cap(w)} ${z.pv} ${z.S} ${rest(z,weg)}?`, over=[["T",z.T],["o",z.o],["p",z.p]].filter(x=>x[0]!==weg).map(x=>x[1]);
      return {F:z.F,k,z,v:`‘${tekst}’`,onder:"Wat is het onderwerp?",o:meng([z.S,w,...over]),ok:z.S,lab:`onderwerp: ${tekst}`,uit:g=>{ const U={nl:`Geef een antwoord: ‘${zinNl(z,"S",b(z.S))}’ ${vraagO(z)} ${b(Cap(z.S))}.`,ru:`Ответь на вопрос: ‘${zinNl(z,"S",b(z.S))}’ ${vraagO(z)} ${b(Cap(z.S))}.`}; return g===w?plus(U,`${i(Cap(w))} vraagt naar iets anders: ${z[weg]}.`,`${i(Cap(w))} спрашивает о другом: ${z[weg]}.`):U }} },
    wgz(vorig){ const L=["W","WG","Z"], ok=vorig?L[(L.indexOf(vorig.ok)+int(1,2))%3]:een(L); if(ok==="Z"){ const [s,w]=een(D.z), ding=/^(Alles|Wat)/.test(s), p=een(D.zp.filter(x=>!!x[1]===ding))[0]; return {v:`‘<u>${s}</u>, ${p}.’`,ok,o:["W","WG","Z"],kort:1,onder:"Het onderwerp is onderstreept. Is het een woord (W), een woordgroep (WG) of een zin (Z)?",lab:`W, WG of Z: ${s}`,uit:()=>({nl:`In dit onderwerp staat een werkwoord: ${b(w)}. Dan is het een zin (Z).`,ru:`Внутри этого подлежащего есть глагол: ${b(w)}. Значит, это предложение (Z).`})} }
      let z; do z=bouw(vorig); while((z.soort==="w")!==(ok==="W")||vorig&&vorig.S===z.S); const eerst=een(["S","T","p"]), s=eerst==="S"?Cap(z.S):z.S, tekst=zinNl(z,eerst,z.S).replace(s,`<u>${s}</u>`), n=z.S.split(" ").length;
      return {F:z.F,S:z.S,v:`‘${tekst}’`,ok,o:["W","WG","Z"],kort:1,onder:"Het onderwerp is onderstreept. Is het een woord (W), een woordgroep (WG) of een zin (Z)?",lab:`W, WG of Z: ${z.S}`,uit:()=>ok==="W"?{nl:`${i(Cap(z.S))} is één woord: W.`,ru:`${i(Cap(z.S))} – одно слово: W.`}:{nl:`${i(Cap(z.S))}: ${n} woorden, en er staat geen werkwoord in. Dat is een woordgroep (WG).`,ru:`${i(Cap(z.S))}: слов ${n}, глагола среди них нет. Это группа слов (WG).`}} },
    toets(){ const q=(s,x)=>({...x,stap:s}), a=ND.pv(), c=ND.pv({k:1,F:a.F,eerst:"S"}), d=ND.ond({eerst:een(["T","p"]),F:c.F}), g=ND.vraagw({k:een([-1,0,2]),F:d.F}), h=ND.vraagw({k:1,F:g.F}), w=ND.wgz(); return [q(0,a),q(0,c),q(1,d),q(2,g),q(2,h),q(3,w)] } };
  function uitOnd(z){ return g=>{ const U={nl:`Ja-neenvraag: ‘${janee(z,b(z.S))}’ Achter de persoonsvorm staat het onderwerp: ${b(z.S)}.`,ru:`Вопрос с ответом «да» или «нет»: ‘${janee(z,b(z.S))}’ Сразу за глаголом стоит подлежащее: ${b(z.S)}.`};
    return g===klein(z.T)?plus(U,`${i(Cap(g))} zegt wanneer.`,`${i(Cap(g))} говорит, когда.`):g===z.p?plus(U,`${i(Cap(g))} zegt waar.`,`${i(Cap(g))} говорит, где.`):g===z.o?plus(U,`${vraagO(z)} Niet ${i(g)}.`,`${vraagO(z)} Не ${i(g)}.`):U } }

  // ---------- степени сравнения: D.trap, правила – таблица на школьном листе ----------
  const TRAP=["","vergrotende trap","overtreffende trap"], TRR=["","сравнительная степень","превосходная степень"], isMeest=k=>k==="st"||k==="isch"||k==="vd";
  function uitTr(k,e,t){ const w=e[0], ok=e[t], er=/([aeou])\1/.exec(w)?.[1], l=w.slice(-1), W=i(Cap(w));
    const U=k==="bijz"?{nl:`Dit woord leer je uit het hoofd: ${w}, ${t===1?b(e[1]):e[1]}, ${t===2?b(e[2]):e[2]}.`,ru:`Это слово-исключение, его запоминают: ${w}, ${t===1?b(e[1]):e[1]}, ${t===2?b(e[2]):e[2]}.`}
      :k==="vd"?{nl:`${W} is een voltooid deelwoord (${e[3]}). Dan schrijf je ${t===1?b("meer"):b("het meest")}: ${b(ok)}.`,ru:`${W} – причастие от глагола ${e[3]}. С ним пишут ${t===1?b("meer"):b("het meest")}: ${b(ok)}.`}
      :t===2&&isMeest(k)?{nl:`${W} eindigt op ${k==="isch"?"-isch":w.endsWith("sd")?"-sd":"-st"}. Dan schrijf je ${b("het meest")}: ${b(ok)}.`,ru:`${W} кончается на ${k==="isch"?"-isch":w.endsWith("sd")?"-sd":"-st"}. Тогда пишут ${b("het meest")}: ${b(ok)}.`}
      :t===2?{nl:`Het + ${w} + -st = ${b(ok)}. Aan ${i(w)} verandert er niets.`,ru:`Het + ${w} + -st = ${b(ok)}. В самом слове ${i(w)} ничего не меняется.`}
      :k==="r"?{nl:`${W} eindigt op -r. Dan komt er -der achter: ${w} + -der = ${b(ok)}.`,ru:`${W} кончается на -r. Тогда добавляют -der: ${w} + -der = ${b(ok)}.`}
      :k==="lang"?{nl:`Je hoort een lange ${er}. Voor -er schrijf je maar één ${er}: ${b(ok)}.`,ru:`Слышен долгий звук ${er}. Перед -er пишется только одна ${er}: ${b(ok)}.`}
      :k==="kort"?{nl:`Je hoort een korte ${w.slice(-2,-1)}. Voor -er schrijf je twee keer ${l}: ${b(ok)}.`,ru:`Слышен короткий звук ${w.slice(-2,-1)}. Перед -er пишутся две буквы ${l}: ${b(ok)}.`}
      :k==="f"?{nl:`Voor -er wordt de f een v${er?`, en je schrijft maar één ${er}`:""}: ${b(ok)}.`,ru:`Перед -er буква f превращается в v${er?`, и остаётся только одна ${er}`:""}: ${b(ok)}.`}
      :{nl:`Basisregel: ${w} + -er = ${b(ok)}.`,ru:`Основное правило: ${w} + -er = ${b(ok)}.`};
    return g=>{ g=g.replace(/^het /,"").replace(/ dan$/,""); if(!g||g===plat(ok).replace(/^het /,"")) return U; const m=/^(meest|meer) (.+)$/.exec(g), ander=plat(e[3-t]).replace(/^het /,"");
      if(g===ander) return plus(U,`Dat is de ${TRAP[3-t]}.`,`Это ${TRR[3-t]}.`); if(g===w) return plus(U,"Dat is de stellende trap.","Это положительная степень, само слово без изменений.");
      if(m&&m[1]==="meest"&&m[2]!==w&&/st$/.test(m[2])) return t===2&&isMeest(k)?plus(U,`${b("Het meest")} is genoeg: de uitgang -st komt er niet meer bij.`,`${b("Het meest")} уже достаточно, окончание -st больше не нужно.`):plus(U,`${b("Meest")} en ${b("-st")} schrijf je nooit samen.`,`${b("Meest")} и ${b("-st")} вместе не пишут никогда.`); if(m&&m[1]==="meer"&&m[2]!==w&&/er$/.test(m[2])) return plus(U,`${b("Meer")} en ${b("-er")} schrijf je nooit samen.`,`${b("Meer")} и ${b("-er")} вместе не пишут никогда.`);
      if(m&&k!=="bijz"&&!(t===2&&isMeest(k)||k==="vd")) return plus(U,m[1]==="meer"?"Met meer werkt het alleen bij een voltooid deelwoord.":"Met het meest werkt het alleen na -sd, -st, -isch en bij een voltooid deelwoord.",m[1]==="meer"?"Meer нужно только у причастий.":"Het meest нужно только после -sd, -st, -isch и у причастий.");
      return U } }
  function vraagTr(k,e,t){ const ok=e[t], kaal_=ok.replace(/^het /,""); return {k,e,t,...schrijf("nl",`${b(e[0])} → ${t===1?`${gat} dan`:`het ${gat}`}`,ok,`${e[0]} → ${t===1?"… dan":"het …"}`,uitTr(k,e,t),t===1?[ok+" dan"]:[kaal_]),onder:`Schrijf de ${TRAP[t]}.`} }
  const uitTrap=(L,vorig,t)=>{ const had=vorig?vorig.had:[]; let k,e; do{ k=een(L); e=een(D.trap[k]) }while(had.includes(e)); return {...vraagTr(k,e,t),had:[...had,e].slice(-4)} }; // een woord komt niet terug binnen vier vragen
  const TR={
    basis(vorig){ const n=vorig?vorig.n+1:int(0,3); return {n,...uitTrap([["gewoon","r","gewoon","r"][n%4]],vorig,[2,1,1,2][n%4])} },
    spel(vorig){ const n=vorig?vorig.n+1:int(0,5); return {n,...uitTrap([["lang","kort","f"][n%3]],vorig,n%6===3||n%6===2?2:1)} },
    meest(vorig){ const n=vorig?vorig.n+1:int(0,5), [k,t]=[["st",2],["gewoon",2],["vd",1],["isch",2],["st",1],["vd",2]][n%6]; return {n,...uitTrap([k],vorig,t)} },
    bijz(vorig){ const n=vorig?vorig.n+1:0; return {n,...(n%3<2?uitTrap(["bijz"],vorig,int(1,2)):uitTrap(["lang","f","r","st","isch","vd"],vorig,int(1,2)))} },
    toets(){ const q=(s,k,t)=>({...uitTrap([k],null,t),stap:s}); return [q(0,een(["gewoon","r"]),2),q(0,"r",1),q(1,een(["lang","f"]),1),q(2,een(["st","isch"]),2),q(2,"vd",int(1,2)),q(3,"bijz",int(1,2))].map((x,n,L)=>n===0&&x.e===L[1].e?{...uitTrap(["gewoon"],null,2),stap:0}:x) } };

  // ---------- французские артикли: D.zn – слова, D.zl – предложения ----------
  const BEP=["le","la","l’","les"], ONB=["un","une","des"], H=/^h/i, vast=n=>klinker(n[0])||H.test(n[0]), onb=(n,mv)=>mv?"des":n[1]==="m"?"un":"une", bep=(n,mv)=>mv?"les":vast(n)?"l’":n[1]==="m"?"le":"la", woord=(n,mv)=>mv?n[2]:n[0];
  const nlW=(n,mv,s)=>s==="een"?mv?n[4]:"een "+n[3].replace(/^(de|het) /,""):s==="wie"?mv?"de "+n[4]:n[3]:mv?n[4]:n[3].replace(/^(de|het) /,"");
  // s: een – onbepaald, wie – bepaald, hou – na aimer, adorer, détester. Een fout tegen het soort lidwoord krijgt een ander antwoord dan een fout tegen het geslacht.
  function uitLw(n,mv,s,los){ const w=i(Cap(woord(n,mv))), B=s!=="een", ok=B?bep(n,mv):onb(n,mv), V=mv?{nl:`${w} is meervoud: ${b(ok)}.`,ru:`${w} – множественное число: ${b(ok)}.`}:B&&vast(n)?{nl:`${w} begint met een ${H.test(n[0])?"doffe h":"klinker"}: ${b(ok)}.`,ru:`${w} начинается с ${H.test(n[0])?"немой h":"гласной"}: ${b(ok)}.`}:{nl:`${w} is ${n[1]==="m"?"masculin":"féminin"}: ${b(ok)}.`,ru:`${w} – ${n[1]==="m"?"мужского":"женского"} рода: ${b(ok)}.`};
    const S=s==="hou"?{nl:"Na aimer, adorer en détester schrijf je le, la, l’ of les, ook als er in het Nederlands geen lidwoord staat.",ru:"После aimer, adorer, détester пишут le, la, l’ или les, даже если по-нидерландски артикля нет."}:B?{nl:`${i(Cap(nlW(n,mv,s).split(" ")[0]))} is een bepaald lidwoord. Kies le, la, l’ of les.`,ru:`${i(Cap(nlW(n,mv,s).split(" ")[0]))} – определённый артикль. Выбирай le, la, l’ или les.`}:mv?{nl:"Meervoud van een: in het Nederlands staat er niets, in het Frans des.",ru:"Множественное число от een: по-нидерландски артикля нет, а по-французски нужен des."}:{nl:`${i("Een")} is een onbepaald lidwoord. Kies un of une.`,ru:`${i("Een")} – неопределённый артикль. Выбирай un или une.`};
    return g=>{ if(los) return V; g=g.replace(/'/g,"’"); const soort=BEP.includes(g)?1:ONB.includes(g)?0:-1; if(g&&soort===(B?1:0)) return V; if(g&&soort>=0&&g===(B?onb(n,mv):bep(n,mv))) return {nl:`${S.nl} Hier dus ${b(ok)}.`,ru:`${S.ru} Значит, здесь ${b(ok)}.`}; return plus(V,S.nl,S.ru) } }
  const nietW=(L,niet)=>{ const K=L.filter(n=>!niet.includes(n)); return een(K.length?K:L) };
  // предложение: тег слова подбирает и рамку, и слово
  function zinLw(s,mv,niet,schr){ let n,t; if(s==="een"){ const k=een(["d","m","h","z","h"]); n=nietW(D.zn.filter(n=>n[6].includes(k)&&(!mv||n[2])&&(k!=="d"||!mv||n[6].includes("m"))),niet); t=een(D.zl.een[k]) } else if(s==="wie"){ n=nietW(D.zn.filter(n=>n[6].includes("w")&&(!mv||n[2])),niet); t=een(D.zl.wie[mv?"m":"e"]) } else { n=nietW(D.zn.filter(n=>n[6].includes(mv?"p":"q")),niet); t=een(D.zl.hou) }
    const B=s!=="een", ok=B?bep(n,mv):onb(n,mv), v=fr(t.replace("@",gat).replace("#",woord(n,mv)).replace(" ?","\u00a0?")), lab=t.replace("@","…").replace("#",woord(n,mv)), onder=nlW(n,mv,s), uit=uitLw(n,mv,s), stap=g=>{ const G=plat(g).replace(/'/g,"’"), S=BEP.includes(G)?1:ONB.includes(G)?0:-1; return S!==(B?1:0)?s==="hou"?3:2:!mv&&B&&vast(n)?1:0 };
    if(schr) return {n,mv,s,...schrijf("fr",v,ok,lab,uit,[`${ok}${ok==="l’"?"":" "}${woord(n,mv)}`]),onder,stap};
    const o=mv?["des","les",een(["un","une"]),een(["le","la"])]:vast(n)?["un","une","l’",een(["le","la"])]:["un","une","le","la"]; return {n,mv,s,v,onder,o:o.sort((a,b)=>[...ONB,...BEP].indexOf(a)-[...ONB,...BEP].indexOf(b)),vier:1,fr:1,ok,lab,uit:g=>uit(plat(g)),stap} }
  function losLw(B,mv,n){ const ok=B?bep(n,mv):onb(n,mv); return {n,mv,v:`${gat} ${fr(woord(n,mv))}`,groot:1,onder:nlW(n,mv,B?"wie":"een"),o:B?BEP:ONB,[B?"vier":"kort"]:1,fr:1,ok,lab:`… ${woord(n,mv)} (${nlW(n,mv,B?"wie":"een")})`,uit:uitLw(n,mv,B?"wie":"een",1)} }
  const TELB=()=>D.zn.filter(n=>n[2]);
  const had=q=>q?q.had:[], onthou=(vorig,q)=>({...q,had:[...had(vorig),q.n].slice(-5)});
  const LW={
    een(vorig){ const L=["m","f","mv","f","m"], c=vorig?vorig.c+1:int(0,4), k=L[c%5]; return onthou(vorig,{c,...losLw(false,k==="mv",nietW(TELB().filter(n=>k==="mv"||n[1]===k),had(vorig)))}) },
    de(vorig){ const L=["l","f","l","mv","m"], c=vorig?vorig.c+1:int(0,4), k=L[c%5]; return onthou(vorig,{c,...losLw(true,k==="mv",nietW(TELB().filter(n=>k==="mv"||(k==="l")===vast(n)&&(k==="l"||n[1]===k)),had(vorig)))}) },
    welk(vorig){ const c=vorig?vorig.c+1:int(0,4), [s,mv]=[["een",0],["wie",0],["een",1],["wie",1],["wie",0]][c%5]; return onthou(vorig,{c,...zinLw(s,!!mv,had(vorig))}) },
    hou(vorig){ const c=vorig?vorig.c+1:0, [s,mv]=[["hou",0],["een",0],["hou",1],["wie",0],["hou",0],["een",1]][c%6]; return onthou(vorig,{c,...zinLw(s,!!mv,had(vorig),1)}) },
    toets(){ const N=[], a=een(["m","f","f"]), c=een([vast,vast,n=>n[1]==="f"&&!vast(n)]), add=q=>{ N.push(q.n); return q }, los=(B,L,s)=>add({...losLw(B,false,nietW(L,N)),stap:s}); return [los(false,TELB().filter(f=>f[1]===a),0),los(true,TELB().filter(c),1),add(zinLw("een",kans(),N)),add(zinLw("wie",kans(),N)),add(zinLw("hou",false,N,1)),add(zinLw("hou",true,N,1))] } };

  Object.assign(X.MAAK,{erkies:ER.kies,erwie:ER.wie,ervert:ER.betekenis,ersamen:ER.samen,pavert:PA.betekenis,paenkel:PA.enkel,pameer:PA.meer,pasamen:PA.samen,stgewoon:ST.gewoon,stklank:ST.klank,stvz:ST.vz,stmix:ST.mix,ndpv:ND.pv,ndond:ND.ond,ndvraag:ND.vraagw,ndwgz:ND.wgz,trbasis:TR.basis,trspel:TR.spel,trmeest:TR.meest,trbijz:TR.bijz,lween:LW.een,lwde:LW.de,lwwelk:LW.welk,lwhou:LW.hou});
  Object.assign(X.TOETS,{er:ER.toets,partir:PA.toets,stam:ST.toets,onderwerp:ND.toets,trappen:TR.toets,lidwoord:LW.toets}); X.er=er; X.pa=pa;
})();
