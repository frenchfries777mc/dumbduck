DD.ready(function(){
const $=DD.$,esc=DD.esc,app=document.getElementById('app');
const A=DD.auth;
function say(t,bad){const e=$('#msg');if(e){e.textContent=t||'';e.className='msg'+(bad?' err':'');}}
function inMatch(){try{return Date.now()-(+sessionStorage.getItem('dd.inmatch')||0)<90000;}catch(e){return false;}}

/* ---------- 로그인 전 ---------- */
let mode='dd';   // dd: DumbDuck 계정, ff: frenchfries777.com 계정
function outView(tab){
  const pend=A.anonList().length,ff=(mode==='ff'),login=(tab==='in'||ff);
  app.innerHTML='<div class="outwrap"><div class="tabs"><button class="tab'+(tab==='in'?' on':'')+'" data-t="in" aria-pressed="'+(tab==='in')+'">로그인</button>'
   +'<button class="tab'+(tab==='up'?' on':'')+'" data-t="up" aria-pressed="'+(tab==='up')+'">가입하기</button></div>'
   +'<div class="card">'
   +(ff?'<h3 style="margin:0 0 14px">frenchfries777.com 계정으로 '+(tab==='in'?'로그인':'가입')+'</h3><p class="mute" style="margin:-6px 0 14px">frenchfries777.com 아이디와 비밀번호를 넣으면 DumbDuck 계정이 만들어져요.</p>':'')
   +(login
     ?'<label class="f" for="uid">아이디</label><input type="text" id="uid" autocomplete="username" autocapitalize="none" maxlength="16">'
      +'<label class="f" for="pw" style="margin-top:14px">비밀번호</label><input type="password" id="pw" autocomplete="current-password">'
     :'<label class="f" for="uid">아이디 (영문 소문자·숫자·_ 3~16자)</label><input type="text" id="uid" autocomplete="username" autocapitalize="none" maxlength="16">'
      +'<label class="f" for="nick" style="margin-top:14px">닉네임 (12자까지, 순위표에 보여요)</label><input type="text" id="nick" maxlength="12">'
      +'<label class="f" for="pw" style="margin-top:14px">비밀번호 (6자 이상)</label><input type="password" id="pw" autocomplete="new-password"><p class="mute" style="margin:6px 0 0;font-size:14px">이메일이 없어서 비밀번호를 잊으면 되찾을 수 없어요. 꼭 기억해 두세요.</p>')
   +'<p id="msg" class="msg" role="alert"></p>'
   +'<div class="row" style="margin-top:6px"><button class="btn" id="go">'+(tab==='in'?'로그인':'가입하기')+'</button>'+(ff?'<button class="btn ghost" id="back">← DumbDuck 계정으로</button>':'')+'</div>'
   +'<div class="or"><span>또는</span></div>'
   +'<div class="row"><button class="btn ghost" id="goog">Google로 '+(tab==='in'?'로그인':'가입하기')+'</button>'
   +(!ff?'<button class="btn ghost" id="ffb">frenchfries777.com 계정'+(tab==='in'?'':'으로 가입')+'</button>':'')+'</div></div>'
   +(pend?'<p class="mute" style="margin-top:14px">이 브라우저에서 만든 AI '+pend+'개는 가입한 뒤 내 계정으로 가져올 수 있어요.</p>':'')+'</div>';
  DD.$$('.tab').forEach(b=>b.onclick=()=>outView(b.dataset.t));
  const fb=$('#ffb');if(fb)fb.onclick=()=>{mode='ff';outView(tab);};
  const bk=$('#back');if(bk)bk.onclick=()=>{mode='dd';outView(tab);};
  $('#goog').onclick=async()=>{$('#goog').disabled=true;say('구글 화면으로 가요…');const r=await A.oauth('google');if(r.error){say(r.error,true);$('#goog').disabled=false;}};
  const go=$('#go');
  const run=async()=>{
    if(!A.ok()){say('지금은 계정을 쓸 수 없어요.',true);return;}
    go.disabled=true;say('잠시만요…');
    const r=ff?await A.signInFF($('#uid').value,$('#pw').value):tab==='in'?await A.signIn($('#uid').value,$('#pw').value):await A.signUp($('#uid').value,$('#pw').value,$('#nick').value);
    if(r.error){say(r.error,true);go.disabled=false;return;}
    location.href='account.html';
  };
  go.onclick=run;
  app.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')run();});
}

/* ---------- 로그인 후 (시안) ---------- */
let photo=null,hubPhoto=null,hubName='';
const HUB='https://frenchfries777.com/games/';
async function loadPhoto(){
  try{const r=await DD.sb.from('dd_profiles').select('photo').eq('user_id',DD.user.id).maybeSingle();
    if(r.data&&/^data:image\//.test(r.data.photo||''))photo=r.data.photo;}catch(e){}
  /* 모든 사이트가 같은 프로필 사진을 써요: 허브에서 고른 사진 → 게임 캐릭터 → 기본 아이콘 */
  try{
    const [a,p]=await Promise.all([DD.sb.from('ff_avatar').select('pick').eq('user_id',DD.user.id).limit(1),DD.sb.from('profiles').select('username').eq('id',DD.user.id).limit(1)]);
    hubName=(p.data&&p.data[0]&&p.data[0].username)||'';
    const pk=a.data&&a.data[0]&&a.data[0].pick;
    if(pk&&/^[a-z0-9_-]{1,30}$/i.test(pk))hubPhoto=HUB+'avatars/'+pk+(/^(stk|ce|bf|ip|dp|vk)_/.test(pk)?'.png':'.svg');
    else if(hubName){
      hubPhoto=HUB+'hubicons/account.svg';
      try{await new Promise((ok,no)=>{const s=document.createElement('script');s.src=HUB+'ff-profile.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});
        const u=window.FFProfile&&await window.FFProfile.avatarDataUrl(DD.sb,DD.user.id);if(u)hubPhoto=u;}catch(e){}
    }
  }catch(e){}
}
function fileToSquare(file){
  return new Promise((ok,no)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=192;
      c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,192,192);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',0.8));};
    img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('bad'));};img.src=u;
  });
}
function inView(){
  const acct=DD.acct||{display_name:'',username:'',profile:1},rep=DD.rep(),pend=A.anonList().length;
  let editNick=false,editRep=false,delAsk=false;
  const draw=()=>{
    app.innerHTML=
     (pend?'<div class="card note"><b>이 브라우저에서 만든 AI '+pend+'개가 있어요.</b><p class="mute" style="margin:6px 0 12px">내 계정으로 가져오면 어느 기기에서든 쓸 수 있어요.</p><button class="btn" id="imp">내 계정으로 가져오기</button><p id="impmsg" class="msg"></p></div>':'')
     +'<div class="agrid"><div><span class="pcirc"><img src="'+esc(hubPhoto||photo||DD.profileUrl(acct.profile))+'" alt="내 프로필"></span>'
     +(hubName?'<a class="sbtn photobtn" href="https://frenchfries777.com/profile/?u='+encodeURIComponent(hubName)+'">프로필 바꾸기</a>':'<button class="sbtn photobtn" id="pho">사진 올리기</button><input type="file" id="file" accept="image/*" hidden>')+'</div>'
     +'<div><div class="apanel">'
     +'<div class="arow2">'+(editNick?'<div class="inl"><input type="text" id="nick" maxlength="12" value="'+esc(acct.display_name)+'" aria-label="닉네임"></div>':'<p class="big">'+esc(acct.display_name)+'</p>')+'<button class="sbtn" id="nickbtn">'+(editNick?'저장':'바꾸기')+'</button></div>'
     +'<p class="alabel">대표 AI</p>'
     +'<div class="arow2" style="margin-top:calc(1.5*var(--u))">'+(editRep?'<div class="inl"><select id="repsel" aria-label="대표 AI">'+DD.state.ais.map(a=>'<option value="'+esc(a.id)+'"'+(rep&&rep.id===a.id?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></div>':'<p class="big">'+(rep?esc(rep.name):'아직 없어요')+'</p>')+'<button class="sbtn" id="repbtn"'+(DD.state.ais.length?'':' disabled')+'>'+(editRep?'저장':'바꾸기')+'</button></div>'
     +'<p id="msg" class="msg" role="alert"></p></div>'
     +'<p class="small"><button id="out">로그아웃</button>'+(delAsk?(A.isOnly()?'정말 지울까요? 계정과 AI, 기록이 모두 사라져요. ':'정말 지울까요? DumbDuck의 AI와 기록만 지워요. frenchfries777.com 계정은 그대로예요. ')+'<button id="delyes">네, 지울게요</button><button id="delno">아니요</button>':'<button id="del">'+(A.isOnly()?'계정 삭제':'DumbDuck 기록 지우기')+'</button>')+'</p></div></div>';
    const imp=$('#imp');if(imp)imp.onclick=async()=>{imp.disabled=true;$('#impmsg').textContent='가져오는 중…';const n=await A.importAnon();DD.toast(n?'AI '+n+'개를 가져왔어요':'가져올 AI를 찾지 못했어요');setTimeout(()=>location.reload(),700);};
    if($('#pho'))$('#pho').onclick=()=>$('#file').click();
    if($('#file'))$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;
      try{const d=await fileToSquare(f);const r=await DD.sb.from('dd_profiles').update({photo:d}).eq('user_id',DD.user.id);if(r.error)throw r.error;photo=d;DD.toast('사진을 바꿨어요');draw();}
      catch(x){say('사진을 올리지 못했어요. 다시 시도해 주세요.',true);}};
    $('#nickbtn').onclick=async()=>{
      if(!editNick){editNick=true;draw();$('#nick').focus();return;}
      const b=$('#nickbtn');b.disabled=true;const r=await A.setName($('#nick').value);b.disabled=false;
      if(r.error){say(r.error,true);return;}editNick=false;DD.toast('닉네임을 저장했어요');draw();};
    const nk=$('#nick');if(nk)nk.onkeydown=e=>{if(e.key==='Enter')$('#nickbtn').click();};
    $('#repbtn').onclick=()=>{
      if(!editRep){if(inMatch()){say('대전 중에는 바꿀 수 없어요.',true);return;}editRep=true;draw();return;}
      DD.state.rep=$('#repsel').value;DD.save();editRep=false;DD.toast('대표 AI를 바꿨어요');draw();};
    $('#out').onclick=async()=>{await A.signOut();location.href='account.html';};
    const d=$('#del');if(d)d.onclick=()=>{delAsk=true;draw();};
    const dn=$('#delno');if(dn)dn.onclick=()=>{delAsk=false;draw();};
    const dy=$('#delyes');if(dy)dy.onclick=async()=>{dy.disabled=true;const r=await A.remove();if(r.error){delAsk=false;draw();say(r.error,true);return;}location.href='account.html';};
  };
  draw();
}
(async function(){
  if(DD.acctFail){
    app.innerHTML='<div class="card empty"><p>로그인은 돼 있지만 서버에서 내 정보를 불러오지 못했어요.</p><button class="btn" id="retry">다시 시도</button> <button class="btn ghost" id="out">로그아웃</button></div>';
    $('#retry').onclick=()=>location.reload();$('#out').onclick=async()=>{await A.signOut();location.href='account.html';};
  }else if(A.loggedIn()){await loadPhoto();inView();}else outView('in');
})();
});
