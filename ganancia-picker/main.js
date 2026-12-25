{
const $=id=>document.getElementById(id);
// b: un bipicking son 2 pedidos de $1.100
const DEF={n:1490,b:2200,s:80,d:97,p:25000,r:15.25};
// Pedidos anotados antes de que cada uno guardara su precio: valen las tarifas de ese
// entonces. No cambiar, aunque cambie DEF: alteraría los registros antiguos.
const ANTES={v:{n:1490,b:2200},s:80,d:97};
const clp=v=>'$'+Math.round(v).toLocaleString('es-CL');
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hoy=()=>ymd(new Date());
const load=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch(e){return f}};
// cada día o tarifa que cambia queda marcado para subir a PocketBase (sync.js)
const mark=k=>{const m=k.match(/^pk-(?:dia|pro)-(.+)$/);if(m)Sync.dia(m[1]);else if(k==='pk-tarifas')Sync.cfg()};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}mark(k)};
const del=k=>{try{localStorage.removeItem(k)}catch(e){}mark(k)};
const DS=['dom','lun','mar','mié','jue','vie','sáb'];
const MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const pct=v=>String(v).replace('.',',')+' %';

let tarifas={...DEF,...load('pk-tarifas',{})};
let job=load('pk-job','pick');
let tipo='n',fecha=hoy(),dia,pro,borrado=null,undoT;

const leer=()=>{dia=load('pk-dia-'+fecha,{pedidos:[],bono:0,modo:'auto'});dia.bp=bonoPed(dia);pro=load('pk-pro-'+fecha,null)};
// bono por pedido del día: vive en cada pedido (x); dia.bp lo recuerda mientras no hay pedidos
const bonoPed=d=>d.pedidos&&d.pedidos.length?+d.pedidos[d.pedidos.length-1].x||0:+d.bp||0;
const guardar=()=>save('pk-dia-'+fecha,dia);
const fdate=f=>{const [y,m,d]=f.split('-').map(Number);return new Date(y,m-1,d)};
const domingoDe=(f,d)=>d.modo==='dom'?true:d.modo==='sem'?false:fdate(f).getDay()===0;
const esDomingo=()=>domingoDe(fecha,dia);
const rateSku=()=>esDomingo()?tarifas.d:tarifas.s;
/* Cada pedido lleva congelado su precio al agregarlo: v (pedido), s y d (SKU lun–sáb y
   domingo) y x (bono). Cambiar las tarifas solo afecta a los pedidos que se agreguen después. */
const nuevoPedido=(t,k)=>({t,k,v:t==='b'?tarifas.b:tarifas.n,s:tarifas.s,d:tarifas.d,x:dia.bp});
const baseDe=p=>p.v??ANTES.v[p.t==='b'?'b':'n'];
const skuDe=(p,dom)=>dom?p.d??ANTES.d:p.s??ANTES.s;
// un bipicking son 2 pedidos: lleva el bono dos veces
const bonoDe=p=>(+p.x||0)*(p.t==='b'?2:1);
const valorEn=(p,dom)=>baseDe(p)+bonoDe(p)+p.k*skuDe(p,dom);
const valor=p=>valorEn(p,esDomingo());
const detalle=p=>clp(baseDe(p))+(bonoDe(p)?' + bono '+clp(bonoDe(p)):'')+' + '+p.k+' × '+clp(skuDe(p,esDomingo()));
// valor por SKU de los pedidos del día; sin pedidos, el de la tarifa actual
const skuDia=()=>[...new Set(dia.pedidos.length?dia.pedidos.map(p=>skuDe(p,esDomingo())):[rateSku()])].map(clp).join(' / ');
const proVal=p=>p&&p.on?(p.monto??tarifas.p)+(+p.bono||0):0;
const resPick=(f,d)=>{
 const dom=domingoDe(f,d),o={n:0,b:0,sku:0,tot:+d.bono||0};
 (d.pedidos||[]).forEach(p=>{p.t==='b'?o.b++:o.n++;o.sku+=p.k;o.tot+=valorEn(p,dom)});
 return o;
};

/* ── Frases para ella (frases.js) ──
   Frase del día: elegida por la fecha, así es la misma en todos los dispositivos.
   Sobre del mes: la nota del mes; se recuerda en este teléfono si ya la abrió. */
