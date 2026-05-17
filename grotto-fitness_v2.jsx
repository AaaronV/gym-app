import { useState, useEffect, useCallback, useRef } from "react";

// ─── DATE HELPERS ─────────────────────────────────────────────────────────────
const WEEKDAYS_CN = ["日","一","二","三","四","五","六"];
const MONTHS_CN   = ["一月","二月","三月","四月","五月","六月","七月","八月","九月","十月","十一月","十二月"];

function getDateInfo() {
  const d = new Date();
  return {
    year:    d.getFullYear(),
    month:   d.getMonth() + 1,
    day:     d.getDate(),
    weekday: WEEKDAYS_CN[d.getDay()],
    monthCN: MONTHS_CN[d.getMonth()],
    iso:     d.toISOString().slice(0, 10),
    suggestedDay: [null,1,2,3,4,1,2,null][d.getDay()],
  };
}

// ─── WORKOUT DATA ─────────────────────────────────────────────────────────────
const WORKOUT_PLANS = {
  1: {
    label:"第一天", part:"胸 · 二头", color:"#4a9e6e", partKey:"chest",
    warmup:["双臂画大圈","大臂垂直小臂向后用","大臂夹紧小臂向外甩"],
    exercises:[
      {id:"d1_1",name:"蝴蝶夹胸",      sets:4,reps:12, rest:60, calPerSet:8,  muscle:"胸"},
      {id:"d1_2",name:"杠铃平卧推",    sets:4,reps:10, rest:90, calPerSet:12, muscle:"胸"},
      {id:"d1_3",name:"双杠臂屈伸",    sets:4,reps:null,rest:60, calPerSet:10, muscle:"胸/三头"},
      {id:"d1_4",name:"哑铃上斜推",    sets:4,reps:12, rest:60, calPerSet:11, muscle:"胸"},
      {id:"d1_5",name:"绳索臂屈伸",    sets:5,reps:12, rest:60, calPerSet:7,  muscle:"三头"},
      {id:"d1_6",name:"颈后绳索臂屈伸",sets:5,reps:12, rest:60, calPerSet:7,  muscle:"三头"},
    ],
  },
  2: {
    label:"第二天", part:"背 · 二头", color:"#4a7fb5", partKey:"back",
    warmup:["绳索直臂下压（重量递增到最大12个，组间休息一分钟，4组）"],
    exercises:[
      {id:"d2_1",name:"高位下拉",      sets:4,reps:12, rest:90, calPerSet:10, muscle:"背"},
      {id:"d2_2",name:"坐姿划船",      sets:4,reps:12, rest:90, calPerSet:10, muscle:"背"},
      {id:"d2_3",name:"宽距高位下拉",  sets:4,reps:12, rest:90, calPerSet:10, muscle:"背"},
      {id:"d2_4",name:"牧师凳杠铃弯举",sets:4,reps:12, rest:60, calPerSet:8,  muscle:"二头"},
      {id:"d2_5",name:"绳索俯身弯举",  sets:4,reps:10, rest:60, calPerSet:7,  muscle:"二头"},
    ],
  },
  3: {
    label:"第三天", part:"肩 · 腹", color:"#9b6ebe", partKey:"shoulder",
    warmup:["双臂画大圈","大臂垂直小臂向后用","大臂夹紧小臂向外甩"],
    exercises:[
      {id:"d3_1",name:"哑铃坐姿推肩",   sets:5,reps:12, rest:60, calPerSet:10, muscle:"肩"},
      {id:"d3_2",name:"哑铃侧平举",     sets:5,reps:12, rest:30, calPerSet:6,  muscle:"肩"},
      {id:"d3_3",name:"蝴蝶机反向飞鸟", sets:4,reps:12, rest:30, calPerSet:6,  muscle:"肩后束"},
      {id:"d3_4",name:"绳索前平举",     sets:4,reps:12, rest:30, calPerSet:6,  muscle:"肩前束"},
      {id:"d3_5",name:"哑铃单边侧平举", sets:4,reps:12, rest:60, calPerSet:6,  muscle:"肩"},
      {id:"d3_6",name:"悬垂举腿",       sets:3,reps:18, rest:60, calPerSet:8,  muscle:"腹"},
      {id:"d3_7",name:"卷腹",           sets:3,reps:20, rest:60, calPerSet:5,  muscle:"腹"},
      {id:"d3_8",name:"俄罗斯转体",     sets:3,reps:20, rest:60, calPerSet:5,  muscle:"腹"},
    ],
  },
  4: {
    label:"第四天", part:"腿 · 臀", color:"#c07a45", partKey:"legs",
    warmup:["自重深蹲（每组20次，3组）"],
    exercises:[
      {id:"d4_1",name:"坐姿腿屈伸",  sets:5,reps:12, rest:30,  calPerSet:9,  muscle:"股四头"},
      {id:"d4_2",name:"杠铃自由深蹲",sets:5,reps:12, rest:120, calPerSet:18, muscle:"腿"},
      {id:"d4_3",name:"倒蹬",        sets:4,reps:12, rest:120, calPerSet:15, muscle:"腿"},
      {id:"d4_4",name:"腿弯举",      sets:4,reps:12, rest:45,  calPerSet:9,  muscle:"腿后侧"},
      {id:"d4_5",name:"坐姿髋外展",  sets:4,reps:15, rest:60,  calPerSet:7,  muscle:"臀"},
      {id:"d4_6",name:"臀桥",        sets:4,reps:12, rest:30,  calPerSet:8,  muscle:"臀"},
    ],
  },
};

// ─── REALM SYSTEM ─────────────────────────────────────────────────────────────
const REALMS = [
  {name:"练体期", sub:["初期","中期","后期"], totalXp:3000,  color:"#7dab8a"},
  {name:"筑基期", sub:["初期","中期","后期"], totalXp:10000, color:"#6a9bc4"},
  {name:"开脉期", sub:["初期","中期","后期"], totalXp:25000, color:"#a87cd4"},
  {name:"凝气期", sub:["初期","中期","后期"], totalXp:50000, color:"#d4663a"},
  {name:"金丹期", sub:["初期","中期","后期"], totalXp:100000,color:"#e8c96a"},
];

function getRealmInfo(totalXp) {
  let cum = 0;
  for (let ri = 0; ri < REALMS.length; ri++) {
    const r = REALMS[ri], perSub = r.totalXp / 3;
    for (let si = 0; si < 3; si++) {
      const next = cum + perSub;
      if (totalXp < next) return {
        realmIndex:ri, subIndex:si, realmName:r.name, subName:r.sub[si],
        color:r.color, currentFloor:totalXp - cum, floorTotal:perSub,
        progress:(totalXp - cum) / perSub,
      };
      cum = next;
    }
  }
  return {realmIndex:4, subIndex:2, realmName:"金丹期", subName:"后期", color:"#e8c96a", currentFloor:0, floorTotal:1, progress:1};
}

// ─── SWORD FORGE SYSTEM ───────────────────────────────────────────────────────
const SWORD_TIERS = [
  {id:"iron",   name:"铁铸剑",   grade:"凡品", cost:200,  color:"#8a9aaa",
    realmReq:0,  desc:"以凡铁锻造，初入修炼之道的见证", unlockHint:"无境界要求"},
  {id:"frost",  name:"寒铁飞剑", grade:"灵品", cost:500,  color:"#7ab8d4",
    realmReq:1,  desc:"寒铁所铸，剑身泛寒光，御风而行", unlockHint:"需筑基期以上"},
  {id:"lotus",  name:"青莲剑",   grade:"道品", cost:1200, color:"#6adc9a",
    realmReq:2,  desc:"以青莲精华淬炼，剑气如清风徐来", unlockHint:"需开脉期以上"},
  {id:"thunder",name:"雷渊剑",   grade:"道品", cost:1800, color:"#a87cd4",
    realmReq:2,  desc:"淬以天雷之力，斩妖除魔无往不利", unlockHint:"需开脉期以上"},
  {id:"gold",   name:"玄金飞剑", grade:"仙品", cost:3000, color:"#c4a050",
    realmReq:3,  desc:"玄金千锻，仙气萦绕，凝气期方可驾驭", unlockHint:"需凝气期以上"},
  {id:"heaven", name:"无名天剑", grade:"仙品", cost:5000, color:"#e8c96a",
    realmReq:4,  desc:"无名之剑，天地所孕，唯金丹修士可炼", unlockHint:"需金丹期以上"},
];

const GRADE_COLOR = {凡品:"#7a8a94", 灵品:"#6a9bc4", 道品:"#a87cd4", 仙品:"#e8c96a"};
const CINNABAR = "#c41e1e";

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const STORAGE_KEY = "grotto_v3";
function loadState() {
  try {
    const r = localStorage.getItem(STORAGE_KEY);
    if (r) return JSON.parse(r);
  } catch {}
  return {totalXp:0, spareXp:0, logs:[], streak:0, lastDate:null, swords:[]};
}
function saveState(s) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {} }
function todayStr() { return new Date().toISOString().slice(0, 10); }

