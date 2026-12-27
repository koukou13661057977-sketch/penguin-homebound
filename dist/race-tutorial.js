// In-Game 30-Second Interactive 3D Polar Training Field State Machine (Zero text-wall modals!).
// Pure logic & trilingual short HUD prompt module (zh-Hans / zh-Hant / en), zero DOM coupling.
//   Stage 1 (~6s) : Slide & hit the glowing Aurora Jump Ramp (solo clean track)
//   Stage 2 (~7s) : Fire Ice Shards to detonate floating Red Oil Barrels (clears oil & awards coins)
//   Stage 3 (~7s) : Buy a tactical card (Z/X/C) & cast it (1/2/3) on the run!
//   Stage 4 (~10s): Cross the 240m Aurora Gate — 2 AI teammates warp in to fight the training Boss with Gear (E) + Ult (Q)!

export const TUTORIAL_STAGES_COUNT = 4;

const COPY = {
  'zh-Hans': {
    badge: '30秒实机特训',
    skipLaunch: '⏭ 跳过并直接开战',
    skipLobby: '⏭ 跳过返回大厅',
    doneTitle: '🎉 30 秒极地特训通关！',
    doneSub: '所有核心操作已掌握，正式 3v3 随时等你称霸极地！',
    doneTime: '本次特训用时 {s} 秒',
    launchNow: '🚀 立刻开始 3v3 正式对战',
    backLobby: '🏠 返回战备大厅',
    stepClear: [
      '✅ 滑行飞跃掌握！前方准备爆破红油桶',
      '✅ 冰晶爆破掌握！已补足金币，准备买卡甩卡',
      '✅ 王牌甩卡掌握！冲破前方极光门迎战 Boss',
      '🎉 完美净化 Boss！极地特训毕业！',
    ],
    stages: {
      slide_jump: {
        short: '滑行飞跃',
        keysDesktop: '空格',
        keysTouch: '滑行键',
        promptDesktop: '按住 空格 加速滑行，冲上前方跳台！',
        promptTouch: '按住 滑行 加速，冲上前方跳台！',
      },
      shoot_barrel: {
        short: '冰晶爆破',
        keysDesktop: '左键 / J',
        keysTouch: '❄ 冰晶',
        promptDesktop: '点 左键 / J 发冰晶，引爆前方红油桶！',
        promptTouch: '点击 ❄ 冰晶，引爆前方红油桶！',
      },
      buy_card: {
        short: '买卡甩卡',
        keysDesktop: 'Z / X / C',
        keysTouch: '点击卡槽',
        promptDesktop: '按 Z / X / C 购买 1 张战术卡！',
        promptTouch: '点击下方高亮商店卡购买！',
      },
      cast_card: {
        short: '买卡甩卡',
        keysDesktop: '1 键',
        keysTouch: '点手牌',
        promptDesktop: '按 1 立即甩出刚刚买到的王牌卡！',
        promptTouch: '点击高亮手牌立即释放！',
      },
      enter_gate: {
        short: '击破 Boss',
        keysDesktop: 'W + 空格',
        keysTouch: '摇杆向前',
        promptDesktop: '全速冲破前方极光决战门，队友即将驰援！',
        promptTouch: '全速冲破前方极光决战门，队友即将驰援！',
      },
      boss_allies: {
        short: '击破 Boss',
        keysDesktop: 'E 装备 + Q 大招',
        keysTouch: '点 E / Q',
        promptDesktop: '队友已驰援！按 E 装备 + Q 大招击败 Boss！',
        promptTouch: '队友已驰援！点击 E 装备与 Q 大招击败 Boss！',
      },
    },
  },
  'zh-Hant': {
    badge: '30秒實機特訓',
    skipLaunch: '⏭ 跳過並直接開戰',
    skipLobby: '⏭ 跳過返回大廳',
    doneTitle: '🎉 30 秒極地特訓通關！',
    doneSub: '所有核心操作已掌握，正式 3v3 隨時等你制霸極地！',
    doneTime: '本次特訓用時 {s} 秒',
    launchNow: '🚀 立刻開始 3v3 正式對戰',
    backLobby: '🏠 返回戰備大廳',
    stepClear: [
      '✅ 滑行飛躍掌握！前方準備爆破紅油桶',
      '✅ 冰晶爆破掌握！已補足金幣，準備買卡甩卡',
      '✅ 王牌甩卡掌握！衝破前方極光門迎戰 Boss',
      '🎉 完美淨化 Boss！極地特訓畢業！',
    ],
    stages: {
      slide_jump: {
        short: '滑行飛躍',
        keysDesktop: '空白鍵',
        keysTouch: '滑行鍵',
        promptDesktop: '按住 空白鍵 加速滑行，衝上前方跳台！',
        promptTouch: '按住 滑行 加速，衝上前方跳台！',
      },
      shoot_barrel: {
        short: '冰晶爆破',
        keysDesktop: '左鍵 / J',
        keysTouch: '❄ 冰晶',
        promptDesktop: '點 左鍵 / J 發冰晶，引爆前方紅油桶！',
        promptTouch: '點擊 ❄ 冰晶，引爆前方紅油桶！',
      },
      buy_card: {
        short: '買卡甩卡',
        keysDesktop: 'Z / X / C',
        keysTouch: '點擊卡槽',
        promptDesktop: '按 Z / X / C 購買 1 張戰術卡！',
        promptTouch: '點擊下方高亮商店卡購買！',
      },
      cast_card: {
        short: '買卡甩卡',
        keysDesktop: '1 鍵',
        keysTouch: '點手牌',
        promptDesktop: '按 1 立即甩出剛買到的王牌卡！',
        promptTouch: '點擊高亮手牌立即釋放！',
      },
      enter_gate: {
        short: '擊破 Boss',
        keysDesktop: 'W + 空白鍵',
        keysTouch: '搖桿向前',
        promptDesktop: '全速衝破前方極光決戰門，隊友即將馳援！',
        promptTouch: '全速衝破前方極光決戰門，隊友即將馳援！',
      },
      boss_allies: {
        short: '擊破 Boss',
        keysDesktop: 'E 裝備 + Q 大招',
        keysTouch: '點 E / Q',
        promptDesktop: '隊友已馳援！按 E 裝備 + Q 大招擊敗 Boss！',
        promptTouch: '隊友已馳援！點擊 E 裝備與 Q 大招擊敗 Boss！',
      },
    },
  },
  en: {
    badge: '30s LIVE TRAINING',
    skipLaunch: '⏭ Skip & Start 3v3',
    skipLobby: '⏭ Skip to Lobby',
    doneTitle: '🎉 30s Polar Training Cleared!',
    doneSub: 'Core controls mastered — jump straight into live 3v3 action!',
    doneTime: 'Cleared in {s}s',
    launchNow: '🚀 Launch Live 3v3 Match',
    backLobby: '🏠 Back to Ready Room',
    stepClear: [
      '✅ Slide & Vault Mastered! Snipe the Red Barrels ahead',
      '✅ Barrel Blast Mastered! Coins topped up — Buy & Cast a Card',
      '✅ Ace Card Mastered! Rush the Aurora Gate for Boss Battle',
      '🎉 Boss Purified! You are ready for 3v3!',
    ],
    stages: {
      slide_jump: {
        short: 'Slide & Vault',
        keysDesktop: 'Space',
        keysTouch: 'Slide',
        promptDesktop: 'Hold Space to belly-slide & hit the Jump Ramp!',
        promptTouch: 'Hold Slide & hit the glowing Jump Ramp!',
      },
      shoot_barrel: {
        short: 'Snipe Barrel',
        keysDesktop: 'LMB / J',
        keysTouch: '❄ Shard',
        promptDesktop: 'Click LMB / J to shoot & blow up a Red Oil Barrel!',
        promptTouch: 'Tap ❄ Shard to blow up a Red Oil Barrel!',
      },
      buy_card: {
        short: 'Buy & Cast',
        keysDesktop: 'Z / X / C',
        keysTouch: 'Tap Shop',
        promptDesktop: 'Press Z / X / C to buy a tactical card!',
        promptTouch: 'Tap a highlighted shop card to buy!',
      },
      cast_card: {
        short: 'Buy & Cast',
        keysDesktop: 'Key 1',
        keysTouch: 'Tap Hand',
        promptDesktop: 'Press 1 to unleash your card right now!',
        promptTouch: 'Tap your glowing hand card to unleash it!',
      },
      enter_gate: {
        short: 'Boss & Allies',
        keysDesktop: 'W + Space',
        keysTouch: 'Push Forward',
        promptDesktop: 'Sprint through the Aurora Gate — allies inbound!',
        promptTouch: 'Sprint through the Aurora Gate — allies inbound!',
      },
      boss_allies: {
        short: 'Boss & Allies',
        keysDesktop: 'E Gear + Q Ult',
        keysTouch: 'Tap E / Q',
        promptDesktop: 'Allies arrived! Hit E (Gear) + Q (Ult) to crush Boss!',
        promptTouch: 'Allies arrived! Tap E (Gear) & Q (Ult) to crush Boss!',
      },
    },
  },
};