const diaDelAno=f=>{const d=fdate(f);return Math.round((d-new Date(d.getFullYear(),0,1))/864e5)};
const fraseDe=f=>typeof FRASES_DIA!=='undefined'&&FRASES_DIA.length?FRASES_DIA[(diaDelAno(f)+fdate(f).getFullYear())%FRASES_DIA.length]:'';
let sobreAbierto=false;
function renderSobre(){
 const ok=typeof NOTAS_MES!=='undefined'&&NOTAS_MES.length;
 document.querySelector('.sobre').hidden=!ok;if(!ok)return;
 const [y,m]=mesSel.split('-').map(Number),mes=MS[m-1],leida=load('pk-sobre-'+mesSel,false);
 $('sobreAbrir').hidden=sobreAbierto;$('sobreCarta').hidden=!sobreAbierto;
 $('sobreTit').textContent=(leida?'Tu nota de ':'Tienes una nota de ')+mes;
 $('sobreSub').textContent=leida?'Toca para volver a leerla':'Toca para abrirla';
 $('sobreEt').textContent='Una nota para ti · '+mes;
 $('sobreTxt').textContent=NOTAS_MES[(m-1)%NOTAS_MES.length];
 $('sobreFirma').textContent=typeof FIRMA!=='undefined'?FIRMA:'';
}

function render(){
 const pk=job==='pick';
 $('frase').textContent=fraseDe(fecha);
 $('jPick').setAttribute('aria-pressed',pk);$('jPro').setAttribute('aria-pressed',!pk);
 $('pPick').hidden=!pk;$('pPro').hidden=pk;
 $('tarifa').classList.toggle('pro',!pk);
 pk?renderPick():renderPro();
}
function renderPick(){
 const ps=dia.pedidos;
 const sub=ps.reduce((a,p)=>a+valor(p),0),bono=+dia.bono||0;
 $('total').textContent=clp(sub+bono);
 $('tarifa').textContent=(esDomingo()?'Domingo':'Lunes a sábado')+' · '+skuDia()+' por SKU'+(dia.bp?' · bono '+clp(dia.bp)+' por pedido':'')+(bono?' · bono del día '+clp(bono):'');
 $('s1').textContent=ps.length;$('s1l').textContent='pedidos';
 $('s2').textContent=ps.reduce((a,p)=>a+p.k,0);$('s2l').textContent='SKUs';
 $('s3').textContent=clp(ps.length?sub/ps.length:0);$('s3l').textContent='promedio por pedido';
 $('lN').textContent=clp(tarifas.n+dia.bp);$('lB').textContent=clp(tarifas.b+2*dia.bp);
 $('lista').innerHTML=ps.length?ps.map((p,i)=>`<li>
  <span class="n">${i+1}</span>
  <div><b>${p.t==='b'?'Bipicking':'Normal'}</b><small>${detalle(p)}</small></div>
  <div><span class="m">${clp(valor(p))}</span><input type="number" inputmode="numeric" min="0" value="${p.k}" data-i="${i}" aria-label="SKUs del pedido ${i+1}"></div>
  <button type="button" class="x" data-del="${i}" aria-label="Eliminar pedido ${i+1}">×</button>
 </li>`).join(''):'<div class="empty">Aún no hay pedidos este día.</div>';
 preview();
}
function proMes(ym){
 const [y,m]=ym.split('-').map(Number),nd=new Date(y,m,0).getDate(),out=[];
 for(let i=1;i<=nd;i++){const f=ym+'-'+pad(i),p=load('pk-pro-'+f,null);out.push({f,i,p})}
 return out;
}
function renderPro(){
 const on=!!(pro&&pro.on),v=proVal(pro);
 $('total').textContent=clp(v);
 $('tarifa').textContent=on?'Día trabajado · '+clp(pro.monto??tarifas.p)+(+pro.bono?' · bono '+clp(pro.bono):''):'Día no trabajado';
 $('proOn').setAttribute('aria-pressed',on);
 $('proOn').textContent=on?'✓ Trabajó este día':'No trabajó este día · tocar para marcar';
 $('proMonto').value=on?(pro.monto??tarifas.p):tarifas.p;
 $('proBono').value=on&&+pro.bono?pro.bono:'';
 $('proMonto').disabled=$('proBono').disabled=!on;
 const ym=fecha.slice(0,7),ds=proMes(ym),w=ds.filter(o=>o.p&&o.p.on);
 const bru=w.reduce((a,o)=>a+proVal(o.p),0);
 $('s1').textContent=w.length;$('s1l').textContent='días este mes';
 $('s2').textContent=clp(bru);$('s2l').textContent='bruto del mes';
 $('s3').textContent=clp(bru*(1-tarifas.r/100));$('s3l').textContent='líquido del mes';
 const [y,m]=ym.split('-').map(Number);
 $('calT').textContent=MS[m-1]+' '+y;
 const off=(new Date(y,m-1,1).getDay()+6)%7;
 $('cal').innerHTML=['L','M','M','J','V','S','D'].map(x=>`<span>${x}</span>`).join('')
  +'<i></i>'.repeat(off)
  +ds.map(o=>`<button type="button" data-f="${o.f}" class="${o.p&&o.p.on?'on':''}${o.f===fecha?' sel':''}" aria-pressed="${!!(o.p&&o.p.on)}" aria-label="${o.i} de ${MS[m-1]}">${o.i}</button>`).join('');
}
function toggleProDay(f){
 const p=load('pk-pro-'+f,null);
 if(p&&p.on)del('pk-pro-'+f);else save('pk-pro-'+f,{on:true,monto:tarifas.p,bono:0});
 if(f===fecha)pro=load('pk-pro-'+f,null);
}
function preview(){
 const k=parseInt($('skus').value,10);
 $('prev').textContent=Number.isFinite(k)&&k>=0
  ?'Este pedido te paga '+clp(valor(nuevoPedido(tipo,k)))
  :'Ingresa los SKUs para ver cuánto te paga el pedido.';
}
function setTipo(t){tipo=t;$('tNormal').setAttribute('aria-pressed',t==='n');$('tBi').setAttribute('aria-pressed',t==='b');preview()}
function syncConf(){
 $('cN').value=tarifas.n;$('cB').value=tarifas.b;$('cS').value=tarifas.s;$('cD').value=tarifas.d;$('cP').value=tarifas.p;$('cR').value=tarifas.r;
 $('bono').value=dia.bp||'';$('modo').value=dia.modo||'auto';
}