// ─── SVG: FLYING SWORD (v3 · 飘逸仙侠风) ──────────────────────────────────────
// 参考"李白·青莲剑仙"实物模型重设计：
//   龙首剑首 + S 形云纹护手 + 蓝宝石中央 + 金色长流苏 + 双刃直剑 + 寒光剑身
// color = 剑灵主色，会染上剑身寒光、龙首高光、剑尖剑气
// 流苏统一金色（参考图中李白剑穗的金黄主调）
const FlyingSwordSVG = ({width=200, color="#C9A84C", style={}}) => {
  const id = "sw" + color.replace(/[^a-z0-9]/gi,"").slice(0,6);
  const h = Math.round(width * 0.42); // 略高，给流苏留空间
  const TASSEL = "#e8c96a";   // 金色流苏
  const TASSEL_HL = "#fff8d8";
  const GEM = "#3a9fd8";       // 蓝宝石
  const HANDLE_DARK = "#1a0e08";

  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <filter id={`${id}gl`} x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="2" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id={`${id}tip`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.8" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        {/* 剑身渐变：寒光 + 主色染色 */}
        <linearGradient id={`${id}blade`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"  stopColor="#c8d8e8" stopOpacity="0.4"/>
          <stop offset="15%" stopColor="#e8f0f5" stopOpacity="0.95"/>
          <stop offset="45%" stopColor="#fff"    stopOpacity="1"/>
          <stop offset="78%" stopColor={color}   stopOpacity="0.85"/>
          <stop offset="100%" stopColor="#fff"   stopOpacity="0.95"/>
        </linearGradient>
        {/* 剑身上下边缘高光（让剑刃更立体） */}
        <linearGradient id={`${id}edge`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#fff" stopOpacity="0"/>
          <stop offset="50%"  stopColor="#fff" stopOpacity="0.85"/>
          <stop offset="100%" stopColor="#fff" stopOpacity="0"/>
        </linearGradient>
        {/* 剑首/剑格金属渐变（银色基底 + 主色映射） */}
        <linearGradient id={`${id}metal`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#e8e8e8"/>
          <stop offset="50%"  stopColor={color}/>
          <stop offset="100%" stopColor="#5a5a5a"/>
        </linearGradient>
        {/* 缠绳剑柄 */}
        <linearGradient id={`${id}hndl`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#3a1808"/>
          <stop offset="50%"  stopColor="#1a0808"/>
          <stop offset="100%" stopColor="#3a1808"/>
        </linearGradient>
        {/* 蓝宝石放射 */}
        <radialGradient id={`${id}gem`} cx="35%" cy="30%" r="70%">
          <stop offset="0%"   stopColor="#a8e0ff"/>
          <stop offset="40%"  stopColor={GEM}/>
          <stop offset="100%" stopColor="#0a3a68"/>
        </radialGradient>
        {/* 流苏渐变 */}
        <linearGradient id={`${id}tas`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor={TASSEL_HL}/>
          <stop offset="25%"  stopColor={TASSEL}/>
          <stop offset="100%" stopColor="#a07810"/>
        </linearGradient>
      </defs>

      {/* 剑气光晕 - 横贯剑身 */}
      <ellipse cx="240" cy="78" rx="190" ry="5" fill={color} opacity="0.13"/>
      <ellipse cx="280" cy="78" rx="140" ry="2" fill="#fff" opacity="0.2"/>

      {/* ─── 剑穗 - 金色长流苏（从剑首悬挂） ─── */}
      {/* 流苏顶端束扣 */}
      <ellipse cx="48" cy="98" rx="9" ry="3.5" fill={`url(#${id}tas)`} stroke="#a07810" strokeWidth="0.6"/>
      <path d="M40 96 Q48 92 56 96 L54 100 L42 100 Z" fill={TASSEL} opacity="0.95"/>
      {/* 流苏主体 - 28 根丝线 */}
      {Array.from({length:28},(_,i)=>{
        const x = 36 + i*0.85;
        const sway = Math.sin(i*0.55) * 3;
        const endY = 175 + (i%4)*2;
        return (
          <path key={i}
            d={`M${x} 102 Q${x+sway*0.6} 125 ${x+sway} 148 Q${x+sway*1.3} 165 ${x+sway*1.1} ${endY}`}
            stroke={i%5===0?TASSEL_HL:TASSEL} strokeWidth={0.7+(i%2)*0.15}
            fill="none" opacity={0.72+(i%3)*0.09}/>
        );
      })}
      {/* 流苏末梢散开亮点 */}
      {Array.from({length:14},(_,i)=>(
        <circle key={i} cx={38+i*1.7} cy={177+(i%3)*2} r="0.55" fill={TASSEL_HL} opacity="0.85"/>
      ))}

      {/* ─── 剑首 - 龙首/凤喙造型 ─── */}
      <g transform="translate(48 78)">
        {/* 后脑勾形 */}
        <path d="M-6 -10 Q8 -13 14 -8 L14 8 Q8 13 -6 10 Q-10 6 -10 0 Q-10 -6 -6 -10 Z"
          fill={`url(#${id}metal)`} stroke={color} strokeWidth="0.7"/>
        {/* 鬃鳍上挑 */}
        <path d="M6 -10 Q10 -16 16 -14 Q19 -10 16 -7 Q12 -8 9 -10 Z"
          fill={color} opacity="0.85" stroke={color} strokeWidth="0.4"/>
        <path d="M-2 -11 Q0 -15 4 -13 Q5 -10 2 -9" fill={color} opacity="0.75"/>
        {/* 吻部/喙 - 向左下凸 */}
        <path d="M-10 0 Q-18 -2 -20 -7 Q-16 -10 -10 -7 Q-6 -3 -8 2 Z"
          fill={`url(#${id}metal)`} stroke={color} strokeWidth="0.7"/>
        <path d="M-16 -7 Q-13 -9 -10 -7" stroke="#5a5a5a" strokeWidth="0.5" fill="none"/>
        {/* 下颚短须 */}
        <path d="M-12 4 Q-15 10 -12 18 Q-10 16 -9 12" stroke={color} strokeWidth="0.7" fill="none" opacity="0.85"/>
        <path d="M-6 7 Q-3 14 0 20" stroke={color} strokeWidth="0.6" fill="none" opacity="0.7"/>
        {/* 眼 - 蓝宝石点睛 */}
        <circle cx="-2" cy="-3" r="1.8" fill={`url(#${id}gem)`}/>
        <circle cx="-2.5" cy="-3.5" r="0.6" fill="#fff" opacity="0.95"/>
        {/* 颊纹 */}
        <path d="M2 0 Q6 2 10 0" stroke={color} strokeWidth="0.4" fill="none" opacity="0.6"/>
      </g>

      {/* ─── 缠绳剑柄 ─── */}
      <rect x="64" y="71" width="26" height="14" rx="1.5" fill={`url(#${id}hndl)`}/>
      {/* 缠绳螺旋 */}
      {[66,70,74,78,82,86].map(x=>(
        <path key={x} d={`M${x} 71 Q${x+1.5} 78 ${x-1.5} 85`}
          stroke="#0a0404" strokeWidth="1" fill="none" opacity="0.9"/>
      ))}
      {[66,70,74,78,82,86].map(x=>(
        <path key={'h'+x} d={`M${x-0.5} 73 Q${x+1} 78 ${x-2} 83`}
          stroke="#5a3a18" strokeWidth="0.4" fill="none" opacity="0.5"/>
      ))}
      {/* 柄端金属环 */}
      <rect x="63" y="71" width="2.5" height="14" fill={`url(#${id}metal)`}/>
      <rect x="88" y="71" width="2.5" height="14" fill={`url(#${id}metal)`}/>

      {/* ─── S 形云纹护手（剑格） ─── */}
      {/* 上方 S 卷云 - 向上向左外翻 */}
      <path d="M91 71 Q97 64 105 66 Q111 67 110 72 Q108 75 104 73 Q100 71 97 73 Q93 75 92 71 Z"
        fill={`url(#${id}metal)`} stroke={color} strokeWidth="0.8"/>
      <path d="M105 66 Q112 60 118 64 Q121 67 117 70" stroke={color} strokeWidth="0.7" fill={color} fillOpacity="0.5"/>
      {/* 下方 S 卷云 - 向下向左外翻 */}
      <path d="M91 85 Q97 92 105 90 Q111 89 110 84 Q108 81 104 83 Q100 85 97 83 Q93 81 92 85 Z"
        fill={`url(#${id}metal)`} stroke={color} strokeWidth="0.8"/>
      <path d="M105 90 Q112 96 118 92 Q121 89 117 86" stroke={color} strokeWidth="0.7" fill={color} fillOpacity="0.5"/>
      {/* 中央宝石托 + 蓝宝石 */}
      <circle cx="103" cy="78" r="6.5" fill={`url(#${id}metal)`} stroke={color} strokeWidth="1"/>
      <circle cx="103" cy="78" r="4.5" fill={`url(#${id}gem)`} stroke="#0a3a68" strokeWidth="0.5"/>
      <circle cx="101.5" cy="76" r="1.4" fill="#fff" opacity="0.95"/>
      <circle cx="105" cy="80" r="0.8" fill="#a8e0ff" opacity="0.7"/>

      {/* ─── 剑身 - 长直双刃 ─── */}
      <path d="M115 73 L420 76 L443 78 L420 80 L115 83 Z"
        fill={`url(#${id}blade)`} filter={`url(#${id}gl)`}/>
      {/* 剑身上下边缘高光 */}
      <path d="M118 73.5 L418 76.5 L440 78 L418 79.5 L118 82.5 Z"
        fill={`url(#${id}edge)`} opacity="0.7"/>
      {/* 血槽 - 沿剑身中线 */}
      <path d="M125 78 L420 78" stroke={color} strokeWidth="0.5" opacity="0.7"/>
      <path d="M125 78 L420 78" stroke="#fff" strokeWidth="0.3" opacity="0.5"/>

      {/* 剑身细微反光带 */}
      <path d="M135 76 L400 77.5" stroke="#fff" strokeWidth="0.6" opacity="0.65"/>
      <path d="M150 80 L395 79" stroke="#fff" strokeWidth="0.4" opacity="0.5"/>

      {/* ─── 剑尖剑气光晕 ─── */}
      <circle cx="443" cy="78" r="5"  fill="#fff" opacity="0.98" filter={`url(#${id}tip)`}/>
      <circle cx="443" cy="78" r="12" fill={color} opacity="0.4"/>
      <circle cx="443" cy="78" r="22" fill={color} opacity="0.13"/>
      {/* 剑尖前刺剑气 */}
      <path d="M442 78 L458 74 L444 78 L458 82 Z" fill={color} opacity="0.55"/>
      <path d="M442 78 L455 76 L455 80 Z" fill="#fff" opacity="0.4"/>
    </svg>
  );
};

const SwordCardSVG = ({color="#C9A84C", width=220, swordId=null}) => {
  if (swordId) return (
    <div style={{filter:`drop-shadow(0 0 14px ${color}66)`, display:"flex", justifyContent:"center"}}>
      <TierSword id={swordId} width={width}/>
    </div>
  );
  return (
    <FlyingSwordSVG color={color} width={width}
      style={{filter:`drop-shadow(0 0 14px ${color}66)`, display:"block", margin:"0 auto"}}/>
  );
};

// ─── SVG: TIER SWORDS (6 把独立设计 · 境界越高越炫酷) ─────────────────────────
function TierSword({id, width=240, style={}}) {
  const h = Math.round(width * 0.42);
  const props = {width, h, style, uid: id + Math.random().toString(36).slice(2,5)};
  if (id === "iron")    return <IronSword {...props}/>;
  if (id === "frost")   return <FrostSword {...props}/>;
  if (id === "lotus")   return <LotusSword {...props}/>;
  if (id === "thunder") return <ThunderSword {...props}/>;
  if (id === "gold")    return <GoldSword {...props}/>;
  if (id === "heaven")  return <HeavenSword {...props}/>;
  return <FlyingSwordSVG width={width} style={style}/>;
}

// ─── 1. 铁铸剑 (凡品) · 最简朴，无装饰 ────────────────────────────────────────
function IronSword({width, h, style, uid}) {
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5a6878" stopOpacity="0.5"/>
          <stop offset="40%" stopColor="#8a9aaa" stopOpacity="0.95"/>
          <stop offset="70%" stopColor="#b0c0d0" stopOpacity="0.9"/>
          <stop offset="100%" stopColor="#6a7888" stopOpacity="0.7"/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6a7888"/>
          <stop offset="100%" stopColor="#2a3848"/>
        </linearGradient>
      </defs>
      {/* 微弱光晕 */}
      <ellipse cx="240" cy="78" rx="160" ry="3" fill="#8a9aaa" opacity="0.08"/>

      {/* 皮绳坠（替代流苏）*/}
      <path d="M48 95 Q46 110 50 125 Q54 135 48 145" stroke="#3a2a18" strokeWidth="1.2" fill="none" opacity="0.85"/>
      <circle cx="48" cy="145" r="2" fill="#5a3a18"/>

      {/* 圆铁球剑首 */}
      <circle cx="48" cy="78" r="9" fill={`url(#${uid}m)`} stroke="#1a2838" strokeWidth="0.6"/>
      <circle cx="46" cy="76" r="2.5" fill="#8a9aaa" opacity="0.6"/>

      {/* 皮革缠柄 */}
      <rect x="58" y="72" width="28" height="12" rx="1.5" fill="#3a2a18"/>
      {[60,64,68,72,76,80,84].map(x=>(
        <line key={x} x1={x} y1="72" x2={x-1} y2="84" stroke="#1a0808" strokeWidth="0.8" opacity="0.85"/>
      ))}

      {/* 一字平直护手 */}
      <rect x="88" y="69" width="6" height="18" fill={`url(#${uid}m)`} stroke="#1a2838" strokeWidth="0.5"/>
      <rect x="94" y="71" width="3" height="14" fill="#6a7888" stroke="#1a2838" strokeWidth="0.3"/>

      {/* 钝刃剑身 */}
      <path d="M100 73 L420 76 L440 78 L420 80 L100 83 Z" fill={`url(#${uid}b)`}/>
      {/* 磨损痕 */}
      <path d="M120 76 L380 76.5" stroke="#5a6878" strokeWidth="0.4" opacity="0.7"/>
      <path d="M150 80 L390 79.5" stroke="#3a4858" strokeWidth="0.3" opacity="0.5"/>
      <path d="M200 77 L280 77" stroke="#fff" strokeWidth="0.3" opacity="0.4"/>

      {/* 微弱剑尖（凡品几乎无剑气）*/}
      <circle cx="440" cy="78" r="2.5" fill="#c0d0e0" opacity="0.85"/>
      <circle cx="440" cy="78" r="6" fill="#8a9aaa" opacity="0.18"/>
    </svg>
  );
}

// ─── 2. 寒铁飞剑 (灵品) · 六角冰晶 + 雪花护手 + 飘冰晶 ────────────────────────
function FrostSword({width, h, style, uid}) {
  const C = "#7ab8d4", C2 = "#c0e8f4";
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={C} stopOpacity="0.45"/>
          <stop offset="22%" stopColor={C2} stopOpacity="0.95"/>
          <stop offset="55%" stopColor="#fff" stopOpacity="1"/>
          <stop offset="85%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="100%" stopColor="#fff" stopOpacity="0.85"/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C2}/>
          <stop offset="50%" stopColor={C}/>
          <stop offset="100%" stopColor="#3a6890"/>
        </linearGradient>
      </defs>
      {/* 寒雾 */}
      <ellipse cx="240" cy="78" rx="190" ry="12" fill={C} opacity="0.18"/>
      <ellipse cx="280" cy="78" rx="140" ry="3" fill="#fff" opacity="0.3"/>

      {/* 飘散冰晶 */}
      {[[80,38,4],[180,28,3],[260,40,3.5],[340,30,4],[400,42,3]].map(([x,y,s],i)=>(
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0,60,120].map(a=>(
            <line key={a} x1="0" y1="0" x2={s*Math.cos(a*Math.PI/180)} y2={s*Math.sin(a*Math.PI/180)}
              stroke={C2} strokeWidth="0.6" opacity="0.7"/>
          ))}
          {[180,240,300].map(a=>(
            <line key={a} x1="0" y1="0" x2={s*Math.cos(a*Math.PI/180)} y2={s*Math.sin(a*Math.PI/180)}
              stroke={C2} strokeWidth="0.6" opacity="0.7"/>
          ))}
          <circle r="1" fill="#fff" opacity="0.9"/>
        </g>
      ))}

      {/* 寒冰短穗 */}
      <ellipse cx="48" cy="98" rx="7" ry="2.5" fill={C} stroke="#3a6890" strokeWidth="0.5"/>
      {Array.from({length:14},(_,i)=>{
        const x = 41 + i*1.1;
        const sway = Math.sin(i*0.7)*1.5;
        return <path key={i} d={`M${x} 101 Q${x+sway*0.5} 118 ${x+sway} 135`}
          stroke={i%3===0?"#fff":C2} strokeWidth="0.65" fill="none" opacity={0.8}/>;
      })}
      {/* 流苏末端小冰晶 */}
      {[44,50,54].map((x,i)=>(
        <path key={i} d={`M${x} 138 L${x+1.5} 140 L${x} 142 L${x-1.5} 140 Z`} fill={C2}/>
      ))}

      {/* 六角冰晶剑首 */}
      <g transform="translate(48 78)">
        <path d="M-9,-5 L0,-10 L9,-5 L9,5 L0,10 L-9,5 Z"
          fill={`url(#${uid}m)`} stroke={C2} strokeWidth="0.8"/>
        <path d="M-5,-2.5 L0,-5.5 L5,-2.5 L5,2.5 L0,5.5 L-5,2.5 Z"
          fill={C2} stroke="#fff" strokeWidth="0.4"/>
        {/* 内部六角线 */}
        {[0,60,120].map(a=>{
          const rad=a*Math.PI/180;
          return <line key={a} x1={-5*Math.cos(rad)} y1={-5*Math.sin(rad)}
            x2={5*Math.cos(rad)} y2={5*Math.sin(rad)} stroke="#fff" strokeWidth="0.4" opacity="0.7"/>;
        })}
        <circle r="1.5" fill="#fff"/>
      </g>

      {/* 缠绳柄 */}
      <rect x="62" y="72" width="24" height="12" rx="1.5" fill="#1a2838"/>
      {[64,68,72,76,80,84].map(x=>(
        <path key={x} d={`M${x} 72 Q${x+1} 78 ${x-1} 84`} stroke={C2} strokeWidth="0.7" fill="none" opacity="0.85"/>
      ))}

      {/* 雪花护手 (6-point star) */}
      <g transform="translate(98 78)">
        {[0,60,120,180,240,300].map(a=>{
          const rad = a*Math.PI/180;
          return (
            <g key={a}>
              <line x1="0" y1="0" x2={13*Math.cos(rad)} y2={13*Math.sin(rad)}
                stroke={`url(#${uid}m)`} strokeWidth="3" strokeLinecap="round"/>
              {/* 雪花分支 */}
              <line x1={7*Math.cos(rad)} y1={7*Math.sin(rad)}
                x2={10*Math.cos((a-22)*Math.PI/180)} y2={10*Math.sin((a-22)*Math.PI/180)}
                stroke={C2} strokeWidth="1.1" strokeLinecap="round"/>
              <line x1={7*Math.cos(rad)} y1={7*Math.sin(rad)}
                x2={10*Math.cos((a+22)*Math.PI/180)} y2={10*Math.sin((a+22)*Math.PI/180)}
                stroke={C2} strokeWidth="1.1" strokeLinecap="round"/>
            </g>
          );
        })}
        <circle r="4" fill={C2} stroke={C} strokeWidth="0.7"/>
        <circle r="2" fill="#fff" opacity="0.9"/>
      </g>

      {/* 剑身 + 冰晶刻纹 */}
      <path d="M114 73 L420 76 L443 78 L420 80 L114 83 Z" fill={`url(#${uid}b)`}/>
      {[145,185,225,265,305,345,385].map(x=>(
        <path key={x} d={`M${x},75 L${x+3},77 L${x+3},79 L${x},81 L${x-3},79 L${x-3},77 Z`}
          fill="none" stroke={C2} strokeWidth="0.5" opacity="0.7"/>
      ))}
      <path d="M120 78 L420 78" stroke={C2} strokeWidth="0.4" opacity="0.7"/>
      <path d="M140 76 L400 77.5" stroke="#fff" strokeWidth="0.5" opacity="0.6"/>

      {/* 剑尖寒光 */}
      <circle cx="443" cy="78" r="6" fill="#fff" opacity="0.95"/>
      <circle cx="443" cy="78" r="14" fill={C2} opacity="0.5"/>
      <circle cx="443" cy="78" r="24" fill={C} opacity="0.18"/>
      <path d="M442 78 L460 73 L458 78 L460 83 Z" fill={C2} opacity="0.7"/>
    </svg>
  );
}

// ─── 3. 青莲剑 (道品) · 莲花护手 + 蓝宝石 + 金色长穗 + 莲瓣纷飞 ───────────────
function LotusSword({width, h, style, uid}) {
  const C = "#6adc9a", C2 = "#a8f0c8", GEM = "#3a9fd8";
  const TASSEL = "#e8c96a", TASSEL_HL = "#fff8d8";
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={C} stopOpacity="0.4"/>
          <stop offset="20%" stopColor={C2} stopOpacity="0.95"/>
          <stop offset="50%" stopColor="#fff" stopOpacity="1"/>
          <stop offset="80%" stopColor={C} stopOpacity="0.9"/>
          <stop offset="100%" stopColor="#fff" stopOpacity="0.85"/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8ffe8"/>
          <stop offset="50%" stopColor={C}/>
          <stop offset="100%" stopColor="#2a6a4a"/>
        </linearGradient>
        <radialGradient id={`${uid}gem`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#a8e0ff"/>
          <stop offset="40%" stopColor={GEM}/>
          <stop offset="100%" stopColor="#0a3a68"/>
        </radialGradient>
        <linearGradient id={`${uid}tas`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={TASSEL_HL}/>
          <stop offset="25%" stopColor={TASSEL}/>
          <stop offset="100%" stopColor="#a07810"/>
        </linearGradient>
      </defs>

      {/* 翠绿剑气 */}
      <ellipse cx="240" cy="78" rx="190" ry="6" fill={C} opacity="0.15"/>
      <ellipse cx="280" cy="78" rx="140" ry="2" fill="#fff" opacity="0.22"/>

      {/* 飘落莲花瓣 */}
      {[[100,32,8,-25],[200,24,7,18],[300,36,8,-12],[380,28,7,22]].map(([x,y,s,r],i)=>(
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d={`M0,-${s} Q${s*0.5},-${s*0.3} ${s*0.4},${s*0.3} Q0,${s*0.5} -${s*0.4},${s*0.3} Q-${s*0.5},-${s*0.3} 0,-${s} Z`}
            fill={C} opacity="0.55" stroke={C} strokeWidth="0.3"/>
          <path d={`M0,-${s*0.7} L0,${s*0.3}`} stroke={C} strokeWidth="0.4" opacity="0.7"/>
        </g>
      ))}

      {/* 金色长穗 */}
      <ellipse cx="48" cy="98" rx="9" ry="3.5" fill={`url(#${uid}tas)`} stroke="#a07810" strokeWidth="0.6"/>
      <path d="M40 96 Q48 92 56 96 L54 100 L42 100 Z" fill={TASSEL}/>
      {Array.from({length:28},(_,i)=>{
        const x = 36 + i*0.85;
        const sway = Math.sin(i*0.55) * 3;
        const endY = 175 + (i%4)*2;
        return (
          <path key={i}
            d={`M${x} 102 Q${x+sway*0.6} 125 ${x+sway} 148 Q${x+sway*1.3} 165 ${x+sway*1.1} ${endY}`}
            stroke={i%5===0?TASSEL_HL:TASSEL} strokeWidth={0.7+(i%2)*0.15}
            fill="none" opacity={0.72+(i%3)*0.09}/>
        );
      })}
      {Array.from({length:14},(_,i)=>(
        <circle key={i} cx={38+i*1.7} cy={177+(i%3)*2} r="0.55" fill={TASSEL_HL} opacity="0.85"/>
      ))}

      {/* 莲花苞剑首 */}
      <g transform="translate(48 78)">
        {/* 后置莲叶 */}
        <path d="M-3,-10 Q5,-13 12,-9 Q12,-3 8,0 Q12,3 12,9 Q5,13 -3,10 Q-9,5 -9,0 Q-9,-5 -3,-10 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.7"/>
        {/* 莲瓣分裂线 */}
        <path d="M-3,-8 Q4,-3 5,0 Q4,3 -3,8" stroke={C} strokeWidth="0.5" fill="none" opacity="0.8"/>
        <path d="M12,0 Q5,-2 0,0 Q5,2 12,0" stroke={C} strokeWidth="0.4" fill="none" opacity="0.7"/>
        {/* 喙状 */}
        <path d="M-9 0 Q-16 -2 -18 -6 Q-14 -8 -9 -5 Q-6 -2 -8 1 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.6"/>
        {/* 须 */}
        <path d="M-11 5 Q-14 12 -10 18" stroke={C} strokeWidth="0.6" fill="none" opacity="0.8"/>
        <path d="M-5 7 Q-2 14 1 20" stroke={C} strokeWidth="0.5" fill="none" opacity="0.7"/>
        {/* 蓝宝石眼 */}
        <circle cx="-2" cy="-3" r="1.8" fill={`url(#${uid}gem)`}/>
        <circle cx="-2.5" cy="-3.5" r="0.6" fill="#fff"/>
      </g>

      {/* 缠绳柄 */}
      <rect x="64" y="71" width="26" height="14" rx="1.5" fill="#1a0808"/>
      {[66,70,74,78,82,86].map(x=>(
        <path key={x} d={`M${x} 71 Q${x+1.5} 78 ${x-1.5} 85`} stroke="#0a0404" strokeWidth="1" fill="none" opacity="0.9"/>
      ))}
      <rect x="63" y="71" width="2.5" height="14" fill={`url(#${uid}m)`}/>
      <rect x="88" y="71" width="2.5" height="14" fill={`url(#${uid}m)`}/>

      {/* 莲花瓣 S 护手 */}
      <path d="M91 71 Q97 62 106 65 Q113 68 110 73 Q106 75 102 72 Q98 70 95 73 Q93 75 92 71 Z"
        fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.8"/>
      <path d="M106 65 Q113 58 120 62 Q124 66 119 70" stroke={C} strokeWidth="0.7" fill={C} fillOpacity="0.5"/>
      <path d="M91 85 Q97 94 106 91 Q113 88 110 83 Q106 81 102 84 Q98 86 95 83 Q93 81 92 85 Z"
        fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.8"/>
      <path d="M106 91 Q113 98 120 94 Q124 90 119 86" stroke={C} strokeWidth="0.7" fill={C} fillOpacity="0.5"/>
      {/* 蓝宝石中心 */}
      <circle cx="103" cy="78" r="6.5" fill={`url(#${uid}m)`} stroke={C} strokeWidth="1"/>
      <circle cx="103" cy="78" r="4.5" fill={`url(#${uid}gem)`} stroke="#0a3a68" strokeWidth="0.5"/>
      <circle cx="101.5" cy="76" r="1.4" fill="#fff" opacity="0.95"/>

      {/* 剑身 + 莲叶纹 */}
      <path d="M115 73 L420 76 L443 78 L420 80 L115 83 Z" fill={`url(#${uid}b)`}/>
      {[140,180,220,260,300,340,380].map(x=>(
        <path key={x} d={`M${x-4} 78 Q${x} 75 ${x+4} 78 Q${x} 81 ${x-4} 78`}
          fill="none" stroke={C} strokeWidth="0.4" opacity="0.6"/>
      ))}
      <path d="M120 78 L420 78" stroke={C} strokeWidth="0.4" opacity="0.6"/>
      <path d="M135 76 L400 77.5" stroke="#fff" strokeWidth="0.5" opacity="0.6"/>

      {/* 剑尖 */}
      <circle cx="443" cy="78" r="6" fill="#fff" opacity="0.98"/>
      <circle cx="443" cy="78" r="14" fill={C2} opacity="0.5"/>
      <circle cx="443" cy="78" r="24" fill={C} opacity="0.2"/>
      <path d="M442 78 L460 73 L458 78 L460 83 Z" fill={C} opacity="0.6"/>
    </svg>
  );
}

// ─── 4. 雷渊剑 (道品) · 雷云首 + 锯齿闪电护手 + 紫电缠剑 ─────────────────────
function ThunderSword({width, h, style, uid}) {
  const C = "#a87cd4", C2 = "#5a3a78", BOLT = "#7aa8ff";
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={C2} stopOpacity="0.55"/>
          <stop offset="22%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="50%" stopColor="#fff" stopOpacity="1"/>
          <stop offset="80%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="100%" stopColor={BOLT} stopOpacity="0.9"/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C}/>
          <stop offset="50%" stopColor={C2}/>
          <stop offset="100%" stopColor="#1a0828"/>
        </linearGradient>
      </defs>

      {/* 紫电氛围 */}
      <ellipse cx="240" cy="78" rx="200" ry="14" fill={C} opacity="0.16"/>

      {/* 爬动电弧 - 剑身上方 */}
      <path d="M120 50 L140 45 L155 52 L175 42 L195 50 L215 38 L240 50 L270 40 L300 52 L330 42 L360 50 L390 45 L415 50"
        stroke={BOLT} strokeWidth="1.2" fill="none" opacity="0.85"/>
      <path d="M120 50 L140 45 L155 52 L175 42 L195 50 L215 38 L240 50 L270 40 L300 52 L330 42 L360 50 L390 45 L415 50"
        stroke="#fff" strokeWidth="0.5" fill="none" opacity="0.95"/>
      {/* 剑身下方电弧 */}
      <path d="M130 108 L155 115 L180 105 L210 113 L245 105 L280 115 L315 105 L350 113 L385 107 L415 110"
        stroke={BOLT} strokeWidth="0.9" fill="none" opacity="0.7"/>

      {/* 电芒粒子 */}
      {[[110,55],[175,45],[260,42],[340,48],[400,53],[150,108],[290,108]].map(([x,y],i)=>(
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0,-3 L1,0 L0,3 L-1,0 Z" fill="#fff"/>
          <circle r="2" fill={BOLT} opacity="0.5"/>
        </g>
      ))}

      {/* 紫黑短穗带电芒 */}
      <ellipse cx="48" cy="98" rx="7" ry="2.5" fill={C2} stroke="#1a0828" strokeWidth="0.5"/>
      {Array.from({length:14},(_,i)=>{
        const x = 41 + i*1.1;
        const jitter = (i%2-0.5)*2;
        return <path key={i}
          d={`M${x} 101 L${x+jitter} 115 L${x-jitter*0.5} 130 L${x+jitter*0.3} 142`}
          stroke={i%3===0?BOLT:C2} strokeWidth="0.65" fill="none" opacity={0.82}/>;
      })}
      {/* 流苏末端电火花 */}
      {[44,50,54].map((x,i)=>(
        <g key={i}>
          <circle cx={x} cy="144" r="0.8" fill={BOLT}/>
          <circle cx={x} cy="144" r="2" fill={BOLT} opacity="0.4"/>
        </g>
      ))}

      {/* 雷云剑首 */}
      <g transform="translate(48 78)">
        {/* 云团轮廓 */}
        <path d="M-10 -4 Q-12 -8 -8 -10 Q-3 -12 0 -8 Q4 -12 9 -9 Q13 -6 11 -2 Q14 2 11 6 Q9 11 4 10 Q-1 13 -5 9 Q-11 9 -12 4 Q-14 0 -10 -4 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.7"/>
        {/* 云团内部漩涡 */}
        <path d="M-5 -3 Q0 -1 4 -3 M-4 3 Q1 5 5 3" stroke={C} strokeWidth="0.5" fill="none" opacity="0.7"/>
        {/* 中心闭眼 - 朱砂红横线 */}
        <path d="M-4 0 Q0 2 4 0" stroke="#ff4040" strokeWidth="1.2" fill="none"/>
        <path d="M-4 0 Q0 -1 4 0" stroke="#ff8080" strokeWidth="0.4" fill="none" opacity="0.7"/>
        {/* 须 - 电芒形 */}
        <path d="M-10 5 L-12 10 L-9 11 L-13 16 L-10 18" stroke={BOLT} strokeWidth="0.7" fill="none" opacity="0.9"/>
        <path d="M-4 8 L-3 13 L-5 14 L-2 20" stroke={C} strokeWidth="0.6" fill="none" opacity="0.85"/>
      </g>

      {/* 黑紫缠柄 */}
      <rect x="62" y="72" width="26" height="12" rx="1.5" fill="#0a0420"/>
      {[64,68,72,76,80,84,88].map(x=>(
        <path key={x} d={`M${x} 72 Q${x+1} 78 ${x-1} 84`} stroke={BOLT} strokeWidth="0.5" fill="none" opacity="0.8"/>
      ))}

      {/* 锯齿闪电护手 (不对称) */}
      <path d="M90 71 L100 64 L97 70 L108 62 L105 70 L114 70 L112 75 L108 73 L106 78 L114 78 L108 82 L106 78 L112 82 L114 86 L105 86 L108 86 L97 94 L100 86 L90 86 Z"
        fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.8"/>
      {/* 闪电护手高光 */}
      <path d="M100 64 L105 70 M108 62 L106 70" stroke={BOLT} strokeWidth="0.8" fill="none" opacity="0.9"/>
      <path d="M100 86 L105 86 M108 94 L106 86" stroke={BOLT} strokeWidth="0.8" fill="none" opacity="0.9"/>
      {/* 中心电球 */}
      <circle cx="103" cy="78" r="5" fill={C}/>
      <circle cx="103" cy="78" r="3" fill={BOLT}/>
      <circle cx="103" cy="78" r="1.5" fill="#fff"/>

      {/* 紫黑剑身 + 雷纹 */}
      <path d="M114 73 L420 76 L443 78 L420 80 L114 83 Z" fill={`url(#${uid}b)`}/>
      {/* 中央血槽 - 闪电纹 */}
      <path d="M125 78 L155 76 L180 79 L210 76 L240 79 L275 76 L310 79 L345 76 L380 79 L415 78"
        stroke={BOLT} strokeWidth="0.6" fill="none" opacity="0.85"/>
      <path d="M125 78 L155 76 L180 79 L210 76 L240 79 L275 76 L310 79 L345 76 L380 79 L415 78"
        stroke="#fff" strokeWidth="0.25" fill="none" opacity="0.7"/>

      {/* 剑尖 - 强电光 */}
      <circle cx="443" cy="78" r="6" fill="#fff" opacity="0.98"/>
      <circle cx="443" cy="78" r="13" fill={BOLT} opacity="0.55"/>
      <circle cx="443" cy="78" r="24" fill={C} opacity="0.22"/>
      <path d="M442 78 L450 70 L455 74 L460 78 L455 82 L450 86 L442 78 Z" fill={BOLT} opacity="0.6"/>
      <path d="M442 78 L458 76 L462 78 L458 80 Z" fill="#fff" opacity="0.5"/>
    </svg>
  );
}

// ─── 5. 玄金飞剑 (仙品) · 龙首咆哮 + 龙身护手 + 龙鳞剑身 + 红金三穗 ──────────
function GoldSword({width, h, style, uid}) {
  const C = "#c4a050", C2 = "#fff8d8", DK = "#5a3a10";
  const RED = "#c41e1e";
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={C} stopOpacity="0.5"/>
          <stop offset="20%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="55%" stopColor="#fff" stopOpacity="1"/>
          <stop offset="80%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="100%" stopColor={C2} stopOpacity="0.85"/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C2}/>
          <stop offset="50%" stopColor={C}/>
          <stop offset="100%" stopColor={DK}/>
        </linearGradient>
        <linearGradient id={`${uid}red`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff8080"/>
          <stop offset="60%" stopColor={RED}/>
          <stop offset="100%" stopColor="#5a0808"/>
        </linearGradient>
      </defs>

      {/* 金色剑气 */}
      <ellipse cx="240" cy="78" rx="200" ry="10" fill={C} opacity="0.22"/>
      <ellipse cx="280" cy="78" rx="150" ry="4" fill="#fff" opacity="0.3"/>

      {/* 飘动龙形剑气（仅轮廓） */}
      <path d="M130 40 Q180 30 230 40 Q280 50 330 35 Q370 28 410 38"
        stroke={C} strokeWidth="0.8" fill="none" opacity="0.45" strokeDasharray="3 3"/>
      <text x="200" y="32" fontSize="9" fill={C} opacity="0.6" fontWeight="bold">玄</text>
      <text x="320" y="32" fontSize="9" fill={C} opacity="0.6" fontWeight="bold">金</text>

      {/* 三股流苏：中金 + 两侧红 */}
      <ellipse cx="48" cy="98" rx="11" ry="4" fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.7"/>
      {/* 左侧红穗 */}
      {Array.from({length:8},(_,i)=>{
        const x = 32 + i*1;
        return <path key={i} d={`M${x} 101 Q${x-1} 118 ${x-2} 138`}
          stroke={i%2?"#ff8080":RED} strokeWidth="0.7" fill="none" opacity="0.85"/>;
      })}
      {/* 中央金穗 */}
      {Array.from({length:14},(_,i)=>{
        const x = 41 + i*1;
        const sway = Math.sin(i*0.4)*1.5;
        return <path key={i} d={`M${x} 101 Q${x+sway*0.5} 125 ${x+sway} 150 Q${x+sway*0.9} 168 ${x+sway*0.7} 180`}
          stroke={i%3===0?C2:C} strokeWidth="0.7" fill="none" opacity="0.88"/>;
      })}
      {/* 右侧红穗 */}
      {Array.from({length:8},(_,i)=>{
        const x = 56 + i*1;
        return <path key={i} d={`M${x} 101 Q${x+1} 118 ${x+2} 138`}
          stroke={i%2?"#ff8080":RED} strokeWidth="0.7" fill="none" opacity="0.85"/>;
      })}
      {/* 流苏铃铛 */}
      <circle cx="32" cy="138" r="2" fill={`url(#${uid}red)`}/>
      <circle cx="64" cy="138" r="2" fill={`url(#${uid}red)`}/>
      <circle cx="48" cy="180" r="1.5" fill={C2}/>

      {/* 龙首剑首 - 咆哮 */}
      <g transform="translate(48 78)">
        {/* 头主体 */}
        <path d="M-3 -11 Q9 -14 14 -10 Q16 -3 13 0 Q16 4 13 10 Q9 14 -3 11 Q-9 6 -10 0 Q-9 -5 -3 -11 Z"
          fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.7"/>
        {/* 上角 */}
        <path d="M5 -12 Q9 -19 16 -16 Q19 -10 14 -8 Q10 -10 7 -11 Z"
          fill={C} stroke={DK} strokeWidth="0.5"/>
        <path d="M-3 -11 Q-2 -16 2 -15 Q4 -12 1 -10" fill={C} stroke={DK} strokeWidth="0.4"/>
        {/* 张开的嘴 */}
        <path d="M-10 0 Q-18 -3 -22 -8 Q-18 -10 -12 -7 L-10 -2 Q-16 -2 -14 2 L-10 0 Z"
          fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.6"/>
        <path d="M-22 -8 L-19 -6 M-20 -6 L-17 -5" stroke="#fff" strokeWidth="0.4" opacity="0.8"/>
        {/* 牙 */}
        <path d="M-18 -7 L-17 -4 M-15 -6 L-14 -3" stroke="#fff" strokeWidth="0.6"/>
        {/* 龙须 */}
        <path d="M-11 6 Q-16 13 -10 22 Q-7 18 -8 12" stroke={C} strokeWidth="0.7" fill="none" opacity="0.9"/>
        <path d="M-4 9 Q0 16 4 24" stroke={C} strokeWidth="0.6" fill="none" opacity="0.8"/>
        {/* 眼睛 - 燃烧红 */}
        <circle cx="0" cy="-4" r="2.2" fill="#fff"/>
        <circle cx="0" cy="-4" r="1.5" fill={RED}/>
        <circle cx="-0.5" cy="-4.5" r="0.6" fill="#fff"/>
        {/* 鳞片纹 */}
        <path d="M3 -5 Q6 -4 8 -2 M3 0 Q6 1 8 3 M3 5 Q6 6 8 8" stroke={DK} strokeWidth="0.4" fill="none" opacity="0.7"/>
      </g>

      {/* 金线缠柄 */}
      <rect x="68" y="72" width="22" height="12" rx="1" fill="#2a1808"/>
      {[70,74,78,82,86].map(x=>(
        <path key={x} d={`M${x} 72 Q${x+1.5} 78 ${x-1.5} 84`} stroke={C} strokeWidth="1" fill="none" opacity="0.95"/>
      ))}
      {[70,74,78,82,86].map(x=>(
        <path key={'h'+x} d={`M${x-0.5} 73 Q${x+1} 78 ${x-2} 83`} stroke={C2} strokeWidth="0.3" fill="none" opacity="0.7"/>
      ))}
      <rect x="67" y="71" width="2.5" height="14" fill={`url(#${uid}m)`}/>
      <rect x="89" y="71" width="2.5" height="14" fill={`url(#${uid}m)`}/>

      {/* 龙身缠绕护手 (龙形护手) */}
      <path d="M92 72 Q103 64 116 72 Q113 80 108 78 Q103 76 100 80 Q98 82 95 80 Q92 78 92 72 Z"
        fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.7"/>
      <path d="M92 84 Q103 92 116 84 Q113 76 108 78 Q103 80 100 76 Q98 74 95 76 Q92 78 92 84 Z"
        fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.7"/>
      {/* 龙鳞细节 */}
      <path d="M95 70 Q100 72 105 70 M95 86 Q100 84 105 86" stroke={DK} strokeWidth="0.4" fill="none" opacity="0.7"/>
      {/* 中心红宝石 */}
      <circle cx="103" cy="78" r="5" fill={`url(#${uid}m)`} stroke={DK} strokeWidth="0.8"/>
      <circle cx="103" cy="78" r="3.5" fill={`url(#${uid}red)`} stroke="#3a0606" strokeWidth="0.5"/>
      <circle cx="101.5" cy="76.5" r="1.2" fill="#fff" opacity="0.95"/>

      {/* 剑身 + 龙鳞纹 */}
      <path d="M115 73 L420 76 L443 78 L420 80 L115 83 Z" fill={`url(#${uid}b)`}/>
      {/* 龙鳞层 */}
      {[140,170,200,230,260,290,320,350,380,410].map(x=>(
        <g key={x}>
          <path d={`M${x-5} 76 Q${x} 73 ${x+5} 76`} stroke={C} strokeWidth="0.4" fill="none" opacity="0.6"/>
          <path d={`M${x-5} 80 Q${x} 83 ${x+5} 80`} stroke={C} strokeWidth="0.4" fill="none" opacity="0.6"/>
        </g>
      ))}
      {/* 龙脊 */}
      <path d="M120 78 L420 78" stroke={C} strokeWidth="0.6" opacity="0.8"/>
      <path d="M120 78 L420 78" stroke="#fff" strokeWidth="0.3" opacity="0.6"/>
      {/* 玄字刻于剑身近格 */}
      <text x="135" y="80" fontSize="6" fill={DK} fontWeight="bold" opacity="0.6">玄</text>

      {/* 剑尖 - 金光强烈 */}
      <circle cx="443" cy="78" r="7" fill="#fff" opacity="0.99"/>
      <circle cx="443" cy="78" r="16" fill={C2} opacity="0.55"/>
      <circle cx="443" cy="78" r="28" fill={C} opacity="0.22"/>
      <path d="M442 78 L460 73 L458 78 L460 83 Z" fill={C} opacity="0.7"/>
      <path d="M442 78 L455 76 L455 80 Z" fill="#fff" opacity="0.5"/>
    </svg>
  );
}

// ─── 6. 无名天剑 (仙品·究极) · 星辰首 + 凤翼护手 + 宇宙剑身 + 剑阵环绕 ───────
function HeavenSword({width, h, style, uid}) {
  const C = "#e8c96a", C2 = "#fff8d8", PURPLE = "#a87cd4", CYAN = "#7adcd4";
  return (
    <svg width={width} height={h} viewBox="0 0 460 195" fill="none" style={style}>
      <defs>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={CYAN} stopOpacity="0.5"/>
          <stop offset="20%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="45%" stopColor="#fff" stopOpacity="1"/>
          <stop offset="65%" stopColor={C} stopOpacity="0.95"/>
          <stop offset="85%" stopColor={PURPLE} stopOpacity="0.85"/>
          <stop offset="100%" stopColor={C2}/>
        </linearGradient>
        <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C2}/>
          <stop offset="50%" stopColor={C}/>
          <stop offset="100%" stopColor="#7a5810"/>
        </linearGradient>
        <radialGradient id={`${uid}orb`} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#fff"/>
          <stop offset="30%" stopColor={C2}/>
          <stop offset="60%" stopColor={C}/>
          <stop offset="100%" stopColor="#3a2810"/>
        </radialGradient>
      </defs>

      {/* 多重剑气光晕 */}
      <ellipse cx="240" cy="78" rx="220" ry="20" fill={C} opacity="0.18"/>
      <ellipse cx="240" cy="78" rx="200" ry="12" fill={PURPLE} opacity="0.1"/>
      <ellipse cx="280" cy="78" rx="160" ry="5" fill="#fff" opacity="0.32"/>

      {/* 星辰粒子（散布全图） */}
      {[[80,30,1.5],[160,22,2],[220,38,1.2],[290,18,1.8],[360,30,1.5],[420,24,1.2],
        [120,108,1.5],[200,128,2],[280,118,1.5],[360,130,1.8],[400,118,1.2]].map(([x,y,r],i)=>(
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#fff" opacity="0.95"/>
          <circle cx={x} cy={y} r={r*2.5} fill={i%2?C:PURPLE} opacity="0.35"/>
          <path d={`M${x-r*2} ${y} L${x+r*2} ${y} M${x} ${y-r*2} L${x} ${y+r*2}`} stroke="#fff" strokeWidth="0.3" opacity="0.7"/>
        </g>
      ))}

      {/* 剑阵 - 5 把环绕小剑 (简化的小剑) */}
      {[[180,40,-15],[260,28,8],[340,42,-20],[200,118,12],[330,118,-18]].map(([x,y,r],i)=>(
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <line x1="-12" y1="0" x2="10" y2="0" stroke={C} strokeWidth="1.4" strokeLinecap="round"/>
          <line x1="-12" y1="0" x2="10" y2="0" stroke="#fff" strokeWidth="0.4" strokeLinecap="round" opacity="0.85"/>
          <circle cx="-13" cy="0" r="1.8" fill={C2}/>
          <circle cx="11" cy="0" r="1.2" fill="#fff"/>
        </g>
      ))}

      {/* 光带流苏（无物质，纯光） */}
      {Array.from({length:16},(_,i)=>{
        const x = 36 + i*1.6;
        const sway = Math.sin(i*0.5) * 4;
        const colors = [C, C2, "#fff", PURPLE, CYAN];
        return (
          <path key={i}
            d={`M${x} 90 Q${x+sway*0.6} 115 ${x+sway} 140 Q${x+sway*1.4} 158 ${x+sway*1.1} 175`}
            stroke={colors[i%5]} strokeWidth="0.9" fill="none" opacity={0.65+(i%3)*0.1}
            strokeLinecap="round"/>
        );
      })}
      {/* 光带末端星点 */}
      {[36,44,52,60,68].map((x,i)=>(
        <g key={i}>
          <circle cx={x+i*1.5} cy={175+(i%2)*3} r="1" fill="#fff"/>
          <circle cx={x+i*1.5} cy={175+(i%2)*3} r="2.5" fill={C} opacity="0.5"/>
        </g>
      ))}

      {/* 星辰圆球剑首 */}
      <g transform="translate(48 78)">
        {/* 外层光环 */}
        <circle r="14" stroke={C} strokeWidth="0.6" fill="none" opacity="0.6" strokeDasharray="2 3"/>
        <circle r="12" stroke={PURPLE} strokeWidth="0.4" fill="none" opacity="0.5"/>
        {/* 圆球本体 */}
        <circle r="10" fill={`url(#${uid}orb)`} stroke={C} strokeWidth="0.6"/>
        {/* 内部星空 */}
        <circle r="8" fill="#0a0420" opacity="0.5"/>
        {/* 内部小星 */}
        <circle cx="-3" cy="-2" r="0.6" fill="#fff"/>
        <circle cx="3" cy="0" r="0.5" fill={C}/>
        <circle cx="-1" cy="3" r="0.4" fill="#fff"/>
        <circle cx="2" cy="-4" r="0.4" fill={CYAN}/>
        {/* 中心大星 */}
        <path d="M0,-4 L1,-1 L4,0 L1,1 L0,4 L-1,1 L-4,0 L-1,-1 Z" fill="#fff" opacity="0.95"/>
        {/* 喙状（保持剑首结构） */}
        <path d="M-10 0 Q-18 -2 -20 -7 Q-16 -10 -10 -7 Q-6 -3 -8 2 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.6"/>
        {/* 光须 - 飘逸 */}
        <path d="M-12 6 Q-16 14 -10 20" stroke={C} strokeWidth="0.6" fill="none" opacity="0.85"/>
        <path d="M-6 9 Q-2 16 3 22" stroke={C2} strokeWidth="0.5" fill="none" opacity="0.85"/>
        {/* 顶部"天"字浮空 */}
        <text x="0" y="-16" fontSize="6" fill={C} textAnchor="middle" fontWeight="bold" opacity="0.85">天</text>
      </g>

      {/* 光带柄（无物质感） */}
      <rect x="64" y="72" width="26" height="12" rx="3" fill="#1a1010" opacity="0.6"/>
      <rect x="64" y="72" width="26" height="12" rx="3" fill={`url(#${uid}m)`} opacity="0.5"/>
      {[66,70,74,78,82,86].map(x=>(
        <path key={x} d={`M${x} 72 Q${x+1.5} 78 ${x-1.5} 84`} stroke={C2} strokeWidth="0.8" fill="none" opacity="0.95"/>
      ))}

      {/* 凤翼护手 */}
      <g transform="translate(103 78)">
        {/* 上翼 */}
        <path d="M-10 -2 Q-6 -10 2 -12 Q10 -13 18 -8 Q14 -5 8 -7 Q4 -8 0 -6 Q-2 -6 -10 -2 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.7"/>
        {/* 翼尖羽毛 */}
        <path d="M2 -12 Q4 -16 8 -14 Q6 -13 4 -12" fill={C} opacity="0.85"/>
        <path d="M10 -13 Q14 -16 16 -12 Q14 -12 12 -12" fill={C} opacity="0.75"/>
        {/* 翼羽线 */}
        <path d="M-6 -8 L-2 -10 M-2 -9 L4 -11 M4 -11 L10 -11" stroke={C2} strokeWidth="0.4" fill="none" opacity="0.85"/>
        {/* 下翼 */}
        <path d="M-10 2 Q-6 10 2 12 Q10 13 18 8 Q14 5 8 7 Q4 8 0 6 Q-2 6 -10 2 Z"
          fill={`url(#${uid}m)`} stroke={C} strokeWidth="0.7"/>
        <path d="M2 12 Q4 16 8 14 Q6 13 4 12" fill={C} opacity="0.85"/>
        <path d="M10 13 Q14 16 16 12 Q14 12 12 12" fill={C} opacity="0.75"/>
        <path d="M-6 8 L-2 10 M-2 9 L4 11 M4 11 L10 11" stroke={C2} strokeWidth="0.4" fill="none" opacity="0.85"/>
        {/* 中心星辰宝石 */}
        <circle r="5" fill="#0a0420"/>
        <circle r="4.5" fill={`url(#${uid}orb)`}/>
        <path d="M0,-3 L1,-0.5 L3,0 L1,0.5 L0,3 L-1,0.5 L-3,0 L-1,-0.5 Z" fill="#fff"/>
      </g>

      {/* 宇宙剑身 */}
      <path d="M122 73 L420 76 L443 78 L420 80 L122 83 Z" fill={`url(#${uid}b)`}/>
      {/* 剑身宇宙星点 */}
      {[160,200,240,280,320,360,400].map((x,i)=>(
        <g key={x}>
          <circle cx={x} cy={i%2?76:80} r="0.6" fill="#fff" opacity="0.9"/>
          <circle cx={x} cy={i%2?76:80} r="1.8" fill={C} opacity="0.35"/>
        </g>
      ))}
      {/* 主血槽 */}
      <path d="M130 78 L420 78" stroke={C} strokeWidth="0.5" opacity="0.85"/>
      <path d="M130 78 L420 78" stroke="#fff" strokeWidth="0.25" opacity="0.7"/>
      {/* 副反光带 */}
      <path d="M145 76 L400 77.5" stroke="#fff" strokeWidth="0.5" opacity="0.7"/>
      <path d="M170 80 L390 79" stroke={CYAN} strokeWidth="0.4" opacity="0.55"/>

      {/* 剑尖 - 三层光晕究极强 */}
      <circle cx="443" cy="78" r="9"  fill="#fff" opacity="1"/>
      <circle cx="443" cy="78" r="18" fill={C2} opacity="0.6"/>
      <circle cx="443" cy="78" r="30" fill={C} opacity="0.28"/>
      <circle cx="443" cy="78" r="42" fill={PURPLE} opacity="0.12"/>
      {/* 剑尖星芒 */}
      <path d="M443,68 L445,76 L455,78 L445,80 L443,88 L441,80 L431,78 L441,76 Z" fill={C} opacity="0.7"/>
      <path d="M443,72 L444,77 L451,78 L444,79 L443,84 L442,79 L435,78 L442,77 Z" fill="#fff" opacity="0.7"/>
    </svg>
  );
}

