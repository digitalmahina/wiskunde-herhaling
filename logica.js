// Special exercise figures. Keep the existing answer indices, draft and daily check.
function logica(root,o,title,d,save,submit,restart,finish){
  const m=o.model, rows=o.delen[0].rijen, line=m.kind==='line', code=m.kind==='lock';
  const ok=i=>rows[i].vakken[0].ok[0], done=d.s===2, retry=d.s===1;
  const slots=()=>line?d.order||'':d.g[0];
  const q=s=>root.querySelector(s), list=s=>[...root.querySelectorAll(s)];
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const btn=(id,label,style='',off=false)=>'<button type="button" class="'+style+'" data-do="'+id+'"'+(off?' disabled':'')+'>'+label+'</button>';
  const svg=(height,label,body)=>'<svg viewBox="0 0 360 '+height+'" role="img" aria-label="'+esc(label)+'">'+body+'</svg>';
  const path=(p,c='')=>'<path class="l '+c+'" d="'+p+'"/>';
  const txt=(x,y,s,c='')=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" class="'+c+'">'+esc(s)+'</text>';
  const dot=(x,y,r=4,c='p')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+c+'"/>';
  const feed=(good,s)=>'<div role="status" class="uit '+(good?'g':'r')+'"><p>'+(good?'Juist':'Niet juist')+'</p><p>'+s+'</p></div>';
  const intro='<div class="ask">'+o.delen[0].vraag.split('<br>').map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>';
  const header='<div class="kop"><b>Stap '+({lock:1,axis:2,line:3})[m.kind]+' van 3</b><div class="balk"><i style="width:'+({lock:33.33,axis:66.67,line:100})[m.kind]+'%"></i></div></div><h2>'+esc(title)+'</h2>';
  const options=(values,current,good,disabled=false)=>'<div class="keuze '+(values.length===4?'vier':'kort')+'">'+values.map((v,i)=>
    '<button type="button" data-choice="'+i+'" aria-pressed="'+(current===v)+'" class="'+(v===good?'goed':current===v&&good?'fout':'')+'"'+(disabled?' disabled':'')+'>'+esc(v)+'</button>').join('')+'</div>';
  const tip=()=>'<details class="hulp"><summary>Bekijk de uitleg</summary><p class="regel">'+esc(o.tip)+'</p></details>';
  const end=()=>'<div class="go">'+btn('restart','Opnieuw')+btn('finish','Verder','main')+'</div>';
  root.classList.add('logica');
  // The host handles marking, attempts and storage. This view only changes the draft.
  const topOfTask=()=>{if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:"start"})};
  function show(body){
    root.innerHTML=body;
    const actions={submit:()=>{submit();topOfTask()},restart,finish};
    list('[data-do]').forEach(b=>b.onclick=()=>actions[b.dataset.do]?.());
    if(retry&&root.querySelector('.uit.r')&&root.querySelector('[aria-pressed=true]')){
       root.querySelector('[aria-pressed=true]').classList.add('fout');
    }
    return actions;
  }
  function wheel(s){
    let g='<rect x="7" y="6" width="346" height="86" rx="14" class="slot"/>';
    g+=dot(49,49,29,'l act');
    for(let i=0;i<12;i++)g+='<path class="l act dun" transform="rotate('+30*i+' 49 49)" d="M49 25v4"/>';
    g+='<g class="wijzer" style="transform:rotate('+s.length*35+'deg)">'+path('M49 34v30M34 49h30','act')+dot(49,49,4)+'</g>';
    for(let i=0;i<4;i++){
      const x=117+i*64;
      g+='<rect class="slot '+(s[i]?'aan':'')+'" x="'+(x-25)+'" y="21" width="50" height="56" rx="9"/>';
      g+=txt(x,58,s[i]||'·','cijfer');
    }
    return svg(98,title+' '+s.split('').join(' '),g);
  }
  function lineData(s){
    const P={},op={};let labels='';
    for(let i=0;i<4;i++){
      const x=48+88*i,y=91-15*i,l=s[i];
      if(l){P[l]=[x,y];op[l]=i}
      labels+=dot(x,y,4.2,l?'p':'l dun')+txt(x,y+(i%2===0?-17:28),l||'?',l?'punt':'stil');
    }
    const a=[8,91+40*15/88],b=[352,46-40*15/88],len=Math.hypot(88,15);
    const base=path('M'+a.join(' ')+'L'+b.join(' '));
    return {P,lijnen:[{n:'a',op}],eind:{a:[a,b,[88/len,-15/len]]},laag:[360,132,base,labels],fig:svg(132,title+' '+s.split('').join(' '),base+labels)};
  }
  function place(){
    const s=slots(),full=s.length===4,wrong=retry&&d.f[0]===s;
    const undo='<div class="terug"><span class="soft small">'+esc(m.action)+'</span>'+btn('back',esc(m.back),'quiet',!s)+'</div>';
    let hint='';
    if(!line&&wrong){
      const [a,b,c]=[...s].map(Number),i=a+b!==m.sum?0:c!==m.factor*a?1:2;
      hint=feed(false,esc(m.hints[i]));
    }
    if(line&&full&&s!==m.order){
      const [a,b,c]=m.items.map(v=>s.indexOf(v));
      const i=a>b?0:!(a<b&&b<c)?1:2;
      hint=feed(false,esc(m.hints[i]));
    }
    const buttons='<div class="keuze vier">'+m.items.map((v,i)=>btn('pick'+i,line?'<i>'+esc(v)+'</i>':esc(v),'',s.includes(v))).join('')+'</div>';
    const acts=show(header+intro+'<div class="fig" aria-live="polite">'+(line?lineData(s).fig:wheel(s))+'</div>'+buttons+undo+hint+
      btn(line?'symbols':'submit',line?'Verder':'Controleer','main breed',!full||!!hint)+tip());
    function change(next){
      if(line)d.order=next;else d.g[0]=next;
      save();place();
    }
    acts.back=()=>change(s.slice(0,-1));
    acts.symbols=()=>{d.symbols=true;save();signs(0);topOfTask()};
    m.items.forEach((v,i)=>{
      const pick=()=>{if(!full&&!s.includes(v))change(s+v)};
      acts['pick'+i]=pick;
      const b=q('[data-do="pick'+i+'"]');b.draggable=!b.disabled;
      b.ondragstart=e=>e.dataTransfer.setData('text/plain',v);
    });
    q('.fig').ondragover=e=>e.preventDefault();
    q('.fig').ondrop=e=>{e.preventDefault();const i=m.items.indexOf(e.dataTransfer.getData('text/plain'));if(i>=0)acts['pick'+i]()};
  }
  const signed=x=>String(x).replace('-','−');
  function number(s){
    const n=Number(s.replace('−','-')),a=Math.abs(n),X=n=>180+31*n;
    let g=path('M10 58H350M340 52l10 6-10 6');
    if(s)g+='<path class="band" d="M180 58H'+X(n)+'"/>'+path('M'+X(n)+' 49 Q180 -16 '+X(-n)+' 49','act gestippeld');
    for(let i=-5;i<=5;i++)g+=path('M'+X(i)+' 53v10','dun')+txt(X(i),84,signed(i),'as'+(s&&i===n?' actt vet':''));
    if(!s)return svg(182,title,g+txt(180,133,m.action,'stil'));
    g+=dot(X(n),58,5)+dot(X(-n),58,6,'l act')+txt(180,18,'↔','actt vet');
    g+=txt(113,125,m.distance+' = '+a,'vet')+txt(113,155,'('+s+')² = '+n*n,'vet');
    for(let i=0;i<a;i++)for(let j=0;j<a;j++)g+='<rect class="blok" x="'+(285+(i-a/2)*15)+'" y="'+(136+(j-a/2)*15)+'" width="13" height="13" rx="2"/>';
    return svg(182,m.distance+' '+a+', ('+s+')² = '+n*n,g);
  }
  function axis(){
    const s=d.g[0],bad=retry&&s===d.f[0];
    const hint=bad?feed(false,esc(m.hints[s.includes('−')?1:0])):'';
    show(header+intro+'<div class="fig" aria-live="polite">'+number(s)+'</div>'+
      options(m.items,s,done?ok(0):'',done)+
      (done?feed(s===ok(0),esc(o.regel))+end():hint+btn('submit','Controleer','main breed',!s||bad)+tip()));
    list('[data-choice]').forEach((el,i)=>el.onclick=()=>{
      d.g[0]=m.items[i];save();axis();list('[data-choice]')[i].focus({preventScroll:true});
    });
  }
  function signs(j){
    const items=rows[j].vakken[0].opties, answer=d.g[j],given=d.f?.[j], locked=done||retry&&given===ok(j);
    const S=lineData(m.order);
    const obj=v=>v.length===1?{s:'punt',p:v}:{s:'lijnstuk',p:v[0],q:v[1]};
    const [x,z]=m.pairs[j].map(obj), pair={x,z,ok:ok(j)};
    const wasWrong=retry&&given!==ok(j),error=done?answer!==ok(j):wasWrong&&given===answer;
    let fig=S.fig,legend='',note='';
    if(wasWrong||done){
      fig=X.licht(S,pair);
      const key=(style,s)=>'<span class="'+style+'"><span>'+s+'</span></span>';
      legend='<div class="sleutel">'+key('band',X.html(z))+(fig.includes('op"')?key('op','ligt erop'):'')+(fig.includes('af"')?key('af','ligt er niet op'):'')+'</div>';
    }
    if(done)note=feed(!error,esc(m.explain[j]));
    else if(error){
      const wrongFamily='∈∉'.includes(given)!==(x.s==='punt');
      note=feed(false,esc(wrongFamily?m.rules[x.s==='punt'?0:1]:m.explain[j]));
    }
    const pips=rows.map((r,k)=>'<i class="'+(k===j?'nu ':'')+(done?(d.g[k]===ok(k)?'g':'r'):d.g[k]?'on':'')+'"></i>').join('');
    const top='<div class="kop"><b>'+esc(title)+'</b><span class="pips">'+pips+'</span><span class="soft small">'+(j+1)+' van '+rows.length+'</span></div>';
    const question='<div class="vraag groot">'+X.html(x)+' <span class="gat">…</span> '+X.html(z)+'</div>';
    const more=j<rows.length-1;
    const next=more?'next':done?'finish':'submit';
    const bar='<div class="selekt">'+(j||!d.s?btn('prev','Terug'):'')+
      btn(next,more||done?'Verder':'Controleer','main',!done&&(!answer||error))+'</div>';
    const actions=show(top+'<div class="fig">'+fig+'</div>'+legend+question+options(items,answer,done?ok(j):'',locked)+note+bar+
      (done?btn('restart','Opnieuw','quiet'):tip()));
    function move(k){d.at=k;save();signs(k);topOfTask()}
    actions.prev=()=>{if(j)move(j-1);else{d.symbols=false;save();place()}};
    actions.next=()=>move(j+1);
    list('[data-choice]').forEach((el,i)=>el.onclick=()=>{
      d.g[j]=items[i];save();signs(j);list('[data-choice]')[i].focus({preventScroll:true});
    });
  }
  if(line&&(d.symbols||d.s||d.g.some(Boolean)&&d.order===undefined)){
    const first=retry?d.g.findIndex((v,i)=>v!==ok(i)):0;
    signs(d.at??Math.max(0,first));
  }else if(line)place();
  else if(code&&done)show(header+'<div class="fig">'+wheel(slots())+'</div>'+feed(d.g[0]===ok(0),esc(o.regel))+end());
  else if(code)place();
  else axis();
}
