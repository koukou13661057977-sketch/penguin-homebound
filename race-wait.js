// Server-authoritative 3v3 lobby. No changes to local solo profiles.
import { RACE_PENGUINS, RACE_GEARS, getBossPoolForMap } from './race-roster.js?v=4.0.0-release';
import { RACE_MAPS } from './race-map.js?v=4.0.0-release';
import { getSkillArtSVG, getBossPortraitSVG, getPenguinAvatarSVG } from './race-art.js?v=4.0.0-release';

function panorama(map){
  const ocean=map?.segments[0]?.water||'#217399', sky=map?.segments[0]?.sky||'#328bb1';
  const tint=map?.accent||'#7fffea';
  const ridges={
    volcanic_thermal:'M0 145L88 110L118 142L230 61H271L430 193H0Z M1035 191L1146 122L1230 141L1355 65L1440 113V196H1035Z',
    stormy_cape_good_hope:'M0 32L164 98L190 152L216 140L231 104L277 92L304 182L448 195H0Z M1110 196L1153 91L1181 73L1201 109L1210 139L1274 181L1313 81L1440 44V202Z',
    crimson_tide_scrap_port:'M0 119H55V155H131V104H142V64H86V56H274V64H200V178H188V64H155V171H245V140H305V178H420V199H0Z M1082 139H1192V90H1226V116H1341V137H1440V199H1125Z',
    golden_kelp_forest:'M0 183L93 118L170 143L181 63H148V55H181V35H197V55H231V63H197L207 151L271 163L327 144L440 195Z M1120 192L1190 142L1244 172L1359 108L1440 133V193Z',
    emerald_coral_reef:'M0 184L109 173Q200 48 261 137L286 128L322 140L363 174L496 191Z M1040 192L1105 167L1196 162Q1222 113 1309 138L1331 151L1411 117L1440 132V203Z'
  }[map?.id]||'M0 95L97 116L129 148L216 73L252 82L334 155L388 139L461 174L545 195H0Z M985 191L1060 135L1109 160L1233 44L1265 68L1341 143L1401 108L1440 106V200Z';
  return `<svg viewBox="0 0 1440 270" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="rw-sky" x2="0" y2="1"><stop stop-color="#061628"/><stop offset=".64" stop-color="${sky}"/><stop offset="1" stop-color="${tint}"/></linearGradient>
      <linearGradient id="rw-sea" x2="0" y2="1"><stop stop-color="${ocean}"/><stop offset="1" stop-color="#061828"/></linearGradient>
      <linearGradient id="rw-light" x2="0" y2="1"><stop stop-color="${tint}" stop-opacity="0"/><stop offset="1" stop-color="${tint}" stop-opacity=".7"/></linearGradient>
    </defs>
    <path fill="url(#rw-sky)" d="M0 0H1440V202H0Z"/>
    <path fill="url(#rw-light)" d="M0 8Q193 187 447 91T866 24T1440 0V37Q1216 5 1000 52T556 113T0 91Z"/>
    <path fill="url(#rw-light)" opacity=".66" d="M0 27Q153 114 346 83T739 78T1440 14V63Q1240 152 865 109T401 109T0 79Z"/>
    <circle cx="1145" cy="92" r="39" fill="#fefdd3" opacity=".8"/>
    <path fill="#abdde7" opacity=".69" d="M0 183L109 122L169 145L279 118L344 146L394 91L504 158L588 107L699 174L812 133L887 145L986 76L1124 158L1220 130L1390 166L1440 154V207H0Z"/>
    <path fill="#174363" d="${ridges}"/>
    <path fill="url(#rw-sea)" d="M0 181H1440V270H0Z"/>
    <path fill="#bcfaf8" opacity=".6" d="M0 213L238 195L335 199L137 206L211 213Z M1047 183H1420L1195 191L1211 196H1078L1180 187Z M1273 221L1440 199V227L1328 224Z M322 187L500 182L391 191Z"/>
  </svg>`;
}

