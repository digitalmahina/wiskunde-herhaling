// Что появилось на сайте: знак на главной и в списке Extra. Список nieuw в bank/index.json ведёт Инструменты/выложить.mjs.
// На устройстве nieuws-v1: {"x/trappen":день}. Ключи: x/… – окно увидели в списке Extra, o/… – окно открыли, b/… – день увидели, t/… – страницу открыли.
// Знак пропадает, когда новое увидели или открыли, а сам по себе через неделю.
const NIEUWS=(()=>{ const KEY="nieuws-v1", WEEK=7, dag=()=>R.dn(R.today());
  const gezien=(...K)=>{ const G=R.read(KEY,{}), x=dag(), N=K.filter(k=>!G[k]); if(!N.length) return; for(const k in G) if(G[k]<x-30) delete G[k]; for(const k of N) G[k]=x; R.write(KEY,G) };
  // w – вид, k – по какому ключу судить: увидели (x) или открыли (o)
  const lijst=(ix,w,k=w)=>{ const G=R.read(KEY,{}), x=dag(); return (ix.nieuw||[]).filter(e=>e[0]===w&&!G[k+"/"+e[1]]&&x>=R.dn(e[2])&&x-R.dn(e[2])<WEEK) };
  // окна Extra, которых Лев ещё не проходил; k: x – для главной, o – для списка
  const ramen=(ix,k)=>{ const had=new Set(R.read(R.EXTRA,[]).map(a=>a[0])); return lijst(ix,"x",k).map(e=>e[1]).filter(id=>!had.has(id)&&(ix.extra||[]).some(e=>e[0]===id)) };
  const naam=(ix,id)=>{ const [b,th]=ix.extra.find(e=>e[0]===id)[1].split("/"), z=ix.zapas.find(z=>z.id===b); return {vak:z.vak,naam:z.themas.find(t=>t.id===+th).nl} };
  // карточки для главной: [{n, kop, taal, sub:[[строка, язык]], href, k – что отметить при нажатии}]; al – окна, которые и так стоят в делах на сегодня
  function kaarten(ix,al=[]){ const W=ramen(ix,"x").filter(id=>!al.includes(id)), N=W.map(id=>naam(ix,id)), L=[]; if(W.length===1) L.push({n:1,kop:N[0].naam,taal:R.taal(N[0].vak),sub:[[`Extra uitleg, ${R.VAK[N[0].vak]}`,"nl"]],href:"extra.html#u="+W[0],k:["x/"+W[0]]}); if(W.length>1) L.push({n:W.length,kop:`Extra uitleg: ${W.length} onderdelen`,taal:"nl",sub:N.map(x=>[x.naam,R.taal(x.vak)]),href:"extra.html",k:W.map(id=>"x/"+id)});
    for(const [,href,,tekst] of lijst(ix,"t")) L.push({n:1,kop:tekst,taal:"nl",sub:[],href,k:["t/"+href]}); return L }
  // Главная открыта давно, а на сайте появилось новое: проверяем, когда её снова видно, и раз в пять минут. Во время занятия страницу сами не перечитываем.
  function waak(meld){ let was=null, klaar=false; const kijk=async()=>{ if(klaar||document.hidden) return; try{ const r=await fetch("bank/index.json",{cache:"no-cache"}); if(!r.ok) return; const t=await r.text(); if(was===null) was=t; else if(t!==was){ klaar=true; R.les()?meld():location.reload() } }catch(e){} };
    kijk(); setInterval(kijk,300000); document.addEventListener("visibilitychange",kijk); addEventListener("pageshow",e=>{ if(e.persisted) kijk() }) }
  return {gezien,lijst,ramen,kaarten,waak} })();