// ─── SVG: REALM TOTEM (v2 · 五大境界符箓) ────────────────────────────────────
const RealmTotem = ({realmIndex, color, size=96}) => {
  const c = color, s = size;
  const uid = "tt" + realmIndex + color.replace(/[^a-z0-9]/gi,"").slice(0,4);

  // Common decorations: bagua ring + cinnabar dots + soft red glow
  const Frame = () => (
    <>
      <circle cx="60" cy="60" r="38" fill={CINNABAR} opacity="0.04"/>
      <circle cx="60" cy="60" r="48" fill={c} opacity="0.05"/>
      <circle cx="60" cy="60" r="56" stroke={c} strokeWidth="0.6" opacity="0.22" fill="none"/>
      <circle cx="60" cy="60" r="52" stroke={c} strokeWidth="0.4" opacity="0.18" fill="none" strokeDasharray="2 3"/>
      {[0,45,90,135,180,225,270,315].map(a=>{
        const x=60+54*Math.cos(a*Math.PI/180), y=60+54*Math.sin(a*Math.PI/180);
        return (
          <g key={a}>
            <circle cx={x} cy={y} r="1.4" fill={CINNABAR} opacity="0.7"/>
            <circle cx={x} cy={y} r="2.8" fill={c} opacity="0.18"/>
          </g>
        );
      })}
    </>
  );

  const wrap = (inner) => (
    <svg width={s} height={s} viewBox="0 0 120 120" fill="none">
      <defs>
        <filter id={`${uid}gl`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <Frame/>
      <g filter={`url(#${uid}gl)`}>{inner}</g>
    </svg>
  );

  // 练体期 — warrior on stone tablet, bound by primal chains
  if (realmIndex === 0) return wrap(<>
    <path d="M30 96 L90 96 L86 104 L34 104 Z" fill={c} opacity="0.32"/>
    <path d="M30 96 L90 96" stroke={c} strokeWidth="1.2" opacity="0.6"/>
    <text x="42" y="102" fontSize="4" fill={CINNABAR} opacity="0.7" fontWeight="bold">敕</text>
    <text x="56" y="102" fontSize="4" fill={CINNABAR} opacity="0.7" fontWeight="bold">令</text>
    <text x="70" y="102" fontSize="4" fill={CINNABAR} opacity="0.7" fontWeight="bold">坤</text>
    <circle cx="60" cy="40" r="7" stroke={c} strokeWidth="1.6" fill={c} fillOpacity="0.2"/>
    <path d="M50 50 L70 50 L72 68 L48 68 Z" fill={c} opacity="0.45" stroke={c} strokeWidth="1.2"/>
    <ellipse cx="46" cy="58" rx="5" ry="9" fill={c} opacity="0.5"/>
    <ellipse cx="74" cy="58" rx="5" ry="9" fill={c} opacity="0.5"/>
    <path d="M44 66 L40 80 L46 84 L50 70" fill={c} opacity="0.42"/>
    <path d="M76 66 L80 80 L74 84 L70 70" fill={c} opacity="0.42"/>
    <circle cx="43" cy="82" r="3.5" fill={c} opacity="0.7" stroke={c} strokeWidth="0.8"/>
    <circle cx="77" cy="82" r="3.5" fill={c} opacity="0.7" stroke={c} strokeWidth="0.8"/>
    <path d="M52 68 L48 94 L54 94 L57 68 Z" fill={c} opacity="0.4"/>
    <path d="M68 68 L72 94 L66 94 L63 68 Z" fill={c} opacity="0.4"/>
    <path d="M30 48 Q60 38 90 50" stroke={CINNABAR} strokeWidth="0.8" fill="none" opacity="0.5" strokeDasharray="2 2"/>
    <path d="M30 76 Q60 88 90 74" stroke={CINNABAR} strokeWidth="0.8" fill="none" opacity="0.5" strokeDasharray="2 2"/>
    <circle cx="60" cy="58" r="3" fill={CINNABAR} opacity="0.85"/>
    <text x="60" y="60.5" fontSize="3.5" fill="#fff7c8" textAnchor="middle" fontWeight="bold">力</text>
    <circle cx="40" cy="28" r="1" fill={c} opacity="0.6"/>
    <circle cx="55" cy="25" r="1" fill={c} opacity="0.45"/>
    <circle cx="80" cy="22" r="1" fill={c} opacity="0.3"/>
  </>);

  // 筑基期 — multi-tier pagoda on lotus base with hanging talisman strips
  if (realmIndex === 1) return wrap(<>
    <circle cx="60" cy="14" r="2.5" fill={c} opacity="0.9"/>
    <line x1="60" y1="6" x2="60" y2="14" stroke={c} strokeWidth="1.2" opacity="0.7"/>
    <path d="M52 18 L68 18 L66 28 L54 28 Z" fill={c} opacity="0.7"/>
    <path d="M48 28 Q52 26 56 28 L64 28 Q68 26 72 28" stroke={c} strokeWidth="0.9" fill="none" opacity="0.65"/>
    <path d="M48 30 L72 30 L74 42 L46 42 Z" fill={c} opacity="0.55"/>
    <path d="M44 42 Q48 40 52 42 L68 42 Q72 40 76 42" stroke={c} strokeWidth="0.9" fill="none" opacity="0.6"/>
    <rect x="56" y="34" width="8" height="8" rx="1" fill="rgba(0,0,0,0.4)" stroke={c} strokeWidth="0.4" opacity="0.8"/>
    <path d="M44 44 L76 44 L79 58 L41 58 Z" fill={c} opacity="0.45"/>
    <path d="M39 58 Q44 56 49 58 L71 58 Q76 56 81 58" stroke={c} strokeWidth="0.9" fill="none" opacity="0.6"/>
    <rect x="55" y="48" width="10" height="10" rx="1" fill="rgba(0,0,0,0.5)" stroke={c} strokeWidth="0.4"/>
    <path d="M40 60 L80 60 L84 76 L36 76 Z" fill={c} opacity="0.35"/>
    <path d="M34 76 Q40 74 46 76 L74 76 Q80 74 86 76" stroke={c} strokeWidth="0.9" fill="none" opacity="0.55"/>
    <rect x="53" y="64" width="14" height="12" rx="1" fill="rgba(0,0,0,0.5)" stroke={c} strokeWidth="0.4"/>
    <path d="M28 90 Q35 84 42 88 Q47 82 53 88 Q60 80 67 88 Q73 82 78 88 Q85 84 92 90 L92 96 L28 96 Z"
      fill={c} opacity="0.45" stroke={c} strokeWidth="0.6"/>
    <path d="M28 96 L92 96 L88 102 L32 102 Z" fill={c} opacity="0.3"/>
    <rect x="38" y="58" width="3" height="14" fill={CINNABAR} opacity="0.85"/>
    <text x="39.5" y="68" fontSize="3" fill="#fff7c8" textAnchor="middle" fontWeight="bold">符</text>
    <rect x="79" y="58" width="3" height="14" fill={CINNABAR} opacity="0.85"/>
    <text x="80.5" y="68" fontSize="3" fill="#fff7c8" textAnchor="middle" fontWeight="bold">符</text>
    <rect x="34" y="76" width="3" height="10" fill={CINNABAR} opacity="0.7"/>
    <rect x="83" y="76" width="3" height="10" fill={CINNABAR} opacity="0.7"/>
  </>);

  // 开脉期 — meditation figure with glowing meridian/dantian points
  if (realmIndex === 2) return wrap(<>
    <path d="M38 96 Q44 90 50 95 Q55 88 60 95 Q65 88 70 95 Q76 90 82 96 L80 102 L40 102 Z"
      fill={c} opacity="0.4" stroke={c} strokeWidth="0.5"/>
    <circle cx="60" cy="22" r="6" stroke={c} strokeWidth="1.4" fill={c} fillOpacity="0.15"/>
    <circle cx="60" cy="20" r="1.4" fill={CINNABAR} opacity="0.95"/>
    <path d="M52 30 Q48 36 50 50 L48 76 L52 90 M68 30 Q72 36 70 50 L72 76 L68 90"
      stroke={c} strokeWidth="1.4" fill="none" opacity="0.8"/>
    <path d="M50 48 Q42 56 44 70 Q48 76 56 74" stroke={c} strokeWidth="1.4" fill="none" opacity="0.75"/>
    <path d="M70 48 Q78 56 76 70 Q72 76 64 74" stroke={c} strokeWidth="1.4" fill="none" opacity="0.75"/>
    {[[60,22,1.5],[60,30,1.2],[60,40,2.2],[60,52,2.6],[60,62,3.0],[60,74,2.4],[60,84,2.0]].map(([x,y,r],i)=>(
      <g key={i}>
        <circle cx={x} cy={y} r={r+2} fill={c} opacity="0.18"/>
        <circle cx={x} cy={y} r={r}   fill={c} opacity="0.9"/>
        <circle cx={x} cy={y} r={r*0.5} fill="#fff7c8" opacity="0.85"/>
      </g>
    ))}
    <circle cx="60" cy="62" r="6" stroke={c} strokeWidth="0.8" fill={c} fillOpacity="0.3" opacity="0.7"/>
    <path d="M48 40 Q40 55 48 70 Q52 80 60 76" stroke={c} strokeWidth="0.6" fill="none" opacity="0.55" strokeDasharray="1.5 1.5"/>
    <path d="M72 40 Q80 55 72 70 Q68 80 60 76" stroke={c} strokeWidth="0.6" fill="none" opacity="0.55" strokeDasharray="1.5 1.5"/>
    <path d="M30 50 Q34 56 30 62 Q26 68 30 74" stroke={c} strokeWidth="0.8" fill="none" opacity="0.45"/>
    <path d="M90 50 Q86 56 90 62 Q94 68 90 74" stroke={c} strokeWidth="0.8" fill="none" opacity="0.45"/>
    <circle cx="60" cy="62" r="22" stroke={c} strokeWidth="0.4" fill="none" opacity="0.3" strokeDasharray="3 4"/>
  </>);

  // 凝气期 — dual dragon coils + taiji core with flame rays
  if (realmIndex === 3) return wrap(<>
    {[0,45,90,135,180,225,270,315].map(a=>{
      const rad=a*Math.PI/180;
      const x1=60+30*Math.cos(rad), y1=60+30*Math.sin(rad);
      const x2=60+46*Math.cos(rad), y2=60+46*Math.sin(rad);
      const xc1=60+38*Math.cos((a-12)*Math.PI/180), yc1=60+38*Math.sin((a-12)*Math.PI/180);
      const xc2=60+38*Math.cos((a+12)*Math.PI/180), yc2=60+38*Math.sin((a+12)*Math.PI/180);
      return <path key={a} d={`M${x1} ${y1} Q${xc1} ${yc1} ${x2} ${y2} Q${xc2} ${yc2} ${x1} ${y1} Z`}
        fill={c} opacity="0.25" stroke={c} strokeWidth="0.3"/>;
    })}
    <path d="M28 60 Q40 30 60 42 Q80 54 92 32 Q88 50 78 56 Q66 52 60 60"
      stroke={c} strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round"/>
    <path d="M92 60 Q80 90 60 78 Q40 66 28 88 Q32 70 42 64 Q54 68 60 60"
      stroke={c} strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round"/>
    <path d="M28 60 L22 56 L24 62 Z" fill={c} opacity="0.85"/>
    <circle cx="26" cy="58" r="1" fill={CINNABAR}/>
    <path d="M92 60 L98 64 L96 58 Z" fill={c} opacity="0.85"/>
    <circle cx="94" cy="62" r="1" fill={CINNABAR}/>
    <circle cx="60" cy="60" r="14" fill={c} opacity="0.95"/>
    <path d="M60 46 A14 14 0 0 1 60 74 A7 7 0 0 0 60 60 A7 7 0 0 1 60 46 Z" fill="#0a0610" opacity="0.95"/>
    <circle cx="60" cy="53" r="2" fill="#0a0610"/>
    <circle cx="60" cy="67" r="2" fill={c}/>
    <circle cx="60" cy="60" r="16" stroke="#fff7c8" strokeWidth="0.6" fill="none" opacity="0.55"/>
    <circle cx="60" cy="60" r="19" stroke={c} strokeWidth="0.4" fill="none" opacity="0.4"/>
    {[[40,30],[80,30],[40,90],[80,90]].map(([x,y],i)=>(
      <g key={i}>
        <circle cx={x} cy={y} r="1.2" fill="#fff7c8" opacity="0.85"/>
        <circle cx={x} cy={y} r="2.5" fill={c} opacity="0.3"/>
      </g>
    ))}
  </>);

  // 金丹期 — alchemy furnace with 9 dragon-flame rays + golden dan core
  return wrap(<>
    {[0,40,80,120,160,200,240,280,320].map((a,i)=>{
      const rad=a*Math.PI/180;
      const r1=22, r2=46;
      const x1=60+r1*Math.cos(rad), y1=60+r1*Math.sin(rad);
      const x2=60+r2*Math.cos(rad), y2=60+r2*Math.sin(rad);
      const xc1=60+(r1+r2)/2*Math.cos((a-14)*Math.PI/180), yc1=60+(r1+r2)/2*Math.sin((a-14)*Math.PI/180);
      const xc2=60+(r1+r2)/2*Math.cos((a+14)*Math.PI/180), yc2=60+(r1+r2)/2*Math.sin((a+14)*Math.PI/180);
      return <path key={i} d={`M${x1} ${y1} Q${xc1} ${yc1} ${x2} ${y2} Q${xc2} ${yc2} ${x1} ${y1} Z`}
        fill={c} opacity={0.18+i*0.025} stroke={c} strokeWidth="0.4"/>;
    })}
    {[15,75,135,195,255,315].map(a=>{
      const rad=a*Math.PI/180;
      const x=60+30*Math.cos(rad), y=60+30*Math.sin(rad);
      return (
        <g key={a} transform={`translate(${x} ${y}) rotate(${a+90})`}>
          <rect x="-1.2" y="-3.5" width="2.4" height="7" fill={CINNABAR} opacity="0.85"/>
          <circle cx="0" cy="0" r="0.8" fill="#fff7c8"/>
        </g>
      );
    })}
    <path d="M42 80 Q42 95 60 96 Q78 95 78 80" stroke={c} strokeWidth="0.8" fill="none" opacity="0.4"/>
    <circle cx="60" cy="60" r="20" fill={c} opacity="0.2"/>
    <circle cx="60" cy="60" r="15" fill={c} opacity="0.45"/>
    <circle cx="60" cy="60" r="11" fill={c} opacity="0.75"/>
    <circle cx="60" cy="60" r="8"  fill="#fff7c8" opacity="0.7"/>
    <circle cx="60" cy="60" r="5"  fill="#fff" opacity="0.9"/>
    <text x="60" y="63" fontSize="6" fill={CINNABAR} textAnchor="middle" fontWeight="bold">丹</text>
    {[20,40,60,80,100,140,180,220,260,300,340].map(a=>{
      const rad=a*Math.PI/180;
      const x=60+50*Math.cos(rad), y=60+50*Math.sin(rad);
      return <circle key={a} cx={x} cy={y} r="0.8" fill="#fff7c8" opacity="0.85"/>;
    })}
  </>);
};

// ─── AMBIENT SWORDS ───────────────────────────────────────────────────────────
function AmbientSwords({color}) {
  return (
    <div style={{position:"absolute",inset:0,overflow:"hidden",pointerEvents:"none",zIndex:0}}>
      <style>{`
        @keyframes sd1{0%,100%{transform:translateX(-14px) translateY(0) rotate(-14deg);opacity:.055;}50%{transform:translateX(8px) translateY(-14px) rotate(-11deg);opacity:.10;}}
        @keyframes sd2{0%,100%{transform:translateX(0) translateY(0) rotate(18deg);opacity:.038;}50%{transform:translateX(-11px) translateY(9px) rotate(20deg);opacity:.07;}}
        @keyframes sd3{0%,100%{transform:translateX(4px) translateY(-4px) rotate(-6deg);opacity:.04;}50%{transform:translateX(-5px) translateY(8px) rotate(-4deg);opacity:.075;}}
      `}</style>
      <div style={{position:"absolute",top:48,right:-28,animation:"sd1 9s ease-in-out infinite"}}>
        <FlyingSwordSVG width={152} color={color}/>
      </div>
      <div style={{position:"absolute",top:210,left:-52,animation:"sd2 12s ease-in-out infinite"}}>
        <FlyingSwordSVG width={112} color="#6a9bc4"/>
      </div>
      <div style={{position:"absolute",top:360,right:-36,animation:"sd3 10s ease-in-out infinite"}}>
        <FlyingSwordSVG width={96} color="#7dab8a"/>
      </div>
    </div>
  );
}

// ─── QI ABSORPTION ANIMATION (v2 · 八卦罗盘 + 朱砂印章) ──────────────────────
function QiOverlay({show, xp, onDone}) {
  const [phase, setPhase] = useState(0);
  const [particles, setParticles] = useState([]);
  const [talismans, setTalismans] = useState([]);

  useEffect(() => {
    if (!show) { setPhase(0); return; }
    // Energy particles
    setParticles(Array.from({length:36},(_,i)=>({
      id:i, angle:(i/36)*360+Math.random()*10-5,
      dist:90+Math.random()*140, size:3+Math.random()*5,
      delay:Math.random()*0.5,
      color:["#e8c96a","#a0d8ef","#c8f0c8","#fff7c8","#d4b8f0","#c41e1e"][i%6],
    })));
    // Falling cinnabar talismans
    setTalismans(Array.from({length:8},(_,i)=>({
      id:i, rot:Math.random()*40-20, left:20+Math.random()*60, delay:i*0.12,
    })));

    setPhase(1);
    const t1 = setTimeout(()=>setPhase(2), 1200);
    const t2 = setTimeout(()=>setPhase(3), 1700);
    const t3 = setTimeout(()=>{ setPhase(0); onDone && onDone(); }, 4200);
    return ()=>{ clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [show]);

  if (!show && phase===0) return null;
  const xpGold = "#e8c96a";

  return (
    <div style={{position:"fixed",inset:0,zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",
      background:phase>=2?"rgba(3,5,8,.94)":"rgba(3,5,8,.7)",transition:"background 0.5s",
      opacity:phase===0?0:1, overflow:"hidden"}}>
      <style>{`
        @keyframes qpin{0%{transform:translate(var(--tx),var(--ty)) scale(1.2);opacity:1;}100%{transform:translate(0,0) scale(0);opacity:0;}}
        @keyframes qburst{0%{opacity:0;transform:scale(.3);}25%{opacity:1;transform:scale(1.5);}55%{opacity:.7;transform:scale(1);}100%{opacity:0;}}
        @keyframes qring{0%{transform:scale(.1);opacity:.9;}100%{transform:scale(3.5);opacity:0;}}
        @keyframes qsword{0%{transform:translateX(-280px) translateY(40px) rotate(-12deg);opacity:0;}18%{opacity:1;}50%{transform:translateX(20px) translateY(-10px) rotate(-1deg);opacity:1;}85%{opacity:1;}100%{transform:translateX(320px) translateY(-50px) rotate(8deg);opacity:0;}}
        @keyframes qxp{0%{opacity:0;transform:translateY(40px) scale(.7);}18%{opacity:1;transform:translateY(-10px) scale(1.12);}65%{opacity:1;transform:translateY(-20px) scale(1);}100%{opacity:0;transform:translateY(-80px) scale(.9);}}
        @keyframes qsub{0%{opacity:0;transform:translateY(20px);}30%{opacity:1;transform:translateY(0);}70%{opacity:1;}100%{opacity:0;}}
        @keyframes qbagua{0%{opacity:0;transform:scale(.3) rotate(0);}30%{opacity:.65;transform:scale(1) rotate(60deg);}80%{opacity:.5;transform:scale(1.15) rotate(180deg);}100%{opacity:0;transform:scale(1.8) rotate(280deg);}}
        @keyframes qbaguaR{from{transform:rotate(0);}to{transform:rotate(-360deg);}}
        @keyframes qtali{0%{transform:translateY(-220px) rotate(var(--rot)) scale(.9);opacity:0;}20%{opacity:.85;}80%{opacity:.85;}100%{transform:translateY(280px) rotate(calc(var(--rot) + 40deg)) scale(.85);opacity:0;}}
        @keyframes qseal{0%{opacity:0;transform:scale(2.4) rotate(-12deg);}50%{opacity:1;transform:scale(.9) rotate(-2deg);}65%{opacity:1;transform:scale(1.05) rotate(0);}100%{opacity:1;transform:scale(1) rotate(0);}}
        @keyframes qsplash{0%{opacity:0;transform:scale(.4);}40%{opacity:1;transform:scale(1.2);}100%{opacity:.6;transform:scale(1);}}
      `}</style>

      {/* Particles converge */}
      {phase===1 && particles.map(p=>(
        <div key={p.id} style={{
          position:"absolute",width:p.size,height:p.size,borderRadius:"50%",
          background:p.color,boxShadow:`0 0 ${p.size*3}px ${p.color}`,
          left:`calc(50% + ${p.dist*Math.cos(p.angle*Math.PI/180)}px - ${p.size/2}px)`,
          top:`calc(50% + ${p.dist*Math.sin(p.angle*Math.PI/180)}px - ${p.size/2}px)`,
          "--tx":`${-p.dist*Math.cos(p.angle*Math.PI/180)}px`,
          "--ty":`${-p.dist*Math.sin(p.angle*Math.PI/180)}px`,
          animation:`qpin 0.95s cubic-bezier(.4,0,.2,1) ${p.delay}s both`,
        }}/>
      ))}

      {/* Bagua outer compass (zoom & spin out) */}
      {phase>=1 && (
        <div style={{position:"absolute",width:340,height:340,
          animation:"qbagua 2.6s ease-out forwards", opacity:.65}}>
          <svg width="340" height="340" viewBox="0 0 340 340">
            <circle cx="170" cy="170" r="160" stroke={CINNABAR} strokeWidth="1.2" fill="none" opacity="0.55"/>
            <circle cx="170" cy="170" r="140" stroke={xpGold} strokeWidth="0.8" fill="none" opacity="0.5" strokeDasharray="4 6"/>
            <circle cx="170" cy="170" r="115" stroke={CINNABAR} strokeWidth="0.6" fill="none" opacity="0.4"/>
            {[0,45,90,135,180,225,270,315].map(a=>{
              const rad=a*Math.PI/180;
              return <line key={a} x1={170+115*Math.cos(rad)} y1={170+115*Math.sin(rad)}
                x2={170+155*Math.cos(rad)} y2={170+155*Math.sin(rad)} stroke={xpGold} strokeWidth="1" opacity="0.6"/>;
            })}
            {[0,45,90,135,180,225,270,315].map(a=>{
              const rad=a*Math.PI/180;
              const x=170+138*Math.cos(rad), y=170+138*Math.sin(rad);
              return (
                <g key={a} transform={`translate(${x} ${y}) rotate(${a})`}>
                  <rect x="-6" y="-1.5" width="12" height="0.8" fill={xpGold}/>
                  <rect x="-6" y="0.4"  width="5"  height="0.8" fill={xpGold}/>
                  <rect x="1"  y="0.4"  width="5"  height="0.8" fill={xpGold}/>
                  <rect x="-6" y="2.3"  width="12" height="0.8" fill={xpGold}/>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Inner counter-rotating compass */}
      {phase>=2 && (
        <div style={{position:"absolute",width:240,height:240,
          animation:"qbaguaR 4s linear infinite", opacity:.7}}>
          <svg width="240" height="240" viewBox="0 0 240 240">
            <circle cx="120" cy="120" r="100" stroke={xpGold} strokeWidth="0.8" fill="none" opacity="0.55" strokeDasharray="3 5"/>
            {[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>{
              const rad=a*Math.PI/180;
              return <line key={a} x1={120+82*Math.cos(rad)} y1={120+82*Math.sin(rad)}
                x2={120+100*Math.cos(rad)} y2={120+100*Math.sin(rad)} stroke={xpGold} strokeWidth="0.6" opacity="0.6"/>;
            })}
            {[0,60,120,180,240,300].map(a=>{
              const rad=a*Math.PI/180;
              return <circle key={a} cx={120+82*Math.cos(rad)} cy={120+82*Math.sin(rad)} r="2" fill={CINNABAR} opacity="0.85"/>;
            })}
          </svg>
        </div>
      )}

      {/* Falling cinnabar talismans */}
      {phase>=2 && talismans.map(t=>(
        <div key={t.id} style={{
          position:"absolute", left:`${t.left}%`, "--rot":`${t.rot}deg`,
          animation:`qtali 2.4s ease-in ${t.delay}s both`, zIndex:5,
        }}>
          <svg width="36" height="58" viewBox="0 0 36 58">
            <rect x="3" y="2" width="30" height="54" fill={CINNABAR} stroke={xpGold} strokeWidth="0.8" opacity="0.95"/>
            <rect x="5" y="4" width="26" height="50" fill="none" stroke={xpGold} strokeWidth="0.4" opacity="0.8"/>
            <text x="18" y="20" fontSize="14" fill={xpGold} textAnchor="middle" fontWeight="bold">敕</text>
            <text x="18" y="34" fontSize="14" fill={xpGold} textAnchor="middle" fontWeight="bold">令</text>
            <text x="18" y="48" fontSize="12" fill={xpGold} textAnchor="middle" fontWeight="bold">符</text>
          </svg>
        </div>
      ))}

      {/* Burst + rings */}
      {phase>=2 && <>
        <div style={{position:"absolute",width:200,height:200,borderRadius:"50%",
          background:`radial-gradient(circle, ${xpGold} 0%, ${CINNABAR}aa 30%, transparent 70%)`,
          animation:"qburst .8s ease-out forwards", zIndex:3}}/>
        {[[80,xpGold,0],[130,CINNABAR,.12],[180,xpGold,.22],[240,CINNABAR,.32]].map(([r,col,d],i)=>(
          <div key={i} style={{position:"absolute",width:r,height:r,borderRadius:"50%",
            border:`1.5px solid ${col}`,
            animation:`qring 1s ease-out ${d}s forwards`, zIndex:3}}/>
        ))}
      </>}

      {/* Sword strikes across */}
      {phase>=2 && (
        <div style={{position:"absolute", animation:"qsword 1.8s ease-in-out forwards", zIndex:4}}>
          <FlyingSwordSVG width={280} color={xpGold}/>
        </div>
      )}

      {/* XP number + 灵气入体 + seal stamp */}
      {phase>=3 && (
        <>
          <div style={{position:"absolute",textAlign:"center",zIndex:6}}>
            <div style={{fontSize:74,fontWeight:800,color:xpGold,
              textShadow:`0 0 50px ${xpGold}cc, 0 0 100px ${xpGold}66, 0 0 4px ${CINNABAR}`,
              letterSpacing:2,lineHeight:1,
              animation:"qxp 2.2s ease-out forwards"}}>+{xp}</div>
            <div style={{fontSize:20,color:xpGold,marginTop:14,letterSpacing:8,
              textShadow:`0 0 14px ${xpGold}, 0 0 2px ${CINNABAR}`,
              animation:"qsub 2.2s ease-out .15s forwards"}}>灵 气 入 体</div>
            <div style={{fontSize:13,color:`${xpGold}99`,marginTop:10,letterSpacing:6,
              animation:"qsub 2.2s ease-out .3s forwards"}}>✦ 修炼有成 ✦</div>
          </div>

          {/* Seal stamp */}
          <div style={{position:"absolute",right:"14%",top:"48%",zIndex:7,
            animation:"qseal .8s cubic-bezier(.5,1.5,.5,1) forwards"}}>
            <svg width="90" height="90" viewBox="0 0 90 90">
              <rect x="5" y="5" width="80" height="80" fill={CINNABAR} opacity="0.95"
                stroke="#3a0606" strokeWidth="2"/>
              <rect x="9" y="9" width="72" height="72" fill="none" stroke="#fff7c8" strokeWidth="1.2" opacity="0.9"/>
              <text x="45" y="38" fontSize="28" fill="#fff7c8" textAnchor="middle" fontWeight="bold">入</text>
              <text x="45" y="72" fontSize="28" fill="#fff7c8" textAnchor="middle" fontWeight="bold">体</text>
            </svg>
          </div>
          {/* Cinnabar splash behind seal */}
          <div style={{position:"absolute",right:"11%",top:"45%",width:140,height:140,zIndex:6,
            background:`radial-gradient(circle, ${CINNABAR}88 0%, transparent 70%)`,
            borderRadius:"50%",
            animation:"qsplash .7s ease-out forwards"}}/>
        </>
      )}
    </div>
  );
}

// ─── FORGE ANIMATION ──────────────────────────────────────────────────────────
function ForgeOverlay({show, sword, onDone}) {
  const [phase, setPhase] = useState(0);
  useEffect(()=>{
    if (!show){setPhase(0);return;}
    setPhase(1);
    const t1=setTimeout(()=>setPhase(2),1200);
    const t2=setTimeout(()=>setPhase(3),2000);
    const t3=setTimeout(()=>{setPhase(0);onDone&&onDone();},3800);
    return()=>{clearTimeout(t1);clearTimeout(t2);clearTimeout(t3);};
  },[show]);
  if (!show && phase===0) return null;
  const c = sword?.color || "#C9A84C";
  return (
    <div style={{position:"fixed",inset:0,zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",
      background:"rgba(3,7,11,0.95)",opacity:phase===0?0:1}}>
      <style>{`
        @keyframes ffire{0%,100%{transform:scaleY(1) scaleX(1);opacity:.8;}33%{transform:scaleY(1.18) scaleX(.9);opacity:1;}66%{transform:scaleY(.9) scaleX(1.1);opacity:.9;}}
        @keyframes fspark{0%{transform:translate(0,0) scale(1);opacity:1;}100%{transform:translate(var(--sx),var(--sy)) scale(0);opacity:0;}}
        @keyframes freveal{0%{opacity:0;transform:translateY(24px) scale(.8);}40%{opacity:1;transform:translateY(-6px) scale(1.06);}70%{transform:translateY(0) scale(1);}100%{opacity:1;}}
        @keyframes fglow{0%,100%{filter:drop-shadow(0 0 8px ${c}66);}50%{filter:drop-shadow(0 0 28px ${c}cc);}}
      `}</style>
      {phase===1&&(
        <div style={{position:"absolute",display:"flex",flexDirection:"column",alignItems:"center",gap:0}}>
          {Array.from({length:16},(_,i)=>{
            const a=(i/16)*360, d=30+Math.random()*50;
            return <div key={i} style={{
              position:"absolute",width:4,height:4,borderRadius:"50%",background:c,
              "--sx":`${d*Math.cos(a*Math.PI/180)}px`,"--sy":`${-30-d*Math.sin(a*Math.PI/180)}px`,
              animation:`fspark .9s ease-out ${Math.random()*.5}s forwards`,
              boxShadow:`0 0 6px ${c}`,
            }}/>;
          })}
          <div style={{width:60,height:90,background:`radial-gradient(ellipse at 50% 100%, ${c} 0%, ${c}88 30%, transparent 70%)`,
            borderRadius:"50% 50% 20% 20%",animation:"ffire .4s ease-in-out infinite",
            filter:`blur(8px) drop-shadow(0 0 20px ${c})`}}/>
          <div style={{marginTop:8,fontSize:14,color:c,letterSpacing:3,opacity:.7}}>炼器中...</div>
        </div>
      )}
      {phase>=2&&(
        <div style={{textAlign:"center",animation:"freveal .8s ease-out forwards"}}>
          <div style={{marginBottom:12,fontSize:10,letterSpacing:4,color:c,opacity:.7}}>法器炼成</div>
          <div style={{animation:"fglow 2s ease-in-out infinite"}}>
            <SwordCardSVG color={c} width={320} swordId={sword?.id}/>
          </div>
          {phase>=3&&(
            <div style={{marginTop:20}}>
              <div style={{fontSize:22,fontWeight:700,color:c,letterSpacing:2}}>{sword?.name}</div>
              <div style={{fontSize:12,color:GRADE_COLOR[sword?.grade],marginTop:6,
                background:`${GRADE_COLOR[sword?.grade]}18`,border:`1px solid ${GRADE_COLOR[sword?.grade]}44`,
                borderRadius:99,padding:"4px 14px",display:"inline-block",letterSpacing:2}}>
                {sword?.grade}
              </div>
              <div style={{fontSize:12,color:"#6a8a9a",marginTop:10,maxWidth:240,margin:"12px auto 0",lineHeight:1.6}}>
                {sword?.desc}
              </div>
            </div>
          )}
          <button onClick={()=>{setPhase(0);onDone&&onDone();}} style={{
            marginTop:24,padding:"10px 28px",background:`${c}18`,
            border:`1px solid ${c}44`,borderRadius:99,color:c,
            fontSize:13,cursor:"pointer",letterSpacing:2,fontFamily:"inherit",
          }}>收入囊中 ✦</button>
        </div>
      )}
    </div>
  );
}

// ─── REALM MODAL ──────────────────────────────────────────────────────────────
function RealmModal({realm, onClose}) {
  return (
    <div style={{position:"fixed",inset:0,zIndex:900,background:"rgba(0,0,0,0.82)",
      display:"flex",alignItems:"flex-end",justifyContent:"center"}} onClick={onClose}>
      <div style={{background:"linear-gradient(180deg,#0c1820 0%,#060c12 100%)",
        border:"1px solid rgba(255,255,255,0.07)",borderRadius:"22px 22px 0 0",
        width:"100%",maxWidth:430,padding:"24px 20px 44px",maxHeight:"80vh",overflowY:"auto"}}
        onClick={e=>e.stopPropagation()}>
        <div style={{textAlign:"center",marginBottom:20}}>
          <div style={{fontSize:10,letterSpacing:4,color:"#5a7a8a",marginBottom:5}}>修仙境界</div>
          <div style={{fontSize:20,color:"#F5F0E8",fontWeight:600}}>境界一览</div>
        </div>
        {REALMS.map((r,i)=>{
          const isCur=i===realm.realmIndex, isUnlock=i<=realm.realmIndex;
          return (
            <div key={i} style={{display:"flex",alignItems:"center",gap:14,
              padding:"13px 14px",borderRadius:15,marginBottom:9,
              background:isCur?`${r.color}0e`:"rgba(255,255,255,0.018)",
              border:`1px solid ${isCur?r.color+"3a":"rgba(255,255,255,0.042)"}`,
              opacity:isUnlock?1:0.36}}>
              <div style={{flexShrink:0}}><RealmTotem realmIndex={i} color={isUnlock?r.color:"#2e4e5a"} size={56}/></div>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontSize:14,color:isCur?r.color:"#c0d4dc",fontWeight:isCur?700:400}}>{r.name}</span>
                  {isCur&&<span style={{fontSize:9,background:r.color,color:"#080e14",borderRadius:99,padding:"2px 7px",fontWeight:700,letterSpacing:1}}>当前</span>}
                </div>
                <div style={{fontSize:10,color:"#4a6a7a",marginTop:2}}>{r.totalXp.toLocaleString()} 灵气 · {r.sub.join(" / ")}</div>
                {isCur&&<div style={{marginTop:5,background:"rgba(255,255,255,0.05)",borderRadius:99,height:3}}>
                  <div style={{height:"100%",borderRadius:99,width:`${realm.progress*100}%`,background:r.color,boxShadow:`0 0 8px ${r.color}88`}}/>
                </div>}
              </div>
              <div style={{fontSize:16,color:isUnlock?r.color:"#1e3040",opacity:isUnlock?.65:.25}}>{isUnlock?"✦":"◇"}</div>
            </div>
          );
        })}
        <button onClick={onClose} style={{width:"100%",marginTop:8,padding:"12px",
          background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.065)",
          borderRadius:12,color:"#4a6a7a",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>关闭</button>
      </div>
    </div>
  );
}

// ─── XP BAR ───────────────────────────────────────────────────────────────────
function XpBar({progress, color}) {
  const pct=Math.min(progress*100,100);
  return (
    <div style={{background:"rgba(255,255,255,0.065)",borderRadius:99,height:6,position:"relative"}}>
      <div style={{height:"100%",borderRadius:99,width:`${pct}%`,
        background:`linear-gradient(90deg, ${color}55, ${color})`,
        boxShadow:`0 0 10px ${color}88`,transition:"width 1s cubic-bezier(.34,1.56,.64,1)",position:"relative"}}>
        {pct>3&&<div style={{position:"absolute",right:-1,top:"50%",transform:"translateY(-50%)",
          width:9,height:9,borderRadius:"50%",background:"white",boxShadow:`0 0 7px ${color}`}}/>}
      </div>
    </div>
  );
}

// ─── ICONS ────────────────────────────────────────────────────────────────────
const CheckIcon=()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const HomeIcon=()=><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 12L12 3l9 9M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const TrainIcon=()=><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M3 12h3M18 12h3M12 3v3M12 18v3M6.34 6.34l2.12 2.12M15.54 15.54l2.12 2.12M6.34 17.66l2.12-2.12M15.54 8.46l2.12-2.12" strokeLinecap="round"/></svg>;
const ForgeIcon=()=><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2L8 8H3l4 4-2 6 7-4 7 4-2-6 4-4h-5L12 2z" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const BookIcon=()=><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2zM8 7h8M8 11h6" strokeLinecap="round"/></svg>;

// ─── BAGUA BACKGROUND (subtle watermark for pages) ────────────────────────────
function BaguaWatermark({color="#c41e1e", opacity=0.025}) {
  return (
    <svg style={{position:"absolute",top:"40%",left:"50%",transform:"translate(-50%,-50%)",
      pointerEvents:"none",zIndex:0,opacity}} width="500" height="500" viewBox="0 0 500 500">
      <circle cx="250" cy="250" r="240" stroke={color} strokeWidth="1" fill="none"/>
      <circle cx="250" cy="250" r="200" stroke={color} strokeWidth="0.8" fill="none" strokeDasharray="4 6"/>
      <circle cx="250" cy="250" r="160" stroke={color} strokeWidth="0.6" fill="none"/>
      {[0,45,90,135,180,225,270,315].map(a=>{
        const rad=a*Math.PI/180;
        return <line key={a} x1={250+160*Math.cos(rad)} y1={250+160*Math.sin(rad)}
          x2={250+240*Math.cos(rad)} y2={250+240*Math.sin(rad)} stroke={color} strokeWidth="1.5"/>;
      })}
    </svg>
  );
}

// ─── DATE HEADER ──────────────────────────────────────────────────────────────
function DateHeader({dateInfo}) {
  return (
    <div style={{
      display:"flex",alignItems:"center",justifyContent:"space-between",
      background:"rgba(255,255,255,0.025)",border:"1px solid rgba(255,255,255,0.055)",
      borderRadius:14,padding:"12px 18px",marginBottom:14,
    }}>
      <div>
        <div style={{fontSize:10,color:"#5a7a8a",letterSpacing:3,marginBottom:3}}>今日日期</div>
        <div style={{fontSize:18,color:"#F5F0E8",fontWeight:600,letterSpacing:1}}>
          {dateInfo.year} · {dateInfo.monthCN} {dateInfo.day}日
        </div>
      </div>
      <div style={{textAlign:"right"}}>
        <div style={{
          fontSize:28,fontWeight:800,color:"#C9A84C",lineHeight:1,
          textShadow:"0 0 16px rgba(201,168,76,0.4)",
        }}>
          周{dateInfo.weekday}
        </div>
        {dateInfo.suggestedDay ? (
          <div style={{fontSize:10,color:"#5a7a8a",marginTop:2}}>
            建议：{WORKOUT_PLANS[dateInfo.suggestedDay]?.part}
          </div>
        ) : (
          <div style={{fontSize:10,color:"#5a7a8a",marginTop:2}}>休息日 · 好好恢复</div>
        )}
      </div>
    </div>
  );
}

// ─── HOME PAGE ────────────────────────────────────────────────────────────────
function HomePage({state, onStartWorkout}) {
  const realm=getRealmInfo(state.totalXp);
  const [showModal,setShowModal]=useState(false);
  const [totemAnim,setTotemAnim]=useState(false);
  const today=todayStr();
  const todayLog=state.logs.find(l=>l.date===today);
  const dateInfo=getDateInfo();

  function tapTotem(){setTotemAnim(true);setTimeout(()=>setTotemAnim(false),500);setShowModal(true);}

  return (
    <div style={{padding:"0 20px 100px",position:"relative"}}>
      <BaguaWatermark color={realm.color} opacity={0.025}/>
      <AmbientSwords color={realm.color}/>
      {showModal&&<RealmModal realm={realm} onClose={()=>setShowModal(false)}/>}
      <style>{`
        @keyframes tidl{0%,100%{filter:drop-shadow(0 0 8px ${realm.color}3e);transform:translateY(0);}50%{filter:drop-shadow(0 0 22px ${realm.color}7a);transform:translateY(-5px);}}
        @keyframes ttap{0%{transform:scale(1);}35%{transform:scale(1.18);}65%{transform:scale(.95);}100%{transform:scale(1);}}
        @keyframes fin{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
      `}</style>

      <div style={{textAlign:"center",padding:"44px 0 16px",position:"relative",zIndex:1,animation:"fin .5s ease-out"}}>
        <div style={{fontSize:10,letterSpacing:5,color:"#5a7a8a",marginBottom:4}}>洞 府</div>
        <div style={{fontSize:12,color:"#5a7a8a"}}>无名修士 · 修仙之路</div>
      </div>

      {/* Realm card */}
      <div style={{background:"linear-gradient(148deg,rgba(16,30,40,.97) 0%,rgba(6,12,18,.99) 100%)",
        border:`1px solid ${realm.color}28`,borderRadius:22,padding:"22px 18px 20px",
        boxShadow:`0 6px 40px ${realm.color}0c,inset 0 1px 0 rgba(255,255,255,.03)`,
        marginBottom:12,position:"relative",overflow:"hidden",zIndex:1}}>
        <svg style={{position:"absolute",top:0,right:0,opacity:.05,pointerEvents:"none"}} width="88" height="68" viewBox="0 0 88 68">
          <path d="M88 0 Q60 17 70 53 Q50 34 88 68" fill={realm.color}/>
        </svg>
        <div style={{display:"flex",gap:16,alignItems:"center"}}>
          <button onClick={tapTotem} style={{background:"none",border:"none",cursor:"pointer",padding:0,flexShrink:0,
            animation:totemAnim?"ttap .45s ease-out":"tidl 5s ease-in-out infinite"}}>
            <RealmTotem realmIndex={realm.realmIndex} color={realm.color} size={104}/>
          </button>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:10,letterSpacing:3,color:realm.color,marginBottom:3,opacity:.75}}>当前境界</div>
            <div style={{fontSize:25,fontWeight:700,color:"#F5F0E8",letterSpacing:1,lineHeight:1.1}}>{realm.realmName}</div>
            <div style={{fontSize:12,color:realm.color,letterSpacing:2,marginTop:2,marginBottom:13}}>{realm.subName}</div>
            <XpBar progress={realm.progress} color={realm.color}/>
            <div style={{display:"flex",justifyContent:"space-between",marginTop:5}}>
              <span style={{fontSize:10,color:"#4a6a7a"}}>{Math.floor(realm.currentFloor).toLocaleString()}</span>
              <span style={{fontSize:10,color:realm.color,opacity:.62}}>{Math.floor(realm.floorTotal).toLocaleString()} 灵气</span>
            </div>
            <button onClick={tapTotem} style={{marginTop:8,fontSize:10,color:realm.color,
              background:`${realm.color}10`,border:`1px solid ${realm.color}28`,borderRadius:99,
              padding:"3px 10px",cursor:"pointer",letterSpacing:1,fontFamily:"inherit"}}>查看境界 →</button>
          </div>
        </div>
        <div style={{display:"flex",marginTop:18,background:"rgba(0,0,0,.18)",borderRadius:11,overflow:"hidden"}}>
          {[
            {label:"累计灵气",value:state.totalXp.toLocaleString(),c:"#C9A84C"},
            {label:"可用灵气",value:state.spareXp.toLocaleString(),c:"#a0d8ef"},
            {label:"连续修炼",value:`${state.streak}天`,c:"#e0d4c0"},
          ].map((s,i)=>(
            <div key={i} style={{flex:1,textAlign:"center",padding:"10px 4px",
              borderRight:i<2?"1px solid rgba(255,255,255,.04)":"none"}}>
              <div style={{fontSize:16,fontWeight:700,color:s.c}}>{s.value}</div>
              <div style={{fontSize:9,color:"#4a6a7a",marginTop:2,letterSpacing:1}}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{textAlign:"center",marginBottom:12,overflow:"hidden",padding:"7px 0",position:"relative",zIndex:1}}>
        <FlyingSwordSVG width={300} color={realm.color} style={{opacity:.55,margin:"0 auto",display:"block"}}/>
      </div>

      {todayLog&&(
        <div style={{background:"rgba(201,168,76,.06)",border:"1px solid rgba(201,168,76,.16)",
          borderRadius:13,padding:"11px 15px",marginBottom:11,
          display:"flex",alignItems:"center",gap:10,position:"relative",zIndex:1}}>
          <span style={{color:"#C9A84C"}}><CheckIcon/></span>
          <div style={{flex:1}}>
            <div style={{fontSize:13,color:"#c0d4dc",fontWeight:500}}>今日已完成修炼</div>
            <div style={{fontSize:10,color:"#4a6a7a",marginTop:1}}>{WORKOUT_PLANS[todayLog.day]?.part} · +{todayLog.xp} 灵气</div>
          </div>
          <span style={{fontSize:11,color:"#C9A84C",opacity:.45}}>✦</span>
        </div>
      )}

      <button onClick={onStartWorkout} style={{
        width:"100%",padding:"15px",borderRadius:15,
        background:`linear-gradient(135deg, ${realm.color} 0%, ${realm.color}bb 100%)`,
        border:"none",color:"#080e14",fontSize:15,fontWeight:700,letterSpacing:2,
        cursor:"pointer",boxShadow:`0 4px 22px ${realm.color}40`,
        fontFamily:"inherit",position:"relative",zIndex:1}}>
        {todayLog?"⚔ 继续修炼":"⚔ 开始今日修炼"}
      </button>

      {state.logs.length>0&&(
        <div style={{marginTop:20,position:"relative",zIndex:1}}>
          <div style={{fontSize:10,letterSpacing:3,color:"#4a6a7a",marginBottom:11}}>近期修炼</div>
          {state.logs.slice(-4).reverse().map((log,i)=>{
            const p=WORKOUT_PLANS[log.day];
            return (
              <div key={i} style={{background:"rgba(255,255,255,.02)",border:`1px solid ${p?.color}1c`,
                borderRadius:12,padding:"10px 14px",marginBottom:7,
                display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div style={{display:"flex",alignItems:"center",gap:9}}>
                  <div style={{width:3,height:28,borderRadius:99,background:p?.color,opacity:.5}}/>
                  <div>
                    <div style={{fontSize:12,color:"#b0c8d4"}}>{p?.label} · {p?.part}</div>
                    <div style={{fontSize:10,color:"#3a5a6a",marginTop:1}}>{log.date}</div>
                  </div>
                </div>
                <div style={{fontSize:13,color:"#C9A84C",fontWeight:600}}>+{log.xp}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── WORKOUT PAGE ─────────────────────────────────────────────────────────────
function WorkoutPage({onComplete}) {
  const [selectedDay,setSelectedDay]=useState(null);
  const [checked,setChecked]=useState({});
  const [submitting,setSubmitting]=useState(false);
  const plan=selectedDay?WORKOUT_PLANS[selectedDay]:null;
  const dateInfo=getDateInfo();

  function toggle(id){if(!submitting)setChecked(p=>({...p,[id]:!p[id]}));}

  function calcXp(){
    if(!plan)return 0;
    const BASE={chest:40,back:40,shoulder:35,legs:50};
    const comp=plan.exercises.filter(e=>checked[e.id]);
    const calXp=comp.reduce((s,e)=>s+e.calPerSet*e.sets,0);
    const bonus=comp.length===plan.exercises.length?80:0;
    return Math.min(Math.floor((BASE[plan.partKey]||35)+calXp+bonus),500);
  }

  const completedCount=plan?plan.exercises.filter(e=>checked[e.id]).length:0;
  const previewXp=calcXp();

  if(!selectedDay){
    return (
      <div style={{padding:"0 20px 100px"}}>
        <style>{`@keyframes cin{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}`}</style>
        <div style={{textAlign:"center",padding:"44px 0 18px"}}>
          <div style={{fontSize:10,letterSpacing:5,color:"#5a7a8a",marginBottom:7}}>选择修炼</div>
          <div style={{fontSize:22,color:"#F5F0E8",fontWeight:600}}>今日修炼计划</div>
        </div>

        <DateHeader dateInfo={dateInfo}/>

        <div style={{display:"grid",gap:13}}>
          {Object.entries(WORKOUT_PLANS).map(([day,p],idx)=>(
            <button key={day} onClick={()=>setSelectedDay(Number(day))} style={{
              background:`linear-gradient(135deg, ${p.color}0e 0%, rgba(6,12,18,.97) 100%)`,
              border:`1px solid ${p.color}2e`,borderRadius:19,padding:0,
              cursor:"pointer",textAlign:"left",fontFamily:"inherit",overflow:"hidden",
              animation:`cin .4s ease-out ${idx*.08}s both`,
              boxShadow: dateInfo.suggestedDay===Number(day)?`0 0 0 1.5px ${p.color}88,0 4px 20px ${p.color}18`:"none",
            }}>
              <div style={{padding:"16px 18px 13px",display:"flex",alignItems:"center",gap:13}}>
                <div style={{flexShrink:0}}><RealmTotem realmIndex={idx} color={p.color} size={56}/></div>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:2}}>
                    <span style={{fontSize:10,color:p.color,letterSpacing:2}}>{p.label}</span>
                    {dateInfo.suggestedDay===Number(day)&&(
                      <span style={{fontSize:9,background:p.color,color:"#080e14",
                        borderRadius:99,padding:"1px 7px",fontWeight:700,letterSpacing:1}}>今日推荐</span>
                    )}
                  </div>
                  <div style={{fontSize:18,color:"#F5F0E8",fontWeight:600}}>{p.part}</div>
                  <div style={{fontSize:10,color:"#4a6a7a",marginTop:3}}>
                    {p.exercises.length}个动作 · {p.exercises.reduce((s,e)=>s+e.sets,0)}组
                  </div>
                </div>
                <div style={{fontSize:18,color:p.color,opacity:.4}}>›</div>
              </div>
              <div style={{padding:"0 14px 11px",opacity:.32}}>
                <FlyingSwordSVG width={200} color={p.color} style={{display:"block"}}/>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{padding:"0 20px 100px"}}>
      <div style={{padding:"34px 0 14px",display:"flex",alignItems:"center",gap:11}}>
        <button onClick={()=>{setSelectedDay(null);setChecked({});}} style={{
          background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.065)",
          borderRadius:10,padding:"7px 11px",color:"#6a8a9a",cursor:"pointer",
          fontSize:12,fontFamily:"inherit"}}>← 返回</button>
        <div>
          <div style={{fontSize:10,color:plan.color,letterSpacing:2}}>{plan.label} · 周{dateInfo.weekday}</div>
          <div style={{fontSize:17,color:"#F5F0E8",fontWeight:600}}>{plan.part}</div>
        </div>
      </div>
      <div style={{textAlign:"center",marginBottom:14,overflow:"hidden",
        background:`${plan.color}06`,borderRadius:13,padding:"9px 0",
        border:`1px solid ${plan.color}15`}}>
        <FlyingSwordSVG width={270} color={plan.color} style={{margin:"0 auto",display:"block",opacity:.68}}/>
      </div>
      <div style={{background:"rgba(255,255,255,.02)",border:"1px solid rgba(255,255,255,.05)",
        borderRadius:12,padding:"11px 14px",marginBottom:13}}>
        <div style={{fontSize:10,color:"#4a6a7a",letterSpacing:2,marginBottom:5}}>热身动作</div>
        {plan.warmup.map((w,i)=>(
          <div key={i} style={{fontSize:11,color:"#5a7a8a",marginBottom:3,lineHeight:1.5}}>· {w}</div>
        ))}
      </div>
      <div style={{background:"linear-gradient(135deg,rgba(201,168,76,.08),rgba(201,168,76,.03))",
        border:"1px solid rgba(201,168,76,.18)",borderRadius:12,
        padding:"11px 15px",marginBottom:15,
        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:11,color:"#5a7a8a"}}>已完成 {completedCount}/{plan.exercises.length}</div>
          {completedCount===plan.exercises.length&&(
            <div style={{fontSize:10,color:"#C9A84C",marginTop:2}}>✦ 全部完成 +80 奖励灵气</div>
          )}
        </div>
        <div style={{fontSize:21,color:"#C9A84C",fontWeight:700}}>+{previewXp}</div>
      </div>
      <div style={{display:"grid",gap:8}}>
        {plan.exercises.map((ex,i)=>{
          const done=!!checked[ex.id];
          return (
            <button key={ex.id} onClick={()=>toggle(ex.id)} style={{
              background:done?`linear-gradient(135deg, ${plan.color}1a, ${plan.color}09)`:"rgba(255,255,255,.02)",
              border:`1px solid ${done?plan.color+"4a":"rgba(255,255,255,.05)"}`,
              borderRadius:12,padding:"12px 14px",cursor:"pointer",
              display:"flex",alignItems:"flex-start",gap:11,textAlign:"left",
              transition:"all .2s ease",fontFamily:"inherit",
              transform:done?"scale(1.008)":"scale(1)",
              boxShadow:done?`0 2px 12px ${plan.color}14`:"none"}}>
              <div style={{width:21,height:21,borderRadius:7,flexShrink:0,marginTop:1,
                background:done?plan.color:"rgba(255,255,255,.04)",
                border:`1.5px solid ${done?plan.color:"rgba(255,255,255,.09)"}`,
                display:"flex",alignItems:"center",justifyContent:"center",
                color:"#080e14",transition:"all .18s"}}>
                {done&&<CheckIcon/>}
              </div>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:2}}>
                  <span style={{fontSize:10,color:"#2e4a58"}}>{'①②③④⑤⑥⑦⑧'[i]}</span>
                  <span style={{fontSize:14,color:done?"#F5F0E8":"#9ab8c4",fontWeight:done?600:400}}>{ex.name}</span>
                </div>
                <div style={{fontSize:10,color:"#3a5a6a",display:"flex",flexWrap:"wrap",gap:"1px 8px"}}>
                  <span>{ex.sets}组</span>
                  {ex.reps&&<span>每组{ex.reps}次</span>}
                  <span>休息{ex.rest}s</span>
                  <span style={{color:done?plan.color:"#3a5a6a"}}>≈{ex.calPerSet*ex.sets}卡</span>
                </div>
                <div style={{fontSize:9,color:"#253840",marginTop:1}}>{ex.muscle}</div>
              </div>
              <div style={{fontSize:11,color:done?"#C9A84C":"#253840",fontWeight:done?700:400,marginTop:1}}>
                +{ex.calPerSet*ex.sets}
              </div>
            </button>
          );
        })}
      </div>
      {!submitting&&completedCount>0&&(
        <button onClick={()=>{setSubmitting(true);onComplete(selectedDay,previewXp);}} style={{
          width:"100%",marginTop:20,padding:"15px",
          background:`linear-gradient(135deg, ${plan.color} 0%, ${plan.color}aa 100%)`,
          border:"none",borderRadius:15,color:"#080e14",fontSize:15,
          fontWeight:700,letterSpacing:2,cursor:"pointer",
          boxShadow:`0 4px 22px ${plan.color}40`,fontFamily:"inherit"}}>
          完成修炼 · 获得 {previewXp} 灵气
        </button>
      )}
    </div>
  );
}

// ─── FORGE PAGE ───────────────────────────────────────────────────────────────
function ForgePage({state, onForge}) {
  const realm=getRealmInfo(state.totalXp);
  const [forging,setForging]=useState(null);
  const [confirm,setConfirm]=useState(null);

  function handleForge(sword){
    if(state.spareXp<sword.cost) return;
    setConfirm(null);
    setForging(sword);
    onForge(sword);
  }

  const ownedIds=state.swords.map(s=>s.id);

  return (
    <div style={{padding:"0 20px 100px"}}>
      <ForgeOverlay show={!!forging} sword={forging} onDone={()=>setForging(null)}/>
      {confirm&&(
        <div style={{position:"fixed",inset:0,zIndex:800,background:"rgba(0,0,0,.8)",
          display:"flex",alignItems:"center",justifyContent:"center",padding:24}}>
          <div style={{background:"linear-gradient(145deg,#0e1e28,#060c12)",
            border:`1px solid ${confirm.color}44`,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:340}}>
            <div style={{textAlign:"center",marginBottom:16}}>
              <SwordCardSVG color={confirm.color} width={260} swordId={confirm.id}/>
              <div style={{fontSize:18,fontWeight:700,color:confirm.color,marginTop:12}}>{confirm.name}</div>
              <div style={{fontSize:11,color:GRADE_COLOR[confirm.grade],
                background:`${GRADE_COLOR[confirm.grade]}14`,border:`1px solid ${GRADE_COLOR[confirm.grade]}38`,
                borderRadius:99,padding:"3px 12px",display:"inline-block",marginTop:6,letterSpacing:2}}>{confirm.grade}</div>
              <div style={{fontSize:12,color:"#5a7a8a",marginTop:10,lineHeight:1.6}}>{confirm.desc}</div>
            </div>
            <div style={{background:"rgba(201,168,76,.06)",border:"1px solid rgba(201,168,76,.16)",
              borderRadius:12,padding:"12px 16px",marginBottom:16,
              display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{fontSize:13,color:"#a0c0cc"}}>消耗灵气</span>
              <span style={{fontSize:18,color:"#C9A84C",fontWeight:700}}>‒{confirm.cost.toLocaleString()}</span>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setConfirm(null)} style={{flex:1,padding:"12px",
                background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.07)",
                borderRadius:12,color:"#5a7a8a",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>取消</button>
              <button onClick={()=>handleForge(confirm)} style={{flex:1,padding:"12px",
                background:`linear-gradient(135deg, ${confirm.color}, ${confirm.color}aa)`,
                border:"none",borderRadius:12,color:"#080e14",fontSize:13,fontWeight:700,
                cursor:"pointer",fontFamily:"inherit"}}>确认炼制</button>
            </div>
          </div>
        </div>
      )}

      <div style={{textAlign:"center",padding:"44px 0 18px"}}>
        <div style={{fontSize:10,letterSpacing:5,color:"#5a7a8a",marginBottom:7}}>法器</div>
        <div style={{fontSize:22,color:"#F5F0E8",fontWeight:600}}>炼器坊</div>
      </div>

      <div style={{background:"linear-gradient(135deg,rgba(160,216,239,.08),rgba(160,216,239,.03))",
        border:"1px solid rgba(160,216,239,.18)",borderRadius:14,
        padding:"14px 18px",marginBottom:20,
        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:10,color:"#5a7a8a",letterSpacing:2,marginBottom:3}}>可用灵气</div>
          <div style={{fontSize:11,color:"#4a6a7a"}}>炼器消耗此池，不影响境界</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontSize:26,fontWeight:700,color:"#a0d8ef"}}>{state.spareXp.toLocaleString()}</div>
          <div style={{fontSize:10,color:"#4a6a7a"}}>累计 {state.totalXp.toLocaleString()}</div>
        </div>
      </div>

      {ownedIds.length>0&&(
        <div style={{marginBottom:22}}>
          <div style={{fontSize:10,letterSpacing:3,color:"#4a6a7a",marginBottom:12}}>已炼法器</div>
          <div style={{display:"grid",gap:10}}>
            {state.swords.map((sw,i)=>{
              const def=SWORD_TIERS.find(s=>s.id===sw.id)||{};
              return (
                <div key={i} style={{background:`linear-gradient(135deg,${def.color}10,rgba(6,12,18,.95))`,
                  border:`1px solid ${def.color}35`,borderRadius:15,padding:"14px 16px"}}>
                  <div style={{marginBottom:8,filter:`drop-shadow(0 0 12px ${def.color}66)`,display:"flex",justifyContent:"center"}}>
                    <TierSword id={def.id} width={260}/>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div>
                      <span style={{fontSize:14,color:def.color,fontWeight:600}}>{def.name}</span>
                      <span style={{fontSize:9,color:GRADE_COLOR[def.grade],
                        background:`${GRADE_COLOR[def.grade]}14`,border:`1px solid ${GRADE_COLOR[def.grade]}38`,
                        borderRadius:99,padding:"2px 8px",marginLeft:8,letterSpacing:1}}>{def.grade}</span>
                    </div>
                    <div style={{fontSize:10,color:"#3a5a6a"}}>{sw.date}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{fontSize:10,letterSpacing:3,color:"#4a6a7a",marginBottom:12}}>
        {ownedIds.length>0?"继续炼器":"选择炼制"}
      </div>
      <div style={{display:"grid",gap:11}}>
        {SWORD_TIERS.map((sword)=>{
          const owned=ownedIds.includes(sword.id);
          const realmOk=realm.realmIndex>=sword.realmReq;
          const canAfford=state.spareXp>=sword.cost;
          const canForge=realmOk&&canAfford&&!owned;
          return (
            <div key={sword.id} style={{
              background:owned?`linear-gradient(135deg,${sword.color}12,rgba(6,12,18,.96))`
                :realmOk?"rgba(255,255,255,.025)":"rgba(255,255,255,.012)",
              border:`1px solid ${owned?sword.color+"40":realmOk?"rgba(255,255,255,.055)":"rgba(255,255,255,.025)"}`,
              borderRadius:16,padding:"16px 16px",
              opacity:realmOk?1:0.45,
            }}>
              <div style={{marginBottom:10,
                filter:owned?`drop-shadow(0 0 14px ${sword.color}66)`:"none",
                opacity:realmOk?1:0.4,
                display:"flex",justifyContent:"center"}}>
                <TierSword id={sword.id} width={owned?280:240}/>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                    <span style={{fontSize:15,color:owned?sword.color:realmOk?"#c0d4dc":"#4a6a7a",
                      fontWeight:owned?700:400}}>{sword.name}</span>
                    <span style={{fontSize:9,color:GRADE_COLOR[sword.grade],
                      background:`${GRADE_COLOR[sword.grade]}14`,
                      border:`1px solid ${GRADE_COLOR[sword.grade]}30`,
                      borderRadius:99,padding:"2px 8px",letterSpacing:1}}>{sword.grade}</span>
                    {owned&&<span style={{fontSize:9,color:"#C9A84C",
                      background:"rgba(201,168,76,.12)",border:"1px solid rgba(201,168,76,.3)",
                      borderRadius:99,padding:"2px 7px",letterSpacing:1}}>已炼</span>}
                  </div>
                  <div style={{fontSize:10,color:"#3a5a6a",marginBottom:2}}>{sword.desc}</div>
                  {!realmOk&&<div style={{fontSize:10,color:"#c07a45",marginTop:2}}>{sword.unlockHint}</div>}
                </div>
                <div style={{textAlign:"right",flexShrink:0,marginLeft:10}}>
                  {!owned&&(
                    <div style={{fontSize:15,color:canAfford?"#a0d8ef":"#5a4a3a",fontWeight:600,marginBottom:6}}>
                      {sword.cost.toLocaleString()} 灵
                    </div>
                  )}
                  {canForge&&(
                    <button onClick={()=>setConfirm(sword)} style={{
                      padding:"7px 14px",
                      background:`linear-gradient(135deg, ${sword.color}, ${sword.color}aa)`,
                      border:"none",borderRadius:99,color:"#080e14",
                      fontSize:11,fontWeight:700,cursor:"pointer",
                      letterSpacing:1,fontFamily:"inherit",
                      boxShadow:`0 2px 10px ${sword.color}44`}}>炼制</button>
                  )}
                  {owned&&<div style={{fontSize:12,color:sword.color,opacity:.6}}>✦</div>}
                  {!owned&&!canForge&&realmOk&&(
                    <div style={{fontSize:10,color:"#5a4a3a"}}>灵气不足</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── LOG PAGE ─────────────────────────────────────────────────────────────────
function LogPage({state}) {
  const byMonth={};
  state.logs.forEach(l=>{const m=l.date.slice(0,7);if(!byMonth[m])byMonth[m]=[];byMonth[m].push(l);});
  return (
    <div style={{padding:"0 20px 100px"}}>
      <div style={{textAlign:"center",padding:"44px 0 24px"}}>
        <div style={{fontSize:10,letterSpacing:5,color:"#5a7a8a",marginBottom:7}}>修炼历法</div>
        <div style={{fontSize:22,color:"#F5F0E8",fontWeight:600}}>修炼记录</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9,marginBottom:22}}>
        {[{l:"总修炼",v:state.logs.length+"次"},{l:"连续",v:state.streak+"天"},{l:"总灵气",v:state.totalXp.toLocaleString()}].map((s,i)=>(
          <div key={i} style={{background:"rgba(255,255,255,.022)",border:"1px solid rgba(255,255,255,.05)",
            borderRadius:13,padding:"13px 7px",textAlign:"center"}}>
            <div style={{fontSize:17,color:"#C9A84C",fontWeight:700}}>{s.v}</div>
            <div style={{fontSize:10,color:"#4a6a7a",marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      {state.logs.length===0?(
        <div style={{textAlign:"center",color:"#2e4a58",padding:"36px 0"}}>
          <FlyingSwordSVG width={180} color="#2e4a58" style={{opacity:.32,margin:"0 auto 14px",display:"block"}}/>
          <div style={{fontSize:14}}>尚未开始修炼</div>
        </div>
      ):(
        Object.entries(byMonth).reverse().map(([month,logs])=>(
          <div key={month} style={{marginBottom:22}}>
            <div style={{fontSize:10,letterSpacing:3,color:"#4a6a7a",marginBottom:9}}>{month}</div>
            {[...logs].reverse().map((log,i)=>{
              const p=WORKOUT_PLANS[log.day];
              return (
                <div key={i} style={{background:`linear-gradient(135deg,${p?.color}0c,rgba(6,12,18,.92))`,
                  border:`1px solid ${p?.color}20`,borderRadius:12,
                  padding:"11px 14px",marginBottom:7,
                  display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <div style={{display:"flex",alignItems:"center",gap:9}}>
                    <div style={{width:3,height:30,borderRadius:99,background:p?.color,opacity:.5}}/>
                    <div>
                      <div style={{fontSize:12,color:"#b0c8d4"}}>{p?.label} · {p?.part}</div>
                      <div style={{fontSize:10,color:"#3a5a6a",marginTop:1}}>{log.date}</div>
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:14,color:"#C9A84C",fontWeight:700}}>+{log.xp}</div>
                    <div style={{fontSize:9,color:"#4a6a7a"}}>灵气</div>
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]=useState("home");
  const [state,setState]=useState(()=>loadState());
  const [qiAnim,setQiAnim]=useState({show:false,xp:0});
  const pending=useRef(null);

  useEffect(()=>{saveState(state);},[state]);

  useEffect(()=>{
    setState(prev=>{
      const patch={};
      if(prev.spareXp===undefined) patch.spareXp=prev.totalXp;
      if(!prev.swords)             patch.swords=[];
      return Object.keys(patch).length?{...prev,...patch}:prev;
    });
  },[]);

  const handleComplete=useCallback((day,xp)=>{
    pending.current={day,xp};
    setQiAnim({show:true,xp});
  },[]);

  const handleQiDone=useCallback(()=>{
    const {day,xp}=pending.current||{};
    if(!day)return;
    setState(prev=>{
      const today=todayStr();
      const yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
      const newStreak=prev.lastDate===yesterday?prev.streak+1:prev.lastDate===today?prev.streak:1;
      return {
        ...prev,
        totalXp:prev.totalXp+xp,
        spareXp:(prev.spareXp||0)+xp,
        logs:[...prev.logs,{day,xp,date:today}],
        streak:newStreak,
        lastDate:today,
      };
    });
    setQiAnim({show:false,xp:0});
    setTab("home");
  },[]);

  const handleForge=useCallback((sword)=>{
    setState(prev=>({
      ...prev,
      spareXp:(prev.spareXp||0)-sword.cost,
      swords:[...prev.swords,{id:sword.id,date:todayStr()}],
    }));
  },[]);

  const TABS=[
    {key:"home",  label:"洞府", icon:<HomeIcon/>},
    {key:"workout",label:"修炼",icon:<TrainIcon/>},
    {key:"forge", label:"炼器", icon:<ForgeIcon/>},
    {key:"log",   label:"历法", icon:<BookIcon/>},
  ];

  return (
    <div style={{minHeight:"100vh",background:"#050a0f",color:"#F5F0E8",
      fontFamily:"'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif",
      maxWidth:430,margin:"0 auto",position:"relative",
      backgroundImage:"radial-gradient(ellipse at 50% 0%,rgba(196,30,30,.07) 0%,transparent 55%),radial-gradient(ellipse at 90% 90%,rgba(201,168,76,.05) 0%,transparent 50%),radial-gradient(ellipse at 10% 50%,rgba(120,90,180,.04) 0%,transparent 45%)"}}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}button{outline:none;}::-webkit-scrollbar{display:none;}`}</style>

      <QiOverlay show={qiAnim.show} xp={qiAnim.xp} onDone={handleQiDone}/>

      <div style={{paddingBottom:80}}>
        {tab==="home"    && <HomePage    state={state} onStartWorkout={()=>setTab("workout")}/>}
        {tab==="workout" && <WorkoutPage onComplete={handleComplete}/>}
        {tab==="forge"   && <ForgePage   state={state} onForge={handleForge}/>}
        {tab==="log"     && <LogPage     state={state}/>}
      </div>

      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:430,
        background:"rgba(4,9,14,.97)",backdropFilter:"blur(24px)",
        borderTop:"1px solid rgba(255,255,255,.048)",
        display:"flex",padding:"9px 0 21px"}}>
        {TABS.map(t=>(
          <button key={t.key} onClick={()=>setTab(t.key)} style={{
            flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,
            background:"none",border:"none",cursor:"pointer",
            color:tab===t.key?"#C9A84C":"#304858",
            transition:"color .2s,transform .15s",fontFamily:"inherit",
            transform:tab===t.key?"scale(1.08)":"scale(1)"}}>
            {t.icon}
            <span style={{fontSize:9,letterSpacing:1.5}}>{t.label}</span>
            {tab===t.key&&<div style={{width:17,height:1.5,borderRadius:99,background:"#C9A84C",marginTop:-2}}/>}
          </button>
        ))}
      </div>
    </div>
  );
}