export function createWaitingRoom({lobby,net,words:w,displayName,getPack,onEnter,onLeave}){
  const root=document.createElement('section');
  root.id='rw-room';root.hidden=true;
  const ids=['rl-net-status','rl-share','rl-leave','race-launch-btn'];
  const moved=ids.map(id=>({el:lobby.querySelector('#'+id),anchor:document.createComment(id)}));
  const team=side=>`<section class="rw-team rw-${side}">
    <div class="rw-team-head"><h3><span></span><small></small></h3>
    <button type="button" id="rw-${side}"></button></div>
    <div class="rw-seats"></div></section>`;
  const picker=id=>`<label class="rw-picker" for="rw-${id}">
    <span class="rw-icon" aria-hidden="true"></span>
    <span class="rw-field"><span class="rw-label"></span><select id="rw-${id}"></select><small></small></span></label>`;
  root.innerHTML=`
    <div class="rw-view" aria-hidden="true"></div>
    <div class="rw-wrap">
      <div class="rw-heading">
        <div class="rw-title"><span class="rw-emblem">3v3</span><h2 tabindex="-1"></h2></div>
        <div class="rw-code"></div><div class="rw-tools"></div>
      </div>
      <div class="rw-scroll">
        <section class="rw-pair rw-course">${picker('map')}${picker('boss')}</section>
        <div class="rw-pair rw-versus">${team('blue')}${team('red')}</div>
        <div class="rw-pair rw-personal">${picker('species')}${picker('gear')}</div>
      </div>
      <div class="rw-notify" role="status" hidden></div>
      <div class="rw-bottom"><span class="rw-hint"></span></div>
    </div>`;
  lobby.append(root);
  const $=sel=>root.querySelector(sel), pick=id=>$('#rw-'+id);
  const shell=lobby.querySelector('.rl-shell');
  const title=$('h2'), status=moved[0].el, launch=moved[3].el;
  const overlay=$('.rw-notify');
  let room,me,t,latestEdit=0,nextId=0,editTimer,noticeTimer,notice='';
  let courseKey=null,langKey=null;
  function reset(){
    if(root.hidden)return;
    clearTimeout(editTimer);clearTimeout(noticeTimer);
    room=me=null;latestEdit=0;notice='';courseKey=null;langKey=null;
    for(const {el,anchor} of moved)anchor.replaceWith(el);
    root.hidden=true;shell.hidden=false;
    onLeave();
  }
  function enter(){
    root.hidden=false;shell.hidden=true;
    for(const {el,anchor} of moved)el.replaceWith(anchor);
    $('.rw-code').append(status);$('.rw-tools').append(moved[1].el,moved[2].el);
    $('.rw-bottom').append(launch);
    title.textContent=w('赛前集合','賽前集合','Ready room');
    title.focus({preventScroll:true});$('.rw-scroll').scrollTop=0;
    onEnter();
  }
  const chip=(txt,cls='')=>{
    const el=document.createElement('span');el.className=cls;el.textContent=txt;return el;
  };
  const button=(txt,fn)=>{
    const el=document.createElement('button');el.type='button';el.textContent=txt;el.onclick=fn;return el;
  };
  function error(message){
    if(!room)return;
    latestEdit=0;clearTimeout(editTimer);
    notice=message;clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{notice='';if(room)renderNotices();},4200);
    draw();
  }
  function renderNotices(){
    overlay.replaceChildren();
    const swap=room.swaps?.find(s=>s.from===me.playerId||s.to===me.playerId);
    if(swap){
      const inbound=swap.to===me.playerId;
      const other=room.players.find(p=>p.playerId===(inbound?swap.from:swap.to));
      if(other){
        const alias=displayName(other.name)+' · '+t.penguins[other.species].name+' #'+(other.slotIndex+1);
        if(inbound)overlay.append(chip(w(alias+' 想和你换队',alias+' 想和你換隊',alias+' wants to swap teams')),
          button(w('同意','同意','Accept'),()=>net.answerSwap(other.playerId,true)),
          button(w('拒绝','拒絕','Decline'),()=>net.answerSwap(other.playerId,false)));
        else overlay.append(chip(w('等待 '+alias+' 同意换队','等待 '+alias+' 同意換隊','Waiting for '+alias)),
          button(w('取消换位','取消換位','Cancel swap'),()=>net.cancelSwap()));
      }
    }
    if(notice)overlay.append(chip(notice,'rw-warning'));
    overlay.hidden=!overlay.childElementCount;
  }
  function renderTeam(side){
    const section=$('.rw-'+side),self=me.teamId===side;
    const players=room.players.filter(p=>p.teamId===side);
    const full=players.length===3;
    section.querySelector('h3 span').textContent=side==='blue'?w('蓝队','藍隊','Blue'):w('红队','紅隊','Red');
    section.querySelector('h3 small').textContent=players.length+'/3';
    const change=pick(side);
    change.textContent=self?w('我的队伍','我的隊伍','My team'):full?w('已满','已滿','Full'):w('加入','加入','Join');
    change.disabled=self||full;
    change.setAttribute('aria-pressed',String(self));
    const list=section.querySelector('.rw-seats');
    list.replaceChildren();
    for(let n=0;n<3;n++){
      const p=players.find(x=>x.slotIndex===n);
      const row=document.createElement('div');
      row.className='rw-seat';list.append(row);
      if(!p){
        row.classList.add('rw-empty');
        row.append(chip('+','rw-plus'),chip(w('等待加入','等待加入','Open slot')));
        continue;
      }
      const mine=p.playerId===me.playerId;
      row.classList.toggle('rw-mine',mine);
      const portrait=chip('','rw-portrait'), body=chip('','rw-member');
      portrait.innerHTML=getPenguinAvatarSVG(p.species);
      const name=chip('','rw-name');
      row.title='#'+(n+1)+' '+displayName(p.name);
      name.append(chip(displayName(p.name)||w('玩家','玩家','Player'),'rw-alias'));
      if(p.playerId===room.hostId)name.append(chip(w('房主','房主','Host'),'rw-host'));
      if(mine)name.append(chip(w('我','我','Me'),'rw-you'));
      body.append(name,chip(t.penguins[p.species].name+' · '+t.gears[p.gear].name,'rw-details'));
      row.append(portrait,body);
      if(!self&&full){
        const swap=button(w('换位','換位','Swap')+' '+(n+1),()=>net.requestSwap(p.playerId));
        swap.className='rw-swap';
        swap.disabled=room.swaps?.some(s=>[me.playerId,p.playerId].some(id=>s.from===id||s.to===id))||false;
        row.append(swap);
      }
    }
  }
  function populate(id,options){
    pick(id).replaceChildren(...options.map(([key,label])=>new Option(label,key)));
  }
  function setPicker(id,label,detail,art){
    const field=pick(id).closest('label');
    field.querySelector('.rw-label').textContent=label;
    field.querySelector('small').textContent=detail;
    field.querySelector('.rw-icon').innerHTML=art;
    pick(id).setAttribute('aria-label',label);
  }
  function refreshPool(){
    const course=pick('map').value;
    if(course===courseKey)return;
    courseKey=course;
    const map=RACE_MAPS.find(m=>m.id===course);
    $('.rw-view').innerHTML=panorama(map);
    const pool=map?getBossPoolForMap(course):[];
    populate('boss',[['',w('随机 Boss','隨機 Boss','Random Boss')],...pool.map(b=>[b.id,t.bosses[b.id].name])]);
  }
  function renderSelection(){
    const host=room.hostId===me.playerId;
    const species=pick('species').value,gear=pick('gear').value;
    const hero=t.penguins[species],weapon=t.gears[gear];
    setPicker('species',w('我的企鹅','我的企鵝','My penguin'),hero.role+' · '+hero.uName,getPenguinAvatarSVG(species));
    setPicker('gear',w('我的武器','我的武器','My weapon'),weapon.tag+' · '+RACE_GEARS.find(g=>g.id===gear).cooldown+'s',getSkillArtSVG(gear));
    const course=pick('map').value;
    const map=RACE_MAPS.find(m=>m.id===course);
    const mark=host?w('房主设置','房主設定','Host settings'):w('由房主选择','由房主選擇','Host chooses');
    const dice='<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#15526b"/><path d="M10 14H15C24 14 25 34 33 34H38M10 34H15C24 34 25 14 33 14H38M33 9L38 14L33 19M33 29L38 34L33 39" fill="none" stroke="#b4ffef" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    setPicker('map',w('地图','地圖','Map')+' · '+mark,t.maps[course]?.tag||w('8 张地图','8 張地圖','8 courses'),
      map?'<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="'+map.segments[0].water+'"/><circle cx="32" cy="14" r="6" fill="#fff5bd"/><path fill="'+map.accent+'" d="M3 33L15 11L24 25L30 19L44 33Z"/><path fill="white" d="M8 24L15 11L21 20L16 18L13 23L12 20Z"/><path stroke="white" d="M8 36H38M19 39H30"/></svg>':dice);
    const selected=t.bosses[pick('boss').value];
    setPicker('boss','Boss',selected?.kind||(map?w('随机选一位','隨機選一位','One of six'):w('先选地图','請先選地圖','Pick a map first')),selected?getBossPortraitSVG(pick('boss').value):dice);
    pick('map').disabled=!host;
    pick('boss').disabled=!host||!map;
    launch.disabled=!host||!!latestEdit;
    launch.textContent=latestEdit?w('同步中…','同步中…','Syncing…'):host?t.launchOnline:w('等待房主开赛','等待房主開賽','Waiting for host');
    $('.rw-hint').textContent=room.players.length<6?w('开赛时，空位由电脑补齐','開賽時，空位由電腦補齊','AI fills open slots at the start.'):w('全员到齐','全員到齊','All six players are here');
  }
  function draw(){
    if(!room)return;
    if(t!==langKey){
      langKey=t;
      populate('species',RACE_PENGUINS.map(p=>[p.id,t.penguins[p.id].name]));
      populate('gear',RACE_GEARS.map(g=>[g.id,t.gears[g.id].name]));
      populate('map',[['random',w('随机地图','隨機地圖','Random Map')],...RACE_MAPS.map(m=>[m.id,t.maps[m.id].name])]);
    }
    if(!latestEdit || me.lastEdit===latestEdit){
      clearTimeout(editTimer);latestEdit=0;
      pick('species').value=me.species;pick('gear').value=me.gear;
    }
    if(!latestEdit||room.hostId!==me.playerId){
      pick('map').value=room.mapId;
      refreshPool();pick('boss').value=room.bossId||'';
    }
    renderSelection();
    renderTeam('blue');renderTeam('red');renderNotices();
  }
  function sync(next,id,locale,latency){
    const seat=next?.players.find(p=>p.playerId===id);
    if(!seat||!next.waitingRoom||next.status!=='lobby'){reset();return;}
    const changed=room!==next;
    room=next;me=seat;t=locale;
    if(root.hidden)enter();
    const code=next.code+' · '+room.players.length+'/6'+latency;
    if(status.textContent!==code)status.textContent=code;
    if(changed)draw();
    else if(latestEdit)launch.disabled=true;
  }
  function submit(kind){
    if(!room)return;
    latestEdit=++nextId;
    const ok=kind==='loadout'?
      net.changeLoadout({species:pick('species').value,gear:pick('gear').value,deck:getPack().deck},latestEdit):
      net.changeMatch(pick('map').value,pick('boss').value||null,latestEdit);
    const failure=()=>error(w('未收到确认，请重试','未收到確認，請重試','No confirmation. Try again.'));
    if(!ok)return failure();
    clearTimeout(editTimer);editTimer=setTimeout(failure,6000);
    renderSelection();
  }
  for(const side of ['blue','red'])pick(side).onclick=()=>net.changeTeam(side);
  for(const key of ['gear','species'])pick(key).onchange=()=>submit('loadout');
  pick('map').onchange=()=>{
    const previous=pick('boss').value;
    refreshPool();
    if([...pick('boss').options].some(o=>o.value===previous))pick('boss').value=previous;
    submit('match');
  };
  pick('boss').onchange=()=>submit('match');
  return {sync,reset,error};
}
