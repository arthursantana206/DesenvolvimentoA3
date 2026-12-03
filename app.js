const $=s=>document.querySelector(s),A=$('#app');
const ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* ---------- API (back-end Termoterapia) ---------- */
// Endereço da API. Para outro endereço, defina window.TERMO_API antes de carregar app.js.
const API=(window.TERMO_API||'http://localhost:3000/api').replace(/\/$/,'');
async function api(caminho,metodo='GET',corpo){
  let r;
  try{r=await fetch(API+caminho,{method:metodo,headers:corpo?{'Content-Type':'application/json'}:{},body:corpo?JSON.stringify(corpo):undefined})}
  catch(e){const x=new Error('Sem conexão com o servidor.');x.rede=true;throw x}
  if(r.status==204)return null;
  let d=null;try{d=await r.json()}catch(e){}
  if(!r.ok){const x=new Error((d&&d.erro)||'Erro '+r.status);x.status=r.status;throw x}
  return d;
}
const pid=()=>{const u=ld('t_user',null);return u&&u.role=='p'&&u.id?u.id:null};
const fmtData=iso=>new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const msgErro=e=>e.rede?'Sem conexão com o servidor. Tente de novo.':e.message;
const LIMPAR=['t_reg','t_lemb','t_chat','t_ult'];
const limparCache=()=>LIMPAR.forEach(x=>{try{localStorage.removeItem(x)}catch(e){}});
// Baixa os dados do paciente e guarda no cache local (mesmo formato que as telas já usam).
async function sync(){
  const id=pid();if(!id)return;
  try{
    const [p,rg,lb,ch]=await Promise.all([api(`/pacientes/${id}`),api(`/pacientes/${id}/registros`),api(`/pacientes/${id}/lembretes`),api(`/pacientes/${id}/chat`)]);
    sv('t_reg',rg.slice(0,20).map(r=>({id:r.id,t:r.recurso,d:r.dor,s:r.sintomas,w:fmtData(r.criadoEm)})));
    sv('t_lemb',lb.map(l=>({id:l.id,h:l.horario,k:l.recurso})));
    sv('t_chat',ch.map(m=>[m.remetente=='paciente'?1:0,m.texto]));
    sv('t_ult',p.ultimaOrientacao);
    draw();
  }catch(e){
    if(e.status==404){sv('t_user',null);limparCache();draw();say('Sua conta não foi encontrada. Entre novamente.')}
  }
}
const P={home:'M3 11l9-8 9 8M5 10v10h14V10',reg:'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 14l2 2 4-4',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',back:'M15 5l-7 7 7 7',ac:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v.5M8 10l4 1 4-1M12 11v3l-2 4M12 14l2 4',snd:'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18 7a7 7 0 0 1 0 10',bell:'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',doc:'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',trend:'M3 17l6-6 4 4 8-8M15 7h6v6',pin:'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',send:'M4 12l16-8-6 16-3-7z',th:'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z',chat:'M4 5h16v11H9l-5 4z',warn:'M12 3l10 18H2zM12 10v5M12 18v.5',snow:'M12 2v20M4 7l16 10M20 7L4 17',fl:'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/* ---------- espaços para imagens ---------- */
const FOTO='img/fundo-inicio.jpg'; // fotografia de fundo da tela inicial (coloque o arquivo em img/)
const IM={}; // imagens dos espaços, ex.: {cri:'img/cri.webp'}. Vazio = espaço reservado
const il=(n,w=88)=>`<span class="pi" data-slot="${n}" style="width:${w}px;height:${w}px">${IM[n]?`<img src="${IM[n]}" alt="">`:''}</span>`;
/* ---------- artigos científicos ---------- */
const TIPOS=['Revisão sistemática / meta-análise','Ensaio clínico randomizado','Estudo observacional','Diretriz clínica','Série ou relato de casos','Outro'],CERT=['Alta','Moderada','Baixa','Muito baixa','Não avaliada'];
const arts=()=>ld('t_art',[]),artFor=(k,c)=>arts().filter(a=>a.recs.includes(k)&&(!c||!a.conds.length||a.conds.includes(c)));
const lk=x=>{x=String(x||'').trim();return /^10\.\d{4,9}\/\S+$/.test(x)?'https://doi.org/'+x.replace(/"/g,'%22'):/^https?:\/\/\S+$/i.test(x)?x.replace(/"/g,'%22'):''};
/* ---------- conteúdo (docx / protótipo de baixa fidelidade) ---------- */
const R={cri:['Crioterapia superficial','f','frio superficial','Gelo, cold pack/gel e compressa fria.','Principal uso no MVP: analgesia e controle sintomático de curto prazo.'],
cal:['Calor superficial','c','calor superficial','Compressa quente, bolsa térmica e manta/almofada térmica.','Analgesia, rigidez e preparação para movimento em contextos selecionados.'],
cmp:['Criocompressão','f','frio superficial','Frio associado à compressão.','Relevante em alguns cenários pós-operatórios e musculoesqueléticos.'],
imf:['Imersão em água fria','f','frio superficial','Cold-water immersion / banho frio.','Recuperação pós-exercício e sintomas musculares, conforme o objetivo.'],
par:['Parafina','c','calor superficial','Banho de parafina.','Exemplo de modalidade para mão e articulações periféricas.'],
uss:['Ultrassom terapêutico','p','aquecimento profundo','Ultrassom contínuo e pulsado.','Permite separar efeito térmico de efeito predominantemente não térmico.'],
oc:['Diatermia por ondas curtas','p','aquecimento profundo','Ondas curtas contínuas/pulsadas.','Evidência apresentada de forma específica por condição.'],
rf:['Radiofrequência / TECAR','p','aquecimento profundo','Modalidades capacitivas e resistivas.','Evidência específica, sem pressupor superioridade sobre outras modalidades.']};
const O={ana:'Analgesia',ede:'Controle de edema',rig:'Redução de rigidez',mov:'Preparação para movimento',rec:'Recuperação pós-exercício',adm:'Amplitude de movimento',rel:'Conforto / relaxamento muscular'};
const C={oaj:['Osteoartrite de joelho','Joelho',['ana','rig','mov'],['cri','cal','uss']],lomb:['Lombalgia inespecífica','Coluna lombar',['ana','rel','rig'],['cal','cri']],
ent:['Entorse de tornozelo','Tornozelo',['ana','ede'],['cri','cmp']],doms:['Lesão muscular / DOMS','Músculo',['ana','rec'],['imf','cri']],
art:['Pós-operatório de artroplastia de joelho','Joelho',['ana','ede','adm'],['cri','cmp']],cerv:['Dor cervical inespecífica','Coluna cervical',['ana','rig'],['cal','uss']],
oam:['Osteoartrite de mão','Mão',['ana','rig'],['par','cal']],caps:['Capsulite adesiva de ombro','Ombro',['ana','adm'],['cal','uss','oc']],
man:['Tendinopatia do manguito rotador','Ombro',['ana'],['uss','cri','rf']],pos:['Pós-operatório musculoesquelético geral selecionado','Vários',['ana','ede'],['cri','cmp']]};
const SEG={f:'Conferir sensibilidade, circulação e integridade da pele. Evitar contato direto e prolongado com a pele.',c:'Conferir sensibilidade e risco térmico. Atenção em áreas com inflamação aguda.',p:'Precauções e contraindicações do equipamento: a preencher pela equipe de Fisioterapia.'};
const EX={cri:['Redução de dor em curto prazo','Efeito e relevância clínica variam conforme protocolo e desfecho'],cal:['Alívio sintomático e da rigidez em contextos selecionados','Não deve ser apresentado como tratamento isolado'],uss:['Mostrar somente o que os estudos da condição sustentam','Evidência específica por condição']};
const Q=[['Onde você sente o incômodo?',['Joelho','Costas','Ombro / pescoço','Mão / outro']],['Quando o incômodo começou?',['Há poucos dias (pancada, torção ou esforço)','Há semanas ou meses','Não lembro']],['Como está o local agora?',['Inchado, vermelho ou quente','Duro, tenso ou rígido','Nenhuma dessas']],['No local, você tem ferida aberta, dormência ou problema de circulação?',['Não','Sim','Não sei']]];
const decide=r=>r[3]!='Não'?'alerta':r[2][0]=='I'?'frio':r[2][0]=='D'?'calor':r[1].includes('poucos')?'frio':r[1].includes('semanas')?'calor':'alerta';
const ORI={frio:{n:'Frio',m:15,p:['Enrole a bolsa de gelo em uma toalha fina.','Sente ou deite de forma confortável e apoie a bolsa sobre o local.','Retire quando acabar o tempo e olhe a pele.'],a:'Nunca coloque o gelo direto na pele. Se a pele ficar muito branca, doer ou formigar, retire na hora.'},
calor:{n:'Calor',m:20,p:['Encha a bolsa com água morna, não fervendo, e enrole em uma toalha.','Sente ou deite de forma confortável e apoie a bolsa sobre o local.','Retire quando acabar o tempo e olhe a pele.'],a:'Não deixe direto na pele e não durma com a bolsa. Não use em local inchado ou com ferida. Se arder, retire na hora.'}};
const INF=[['O que é termoterapia?','É o uso de calor ou de frio para cuidar do corpo. Pode ajudar a aliviar a dor. O seu fisioterapeuta mostra qual usar.'],['Quando o frio costuma ajudar','Logo depois de uma pancada, torção ou esforço. Quando o local está inchado, vermelho ou quente.'],['Quando o calor costuma ajudar','Quando o local está duro, tenso ou rígido. Em dores que duram semanas ou meses.'],['Quando não usar sem falar com o profissional','Se tiver ferida aberta, dormência ou problema de circulação. Se a dor piorar. Se tiver dúvida.']];
/* ---------- acessibilidade ---------- */
const AC0={z:0,c:'n',b:0,s:0,rm:0,ff:0,big:0,ou:0},ZZ=[1,1.2,1.4,1.7];let ACC={...AC0,...ld('t_acc',{})};
function ap(){const d=document.documentElement;d.dataset.c=ACC.c;['b','s','rm','ff','big'].forEach(k=>d.toggleAttribute('data-'+k,!!ACC[k]));d.style.setProperty('--z',ZZ[ACC.z]);d.style.setProperty('--zn',Math.min(ZZ[ACC.z],1.15))}
ap();
const fala=()=>{try{speechSynthesis.cancel();const m=A.querySelector('main'),u=new SpeechSynthesisUtterance(m?m.innerText:'');u.lang='pt-BR';speechSynthesis.speak(u)}catch(e){say('Leitura em voz alta indisponível neste navegador.')}};
const rd=()=>{const m=$('main'),y=m?m.scrollTop:0;draw();const n=$('main');if(n)n.scrollTop=y};
/* ---------- estado ---------- */
let S={role:ld('t_role',null),s:'home',p:{},h:[],qi:0,ans:[],tm:null,left:0,run:false,toast:''},iv;
const go=(s,p={},push=1)=>{if(push)S.h.push([S.s,S.p]);S.s=s;S.p=p;draw()},tab=s=>{S.h=[];S.s=s;S.p={};draw()},back=()=>{const x=S.h.pop();if(x){S.s=x[0];S.p=x[1];draw()}else tab('home')};
const say=t=>{S.toast=t;draw();setTimeout(()=>{S.toast='';draw()},2200)};
const H=(t,b)=>`<header>${b?`<button class="ib" data-a="back" aria-label="Voltar">${ic('back')}</button>`:''}<h1>${t}</h1></header>`;
const NAV=r=>{const t=r=='p'?[['home','Início','home'],['trat','Tratamentos','reg'],['evo','Evolução','trend'],['acc','Acessib.','ac'],['perfil','Perfil','user']]:[['home','Buscar','search'],['art','Artigos','doc'],['evo','Evolução','trend'],['acc','Acessib.','ac'],['perfil','Perfil','user']];
return`<nav aria-label="Menu">${t.map(x=>`<button data-a="tab" data-v="${x[0]}" ${x[0]=='acc'?'aria-label="Acessibilidade"':''} ${S.s==x[0]?'aria-current="page"':''}>${ic(x[2])}${x[1]}</button>`).join('')}</nav>`};
const arcs=`<button class="bell" data-a="bell" aria-label="Lembretes">${ic('bell')}</button>`,E=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const reg=()=>ld('t_reg',[]),favs=()=>ld('t_fav',[]);
const artList=()=>{const q=(S.q||'').toLowerCase(),L=arts().filter(a=>(!S.fc||a.conds.includes(S.fc))&&(!S.fr||a.recs.includes(S.fr))&&(!q||[a.titulo,a.autores,a.revista,a.resumo].join(' ').toLowerCase().includes(q)));
return L.length?L.map(a=>`<button class="card artc" data-a="artopen" data-v="${a.id}"><b>${E(a.titulo)}</b><span class="meta">${E(a.autores)}${a.revista?' · '+E(a.revista):''}${a.ano?', '+a.ano:''}</span><span class="chips"><span class="pill">${E(a.tipo)}</span><span class="pill ${a.certeza=='Alta'?'g':a.certeza=='Não avaliada'?'':'o'}">Certeza: ${a.certeza}</span></span></button>`).join(''):arts().length?'<div class="ph">Nenhum artigo com esses filtros.</div>':`<div class="ph" style="text-align:center">${il('doc',96)}<br>Nenhum artigo ainda. Toque em "Adicionar artigo" para montar a biblioteca da equipe.</div>`};
/* ---------- telas ---------- */
const V={
role:()=>`<div class="role${S.foto?' foto':''}"${S.foto?` style="background-image:linear-gradient(180deg,rgba(18,41,74,.30) 0%,rgba(18,41,74,.92) 72%),url('${FOTO}')"`:''}><button class="aa ib" data-a="accopen" aria-label="Acessibilidade">Aa</button>${S.foto?'':'<div class="moon"></div><div class="sun"></div>'}<h1>Termoterapia</h1><p>Calor e frio com orientação segura, do consultório para casa.</p><button class="btn" data-a="role" data-v="p">Sou paciente</button><button class="btn s" data-a="role" data-v="f">Sou fisioterapeuta</button></div>`,
login:()=>{const p=S.role=='p';return`<main style="padding-top:16px"><div style="display:flex;justify-content:space-between"><button class="ib" data-a="swap" aria-label="Voltar">${ic('back')}</button><button class="ib" data-a="accopen" aria-label="Acessibilidade" style="font-weight:800">Aa</button></div><div style="text-align:center;margin-top:6px">${il(p?'th':'doc',88)}</div><h1 style="font-size:30px;margin:14px 0 4px">${p?'Entrar como paciente':'Entrar como fisioterapeuta'}</h1><p style="color:var(--mut);margin:0 0 16px">${p?'Crie seu acesso ou entre com sua conta para guardar seus registros.':'Identifique-se para acessar a busca clínica.'}</p>
<label class="l" for="ln">Nome</label><input class="in" id="ln" autocomplete="name">
<label class="l" for="le">E-mail</label><input class="in" id="le" type="email" autocomplete="email" inputmode="email">
${p?`<label class="l" for="lp">Senha</label><input class="in" id="lp" type="password" autocomplete="new-password">`:`<label class="chk"><input type="checkbox" id="gr" data-a="grad"> Já sou formado(a)</label><div id="cw" hidden><label class="l" for="lc">CREFITO</label><input class="in" id="lc" placeholder="Número do CREFITO"></div>`}
<div class="note" id="err" role="alert" hidden></div><button class="btn" data-a="login">Entrar</button><div class="note bl">${ic('info')}<span>${p?'Seus registros ficam salvos na sua conta, no servidor do app. A senha é guardada com proteção (hash).':'Protótipo: nada é enviado a um servidor e a senha não é guardada.'}</span></div></main>`},
acc:()=>{const a=ACC,sw=(k,t,d)=>`<button class="sw" role="switch" aria-checked="${!!a[k]}" data-a="tg" data-v="${k}"><span><b>${t}</b><small>${d}</small></span><i></i></button>`,ch=(t,items,cur,act)=>`<div class="card"><b>${t}</b><div class="chips" style="margin-top:10px">${items.map(x=>`<button class="chip ${cur==x[0]?'on':''}" aria-pressed="${cur==x[0]}" data-a="${act}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>`;
return (S.acc?`<header><button class="ib" data-a="accclose" aria-label="Voltar">${ic('back')}</button><h1>Acessibilidade</h1></header>`:H('Acessibilidade'))+`<main><p style="margin:0 0 12px;color:var(--mut)">Ajuste o app ao seu jeito. As mudanças valem na hora.</p>
${ch('Tamanho do texto',[[0,'Normal'],[1,'Grande'],[2,'Maior'],[3,'Máximo']],a.z,'zm')}${ch('Contraste',[['n','Padrão'],['h','Alto contraste'],['d','Escuro de alto contraste']],a.c,'ct')}
${sw('b','Texto em negrito','Letras mais grossas.')}${sw('s','Mais espaço entre letras e linhas','Ajuda na leitura.')}${sw('ff','Fonte de leitura fácil','Letras mais distintas entre si.')}${sw('big','Botões maiores','Mais fácil de tocar.')}${sw('rm','Reduzir animações','Tira os movimentos da tela.')}${sw('ou','Botão "Ouvir" em todas as telas','Lê o conteúdo da tela em voz alta.')}
<button class="btn s" data-a="ouv">Testar leitura em voz alta</button><button class="btn s" data-a="accreset">Restaurar padrão</button><div class="note bl">${ic('info')}<span>As escolhas ficam salvas neste aparelho.</span></div></main>`},
home_p:()=>`<main><div class="hero">${arcs}<div class="heroil">${il('th',64)}</div><h1>Olá, ${E((ld('t_user',{}).nome||'paciente').split(' ')[0])}!</h1><p>Seu cuidado na palma da mão.</p></div><div class="acts">
<button class="act" data-a="go" data-v="tri"><span class="ib o">${ic('th')}</span><span><b>Termoterapia</b>Orientações para o seu tratamento</span></button>
<button class="act b" data-a="go" data-v="reg"><span class="ib">${ic('reg')}</span><span><b>Registro do tratamento</b>Acompanhe suas sessões</span></button>
<button class="act b" data-a="go" data-v="inf"><span class="ib">${ic('info')}</span><span><b>Informações</b>Conteúdos confiáveis e simples</span></button>
<button class="act" data-a="chat"><span class="ib">${ic('chat')}</span><span><b>Fale com seu profissional</b>Conexão direta e segura</span></button></div>
<div class="note bl">${ic('info')}<span>O app não substitui uma nova avaliação com o seu fisioterapeuta.</span></div></main>`,
tri:()=>{const q=Q[S.qi];return H('Triagem rápida',1)+`<main><p style="margin:0">Pergunta ${S.qi+1} de 4</p><div class="bar"><i style="width:${(S.qi+1)*25}%"></i></div><h2 class="q">${q[0]}</h2>${q[1].map(o=>`<button class="opt" data-a="ans" data-v="${o}">${o}</button>`).join('')}</main>`},
alerta:()=>H('Antes de começar',1)+`<main><div class="card" style="text-align:center"><div style="margin-bottom:8px;display:flex;justify-content:center">${il('alerta',96)}</div><h2 style="font-size:26px">Fale com um fisioterapeuta antes de usar calor ou frio</h2><p>Pelas suas respostas, o uso por conta própria pode não ser seguro. Ferida aberta, dormência, problema de circulação ou dúvida pedem avaliação.</p></div><button class="btn" data-a="find">Encontrar fisioterapeuta próximo</button><button class="btn s" data-a="retri">Refazer a triagem</button></main>`,
ori:()=>{const k=S.p.k,o=ORI[k],tot=o.m*60,m=Math.floor(S.left/60),s=String(S.left%60).padStart(2,'0'),col=k=='frio'?'var(--bl)':'var(--or)',c=2*Math.PI*78;
return H('Orientação',1)+`<main><div class="banner ${k=='calor'?'c':''}" data-slot="${k=='frio'?'gelo':'cal'}">${IM[k=='frio'?'gelo':'cal']?`<img src="${IM[k=='frio'?'gelo':'cal']}" alt="">`:''}</div><div style="display:flex;gap:14px;align-items:center">${il(k=='frio'?'cri':'cal',72)}<span class="pill ${k=='calor'?'o':''}">${o.n} · ${o.m} minutos</span></div><div class="ring"><svg width="190" height="190" viewBox="0 0 190 190" role="img" aria-label="Tempo restante"><circle cx="95" cy="95" r="78" fill="none" stroke="var(--line)" stroke-width="14"/><circle cx="95" cy="95" r="78" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-S.left/tot)}" transform="rotate(-90 95 95)"/></svg><div class="t">${m}:${s}<small>restantes</small></div></div>
<button class="btn" data-a="timer">${S.run?'Pausar':S.left<tot&&S.left>0?'Continuar':S.left==0?'Sessão concluída — reiniciar':'Iniciar sessão'}</button>
<h2 style="font-size:20px;margin:18px 0 8px">O que você vai precisar</h2><div style="display:flex;gap:16px;margin-bottom:6px">${[[k=='frio'?'cri':'cal',k=='frio'?'Bolsa de gelo':'Bolsa térmica'],['toa','Toalha fina']].map(x=>`<div style="text-align:center;font-size:13px;font-weight:700">${il(x[0],64)}<br>${x[1]}</div>`).join('')}</div><h2 style="font-size:20px;margin:18px 0 10px">Passo a passo</h2><ol class="st">${o.p.map((t,i)=>`<li><b>${i+1}</b><span>${t}</span></li>`).join('')}</ol><div class="note">${ic('warn')}<span>${o.a}</span></div><button class="btn s" data-a="go" data-v="reg">Registrar como me senti</button></main>`},
reg:()=>{const L=reg(),sel=S.p.sel||[],tp=S.p.t||'';return H('Como me senti',S.h.length)+`<main><div class="card"><label class="l">Recurso usado</label><div class="chips" style="margin:6px 0 14px">${['Frio','Calor'].map(x=>`<button class="chip ${tp==x?'on':''}" data-a="rt" data-v="${x}">${x}</button>`).join('')}</div>
<label class="l">Sintomas após a aplicação</label><div class="chips" style="margin:6px 0 14px">${['Alívio','Vermelhidão','Formigamento','Dor aumentou','Ardência'].map(x=>`<button class="chip ${sel.includes(x)?'on':''}" aria-pressed="${sel.includes(x)}" data-a="sy" data-v="${x}">${x}</button>`).join('')}</div>
<label class="l" for="dor">Dor agora: <b id="dv">${S.p.d??3}</b> de 10</label><input id="dor" type="range" min="0" max="10" value="${S.p.d??3}" data-a="dor">
${sel.some(x=>x!='Alívio')?`<div class="note">${ic('warn')}<span>Retire o recurso. Se o sintoma continuar, procure o seu fisioterapeuta.</span></div>`:''}
<button class="btn" data-a="savereg" ${tp?'':'disabled'}>Salvar registro</button></div>
<h2 style="font-size:20px;margin:6px 0 8px">Seus registros</h2>${L.length?L.map(r=>`<div class="card"><b>${r.t}</b> · dor ${r.d}/10<br><span style="color:var(--mut);font-size:14px">${r.w}${r.s.length?' · '+r.s.join(', '):''}</span></div>`).join(''):`<div class="ph" style="text-align:center">${il('reg',80)}<br>Nenhum registro ainda. Salve o primeiro depois de uma sessão.</div>`}</main>`},
inf:()=>H('Informações',S.h.length)+`<main>${INF.map((x,i)=>`<details ${i==0?'open':''}><summary style="display:flex;align-items:center;gap:10px">${il(['th','cri','cal','alerta'][i],40)}${x[0]}</summary><p>${x[1]}</p></details>`).join('')}<div class="note">${ic('warn')}<span>A intensidade e o tempo de aplicação devem ser individualizados.</span></div></main>`,
perfil:()=>H('Perfil')+`<main><div class="card"><b>${E(ld('t_user',{}).nome||'')}</b> · ${S.role=='p'?'Paciente':'Fisioterapeuta'}<br><span style="color:var(--mut);font-size:14px">${E(ld('t_user',{}).email||'')}${ld('t_user',{}).crefito?' · CREFITO '+E(ld('t_user',{}).crefito):''}</span><p style="margin:6px 0 0;color:var(--mut)">${S.role=='p'?'Histórico salvo na sua conta.':'A versão profissional apoia o raciocínio clínico, sem substituir a avaliação do fisioterapeuta.'}</p></div><button class="btn s" data-a="swap">Trocar de perfil</button><button class="btn s" data-a="wipe">${S.role=='p'?'Apagar meus dados':'Apagar dados deste aparelho'}</button></main>`,
home_f:()=>{const c=S.p.c,cs=c&&C[c];return`<main><div class="hero">${arcs}<div class="heroil">${il('doc',64)}</div><h1>Olá, ${E((ld('t_user',{}).nome||'').split(' ')[0])}!</h1><p>Busca clínica: condição, objetivo, recurso e ficha.</p></div><div style="margin-top:-30px;position:relative" class="card">
<label class="l" for="sc">Condição clínica</label><select id="sc" data-a="cond"><option value="">Selecione…</option>${Object.entries(C).map(([k,v])=>`<option value="${k}" ${c==k?'selected':''}>${v[0]}</option>`).join('')}</select>
${cs?`<label class="l">Objetivo terapêutico</label><div class="chips" style="margin:6px 0 4px">${cs[2].map(o=>`<button class="chip ${S.p.o==o?'on':''}" data-a="obj" data-v="${o}">${O[o]}</button>`).join('')}</div>`:''}
<button class="btn" data-a="results" ${c&&S.p.o?'':'disabled'}>Ver recursos relacionados</button></div>
<h2 style="font-size:20px;margin:6px 0 8px">Ou buscar por recurso</h2><div class="grid2">${Object.entries(R).map(([k,v])=>`<button class="rc" data-a="go" data-v="ficha" data-k="${k}">${il(k,64)}<span>${v[0]}</span></button>`).join('')}</div>
${favs().length?`<h2 style="font-size:20px;margin:6px 0 8px">Favoritos</h2><div class="chips" style="margin-bottom:12px">${favs().map(k=>`<button class="chip" data-a="go" data-v="ficha" data-k="${k}">★ ${R[k][0]}</button>`).join('')}</div>`:''}
<button class="btn s" data-a="go" data-v="comp">Comparar dois recursos</button><div class="note" style="margin-top:16px">${ic('warn')}<span>Apoia a decisão clínica, mas não substitui avaliação, julgamento e responsabilidade profissional.</span></div></main>`},
res:()=>{const c=C[S.p.c],o=S.p.o,F=favs();return H('Resultados',1)+`<main><p style="margin:0 0 10px"><b>${c[0]}</b> → ${O[o]}</p>${c[3].map(k=>{const r=R[k],n=artFor(k,S.p.c).length,x=S.p.c=='oaj'&&o=='ana'&&EX[k];return`<div class="card res ${r[1]}" data-a="go" data-v="ficha" data-k="${k}" tabindex="0" role="button"><button class="fav ${F.includes(k)?'on':''}" data-a="fv" data-k="${k}" aria-label="Favoritar">${ic('star')}</button><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:none">${il(k,60)}</div><div style="flex:1;min-width:0"><h3>${r[0]}</h3><span class="pill">${n?n+(n>1?' artigos':' artigo')+' na biblioteca':'Evidência: consultar ficha'}</span>${x?`<p><b>Possível benefício:</b> ${x[0]}</p><p><b>Limitações:</b> ${x[1]}</p>`:`<p><b>Resultado por desfecho:</b> a preencher pela equipe.</p>`}<p><b>Segurança:</b> ${SEG[r[1]].split('. ')[0]}.</p></div></div></div>`}).join('')}<div class="note bl">${ic('info')}<span>Recursos sem evidência suficiente também aparecem, com essa indicação. O app não indica "o melhor recurso".</span></div></main>`},
ficha:()=>{const k=S.p.k,r=R[k],AR=artFor(k),f=favs().includes(k),ph='<div class="ph">A preencher pela equipe de Fisioterapia.</div>',D=(t,b,o)=>`<details ${o?'open':''}><summary>${t}</summary>${b}</details>`;
return H('Ficha científica',1)+`<main><div class="card res ${r[1]}"><button class="fav ${f?'on':''}" data-a="fv" data-k="${k}" aria-label="Favoritar">${ic('star')}</button><div style="display:flex;gap:14px;align-items:center">${il(k,84)}<div><h2 style="font-size:24px;padding-right:44px">${r[0]}</h2><p style="margin:6px 0 0;color:var(--mut)">Categoria: ${r[2]}</p></div></div></div>
${D('O que engloba',`<p>${r[3]}</p>`,1)}${D('Uso a contextualizar',`<p>${r[4]}</p>`,1)}${D('O que a evidência mostra',`<p>Resultado por condição e desfecho, nunca uma frase universal.</p>${AR.length?AR.map(a=>`<p><b>${E(a.titulo)}</b> (${a.ano||'s.d.'}): ${E(a.resumo||'Sem resumo.')}</p>`).join(''):ph}`,AR.length>0)}${D('Certeza da evidência',AR.length?`<div class="chips" style="margin-bottom:12px">${AR.map(a=>`<span class="pill">${E(a.autores.split(',')[0])} ${a.ano||''}: ${a.certeza}</span>`).join('')}</div>`:ph)}${D('Parâmetros usados nos estudos',`<p>Protocolos de pesquisa não são prescrição universal.</p>${ph}`)}${D('Segurança e precauções',`<p>${SEG[r[1]]}</p>`,1)}${D('Referências',AR.length?AR.map(a=>`<p><button class="chip" style="text-align:left;border-radius:14px" data-a="artopen" data-v="${a.id}">${E(a.autores)}. ${E(a.titulo)}. ${E(a.revista||'')} ${a.ano||''}</button></p>`).join(''):`<p>DOI/PubMed e data da última revisão.</p>${ph}`,AR.length>0)}<button class="btn s" data-a="artpre" data-k="${k}">Adicionar artigo para este recurso</button></main>`},
trat:()=>{const L=ld('t_lemb',[]),u=ld('t_ult',null);return H('Tratamentos')+`<main>${u?`<button class="act" data-a="orit" data-k="${u}"><span class="ib ${u=='calor'?'o':''}">${ic(u=='calor'?'fl':'snow')}</span><span><b>Última orientação: ${ORI[u].n}</b>${ORI[u].m} minutos · toque para abrir</span></button>`:''}<button class="btn" data-a="go" data-v="tri">Fazer nova triagem</button><button class="btn s" data-a="go" data-v="reg">Registrar como me senti</button><button class="btn s" data-a="go" data-v="inf">Informações sobre calor e frio</button>
<h2 style="font-size:20px;margin:18px 0 8px">Lembretes</h2><div class="card"><div style="display:flex;gap:8px"><input type="time" id="hr" value="08:00" aria-label="Horário" style="flex:1"><select id="lk" style="margin:0;flex:1" aria-label="Recurso"><option>Frio</option><option>Calor</option></select></div><button class="btn s" data-a="addl">Criar lembrete</button></div>${L.map((x,i)=>`<div class="card" style="display:flex;justify-content:space-between;align-items:center"><span><b>${x.h}</b> · ${x.k}</span><button class="chip" data-a="dell" data-v="${i}">Remover</button></div>`).join('')||'<div class="ph">Nenhum lembrete. Ficam salvos na sua conta e não disparam notificação nesta versão.</div>'}</main>`},
evo:()=>{if(S.role=='p'){const L=reg().slice().reverse(),n=L.length,xs=i=>20+i*(300/Math.max(n-1,1)),pts=L.map((r,i)=>xs(i)+','+(130-r.d*11)).join(' '),avg=n?(L.reduce((a,r)=>a+r.d,0)/n).toFixed(1):0,al=L.filter(r=>r.s.some(x=>x!='Alívio')).length;
return H('Evolução')+`<main>${n?`<div class="card"><b>Dor após cada sessão</b><svg viewBox="0 0 340 150" width="100%" role="img" aria-label="Gráfico de dor por sessão"><path d="M20 20H320M20 75H320M20 130H320" stroke="var(--line)"/><polyline points="${pts}" fill="none" stroke="var(--bl)" stroke-width="3" stroke-linejoin="round"/>${L.map((r,i)=>`<circle cx="${xs(i)}" cy="${130-r.d*11}" r="5" fill="var(--or)"/>`).join('')}</svg><span style="color:var(--mut);font-size:13px">Escala de 0 a 10. Mais baixo é melhor.</span></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[[n,'sessões'],[avg,'dor média'],[al,'com alerta']].map(x=>`<div class="card" style="text-align:center;margin:0"><h2>${x[0]}</h2><span style="font-size:13px;color:var(--mut)">${x[1]}</span></div>`).join('')}</div>`:`<div class="ph" style="text-align:center">${il('graf',96)}<br>Sem registros ainda. Salve como se sentiu depois de uma sessão para ver a sua evolução.</div><button class="btn" data-a="go" data-v="reg">Registrar como me senti</button>`}</main>`}
const N=ld('t_notas',[]);return H('Evolução clínica')+`<main><div class="card"><label class="l" for="np">Paciente (iniciais)</label><input id="np" style="width:100%;padding:12px;border:2px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);font:16px Figtree,system-ui,sans-serif;margin:6px 0 12px"><label class="l" for="nc">Condição</label><select id="nc">${Object.values(C).map(v=>`<option>${v[0]}</option>`).join('')}</select><label class="l" for="nr">Recurso</label><select id="nr">${Object.values(R).map(r=>`<option>${r[0]}</option>`).join('')}</select><label class="l" for="nt">Parâmetros e anotações</label><textarea id="nt" placeholder="Região, objetivo, parâmetros aplicados e resposta"></textarea><button class="btn" data-a="savenote">Salvar anotação</button></div>${N.map(x=>`<div class="card"><b>${E(x.p||'Paciente')}</b> · ${x.r}<br><span style="color:var(--mut);font-size:14px">${x.c} · ${x.w}</span><p style="margin:6px 0 0;font-size:14px">${E(x.t)}</p></div>`).join('')||'<div class="ph">Nenhuma anotação. Ficam só neste aparelho; não há integração com prontuário.</div>'}</main>`},
chat:()=>{const M=ld('t_chat',[[0,'Olá! Como foi a sessão de hoje?']]);return H('Seu fisioterapeuta',1)+`<main>${M.map(m=>`<div class="bub ${m[0]?'me':''}">${E(m[1])}</div>`).join('')}<div class="note bl">${ic('info')}<span>Protótipo: as respostas são simuladas. Em caso de dor forte ou piora, procure atendimento.</span></div></main><div class="comp"><input id="msg" placeholder="Escreva sua mensagem" aria-label="Mensagem"><button class="ib" data-a="send" aria-label="Enviar">${ic('send')}</button></div>`},
perto:()=>H('Fisioterapeutas próximos',1)+`<main><div class="note bl">${ic('info')}<span>Dados de exemplo. A lista real usará a sua localização e a queixa informada.</span></div>${(S.perto?S.perto.map(x=>[x.nome,x.especialidade,String(x.distanciaKm).replace('.',',')+' km']):[['Clínica Movimento','Fisioterapia ortopédica','1,2 km'],['Espaço Reabilita','Esportiva e pós-operatório','2,8 km'],['Fisio Coluna','Coluna e articulações','4,1 km']]).map(x=>`<div class="card"><div style="display:flex;gap:12px;align-items:center"><span class="ib" style="color:var(--bl)">${ic('pin')}</span><span><b>${x[0]}</b><br><span style="color:var(--mut);font-size:14px">${x[1]} · ${x[2]}</span></span></div><button class="btn s" data-a="chat">Entrar em contato</button></div>`).join('')}</main>`,
comp:()=>{const a=S.p.a||'cri',b=S.p.b||'cal',sel=(id,v)=>`<select data-a="cmp" id="${id}" aria-label="Recurso" style="margin:0">${Object.entries(R).map(([k,r])=>`<option value="${k}" ${k==v?'selected':''}>${r[0]}</option>`).join('')}</select>`;
return H('Comparar recursos',1)+`<main><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">${sel('ca',a)}${sel('cb',b)}</div>${[['Categoria',r=>r[2]],['O que engloba',r=>r[3]],['Uso a contextualizar',r=>r[4]],['Segurança',r=>SEG[r[1]]],['Evidência por condição',r=>'A preencher pela equipe.']].map(([t,f])=>`<div class="card"><label class="l">${t}</label><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:14px;margin-top:6px"><span>${f(R[a])}</span><span>${f(R[b])}</span></div></div>`).join('')}<div class="note bl">${ic('info')}<span>A comparação mostra diferenças, não indica o melhor recurso.</span></div></main>`},
art:()=>H('Artigos científicos')+`<main><p style="margin:0 0 10px;color:var(--mut)">Biblioteca da equipe: guarde os estudos que sustentam a escolha de cada recurso.</p>
<input class="in" type="search" id="aq" data-a="aq" placeholder="Buscar por título, autor ou assunto" aria-label="Buscar artigos" value="${E(S.q||'')}" style="margin-bottom:8px">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><select data-a="af" data-k="fc" aria-label="Filtrar por condição" style="margin:0"><option value="">Todas as condições</option>${Object.entries(C).map(([k,v])=>`<option value="${k}" ${S.fc==k?'selected':''}>${v[0]}</option>`).join('')}</select><select data-a="af" data-k="fr" aria-label="Filtrar por recurso" style="margin:0"><option value="">Todos os recursos</option>${Object.entries(R).map(([k,v])=>`<option value="${k}" ${S.fr==k?'selected':''}>${v[0]}</option>`).join('')}</select></div>
<div id="alist" style="margin-top:12px">${artList()}</div><button class="btn" data-a="artnew">Adicionar artigo</button><button class="btn s" data-a="go" data-v="artio">Importar ou exportar</button>
<div class="note bl">${ic('info')}<span>Os artigos ficam salvos neste aparelho. Use "Importar ou exportar" para compartilhar com o grupo.</span></div></main>`,
artf:()=>{const d=S.p.dr,F=(f,l,t='text',ph='')=>`<label class="l" for="f_${f}">${l}</label><input class="in" id="f_${f}" data-f="${f}" type="${t}" value="${E(d[f]||'')}" placeholder="${ph}">`,
ch=(f,items)=>`<div class="chips" style="margin:6px 0 14px">${items.map(([k,n])=>`<button class="chip ${d[f].includes(k)?'on':''}" aria-pressed="${d[f].includes(k)}" data-a="at" data-f="${f}" data-v="${k}">${n}</button>`).join('')}</div>`,
op=(f,arr)=>`<select class="in" id="f_${f}" data-f="${f}">${arr.map(x=>`<option ${d[f]==x?'selected':''}>${x}</option>`).join('')}</select>`;
return H(S.p.id?'Editar artigo':'Novo artigo',1)+`<main>${F('titulo','Título *')}${F('autores','Autores *','text','Sobrenome A, Sobrenome B')}${F('revista','Revista ou fonte')}${F('ano','Ano','number','2024')}${F('link','DOI ou link','text','10.xxxx/xxxxx ou https://...')}
<label class="l" for="f_tipo">Tipo de estudo</label>${op('tipo',TIPOS)}<label class="l" for="f_certeza">Certeza da evidência (opcional)</label>${op('certeza',CERT)}
<label class="l">Condições relacionadas</label>${ch('conds',Object.entries(C).map(([k,v])=>[k,v[0]]))}<label class="l">Recursos relacionados</label>${ch('recs',Object.entries(R).map(([k,v])=>[k,v[0]]))}
<label class="l" for="f_resumo">Principais resultados</label><textarea id="f_resumo" data-f="resumo" placeholder="Resuma o que o estudo encontrou, com as palavras da equipe">${E(d.resumo||'')}</textarea>
<label class="l" for="f_aplicacao">Como isso apoia a decisão clínica</label><textarea id="f_aplicacao" data-f="aplicacao" placeholder="Limites, população estudada e cuidados ao aplicar">${E(d.aplicacao||'')}</textarea>
<div class="note" id="err" role="alert" hidden></div><button class="btn" data-a="artsave">Salvar artigo</button></main>`},
artd:()=>{const a=arts().find(x=>x.id==S.p.id);if(!a)return H('Artigo',1)+'<main><div class="ph">Artigo não encontrado.</div></main>';const l=lk(a.link);
return H('Artigo',1)+`<main><div class="card"><h2 style="font-size:22px">${E(a.titulo)}</h2><p class="meta" style="margin:8px 0">${E(a.autores)}${a.revista?' · '+E(a.revista):''}${a.ano?', '+a.ano:''}</p><div class="chips"><span class="pill">${E(a.tipo)}</span><span class="pill ${a.certeza=='Alta'?'g':a.certeza=='Não avaliada'?'':'o'}">Certeza: ${a.certeza}</span></div>${l?`<a class="btn s" href="${l}" target="_blank" rel="noopener noreferrer">Abrir artigo</a>`:''}</div>
${a.resumo?`<details open><summary>Principais resultados</summary><p>${E(a.resumo)}</p></details>`:''}${a.aplicacao?`<details open><summary>Como apoia a decisão clínica</summary><p>${E(a.aplicacao)}</p></details>`:''}
${a.recs.length||a.conds.length?`<details open><summary>Relacionado a</summary><div class="chips" style="margin-bottom:12px">${a.recs.map(k=>`<button class="chip" data-a="go" data-v="ficha" data-k="${k}">${R[k][0]}</button>`).join('')}${a.conds.map(k=>`<span class="pill">${C[k][0]}</span>`).join('')}</div></details>`:''}
<button class="btn s" data-a="artedit" data-v="${a.id}">Editar</button><button class="btn s" data-a="artdel" data-v="${a.id}">${S.p.cf?'Toque de novo para excluir':'Excluir artigo'}</button></main>`},
artio:()=>H('Importar ou exportar',1)+`<main><p style="margin:0 0 8px;color:var(--mut)">Para compartilhar com o grupo, copie o texto abaixo e envie. Quem receber cola em "Importar".</p><label class="l" for="ex">Exportar</label><textarea id="ex" readonly>${E(JSON.stringify(arts(),null,1))}</textarea><button class="btn s" data-a="artcopy">Copiar</button>
<label class="l" for="im" style="display:block;margin-top:14px">Importar</label><textarea id="im" placeholder="Cole aqui o texto exportado"></textarea><div class="note" id="err" role="alert" hidden></div><button class="btn" data-a="artimp">Importar artigos</button></main>`,
fav:()=>{const F=favs();return H('Favoritos')+`<main>${F.length?F.map(k=>`<button class="act" data-a="go" data-v="ficha" data-k="${k}"><span><b>${R[k][0]}</b>${R[k][2]}</span></button>`).join(''):'<div class="ph">Toque na estrela de um recurso para guardá-lo aqui.</div>'}</main>`}
};
/* ---------- render ---------- */
function draw(){if(S.acc){A.innerHTML=V.acc();return}if(!S.role){A.innerHTML=V.role();return}const u0=ld('t_user',null);if(!u0||u0.role!=S.role||(S.role=='p'&&!u0.id)){A.innerHTML=V.login();return}const r=S.role,s=S.s;let k=s=='home'?'home_'+(r=='p'?'p':'f'):s;
const hasNav=!['tri','alerta','ori','res','ficha','chat','artf'].includes(s);
A.innerHTML=(V[k]?V[k]():'')+(hasNav?NAV(r):'')+(ACC.ou?`<button class="ouv" data-a="ouv" aria-label="Ouvir esta tela">${ic('snd')}</button>`:'')+(S.toast?`<div class="toast" role="status">${S.toast}</div>`:'')}
function stop(){clearInterval(iv);S.run=false}
A.addEventListener('click',async e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,v=t.dataset.v,k=t.dataset.k;
if(a=='fv'){e.stopPropagation();let F=favs();F=F.includes(k)?F.filter(x=>x!=k):[...F,k];sv('t_fav',F);draw();return}
if(a=='role'){S.role=v;sv('t_role',v);tab('home')}
else if(a=='tab'){stop();tab(v)}
else if(a=='back'){stop();if(S.s=='tri'&&S.qi>0){S.qi--;S.ans.pop();draw()}else back()}
else if(a=='go'){if(v=='tri'){S.qi=0;S.ans=[]}if(v=='ficha')go('ficha',{k});else go(v)}
else if(a=='chat')go('chat');
else if(a=='bell'){if(S.role=='p')tab('trat');else say('Sem novos alertas.')}
else if(a=='find'){go('perto');api('/fisioterapeutas-proximos').then(l=>{S.perto=l;if(S.s=='perto')draw()}).catch(()=>{})}
else if(a=='ans'){if(S.busy)return;S.ans.push(v);if(S.qi<3){S.qi++;draw()}else{S.busy=1;let d;
try{const r=await api(`/pacientes/${pid()}/triagem`,'POST',{respostas:S.ans});d=r.decisao}catch(err){d=decide(S.ans)}
S.busy=0;if(d=='alerta')go('alerta',{},0);else{sv('t_ult',d);S.left=ORI[d].m*60;go('ori',{k:d},0)}}}
else if(a=='retri'){S.qi=0;S.ans=[];go('tri',{},0)}
else if(a=='timer'){const tot=ORI[S.p.k].m*60;if(S.run){stop();draw();return}if(S.left==0)S.left=tot;S.run=true;iv=setInterval(()=>{S.left--;if(S.left<=0){S.left=0;stop();say('Tempo concluído. Retire o recurso e olhe a pele.')}else draw()},1000);draw()}
else if(a=='rt'){S.p.t=v;draw()}
else if(a=='sy'){const s=S.p.sel||[];S.p.sel=s.includes(v)?s.filter(x=>x!=v):[...s,v];draw()}
else if(a=='savereg'){const id=pid();if(!id){say('Entre com sua conta para salvar.');return}if(S.busy)return;S.busy=1;
try{const r=await api(`/pacientes/${id}/registros`,'POST',{recurso:S.p.t,sintomas:S.p.sel||[],dor:S.p.d??3}),g=r.registro,L=reg();
L.unshift({id:g.id,t:g.recurso,d:g.dor,s:g.sintomas,w:fmtData(g.criadoEm)});sv('t_reg',L.slice(0,20));S.p={};S.busy=0;say('Registro salvo.')}
catch(err){S.busy=0;say(msgErro(err))}}
else if(a=='obj'){S.p.o=v;draw()}
else if(a=='results'){go('res',{c:S.p.c,o:S.p.o})}
else if(a=='orit'){S.left=ORI[k].m*60;go('ori',{k})}
else if(a=='addl'){const id=pid();if(!id)return;
try{const l=await api(`/pacientes/${id}/lembretes`,'POST',{horario:$('#hr').value||'08:00',recurso:$('#lk').value}),L=ld('t_lemb',[]);
L.push({id:l.id,h:l.horario,k:l.recurso});L.sort((a,b)=>a.h.localeCompare(b.h));sv('t_lemb',L);draw()}catch(err){say(msgErro(err))}}
else if(a=='dell'){const id=pid(),L=ld('t_lemb',[]),x=L[+v];if(!id||!x)return;
try{await api(`/pacientes/${id}/lembretes/${x.id}`,'DELETE');L.splice(+v,1);sv('t_lemb',L);draw()}catch(err){say(msgErro(err))}}
else if(a=='send'){const x=$('#msg').value.trim(),id=pid();if(!x||!id||S.busy)return;S.busy=1;
try{const r=await api(`/pacientes/${id}/chat`,'POST',{texto:x}),M=ld('t_chat',[[0,'Olá! Como foi a sessão de hoje?']]);
r.forEach(m=>M.push([m.remetente=='paciente'?1:0,m.texto]));sv('t_chat',M);S.busy=0;draw()}catch(err){S.busy=0;say(msgErro(err))}}
else if(a=='savenote'){const N=ld('t_notas',[]);N.unshift({p:$('#np').value,c:$('#nc').value,r:$('#nr').value,t:$('#nt').value,w:new Date().toLocaleString('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})});sv('t_notas',N.slice(0,30));say('Anotação salva.')}
else if(a=='login'){const g=i=>$(i)?$(i).value.trim():'',n=g('#ln'),m=g('#le'),w=g('#lp'),gr=$('#gr')&&$('#gr').checked,c=g('#lc'),er=$('#err');let x='';
if(!n&&S.role!='p')x='Informe seu nome.';else if(!/^\S+@\S+\.\S+$/.test(m))x='Informe um e-mail válido.';else if(S.role=='p'&&w.length<6)x='A senha precisa ter ao menos 6 caracteres.';else if(S.role=='f'&&gr&&!c)x='Informe o número do CREFITO.';
if(x){er.textContent=x;er.hidden=false;return}
if(S.role=='p'){if(S.busy)return;S.busy=1;t.disabled=true;
try{const p=await api('/pacientes','POST',{nome:n,email:m,senha:w});limparCache();sv('t_user',{role:'p',id:p.id,nome:p.nome,email:p.email,crefito:''});S.busy=0;tab('home');sync()}
catch(err){S.busy=0;t.disabled=false;er.textContent=err.rede?'Não foi possível conectar ao servidor. Confira se a API está rodando.':err.message;er.hidden=false}}
else{sv('t_user',{role:'f',nome:n,email:m,crefito:gr?c:''});tab('home')}}
else if(a=='tg'){ACC[v]=ACC[v]?0:1;sv('t_acc',ACC);ap();rd()}
else if(a=='zm'){ACC.z=+v;sv('t_acc',ACC);ap();rd()}
else if(a=='ct'){ACC.c=v;sv('t_acc',ACC);ap();rd()}
else if(a=='accreset'){ACC={...AC0};sv('t_acc',ACC);ap();rd()}
else if(a=='accopen'){S.acc=1;draw()}
else if(a=='accclose'){S.acc=0;draw()}
else if(a=='ouv')fala();
else if(a=='artnew')go('artf',{dr:{conds:[],recs:[],tipo:TIPOS[0],certeza:CERT[4]}});
else if(a=='artpre')go('artf',{dr:{conds:[],recs:[k],tipo:TIPOS[0],certeza:CERT[4]}});
else if(a=='artopen')go('artd',{id:+v});
else if(a=='artedit'){const x=arts().find(y=>y.id==v);go('artf',{id:x.id,dr:JSON.parse(JSON.stringify(x))})}
else if(a=='at'){const d=S.p.dr,f=t.dataset.f;d[f]=d[f].includes(v)?d[f].filter(x=>x!=v):[...d[f],v];rd()}
else if(a=='artsave'){const d=S.p.dr,er=$('#err'),l=(d.link||'').trim();let x='';
if(!(d.titulo||'').trim())x='Informe o título.';else if(!(d.autores||'').trim())x='Informe os autores.';else if(d.ano&&!(+d.ano>=1900&&+d.ano<=2100))x='Ano inválido.';else if(l&&!lk(l))x='Use um DOI (10.xxxx/...) ou um link que comece com https://';
if(x){er.textContent=x;er.hidden=false;return}
const L=arts(),n={...d,id:S.p.id||Date.now(),titulo:d.titulo.trim(),autores:d.autores.trim(),ano:d.ano?+d.ano:null,link:l},i=L.findIndex(y=>y.id==n.id);if(i>=0)L[i]=n;else L.unshift(n);sv('t_art',L);back();say('Artigo salvo.')}
else if(a=='artdel'){if(!S.p.cf){S.p.cf=1;rd();return}sv('t_art',arts().filter(x=>x.id!=v));back();say('Artigo excluído.')}
else if(a=='artcopy'){try{navigator.clipboard.writeText($('#ex').value).then(()=>say('Copiado.'),()=>{$('#ex').select();say('Selecione o texto e copie.')})}catch(e){$('#ex').select()}}
else if(a=='artimp'){const er=$('#err');let L;try{L=JSON.parse($('#im').value)}catch(e){L=null}
if(!Array.isArray(L)||!L.length){er.textContent='Texto inválido. Cole exatamente o que foi exportado.';er.hidden=false;return}
const cur=arts(),ids=new Set(cur.map(x=>x.id)),ar=x=>Array.isArray(x)?x:[];let n=0;
L.forEach(x=>{if(!x||typeof x.titulo!='string'||!x.titulo.trim()||ids.has(x.id))return;const id=Number(x.id)||Date.now()+n;cur.unshift({id,titulo:x.titulo.slice(0,300),autores:String(x.autores||'').slice(0,300),revista:String(x.revista||'').slice(0,200),ano:+x.ano||null,link:lk(x.link)?String(x.link).trim():'',tipo:TIPOS.includes(x.tipo)?x.tipo:TIPOS[5],certeza:CERT.includes(x.certeza)?x.certeza:CERT[4],conds:ar(x.conds).filter(k=>C[k]),recs:ar(x.recs).filter(k=>R[k]),resumo:String(x.resumo||'').slice(0,3000),aplicacao:String(x.aplicacao||'').slice(0,3000)});ids.add(id);n++});
sv('t_art',cur);back();say(n+' artigo(s) importado(s).')}
else if(a=='swap'){stop();limparCache();S.role=null;sv('t_role',null);sv('t_user',null);draw()}
else if(a=='wipe'){const id=pid();if(id){try{await api(`/pacientes/${id}/dados`,'DELETE')}catch(err){say(msgErro(err));return}}['t_reg','t_fav','t_lemb','t_notas','t_chat','t_ult'].forEach(x=>{try{localStorage.removeItem(x)}catch(e){}});say(id?'Seus dados foram apagados.':'Dados apagados deste aparelho.')}
});
A.addEventListener('change',e=>{const t=e.target;if(t.dataset.f&&S.p.dr){S.p.dr[t.dataset.f]=t.value;return}if(t.dataset.a=='af'){S[t.dataset.k]=t.value;$('#alist').innerHTML=artList();return}if(t.dataset.a=='grad')$('#cw').hidden=!t.checked;else if(t.dataset.a=='cond'){S.p={c:t.value};draw()}else if(t.dataset.a=='cmp'){S.p={a:$('#ca').value,b:$('#cb').value};draw()}});
A.addEventListener('input',e=>{const t=e.target;if(t.dataset.a=='dor'){S.p.d=+t.value;$('#dv').textContent=t.value}if(t.dataset.f&&S.p.dr)S.p.dr[t.dataset.f]=t.value;if(t.dataset.a=='aq'){S.q=t.value;$('#alist').innerHTML=artList()}});
A.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.classList.contains('res'))e.target.click();if(e.key=='Enter'&&e.target.id=='msg')e.target.nextElementSibling.click()});
const _f=new Image();_f.onload=()=>{S.foto=1;if(!S.role&&!S.acc)draw()};_f.src=FOTO;
draw();
sync();
