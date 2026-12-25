// Sincroniza o roteiro com a conta da familia. O app continua funcionando sem isto.
import {initializeApp} from './fb/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,GoogleAuthProvider,signInWithPopup,sendPasswordResetEmail,reauthenticateWithCredential,reauthenticateWithPopup,EmailAuthProvider} from './fb/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot,waitForPendingWrites} from './fb/firebase-firestore.js';
// nome proprio: a sessao fica separada da do CasuloPlay
const app=initializeApp({apiKey:"AIzaSyDniezmwJ-Z1aH5RNqnS1BiwIyQVhEDPJ8",authDomain:"personaltube-2e3f3.firebaseapp.com",projectId:"personaltube-2e3f3",storageBucket:"personaltube-2e3f3.firebasestorage.app",messagingSenderId:"105452007935",appId:"1:105452007935:web:ca613f99e393bb50bd37ca"},'roteiro');
const auth=getAuth(app),fs=initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const D=window.roteiroDB,G=window.roteiroCfg,$=i=>document.getElementById(i),COL=['steps','events','changes','reviews'];
const M={'auth/invalid-email':'E-mail inválido.','auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'Conta não encontrada.','auth/email-already-in-use':'Esse e-mail já tem conta. Toque em Entrar.','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/missing-password':'Digite a senha.','auth/too-many-requests':'Muitas tentativas. Espere alguns minutos.','auth/network-request-failed':'Sem internet.','auth/popup-blocked':'O navegador bloqueou a janela do Google.','auth/popup-closed-by-user':'','auth/cancelled-popup-request':'','permission-denied':'A conta entrou, mas o banco ainda não liberou o roteiro (aviso P).'};
const er=e=>M[e?.code]??'Não deu certo ('+String(e?.code||e?.message||'?').slice(0,60)+').';
let user=null,off=[],bad='';
const at=(c,id)=>doc(fs,'familias',user.uid,'roteiro_'+c,id);
const show=()=>{const on=!!user;$('cl0').hidden=on;$('xO').hidden=!on;$('xL').hidden=on;$('xS').textContent=on?(bad||'☁️ Guardado na nuvem, na conta '+(user.email||'da família')+'.'):'Guardado só neste celular. Entre na conta para não perder e usar em outros aparelhos.'};
const fail=e=>{bad=er(e);show();console.warn('roteiro',e?.code)};
const queue=()=>{try{return JSON.parse(G.get('fila'))||[]}catch{return[]}};
const push=(c,id)=>{const x=c==='config'?{nome:G.get('nome'),pin:G.get('pin')}:D.get(c,id);return(x?setDoc(at(c,id),x):deleteDoc(at(c,id))).catch(fail)};
const change=(c,id)=>{if(user&&off.length)push(c,id);else if(G.get('uid')){const q=queue().filter(k=>k!==c+'/'+id);q.push(c+'/'+id);G.set('fila',JSON.stringify(q))}};
D.onchange=change;G.onchange=k=>{if(k==='nome'||k==='pin')change('config','app')};
onAuthStateChanged(auth,u=>{off.forEach(f=>f());off=[];user=u;bad='';show();if(!u)return;
  if(G.get('uid')&&G.get('uid')!==u.uid){D.clear();G.set('nome','');G.set('pin','');G.set('fila','');G.set('uid','');G.refresh()}
  const novo=G.get('uid')!==u.uid;for(const k of queue())push(...k.split('/'));G.set('fila','');
  let left=COL.length+1;const done=()=>{if(--left===0){G.set('uid',u.uid);bad='';show()}};
  for(const c of COL){let first=true;off.push(onSnapshot(collection(fs,'familias',u.uid,'roteiro_'+c),{includeMetadataChanges:true},s=>{
    if(s.metadata.fromCache&&(novo&&first||s.empty))return;const m=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
    if(first&&novo){const loc=D.dump()[c];for(const id in loc)if(!m[id]){m[id]=loc[id];push(c,id)}}
    D.replace(c,m);if(first){first=false;done()}},fail))}
  let f1=true;off.push(onSnapshot(at('config','app'),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache&&!s.exists())return;const d=s.data();
    if(d){for(const k of['nome','pin'])if(d[k]&&d[k]!==G.get(k))G.quiet(k,d[k]);G.refresh()}
    if(f1){if(s.metadata.fromCache&&novo)return;f1=false;if(!d&&(G.get('pin')||G.get('nome')))push('config','app');done()}},fail))});
// janela de entrada
let mode='in',after=null;
const open=(m,cb)=>{mode=m;after=cb||null;$('lT').textContent=m==='pin'?'Confirme a sua conta':'Conta da família';$('lH').textContent=m==='pin'?'Digite a senha da conta para criar um novo PIN.':'Use a mesma conta do CasuloPlay. O roteiro (nomes, horários e lugares) fica guardado nela.';$('lE').value=user?.email||'';$('lE').disabled=m==='pin';$('lS').value='';$('lM').textContent='';$('lN').hidden=$('lR').hidden=m==='pin';$('ld').showModal()};
const go=async f=>{const B=$('ld').querySelectorAll('button');B.forEach(b=>b.disabled=true);$('lM').textContent='Entrando…';try{await f();$('ld').close();after?.()}catch(e){$('lM').textContent=er(e)}B.forEach(b=>b.disabled=false);$('lS').value=''};
$('cl0').onclick=$('xL').onclick=()=>open('in');$('lC').onclick=()=>$('ld').close();
$('lf').onsubmit=e=>{e.preventDefault();const m=$('lE').value.trim(),p=$('lS').value;go(()=>mode==='pin'?reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,p)):signInWithEmailAndPassword(auth,m,p))};
$('lN').onclick=()=>{const m=$('lE').value.trim(),p=$('lS').value;go(()=>createUserWithEmailAndPassword(auth,m,p))};
$('lG').onclick=()=>{const g=new GoogleAuthProvider();go(()=>mode==='pin'?reauthenticateWithPopup(user,g):signInWithPopup(auth,g))};
$('lR').onclick=()=>{const m=$('lE').value.trim();if(!m){$('lM').textContent='Digite seu e-mail acima primeiro.';return}sendPasswordResetEmail(auth,m).then(()=>$('lM').textContent='Se a conta existir, você recebe um e-mail para criar outra senha.',e=>$('lM').textContent=er(e))};
$('xO').onclick=async()=>{if($('xO').dataset.ok!=='1'){$('xO').dataset.ok='1';$('xO').textContent='Toque de novo para sair e tirar o roteiro deste celular';return}$('xO').dataset.ok='';$('xO').textContent='Sair da conta neste celular';
  const ok=await Promise.race([waitForPendingWrites(fs).then(()=>true),new Promise(r=>setTimeout(()=>r(false),6000))]);if(!ok||bad){$('xM').textContent='Ainda há mudanças que não subiram. Confira a internet antes de sair.';return}
  off.forEach(f=>f());off=[];await signOut(auth);D.clear();for(const k of['uid','fila','nome','pin'])G.set(k,'');G.refresh();location.hash='';location.reload()};
window.roteiroNuvem={esqueci:cb=>{if(!user)return false;open('pin',cb);return true},logado:()=>!!user};
show();