export function getTutorialCopy(lang = 'zh-Hans') {
  return COPY[lang] || COPY['zh-Hans'];
}

export function createTutorialSession() {
  const s = {
    stage: 0, // 0: slide_jump, 1: shoot_barrel, 2: buy_cast_card, 3: boss_allies, 4: done
    slideTime: 0,
    jumpedRamp: false,
    shotsFired: 0,
    barrelOrTargetHit: false,
    boughtCard: false,
    castCard: false,
    usedGear: false,
    usedUlt: false,
    alliesSpawned: false,
    clearBanner: '',
    clearTimer: 0,
    completedAt: null,
  };

  function advanceStage(sim, nextStage) {
    if (s.stage >= nextStage) return;
    const prevIdx = s.stage;
    s.stage = nextStage;
    s.clearBanner = COPY['zh-Hans'].stepClear[prevIdx] || '';
    s.clearTimer = 2.4;
    const me = sim.teams.blue.members[0];
    if (nextStage === 2) {
      // Ensure generous Krill Coins & a flagship Ace Card in shop slot 0 so Stage 3 feels instant & epic!
      me.coins = Math.max(me.coins, 135);
      if (!me.shop.includes('orbital_ice_cannon') && !me.shop.includes('emperor_stampede')) {
        me.shop[0] = 'orbital_ice_cannon';
      }
    } else if (nextStage === 3) {
      // Give an exhilarating surge straight toward the 240m Aurora Boss Gate!
      me.boostUntil = Math.max(me.boostUntil, sim.time + 2.8);
      me.boostSpeed = Math.max(me.boostSpeed, 6.2);
    } else if (nextStage === 4) {
      s.completedAt = sim.time;
    }
    sim.events.push({ type: 'tut_step', stage: nextStage, prev: prevIdx, time: sim.time });
  }

  function noteAction(kind) {
    if (kind === 'buy') s.boughtCard = true;
    else if (kind === 'cast') s.castCard = true;
    else if (kind === 'gear') s.usedGear = true;
    else if (kind === 'ult') s.usedUlt = true;
  }

  function update(sim, input, dt) {
    if (s.clearTimer > 0) s.clearTimer = Math.max(0, s.clearTimer - dt);
    const blue = sim.teams.blue;
    const me = blue.members[0];
    if (!me) return;

    // Track real gameplay gestures
    if (me.sliding) s.slideTime += dt;
    if (me.airborne || me.y > 0.4) s.jumpedRamp = true;
    if (input?.fire) s.shotsFired++;
    if (blue.explodedBarrelIds.size > 0 || me.stats.targetsBroken > 0) s.barrelOrTargetHit = true;
    if (me.hand.length > 0) s.boughtCard = true;
    if (me.stats.cardsUsed > 0) s.castCard = true;

    // Stage 0 -> 1: Slide & Vault Jump Ramp
    if (s.stage === 0) {
      if (s.jumpedRamp || (s.slideTime >= 0.45 && me.z >= 52) || me.z >= 82) {
        advanceStage(sim, 1);
      }
    }
    // Stage 1 -> 2: Snipe Red Oil Barrel (or break target)
    if (s.stage === 1) {
      if (s.barrelOrTargetHit || (s.shotsFired >= 6 && me.z >= 158)) {
        advanceStage(sim, 2);
      }
    }
    // Stage 2 -> 3: Buy a Card & Cast it!
    if (s.stage === 2) {
      me.coins = Math.max(me.coins, 125); // Never get stuck short of coins during card training
      if (s.castCard) {
        advanceStage(sim, 3);
      }
    }
    // Stage 3 -> 4: Cross 240m Aurora Gate (Allies warp in!) & Purify Training Boss
    if (s.stage === 3) {
      if (me.inBossArena && !s.alliesSpawned) {
        s.alliesSpawned = true;
        me.gearCd = 0;
        me.ultCharge = 100;
        // Warp in 2 AI teammates flanking the player right as Stage 4 Boss Battle begins!
        for (let i = 1; i < blue.members.length; i++) {
          const ally = blue.members[i];
          ally.tutStandby = false;
          ally.inBossArena = true;
          ally.dead = false;
          ally.hp = ally.maxHp;
          ally.x = i === 1 ? -4.2 : 4.2;
          ally.z = Math.max(sim.map.bossStart + 1.5, me.z - 2.2);
          ally.vx = 0; ally.vz = 7.5;
          ally.ultCharge = 75;
          ally.gearCd = 1.2;
          blue.vfx.push({ kind: 'ramp_launch', x: ally.x, z: ally.z, age: 0, life: 1.1, color: '#6effdc' });
        }
        sim.floats.push({ teamId: 'blue', x: me.x, y: 2.6, z: me.z + 2, text: '🤝 2 名队友驰援登场！按 E / Q 集火 Boss！', color: '#7effe8', big: true, age: 0, life: 1.8 });
        sim.events.push({ type: 'tut_allies', time: sim.time });
      }
      if (blue.boss.purified || sim.status === 'won') {
        advanceStage(sim, 4);
      }
    }
  }

  function getHudState(sim, lang = 'zh-Hans', isTouch = false) {
    const copy = getTutorialCopy(lang);
    const blue = sim?.teams?.blue;
    const me = blue?.members?.[0];
    let keyId = 'slide_jump';
    let highlight = 'slide';
    if (s.stage === 0) {
      keyId = 'slide_jump'; highlight = 'slide';
    } else if (s.stage === 1) {
      keyId = 'shoot_barrel'; highlight = 'fire';
    } else if (s.stage === 2) {
      if ((me?.hand?.length || 0) === 0 && !s.boughtCard) { keyId = 'buy_card'; highlight = 'shop'; }
      else { keyId = 'cast_card'; highlight = 'hand'; }
    } else if (s.stage === 3) {
      if (!me?.inBossArena) { keyId = 'enter_gate'; highlight = 'slide'; }
      else { keyId = 'boss_allies'; highlight = 'skills'; }
    } else {
      keyId = 'boss_allies'; highlight = 'none';
    }
    const st = copy.stages[keyId];
    const clearText = s.clearTimer > 0 && s.stage > 0 ? (copy.stepClear[s.stage - 1] || '') : '';
    return {
      stage: s.stage,
      total: TUTORIAL_STAGES_COUNT,
      done: s.stage >= 4,
      badge: copy.badge,
      short: st.short,
      keys: isTouch ? st.keysTouch : st.keysDesktop,
      prompt: isTouch ? st.promptTouch : st.promptDesktop,
      highlight,
      clearText,
      alliesSpawned: s.alliesSpawned,
      elapsed: sim?.time || 0,
    };
  }

  return { state: s, update, noteAction, getHudState };
}