let mesSel=hoy().slice(0,7),mesRes=null;
function calcMes(){
 const [y,m]=mesSel.split('-').map(Number),nd=new Date(y,m,0).getDate(),dias=[];
 const K={pkD:0,n:0,b:0,sku:0,pk:0,prD:0,prBo:0,pr:0};
 for(let i=1;i<=nd;i++){
  const f=mesSel+'-'+pad(i),d=load('pk-dia-'+f,null),p=load('pk-pro-'+f,null);
  const pk=d&&((d.pedidos&&d.pedidos.length)||+d.bono)?resPick(f,d):null;
  const pr=proVal(p);
  if(pk){K.pkD++;K.n+=pk.n;K.b+=pk.b;K.sku+=pk.sku;K.pk+=pk.tot}
  if(pr){K.prD++;K.prBo+=+p.bono||0;K.pr+=pr}
  if(pk||pr)dias.push({f,pk:pk?pk.tot:0,pr,ped:pk?pk.n+pk.b:0,sku:pk?pk.sku:0});
 }
 const rt=v=>Math.round(v*tarifas.r/100);
 K.pkR=rt(K.pk);K.prR=rt(K.pr);K.pkL=K.pk-K.pkR;K.prL=K.pr-K.prR;
 K.br=K.pk+K.pr;K.rt=K.pkR+K.prR;K.liq=K.pkL+K.prL;
 return {y,m,dias,...K};
}
function renderMes(){
 renderSobre();
 const R=mesRes=calcMes(),pr=pct(tarifas.r),t=(id,v)=>$(id).textContent=v;
 t('mLiq',clp(R.liq));t('mLiq2',clp(R.liq));t('mBruto',clp(R.br));t('mRet','−'+clp(R.rt));t('mRetL','retención '+pr);
 const tot=R.br||1;
 $('bPk').style.width=R.pkL/tot*100+'%';$('bPr').style.width=R.prL/tot*100+'%';$('bRt').style.width=R.rt/tot*100+'%';
 t('pkLiq',clp(R.pkL));t('pkDias',R.pkD);t('pkPed',(R.n+R.b)+' ('+R.n+' normal · '+R.b+' bipicking)');t('pkSku',R.sku);
 t('pkProm',clp(R.pkD?R.pk/R.pkD:0));t('pkBr',clp(R.pk));t('pkRt','−'+clp(R.pkR));t('pkL',clp(R.pkL));
 t('prLiq',clp(R.prL));t('prDias',R.prD);t('prVal',clp(tarifas.p));t('prBo',clp(R.prBo));
 t('prBr',clp(R.pr));t('prRt','−'+clp(R.prR));t('prL',clp(R.prL));
 const max=Math.max(1,...R.dias.map(o=>o.pk+o.pr));
 $('dias').innerHTML=R.dias.length?R.dias.map(o=>{const d=fdate(o.f),s=o.pk+o.pr;return `<button type="button" class="d" data-f="${o.f}" data-j="${o.pk?'pick':'pro'}">
  <span>${DS[d.getDay()]} ${d.getDate()}</span>
  <span class="t" style="width:${Math.max(3,s/max*100)}%"><i style="background:var(--ink);width:${o.pk/s*100}%"></i><i style="background:var(--blue);width:${o.pr/s*100}%"></i></span>
  <span><em>${clp(s)}</em><small>${[o.pk?o.ped+' ped':'',o.pr?'promotora':''].filter(Boolean).join(' · ')}</small></span></button>`}).join('')
  :'<div class="empty">No hay nada anotado en '+MS[R.m-1]+'.</div>';
 const rows=[['Días trabajados',R.pkD,R.prD,'—'],['Bruto',clp(R.pk),clp(R.pr),clp(R.br)],['Retención '+pr,'−'+clp(R.pkR),'−'+clp(R.prR),'−'+clp(R.rt)],['Líquido',clp(R.pkL),clp(R.prL),clp(R.liq)]];
 $('tabla').innerHTML=rows.map((r,i)=>`<tr class="${i===2?'r':i===3?'f':''}">${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('');
}

function route(){
 const mes=location.hash==='#mes';
 $('vDia').hidden=mes;$('vMes').hidden=!mes;
 $('tabDia').removeAttribute('aria-current');$('tabMes').removeAttribute('aria-current');
 $(mes?'tabMes':'tabDia').setAttribute('aria-current','page');
 if(mes)renderMes();else render();
 window.scrollTo(0,0);
}

$('fecha').value=fecha;$('mes').value=mesSel;leer();syncConf();route();
addEventListener('hashchange',route);

const setJob=j=>{job=j;save('pk-job',j);render()};
$('jPick').onclick=()=>setJob('pick');
$('jPro').onclick=()=>setJob('pro');
$('tNormal').onclick=()=>setTipo('n');
$('tBi').onclick=()=>setTipo('b');
$('skus').oninput=preview;
$('form').onsubmit=e=>{
 e.preventDefault();
 const k=parseInt($('skus').value,10);
 if(!Number.isFinite(k)||k<0){$('skus').focus();return}
 dia.pedidos.push(nuevoPedido(tipo,k));guardar();
 $('skus').value='';render();$('skus').focus();
};
$('lista').oninput=e=>{
 const i=e.target.dataset.i;if(i==null)return;
 const k=parseInt(e.target.value,10);if(!Number.isFinite(k)||k<0)return;
 dia.pedidos[i].k=k;guardar();
 const li=e.target.closest('li'),p=dia.pedidos[i];
 li.querySelector('.m').textContent=clp(valor(p));
 li.querySelector('small').textContent=detalle(p);
 const ps=dia.pedidos,sub=ps.reduce((a,q)=>a+valor(q),0);
 $('total').textContent=clp(sub+(+dia.bono||0));
 $('s2').textContent=ps.reduce((a,q)=>a+q.k,0);
 $('s3').textContent=clp(sub/ps.length);
};
$('lista').onclick=e=>{
 const i=e.target.dataset.del;if(i==null)return;
 borrado={i:+i,p:dia.pedidos.splice(+i,1)[0]};guardar();render();
 $('undo').style.display='flex';clearTimeout(undoT);
 undoT=setTimeout(()=>{$('undo').style.display='none';borrado=null},6000);
};
$('undoBtn').onclick=()=>{
 if(!borrado)return;dia.pedidos.splice(borrado.i,0,borrado.p);borrado=null;
 guardar();render();$('undo').style.display='none';
};
$('fecha').onchange=()=>{fecha=$('fecha').value||hoy();leer();syncConf();render()};
$('proOn').onclick=()=>{toggleProDay(fecha);render()};
$('proMonto').oninput=()=>{if(!pro)return;const v=parseFloat($('proMonto').value);if(Number.isFinite(v)&&v>=0){pro.monto=v;save('pk-pro-'+fecha,pro);$('total').textContent=clp(proVal(pro))}};
$('proMonto').onchange=$('proBono').onchange=()=>render();
$('proBono').oninput=()=>{if(!pro)return;pro.bono=parseFloat($('proBono').value)||0;save('pk-pro-'+fecha,pro);$('total').textContent=clp(proVal(pro))};
$('cal').onclick=e=>{
 const b=e.target.closest('[data-f]');if(!b)return;
 const f=b.dataset.f;
 if(f!==fecha){fecha=f;$('fecha').value=f;leer();syncConf()}
 toggleProDay(f);render();
};
[['cN','n'],['cB','b'],['cS','s'],['cD','d'],['cP','p'],['cR','r']].forEach(([id,k])=>{
 $(id).oninput=()=>{const v=parseFloat($(id).value);if(Number.isFinite(v)&&v>=0){tarifas[k]=v;save('pk-tarifas',tarifas);render()}};
});
$('bono').oninput=()=>{
 // vale para todos los pedidos de esta fecha y reemplaza el antiguo bono único del día
 dia.bp=Math.max(0,parseFloat($('bono').value)||0);dia.bono=0;
 dia.pedidos.forEach(p=>{p.x=dia.bp});guardar();render()};
$('modo').onchange=()=>{dia.modo=$('modo').value;guardar();render()};
$('reset').onclick=()=>{tarifas={...DEF};save('pk-tarifas',tarifas);syncConf();render()};
let confirmar=false;
$('borrar').onclick=()=>{
 if(!confirmar){confirmar=true;$('borrar').textContent='¿Seguro? Toca de nuevo';setTimeout(()=>{confirmar=false;$('borrar').textContent='Borrar pedidos de este día'},4000);return}
 confirmar=false;$('borrar').textContent='Borrar pedidos de este día';
 dia.pedidos=[];guardar();render();
};
const copiar=async(btn,txt)=>{
 try{await navigator.clipboard.writeText(txt);btn.textContent='¡Copiado!'}catch(e){btn.textContent='No se pudo copiar'}
 setTimeout(()=>btn.textContent='Copiar resumen',2000);
};
$('copiar').onclick=()=>{
 const ps=dia.pedidos,sub=ps.reduce((a,p)=>a+valor(p),0),bono=+dia.bono||0;
 copiar($('copiar'),`Picker ${fecha}\nPedidos: ${ps.length} (${ps.filter(p=>p.t==='n').length} normal, ${ps.filter(p=>p.t==='b').length} bipicking)\nSKUs: ${ps.reduce((a,p)=>a+p.k,0)} a ${skuDia()}\n${dia.bp?'Bono por pedido: '+clp(dia.bp)+'\n':''}${bono?'Bono del día: '+clp(bono)+'\n':''}Total: ${clp(sub+bono)}`);
};
$('mes').onchange=()=>{mesSel=$('mes').value||hoy().slice(0,7);sobreAbierto=false;renderMes()};
$('sobreAbrir').onclick=()=>{sobreAbierto=true;try{localStorage.setItem('pk-sobre-'+mesSel,'true')}catch(e){}renderSobre();$('sobreGuardar').focus()};
$('sobreGuardar').onclick=()=>{sobreAbierto=false;renderSobre();$('sobreAbrir').focus()};
$('dias').onclick=e=>{
 const b=e.target.closest('[data-f]');if(!b)return;
 fecha=b.dataset.f;$('fecha').value=fecha;leer();syncConf();job=b.dataset.j;save('pk-job',job);location.hash='dia';
};
$('copiarMes').onclick=()=>{
 const R=mesRes||calcMes(),p=pct(tarifas.r);
 copiar($('copiarMes'),`Resumen ${MS[R.m-1]} ${R.y}\n\nPICKER (${R.pkD} días, ${R.n+R.b} pedidos, ${R.sku} SKUs)\nBruto: ${clp(R.pk)}\nRetención ${p}: −${clp(R.pkR)}\nLíquido: ${clp(R.pkL)}\n\nPROMOTORA (${R.prD} días)\nBruto: ${clp(R.pr)}\nRetención ${p}: −${clp(R.prR)}\nLíquido: ${clp(R.prL)}\n\nTOTAL\nBruto: ${clp(R.br)}\nRetención: −${clp(R.rt)}\nLíquido: ${clp(R.liq)}`);
};

// lo que llega del servidor reemplaza la copia local: se vuelve a leer y pintar
Sync.init({onPull(){
 tarifas={...DEF,...load('pk-tarifas',{})};leer();syncConf();
 if(location.hash==='#mes')renderMes();else render();
}});
}
