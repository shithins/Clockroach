import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useMotionValueEvent,
  AnimatePresence,
  animate,
  useScroll,
} from "motion/react";

// ─── Constants ────────────────────────────────────────────────────────────────
const CR      = 260;
const LR      = 192;
const D2R     = Math.PI / 180;
const NS      = 7;
const STEP    = 360 / NS; // ~51.42857 degrees
const PANEL_W = CR + 56;
const HDR     = 60;
const FTR     = 42;
const ROACH_HW = 26;
const ROACH_HH = 40;

const SECTIONS = [
  { id:"hero",        label:"HOME",      angle:90,                     accent:"#6366f1", dim:"rgba(99,102,241,0.14)" },
  { id:"problem",     label:"WHY US",    angle:90 + STEP,              accent:"#f43f5e", dim:"rgba(244,63,94,0.14)" },
  { id:"solution",    label:"SOLUTION",  angle:90 + 2 * STEP,          accent:"#10b981", dim:"rgba(16,185,129,0.14)" },
  { id:"howitworks",  label:"SETUP",     angle:90 + 3 * STEP,          accent:"#8b5cf6", dim:"rgba(139,92,246,0.14)" },
  { id:"comparison",  label:"COMPARE",   angle:90 + 4 * STEP,          accent:"#3b82f6", dim:"rgba(59,130,246,0.14)" },
  { id:"faq",         label:"FAQ",       angle:90 + 5 * STEP,          accent:"#06b6d4", dim:"rgba(6,182,212,0.14)" },
  { id:"getit",       label:"GET IT",    angle:(90 + 6 * STEP) % 360,  accent:"#10b981", dim:"rgba(16,185,129,0.14)" },
];

const hms = (s: number) =>
  [Math.floor(s/3600), Math.floor((s%3600)/60), s%60]
    .map(n => String(n).padStart(2,"0")).join(":");

// ─── Cockroach SVG ────────────────────────────────────────────────────────────
function Roach({ sz=52, run=false, rot=-90, isCursor=false }: { sz?:number; run?:boolean; rot?:number; isCursor?:boolean }) {
  const h = sz * 1.56;
  return (
    <div style={{
      width:sz, height:h, flexShrink:0,
      transform:`rotate(${rot}deg)`,
      animation: run ? "bob .22s ease-in-out infinite" : "none",
      filter:"drop-shadow(0 0 10px rgba(16,185,129,.75)) drop-shadow(0 2px 6px rgba(0,0,0,.9))",
    }}>
      <svg width={sz} height={h} viewBox="0 0 80 125" style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id="rb" cx="42%" cy="28%"><stop offset="0%" stopColor="#9b5526" stopOpacity=".9"/><stop offset="100%" stopColor="#1a0804" stopOpacity="0"/></radialGradient>
          <radialGradient id="rw" cx="42%" cy="22%"><stop offset="0%" stopColor="#7c3b1e" stopOpacity=".8"/><stop offset="100%" stopColor="#1a0804" stopOpacity="0"/></radialGradient>
          <radialGradient id="rp" cx="36%" cy="26%"><stop offset="0%" stopColor="#c06232" stopOpacity="1"/><stop offset="100%" stopColor="#3d1a0c" stopOpacity="0"/></radialGradient>
        </defs>
        <path d="M32,112 Q25,120 20,125" stroke="#1a0804" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        <path d="M48,112 Q55,120 60,125" stroke="#1a0804" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        <ellipse cx="40" cy="89" rx="22" ry="25" fill="#3a1808"/>
        <ellipse cx="40" cy="89" rx="22" ry="25" fill="url(#rb)"/>
        {[75,87,99].map(cy=><ellipse key={cy} cx="40" cy={cy} rx={22-(cy-75)/8} ry="2.4" fill="#1a0804" opacity=".42"/>)}
        <path d="M18,62 Q16,90 21,111 Q40,118 59,111 Q64,90 62,62 Q51,57 40,57 Q29,57 18,62Z" fill="#4a2010"/>
        <path d="M18,62 Q16,90 21,111 Q40,118 59,111 Q64,90 62,62 Q51,57 40,57 Q29,57 18,62Z" fill="url(#rw)" opacity=".55"/>
        <line x1="40" y1="59" x2="40" y2="111" stroke="#2d1208" strokeWidth="1.2" opacity=".7"/>
        <ellipse cx="40" cy="42" rx="23" ry="20" fill="#5c2d15"/>
        <ellipse cx="40" cy="42" rx="23" ry="20" fill="url(#rp)" opacity=".65"/>
        <ellipse cx="40" cy="21" rx="14" ry="13" fill="#2a1006"/>
        <ellipse cx="33" cy="18" rx="4.5" ry="5.5" fill="#6b0000"/>
        <ellipse cx="47" cy="18" rx="4.5" ry="5.5" fill="#6b0000"/>
        <ellipse cx="32" cy="16.2" rx="3" ry="3.4" fill="#dd1100"/>
        <ellipse cx="46" cy="16.2" rx="3" ry="3.4" fill="#dd1100"/>
        <ellipse cx="31" cy="15" rx="1.1" ry="1.4" fill="rgba(255,255,255,.52)"/>
        <ellipse cx="45" cy="15" rx="1.1" ry="1.4" fill="rgba(255,255,255,.52)"/>
        <path d="M36,30.5 Q40,35 44,30.5" stroke="#1a0804" strokeWidth="2" fill="none" strokeLinecap="round"/>
        <path d="M36,12 Q24,1 11,-11 Q5,-18 1,-25" stroke="#1a0804" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <path d="M44,12 Q56,1 69,-11 Q75,-18 79,-25" stroke="#1a0804" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <circle cx="1" cy="-25" r="2.2" fill="#2a1006"/>
        <circle cx="79" cy="-25" r="2.2" fill="#2a1006"/>
        <g style={{transformOrigin:"22px 57px",animation:run?"legL .18s ease-in-out infinite alternate":"none"}}>
          <path d="M23,41 L11,32 L3,23" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M19,56 L5,53 L-3,62" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M21,71 L6,77 L-2,90" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        </g>
        <g style={{transformOrigin:"58px 57px",animation:run?"legR .18s ease-in-out infinite alternate":"none"}}>
          <path d="M57,41 L69,32 L77,23" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M61,56 L75,53 L83,62" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M59,71 L74,77 L82,90" stroke="#2a1006" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        </g>
        {isCursor && (
          <g>
            <polygon points="40,-3 26,17 54,17" fill="rgba(16,185,129,0.5)" filter="blur(2px)"/>
            <polygon points="40,-2 32,14 48,14" fill="#10b981" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round"/>
          </g>
        )}
      </svg>
    </div>
  );
}

// ─── Clockroach inline SVG logo ───────────────────────────────────────────────
export function ClockroachLogo({ h = 32, iconOnly = false }: { h?: number; iconOnly?: boolean }) {
  const ih = h;
  const cx = 22, cy = 27;
  const sin = (a:number) => Math.sin(a*D2R), cos = (a:number) => Math.cos(a*D2R);
  const icon = (
    <svg width={ih} height={ih * 1.06} viewBox="0 0 44 47" fill="none">
      <defs>
        <linearGradient id="lg1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34d399"/><stop offset="100%" stopColor="#818cf8"/>
        </linearGradient>
        <radialGradient id="lg2" cx="38%" cy="32%">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity=".85"/><stop offset="100%" stopColor="#1e1b4b" stopOpacity=".9"/>
        </radialGradient>
      </defs>
      <path d="M17,12 Q13,6 10,3" stroke="#818cf8" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M27,12 Q31,6 34,3" stroke="#818cf8" strokeWidth="1.8" strokeLinecap="round"/>
      <circle cx="10" cy="3" r="2.2" fill="#818cf8"/>
      <circle cx="34" cy="3" r="2.2" fill="#818cf8"/>
      <circle cx={cx} cy={cy} r="18.5" fill="#10162a" stroke="url(#lg1)" strokeWidth="1.8"/>
      <circle cx={cx} cy={cy} r="15" fill="url(#lg2)"/>
      <circle cx={cx} cy={cy} r="12" fill="#07101e" stroke="rgba(129,140,248,.35)" strokeWidth=".9"/>
      {[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>{
        const mj=a%90===0, r0=mj?9:9.5;
        return <line key={a} x1={cx+sin(a)*r0} y1={cy-cos(a)*r0} x2={cx+sin(a)*11.2} y2={cy-cos(a)*11.2}
          stroke={mj?"rgba(129,140,248,.7)":"rgba(129,140,248,.3)"} strokeWidth={mj?"1.6":".9"}/>;
      })}
      <line x1={cx} y1={cy} x2={cx+sin(-60)*7.5} y2={cy-cos(-60)*7.5} stroke="#34d399" strokeWidth="2.2" strokeLinecap="round"/>
      <line x1={cx} y1={cy} x2={cx+sin(60)*9}    y2={cy-cos(60)*9}    stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx={cx} cy={cy} r="2" fill="#818cf8"/>
      {[[-1,20,2],[-1,27,0],[-1,34,-2],[1,20,2],[1,27,0],[1,34,-2]].map(([s,y2,ya],i)=>{
        const bx=s===-1?4:40, ex=s===-1?1:43;
        return <path key={i} d={`M${cx+s*15},${y2} Q${bx},${y2+ya} ${ex},${y2+ya*1.8}`}
          stroke="#818cf8" strokeWidth="1.4" strokeLinecap="round" opacity=".55"/>;
      })}
    </svg>
  );
  if (iconOnly) return icon;
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
      {icon}
      <span style={{
        fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:800,
        fontSize:`${h * 0.78}px`,
        background:"linear-gradient(120deg,#c7d2fe 0%,#ffffff 55%)",
        WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
        backgroundClip:"text", letterSpacing:"-0.02em", lineHeight:1, whiteSpace:"nowrap",
      }}>Clockroach</span>
    </div>
  );
}

// ─── Mini analog clock ────────────────────────────────────────────────────────
export function MiniClock({ t, sz=32 }: { t:Date; sz?:number }) {
  const R=sz/2, C=R;
  const sx=(a:number)=>Math.sin(a*D2R), cy2=(a:number)=>-Math.cos(a*D2R);
  const s=t.getSeconds()*6, m=t.getMinutes()*6+t.getSeconds()*.1;
  const h=(t.getHours()%12)*30+t.getMinutes()*.5;
  return (
    <svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`}>
      <circle cx={C} cy={C} r={R-1} fill="rgba(9,14,28,.9)" stroke="rgba(99,102,241,.5)" strokeWidth="1.5"/>
      {[0,60,120,180,240,300].map(a=>(
        <line key={a} x1={C+(R-4)*sx(a)} y1={C+(R-4)*cy2(a)} x2={C+(R-2)*sx(a)} y2={C+(R-2)*cy2(a)} stroke="rgba(99,102,241,.4)" strokeWidth="1.2"/>
      ))}
      <line x1={C} y1={C} x2={C+(R-7)*sx(h)}  y2={C+(R-7)*cy2(h)}  stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1={C} y1={C} x2={C+(R-5)*sx(m)}  y2={C+(R-5)*cy2(m)}  stroke="#a5b4fc" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1={C} y1={C} x2={C+(R-3)*sx(s)}  y2={C+(R-3)*cy2(s)}  stroke="#10b981" strokeWidth="1"   strokeLinecap="round"/>
      <circle cx={C} cy={C} r="2.5" fill="#6366f1"/>
    </svg>
  );
}

// ─── Extension popup mockup (Fully Interactive) ───────────────────────────────
function ExtMockup() {
  const [mockRunning, setMockRunning] = useState(true);
  const [mockElapsed, setMockElapsed] = useState(0);
  const [selectedProject, setSelectedProject] = useState("Platform Redesign");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (!mockRunning) return;
    const t = setInterval(() => {
      setMockElapsed(e => e + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [mockRunning]);

  const toggleTimer = () => {
    setMockRunning(!mockRunning);
  };

  const projects = ["Platform Redesign", "Supabase Integration", "Marketing Site", "Internal Ops"];

  return (
    <div className="jk relative" style={{
      width:295, flexShrink:0, borderRadius:18, overflow:"visible",
      background:"rgba(7,11,22,.97)", border:"1px solid rgba(99,102,241,.35)",
      boxShadow:"0 0 50px rgba(99,102,241,.22), 0 24px 60px rgba(0,0,0,.85)"
    }}>
      <div style={{display:"flex",alignItems:"center",gap:6,padding:"10px 14px",background:"rgba(11,17,34,.9)",borderBottom:"1px solid rgba(99,102,241,.13)", borderTopLeftRadius: 17, borderTopRightRadius: 17}}>
        {["#ef4444","#f59e0b","#10b981"].map(c=><div key={c} style={{width:11,height:11,borderRadius:"50%",background:c,opacity:.75}}/>)}
        <span className="mn text-slate-500" style={{fontSize:".62rem",marginLeft:8}}>clockroach · extension</span>
        <div style={{marginLeft:"auto"}}><Roach sz={15} run={mockRunning}/></div>
      </div>
      <div style={{padding:"14px 14px 10px",background:"rgba(12,19,38,.8)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
          <span className="mn font-bold text-indigo-300" style={{fontSize:".72rem",letterSpacing:"0.12em"}}>CLOCKROACH</span>
          <span className={`mn ${mockRunning ? 'text-emerald-400' : 'text-slate-500'}`} style={{
            fontSize:".62rem",padding:"2px 8px",borderRadius:999,
            background:mockRunning ? "rgba(16,185,129,.1)" : "rgba(100,116,139,.1)",
            border:mockRunning ? "1px solid rgba(16,185,129,.28)" : "1px solid rgba(100,116,139,.2)"
          }}>
            {mockRunning ? "● TRACKING" : "○ PAUSED"}
          </span>
        </div>
        <div style={{textAlign:"center",padding:"8px 0"}}>
          <div className="mn font-black text-white" style={{
            fontSize:"2.2rem",letterSpacing:"0.08em",
            textShadow: mockRunning ? "0 0 20px rgba(16,185,129,.65)" : "none"
          }}>{hms(mockElapsed)}</div>
          <div className="mn text-slate-500" style={{fontSize:".62rem",marginTop:2}}>TIME ON TASK</div>
        </div>
      </div>
      <div style={{padding:"10px 14px",display:"flex",flexDirection:"column",gap:8,position:"relative"}}>
        <div 
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderRadius:10,padding:"9px 12px",
            background:"rgba(99,102,241,.09)",border:"1px solid rgba(99,102,241,.2)",cursor:"pointer"}}
        >
          <div>
            <div className="mn text-slate-500" style={{fontSize:".58rem"}}>PROJECT</div>
            <div className="jk font-bold text-white" style={{fontSize:".84rem"}}>{selectedProject}</div>
          </div>
          <svg width="13" height="13" fill="none" style={{
            transform: dropdownOpen ? "rotate(180deg)" : "none",
            transition: "transform 0.2s"
          }}><path d="M2.5 5l4 4 4-4" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round"/></svg>
        </div>

        {/* Project Selector Dropdown Overlay */}
        {dropdownOpen && (
          <div className="glass" style={{
            position: "absolute",
            left: 14,
            right: 14,
            top: 58,
            zIndex: 100,
            padding: "6px 0",
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            border: "1px solid rgba(99,102,241,0.3)"
          }}>
            {projects.map(proj => (
              <div 
                key={proj}
                onClick={() => {
                  setSelectedProject(proj);
                  setDropdownOpen(false);
                }}
                className="hover:bg-indigo-500/20 text-slate-200 hover:text-white"
                style={{
                  padding: "8px 14px",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  fontWeight: selectedProject === proj ? 600 : 400
                }}
              >
                {proj}
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{padding:"0 14px 12px"}}>
        <button 
          onClick={toggleTimer}
          className="mn font-black text-white" 
          style={{
            width:"100%",padding:"11px 0",borderRadius:10,fontSize:".75rem",letterSpacing:"0.1em",
            background: mockRunning ? "linear-gradient(135deg,#ef4444,#dc2626)" : "linear-gradient(135deg,#10b981,#059669)",
            boxShadow: mockRunning ? "0 0 20px rgba(239,68,68,.35)" : "0 0 20px rgba(16,185,129,.35)",
            border:"none",cursor:"pointer",transition:"all 0.2s"
          }}
        >
          {mockRunning ? "■ STOP TIMER" : "▶ START TIMER"}
        </button>
      </div>
    </div>
  );
}

// ─── Clock face SVG ───────────────────────────────────────────────────────────
function ClockFace({ active, elapsed, now }: { active:number; elapsed:number; now:Date }) {
  const R=CR;
  const sx=(a:number)=>Math.sin(a*D2R), cy2=(a:number)=>-Math.cos(a*D2R);
  const esec=(elapsed%60)*6, emin=(Math.floor(elapsed/60)%60)*6+(elapsed%60)*.1;
  const cm=now.getMinutes()*6+now.getSeconds()*.1, ch=(now.getHours()%12)*30+now.getMinutes()*.5;
  return (
    <svg viewBox={`${-R} ${-R} ${R*2} ${R*2}`} width={R*2} height={R*2} style={{overflow:"visible"}}>
      <defs>
        <radialGradient id="cf" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#131e38" stopOpacity=".98"/>
          <stop offset="70%" stopColor="#09102a" stopOpacity=".99"/>
          <stop offset="100%" stopColor="#050b18" stopOpacity="1"/>
        </radialGradient>
        <radialGradient id="cr" cx="50%" cy="50%" r="50%">
          <stop offset="84%" stopColor="#6366f1" stopOpacity="0"/>
          <stop offset="93%" stopColor="#6366f1" stopOpacity=".2"/>
          <stop offset="97%" stopColor="#10b981" stopOpacity=".6"/>
          <stop offset="100%" stopColor="#10b981" stopOpacity=".9"/>
        </radialGradient>
        <filter id="lg" x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="hg" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <circle cx={0} cy={0} r={R+55} fill="none" stroke="rgba(99,102,241,.035)" strokeWidth="100"/>
      <circle cx={0} cy={0} r={R} fill="url(#cf)"/>
      <circle cx={0} cy={0} r={R} fill="url(#cr)" style={{animation:"gring 3.2s ease-in-out infinite"}}/>
      <circle cx={0} cy={0} r={R*.99}  fill="none" stroke="rgba(99,102,241,.48)" strokeWidth="1.2"/>
      <circle cx={0} cy={0} r={R*.972} fill="none" stroke="rgba(16,185,129,.14)" strokeWidth=".6"/>
      <circle cx={0} cy={0} r={R*.84}  fill="none" stroke="rgba(99,102,241,.1)"  strokeWidth=".8"/>
      <circle cx={0} cy={0} r={R*.62}  fill="none" stroke="rgba(99,102,241,.08)" strokeWidth=".8"/>
      {Array.from({length:36},(_,i)=>{const a=i*10,r=R*.74;return <circle key={i} cx={sx(a)*r} cy={cy2(a)*r} r={i%3===0?1.6:.8} fill={i%3===0?"rgba(99,102,241,.35)":"rgba(99,102,241,.14)"}/>;  })}
      {Array.from({length:60},(_,i)=>{const a=i*6,mj=i%5===0;return <line key={i} x1={sx(a)*R*(mj?.878:.916)} y1={cy2(a)*R*(mj?.878:.916)} x2={sx(a)*R*.958} y2={cy2(a)*R*.958} stroke={mj?"rgba(99,102,241,.52)":"rgba(99,102,241,.18)"} strokeWidth={mj?"2":"1"}/>;  })}
      {SECTIONS.map((sec,i)=>{
        const a=sec.angle,x=sx(a)*LR,y=cy2(a)*LR,on=i===active;
        return (
          <g key={sec.id} transform={`translate(${x},${y})`}>
            {on && <circle cx={0} cy={0} r={22} fill={sec.dim}/>}
            <circle cx={0} cy={0} r={on?7:4} fill={on?sec.accent:"rgba(99,102,241,.3)"} filter={on?"url(#lg)":undefined} style={on?{animation:"blink 2s ease-in-out infinite"}:{}}/>
            {on && <circle cx={0} cy={0} r={14} fill={sec.accent} opacity=".12"/>}
          </g>
        );
      })}
      <line x1={0} y1={0} x2={sx(ch)*LR*.42} y2={cy2(ch)*LR*.42} stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" opacity=".65"/>
      <line x1={0} y1={0} x2={sx(cm)*LR*.56} y2={cy2(cm)*LR*.56} stroke="#a5b4fc" strokeWidth="2.5" strokeLinecap="round" opacity=".6"/>
      <line x1={0} y1={0} x2={sx(esec)*LR*.60} y2={cy2(esec)*LR*.60} stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" filter="url(#hg)" opacity=".85"/>
      <line x1={0} y1={0} x2={sx(emin)*LR*.42} y2={cy2(emin)*LR*.42} stroke="#34d399" strokeWidth="1" strokeLinecap="round" opacity=".5"/>
      <circle cx={0} cy={0} r={17} fill="#0a1428" stroke="rgba(99,102,241,.5)" strokeWidth="1.5"/>
      <circle cx={0} cy={0} r={9}  fill="rgba(99,102,241,.75)"/>
      <circle cx={0} cy={0} r={4}  fill="#c7d2fe"/>
    </svg>
  );
}

// ─── Section content ──────────────────────────────────────────────────────────
function S0({ elapsed, isMobile }: { elapsed:number; isMobile:boolean }) {
  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",display:"flex",flexDirection:"column",gap:0,overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"4px 10px",borderRadius:999,marginBottom:18,background:"rgba(99,102,241,.1)",border:"1px solid rgba(99,102,241,.28)",alignSelf:"flex-start"}}>
        <span style={{width:5,height:5,borderRadius:"50%",background:"#10b981",animation:"blink 1.6s ease-in-out infinite",display:"inline-block"}}/>
        <span className="text-indigo-300" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>OPEN-SOURCE & SELF-HOSTED</span>
      </div>
      <h1 className="font-black text-white" style={{fontSize:"2rem",lineHeight:1.1,marginBottom:12}}>
        The Free Time Tracker for Companies<br/>
        <span className="gi" style={{color:"#818cf8"}}>That Own Their Data</span>
      </h1>
      <p style={{color:"#94a3b8",lineHeight:1.6,marginBottom:20,fontSize:".88rem"}}>
        Clockroach is an open-source, self-hosted Chrome extension that tracks time and writes it straight to your own <em className="text-white not-italic font-semibold">Supabase or Google Sheets</em> instance — no third-party servers, ever.
      </p>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:12}}>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="jk bgi" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,padding:"13px 0",borderRadius:11,fontWeight:700,color:"white",textDecoration:"none",background:"linear-gradient(135deg,#6366f1,#4f46e5)",fontSize:".88rem",boxShadow:"0 0 20px rgba(99,102,241,.3)"}}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="white" strokeWidth="1.5"/><path d="M8 4.5v7M4.5 8h7" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Add to Chrome — Free
        </a>
        <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,padding:"12px 0",fontWeight:600,color:"#94a3b8",textDecoration:"none",fontSize:".88rem"}}>
          See how self-hosting works →
        </a>
      </div>
      <div className="mn" style={{textAlign:"center",color:"#64748b",fontSize:".7rem",marginBottom:20,letterSpacing:"0.03em"}}>
        Free forever · Open source · GDPR-ready · No sign-up required
      </div>
      <div style={{display:"flex",gap:0,borderRadius:14,overflow:"hidden",border:"1px solid rgba(99,102,241,.15)"}}>
        {[["100%","Data Ownership","#6366f1"],["<10 min","Team Setup Time","#10b981"],["0","Third-Party Servers","#f59e0b"]].map(([v,l,c])=>(
          <div key={l} style={{flex:1,padding:"12px 0",textAlign:"center",background:"rgba(9,14,28,.6)",borderRight:"1px solid rgba(99,102,241,.1)"}}>
            <div className="mn font-black" style={{fontSize:"1.05rem",color:c as string,marginBottom:2}}>{v}</div>
            <div style={{color:"#64748b",fontSize:".62rem"}}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="max-w-[960px] w-full mx-auto px-6 md:px-12 flex items-center justify-center gap-16 h-full">
      <div style={{flex:1,minWidth:0}}>
        <div className="mn" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"5px 12px",borderRadius:999,marginBottom:24,background:"rgba(99,102,241,.1)",border:"1px solid rgba(99,102,241,.28)"}}>
          <span style={{width:6,height:6,borderRadius:"50%",background:"#10b981",animation:"blink 1.6s ease-in-out infinite",display:"inline-block"}}/>
          <span className="text-indigo-300" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>CHROME EXTENSION · FREE FOR COMPANIES</span>
        </div>
        <h1 className="font-black text-white" style={{fontSize:"clamp(2rem,2.8vw,3.2rem)",lineHeight:1.06,marginBottom:16}}>
          The Free Time Tracker for Companies<br/><span className="gi" style={{color:"#818cf8"}}>That Own Their Data</span>
        </h1>
        <p style={{color:"#94a3b8",lineHeight:1.68,marginBottom:24,maxWidth:500,fontSize:".95rem"}}>
          Clockroach is an open-source, self-hosted Chrome extension that tracks time and writes it straight to your own <em className="text-white not-italic font-semibold">Supabase or Google Sheets</em> instance — no third-party servers, ever.
        </p>
        <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:14}}>
          <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="jk bgi" style={{display:"flex",alignItems:"center",gap:9,padding:"12px 24px",borderRadius:12,fontWeight:700,color:"white",textDecoration:"none",background:"linear-gradient(135deg,#6366f1,#4f46e5)",fontSize:".9rem",boxShadow:"0 0 24px rgba(99,102,241,.3)"}}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="white" strokeWidth="1.5"/><path d="M8 4.5v7M4.5 8h7" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Add to Chrome — Free
          </a>
          <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",gap:7,padding:"12px 22px",fontWeight:600,color:"#cbd5e1",textDecoration:"none",fontSize:".9rem"}}>
            See how self-hosting works →
          </a>
        </div>
        <div className="mn" style={{color:"#64748b",fontSize:".74rem",letterSpacing:"0.03em",marginBottom:24}}>
          Free forever · Open source · GDPR-ready · No sign-up required
        </div>
        <div style={{display:"flex",gap:28,paddingTop:18,borderTop:"1px solid rgba(99,102,241,.12)"}}>
          {[["100%","Data Ownership"],["<10 min","Team Setup Time"],["0","Third-Party Servers"]].map(([v,l])=>(
            <div key={l}><div className="mn font-bold text-indigo-300" style={{fontSize:"1.05rem"}}>{v}</div><div style={{color:"#64748b",marginTop:2,fontSize:".72rem"}}>{l}</div></div>
          ))}
        </div>
      </div>
      <div className="hidden xl:block" style={{flexShrink:0}}><ExtMockup /></div>
    </div>
  );
}

function S1({ isMobile }: { isMobile:boolean }) {
  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(244,63,94,.1)",border:"1px solid rgba(244,63,94,.28)"}}>
        <span className="text-rose-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>WHY COMPANIES SWITCH</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Why Companies Are Leaving<br/><span style={{color:"#fb7185"}}>Clockify, TimeCamp, and Jibble</span>
      </h2>
      <p style={{color:"#cbd5e1",lineHeight:1.65,marginBottom:20,fontSize:".88rem"}}>
        Every employee time log, project note, and billable hour on a typical time tracker sits on someone else's server. For companies handling client data, contractor hours, or EU employee records, that's a compliance risk and a monthly bill. Clockroach removes both: your time data lives in the Supabase project or Google Sheet you already control.
      </p>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {[{i:"⚠️",t:"Vendor Cloud Exposure",d:"Employee logs and client billables sitting on third-party cloud servers create compliance liabilities and security risks."},
          {i:"💸",t:"Monthly Per-Seat Tolls",d:"Paying $5–$15 per employee every month to track your own company's time adds recurring costs as your team grows."},
          {i:"🛡️",t:"Zero Vendor Intermediaries",d:"Clockroach eliminates the middleman: your logs stream straight from browser to your own Supabase or Sheets."}
        ].map(f=>(
          <div key={f.t} className="glass2" style={{padding:"12px 14px",display:"flex",alignItems:"flex-start",gap:12}}>
            <span style={{fontSize:"1.3rem",flexShrink:0}}>{f.i}</span>
            <div><div className="font-bold text-white" style={{fontSize:".82rem",marginBottom:3}}>{f.t}</div>
            <div style={{color:"#94a3b8",lineHeight:1.5,fontSize:".75rem"}}>{f.d}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:20,background:"rgba(244,63,94,.1)",border:"1px solid rgba(244,63,94,.28)",alignSelf:"flex-start"}}>
        <span className="text-rose-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>WHY COMPANIES SWITCH</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.7rem)",lineHeight:1.12,marginBottom:16}}>
        Why Companies Are Leaving<br/><span style={{color:"#fb7185"}}>Clockify, TimeCamp, and Jibble</span>
      </h2>
      <p style={{color:"#cbd5e1",lineHeight:1.68,marginBottom:24,maxWidth:680,fontSize:".95rem"}}>
        Every employee time log, project note, and billable hour on a typical time tracker sits on someone else's server. For companies handling client data, contractor hours, or EU employee records, that's a compliance risk and a monthly bill. Clockroach removes both: your time data lives in the Supabase project or Google Sheet you already control.
      </p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,maxWidth:800}}>
        {[{i:"⚠️",t:"Vendor Cloud Exposure",d:"Employee logs and client billables sitting on third-party cloud servers create compliance liabilities and security risks."},
          {i:"💸",t:"Monthly Per-Seat Tolls",d:"Paying $5–$15 per employee every month to track your own company's time adds recurring costs as your team grows."},
          {i:"🛡️",t:"Zero Intermediaries",d:"Clockroach removes both: your time data lives in the Supabase project or Google Sheet you already control."}
        ].map(f=>(
          <div key={f.t} className="glass2" style={{padding:"16px 14px",border:"1px solid rgba(244,63,94,.18)"}}>
            <div style={{fontSize:"1.5rem",marginBottom:8}}>{f.i}</div>
            <div className="font-bold text-white" style={{fontSize:".84rem",marginBottom:5}}>{f.t}</div>
            <div style={{color:"#94a3b8",lineHeight:1.55,fontSize:".76rem"}}>{f.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function S2({ isMobile }: { isMobile:boolean }) {
  const features = [
    {
      i: "🏢",
      h3: "Self-Hosted by Design",
      p: "Your data goes directly to your Supabase database or Google Sheet. Clockroach never touches a company server in between."
    },
    {
      i: "🔓",
      h3: "Open Source, Always",
      p: "Audit the code, self-host the whole stack, or fork it. Nothing about how Clockroach handles your time data is hidden."
    },
    {
      i: "👥",
      h3: "Free for Teams of Any Size",
      p: "No per-seat pricing, no \"contact sales\" tier. It's a free time tracker for companies from one person to five hundred."
    },
    {
      i: "🛡️",
      h3: "GDPR-Ready Out of the Box",
      p: "Because the data never leaves your infrastructure, most of the GDPR data-residency conversation is already solved."
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.28)"}}>
        <span className="text-emerald-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>DIRECT ARCHITECTURE</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        A Free Time Tracker for Companies,<br/><span className="ge" style={{color:"#34d399"}}>Not a Data Broker</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:16}}>
        {features.map(f => (
          <div key={f.h3} className="glass2" style={{padding:"14px 16px",border:"1px solid rgba(16,185,129,.18)"}}>
            <div style={{fontSize:"1.4rem",marginBottom:6}}>{f.i}</div>
            <h3 className="font-bold text-white" style={{fontSize:".88rem",marginBottom:4}}>{f.h3}</h3>
            <p style={{color:"#94a3b8",lineHeight:1.55,fontSize:".78rem"}}>{f.p}</p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.28)",alignSelf:"flex-start"}}>
        <span className="text-emerald-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>DIRECT ARCHITECTURE</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.8rem)",lineHeight:1.12,marginBottom:16}}>
        A Free Time Tracker for Companies,<br/><span className="ge" style={{color:"#34d399"}}>Not a Data Broker</span>
      </h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14,maxWidth:820}}>
        {features.map(f => (
          <div key={f.h3} className="glass2" style={{padding:"18px 20px",borderRadius:14,border:"1px solid rgba(16,185,129,.18)"}}>
            <div style={{fontSize:"1.6rem",marginBottom:8}}>{f.i}</div>
            <h3 className="font-bold text-white" style={{fontSize:".95rem",marginBottom:6}}>{f.h3}</h3>
            <p style={{color:"#94a3b8",lineHeight:1.58,fontSize:".82rem"}}>{f.p}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function S3({ isMobile }: { isMobile:boolean }) {
  const steps = [
    {
      n: "01",
      t: "Install the Chrome extension — free, no account required to start.",
      time: "~1 min",
      c: "#8b5cf6"
    },
    {
      n: "02",
      t: "Connect your Supabase project or Google Sheet — a 2-minute setup, done once per team.",
      time: "~2 min",
      c: "#6366f1"
    },
    {
      n: "03",
      t: "Track time — every entry writes directly to your own backend, visible only to you.",
      time: "Instant",
      c: "#10b981"
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.28)"}}>
        <span className="text-violet-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>SIMPLE ONBOARDING</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Set Up Your Free Time Tracker<br/><span className="gv" style={{color:"#a78bfa"}}>for Companies in 3 Steps</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:16}}>
        {steps.map(st => (
          <div key={st.n} style={{display:"flex",gap:12,borderRadius:14,padding:"14px 14px",background:`${st.c}0a`,border:`1px solid ${st.c}22`}}>
            <div className="mn font-black" style={{width:34,height:34,borderRadius:9,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:".9rem",background:`${st.c}18`,color:st.c,border:`1px solid ${st.c}38`}}>{st.n}</div>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,marginBottom:4}}>
                <span className="mn font-semibold" style={{fontSize:".62rem",color:st.c}}>STEP {st.n}</span>
                <span className="mn" style={{fontSize:".55rem",padding:"1px 6px",borderRadius:999,background:`${st.c}18`,color:st.c,border:`1px solid ${st.c}25`}}>{st.time}</span>
              </div>
              <p className="font-medium text-white" style={{lineHeight:1.5,fontSize:".82rem"}}>{st.t}</p>
            </div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:11,background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.18)"}}>
        <span className="text-emerald-400">✓</span>
        <span style={{color:"#94a3b8",fontSize:".8rem"}}>Works with <strong className="text-white">Supabase</strong> or <strong className="text-white">Google Sheets</strong>. Check our <a href="/setup" className="text-emerald-400 font-semibold underline">Setup Guide</a>.</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.28)",alignSelf:"flex-start"}}>
        <span className="text-violet-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>SIMPLE ONBOARDING</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.8rem)",lineHeight:1.12,marginBottom:20}}>
        Set Up Your Free Time Tracker<br/><span className="gv" style={{color:"#a78bfa"}}>for Companies in 3 Steps</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12,maxWidth:800}}>
        {steps.map(st => (
          <div key={st.n} style={{display:"flex",gap:16,alignItems:"center",borderRadius:14,padding:"16px 20px",background:`${st.c}0a`,border:`1px solid ${st.c}22`}}>
            <div className="mn font-black" style={{width:42,height:42,borderRadius:10,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,background:`${st.c}18`,color:st.c,border:`1px solid ${st.c}38`}}>{st.n}</div>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                <span className="mn font-bold" style={{fontSize:".68rem",color:st.c,letterSpacing:"0.08em"}}>STEP {st.n}</span>
                <span className="mn" style={{fontSize:".6rem",padding:"2px 8px",borderRadius:999,background:`${st.c}18`,color:st.c,border:`1px solid ${st.c}25`}}>{st.time}</span>
              </div>
              <p className="font-semibold text-white" style={{lineHeight:1.55,fontSize:".92rem"}}>{st.t}</p>
            </div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginTop:16,padding:"12px 18px",borderRadius:11,background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.18)",maxWidth:800}}>
        <span className="text-emerald-400" style={{fontSize:"1.1rem"}}>✓</span>
        <span style={{color:"#94a3b8",fontSize:".84rem"}}>Works with <strong className="text-white">Supabase</strong>, <strong className="text-white">Google Sheets</strong>, or your own REST endpoint — read the <a href="/setup" className="text-emerald-400 font-semibold hover:underline">Setup Documentation</a>.</span>
      </div>
    </div>
  );
}

function S4({ isMobile }: { isMobile:boolean }) {
  const rows = [
    {
      attr: "Price",
      clockroach: "Free, open source",
      competitors: "Free tier + paid seats",
      cBadge: "100% Free Forever"
    },
    {
      attr: "Data storage",
      clockroach: "Your Supabase / Google Sheets",
      competitors: "Vendor's servers",
      cBadge: "Your Infrastructure"
    },
    {
      attr: "Source code",
      clockroach: "Open",
      competitors: "Closed",
      cBadge: "Fully Auditable"
    },
    {
      attr: "GDPR posture",
      clockroach: "Data never leaves your infra",
      competitors: "Depends on vendor's DPA",
      cBadge: "Zero Data Residency Risk"
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(59,130,246,.1)",border:"1px solid rgba(59,130,246,.28)"}}>
        <span className="text-blue-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>DIRECT COMPARISON</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.75rem",lineHeight:1.12,marginBottom:14}}>
        Clockroach vs. Clockify, TimeCamp, Jibble, and actiTIME
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {rows.map(r => (
          <div key={r.attr} className="glass2" style={{padding:"14px",borderRadius:12,border:"1px solid rgba(59,130,246,.2)"}}>
            <div className="mn text-slate-400 font-bold" style={{fontSize:".7rem",marginBottom:8,textTransform:"uppercase"}}>{r.attr}</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              <div style={{padding:"8px 10px",borderRadius:8,background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.3)"}}>
                <div className="mn text-emerald-400 font-bold" style={{fontSize:".62rem"}}>CLOCKROACH</div>
                <div className="font-bold text-white" style={{fontSize:".82rem"}}>{r.clockroach}</div>
              </div>
              <div style={{padding:"8px 10px",borderRadius:8,background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.07)"}}>
                <div className="mn text-slate-400" style={{fontSize:".62rem"}}>TYPICAL TIME TRACKERS</div>
                <div className="text-slate-300" style={{fontSize:".8rem"}}>{r.competitors}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(59,130,246,.1)",border:"1px solid rgba(59,130,246,.28)",alignSelf:"flex-start"}}>
        <span className="text-blue-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>DIRECT COMPARISON</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.6rem,2.3vw,2.5rem)",lineHeight:1.15,marginBottom:20}}>
        Clockroach vs. Clockify, TimeCamp, Jibble, and actiTIME
      </h2>
      <div className="glass2" style={{borderRadius:16,overflow:"hidden",border:"1px solid rgba(59,130,246,.2)",maxWidth:820}}>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left"}}>
          <thead>
            <tr style={{background:"rgba(15,23,42,.75)",borderBottom:"1px solid rgba(59,130,246,.15)"}}>
              <th style={{padding:"14px 18px",fontSize:".72rem",letterSpacing:"0.08em",color:"#94a3b8"}} className="mn">CRITERIA</th>
              <th style={{padding:"14px 18px",fontSize:".75rem",letterSpacing:"0.08em",color:"#34d399",background:"rgba(16,185,129,.08)"}} className="mn">CLOCKROACH</th>
              <th style={{padding:"14px 18px",fontSize:".72rem",letterSpacing:"0.08em",color:"#94a3b8"}} className="mn">TYPICAL TIME TRACKERS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.attr} style={{borderBottom:idx===rows.length-1?"none":"1px solid rgba(255,255,255,.06)"}}>
                <td style={{padding:"16px 18px",fontWeight:600,color:"#e2e8f0",fontSize:".88rem"}}>{r.attr}</td>
                <td style={{padding:"16px 18px",fontWeight:700,color:"#34d399",background:"rgba(16,185,129,.05)",fontSize:".88rem"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span>{r.clockroach}</span>
                  </div>
                </td>
                <td style={{padding:"16px 18px",color:"#94a3b8",fontSize:".88rem"}}>{r.competitors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function S5({ isMobile }: { isMobile:boolean }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "Is there a truly free time tracker for companies with no seat limits?",
      a: "Yes — Clockroach is free and open source with no per-seat pricing, because there's no vendor infrastructure to fund."
    },
    {
      q: "How does a self-hosted time tracker work?",
      a: "Instead of storing time entries on a company's servers, Clockroach writes each entry directly to a Supabase database or Google Sheet that you own and control."
    },
    {
      q: "Is Clockroach GDPR-compliant?",
      a: "Because time data is written directly to infrastructure you control, Clockroach avoids the third-party data-processing questions that come with most SaaS time trackers."
    }
  ];

  const toggle = (i: number) => {
    setOpenIndex(openIndex === i ? null : i);
  };

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(6,182,212,.1)",border:"1px solid rgba(6,182,212,.28)"}}>
        <span className="text-cyan-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>AEO-OPTIMIZED FAQ</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Free Time Tracker for Companies — <span style={{color:"#22d3ee"}}>FAQ</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
        {faqs.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div 
              key={faq.q}
              onClick={() => toggle(i)}
              className="glass2"
              style={{
                borderRadius: 14,
                padding: "14px 16px",
                border: isOpen ? "1px solid rgba(6,182,212,.45)" : "1px solid rgba(99,102,241,.15)",
                background: isOpen ? "rgba(6,182,212,.06)" : "rgba(9,14,28,.6)",
                cursor: "pointer",
                transition: "all 0.25s ease"
              }}
            >
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
                <span className="font-bold text-white" style={{fontSize:".84rem",lineHeight:1.35}}>{faq.q}</span>
                <span className="text-cyan-400 font-bold" style={{fontSize:".8rem",transform:isOpen?"rotate(180deg)":"rotate(0deg)",transition:"transform 0.2s"}}>▼</span>
              </div>
              {isOpen && (
                <p style={{color:"#94a3b8",lineHeight:1.55,fontSize:".78rem",marginTop:10,paddingTop:8,borderTop:"1px solid rgba(6,182,212,.15)"}}>
                  {faq.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:11,background:"rgba(6,182,212,.07)",border:"1px solid rgba(6,182,212,.18)"}}>
        <span className="text-cyan-400">💡</span>
        <span style={{color:"#94a3b8",fontSize:".78rem"}}>Have technical questions? Check our <a href="/setup" className="text-cyan-400 font-semibold underline">Setup Guide</a>.</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(6,182,212,.1)",border:"1px solid rgba(6,182,212,.28)",alignSelf:"flex-start"}}>
        <span className="text-cyan-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>AEO-OPTIMIZED FAQ</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.7rem)",lineHeight:1.12,marginBottom:20}}>
        Free Time Tracker for Companies — <span style={{color:"#22d3ee"}}>FAQ</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12,maxWidth:800}}>
        {faqs.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div 
              key={faq.q}
              onClick={() => toggle(i)}
              className="glass2"
              style={{
                borderRadius: 14,
                padding: "16px 20px",
                border: isOpen ? "1px solid rgba(6,182,212,.45)" : "1px solid rgba(99,102,241,.15)",
                background: isOpen ? "rgba(6,182,212,.07)" : "rgba(9,14,28,.6)",
                cursor: "pointer",
                transition: "all 0.25s ease",
                boxShadow: isOpen ? "0 0 24px rgba(6,182,212,.1)" : "none"
              }}
            >
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span className="mn text-cyan-400 font-bold" style={{fontSize:".8rem"}}>Q:</span>
                  <span className="font-bold text-white" style={{fontSize:".92rem"}}>{faq.q}</span>
                </div>
                <div style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: isOpen ? "rgba(6,182,212,.2)" : "rgba(99,102,241,.1)",
                  color: isOpen ? "#22d3ee" : "#94a3b8",
                  fontSize: ".7rem",
                  transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.25s ease, background 0.2s"
                }}>
                  ▼
                </div>
              </div>
              {isOpen && (
                <div style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: "1px solid rgba(6,182,212,.15)",
                  color: "#94a3b8",
                  lineHeight: 1.65,
                  fontSize: ".84rem"
                }}>
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginTop:16,padding:"10px 16px",borderRadius:11,background:"rgba(6,182,212,.07)",border:"1px solid rgba(6,182,212,.18)",maxWidth:800}}>
        <span className="text-cyan-400" style={{fontSize:"1.1rem"}}>💡</span>
        <span style={{color:"#94a3b8",fontSize:".82rem"}}>Have a question about your database configuration? Check our <a href="/setup" className="text-cyan-400 font-semibold hover:underline">Setup Documentation</a> or <a href="/contact" className="text-cyan-400 font-semibold hover:underline">Contact Support</a>.</span>
      </div>
    </div>
  );
}

function S6({ isMobile }: { isMobile:boolean }) {
  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}}>
      <div style={{width:64,height:64,borderRadius:18,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:18,background:"rgba(16,185,129,.12)",border:"1px solid rgba(16,185,129,.3)",boxShadow:"0 0 36px rgba(16,185,129,.15)"}}>
        <Roach sz={36} run/>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Try the Free Time Tracker Built for<br/><span className="ge" style={{color:"#34d399"}}>Companies That Own Their Data</span>
      </h2>
      <p style={{color:"#94a3b8",lineHeight:1.6,marginBottom:20,maxWidth:340,fontSize:".85rem"}}>
        No third-party cloud intermediaries, no subscription fees. Direct to your own Supabase or Google Sheets.
      </p>
      <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="jk bge" style={{display:"flex",alignItems:"center",gap:8,padding:"13px 24px",borderRadius:14,fontWeight:800,color:"white",textDecoration:"none",background:"linear-gradient(135deg,#10b981,#059669)",fontSize:".95rem",marginBottom:10,width:"100%",justifyContent:"center",boxShadow:"0 0 24px rgba(16,185,129,.25)"}}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="white" strokeWidth="1.5"/><path d="M6 9l2.5 2.5L12.5 7" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        Add to Chrome — Free
      </a>
      <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,padding:"12px 24px",fontWeight:600,color:"#94a3b8",textDecoration:"none",fontSize:".9rem",marginBottom:16,width:"100%"}}>
        See how self-hosting works →
      </a>
      <div className="mn" style={{textAlign:"center",color:"#64748b",fontSize:".7rem",marginBottom:16}}>
        Free forever · Open source · GDPR-ready · No sign-up required
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,width:"100%"}}>
        {[["🔓","Open Source"],["🆓","Free Forever"],["🛡️","GDPR Ready"]].map(([ic,lb])=>(
          <div key={lb} style={{borderRadius:12,padding:"10px 6px",display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.18)"}}>
            <span style={{fontSize:"1.2rem"}}>{ic}</span>
            <span className="mn text-slate-400" style={{fontSize:".56rem",letterSpacing:"0.06em"}}>{lb}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center items-center text-center h-full">
      <div style={{width:72,height:72,borderRadius:22,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:20,background:"rgba(16,185,129,.12)",border:"1px solid rgba(16,185,129,.3)",boxShadow:"0 0 48px rgba(16,185,129,.15)"}}>
        <Roach sz={42} run/>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.8rem,2.5vw,3rem)",lineHeight:1.12,marginBottom:14}}>
        Try the Free Time Tracker Built for<br/><span className="ge" style={{color:"#34d399"}}>Companies That Own Their Data</span>
      </h2>
      <p style={{color:"#94a3b8",lineHeight:1.65,marginBottom:28,maxWidth:520,fontSize:".95rem"}}>
        No third-party cloud intermediaries, no subscription fees. Direct to your own Supabase or Google Sheets.
      </p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center",marginBottom:14}}>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="jk bge" style={{display:"flex",alignItems:"center",gap:10,padding:"13px 28px",borderRadius:14,fontWeight:800,color:"white",textDecoration:"none",background:"linear-gradient(135deg,#10b981,#059669)",fontSize:".95rem",boxShadow:"0 0 28px rgba(16,185,129,.25)"}}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="white" strokeWidth="1.5"/><path d="M6 9l2.5 2.5L12.5 7" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Add to Chrome — Free
        </a>
        <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",gap:7,padding:"13px 28px",fontWeight:600,color:"#cbd5e1",textDecoration:"none",fontSize:".95rem"}}>
          See how self-hosting works →
        </a>
      </div>
      <div className="mn" style={{textAlign:"center",color:"#64748b",fontSize:".78rem",marginBottom:24,letterSpacing:"0.03em"}}>
        Free forever · Open source · GDPR-ready · No sign-up required
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,width:"100%",maxWidth:380}}>
        {[["🔓","Open Source"],["🆓","Free Forever"],["🛡️","GDPR Ready"]].map(([ic,lb])=>(
          <div key={lb} style={{borderRadius:12,padding:"12px 10px",display:"flex",flexDirection:"column",alignItems:"center",gap:6,background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.18)"}}>
            <span style={{fontSize:"1.4rem"}}>{ic}</span>
            <span className="mn text-slate-400" style={{fontSize:".6rem",letterSpacing:"0.1em"}}>{lb}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────
function Header({ now, elapsed, isMobile }: { now:Date; elapsed:number; isMobile:boolean }) {
  const ts = now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  const NAV_LINKS = [
    { href: "/", label: "Home", active: true },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/setup", label: "Setup" },
    { href: "/privacy", label: "Privacy" },
  ];

  if (isMobile) return (
    <header className="jk" style={{
      position:"fixed",top:0,left:0,right:0,zIndex:50,
      height:HDR,display:"flex",alignItems:"center",padding:"0 16px",
      background:"rgba(5,9,19,.96)",backdropFilter:"blur(26px)",
      borderBottom:"1px solid rgba(99,102,241,.14)",
    }}>
      <ClockroachLogo h={26}/>
      <div style={{flex:1}}/>
      <div className="mn" style={{
        display:"flex",alignItems:"center",gap:6,marginRight:10,
        padding:"6px 11px",borderRadius:10,
        background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.22)",
      }}>
        <span style={{width:5,height:5,borderRadius:"50%",background:"#10b981",flexShrink:0,animation:"pulse 1.6s ease-in-out infinite",display:"inline-block"}}/>
        <span style={{fontSize:".75rem",fontWeight:700,color:"#34d399",letterSpacing:"0.04em"}}>{hms(elapsed)}</span>
      </div>
      <a href="#" className="jk" style={{
        padding:"7px 14px",borderRadius:8,fontWeight:700,color:"white",
        textDecoration:"none",fontSize:".78rem",whiteSpace:"nowrap",
        background:"linear-gradient(135deg,#6366f1,#4f46e5)",
        boxShadow:"0 0 20px rgba(99,102,241,.35)",
      }}>
        Install ↗
      </a>
    </header>
  );
  
  return (
    <header className="jk" style={{
      position:"fixed",top:0,left:0,right:0,zIndex:50,
      height:HDR,display:"flex",alignItems:"center",padding:"0 24px",gap:20,
      background:"rgba(5,9,19,.92)",backdropFilter:"blur(26px)",
      borderBottom:"1px solid rgba(99,102,241,.14)",
    }}>
      <ClockroachLogo h={30}/>
      
      {/* Top Navbar displays actual page routes */}
      <nav style={{display:"flex",alignItems:"center",gap:4,marginLeft:8}}>
        {NAV_LINKS.map((link)=>(
          <a 
            key={link.label}
            href={link.href} 
            className={`px-3 py-1.5 rounded-lg text-[0.8rem] font-semibold transition-all border ${
              link.active 
                ? 'border-[#6366f1]/30 text-[#818cf8] bg-[#6366f1]/10' 
                : 'border-transparent text-[#94a3b8] hover:text-slate-100 hover:bg-[#94a3b8]/10'
            }`}
            style={{ textDecoration: "none" }}
          >
            {link.label}
          </a>
        ))}
      </nav>
      
      <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:16}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <MiniClock t={now}/>
          <span className="mn text-slate-400 text-[0.7rem] font-medium tracking-wider w-[64px] tabular-nums">{ts}</span>
        </div>
        <a 
          href="https://github.com" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="jk bgi px-4 py-1.5 rounded-lg font-bold text-white text-[0.8rem] transition-all bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-lg hover:shadow-indigo-500/25 shrink-0"
          style={{ textDecoration: "none" }}
        >
          Install Free ↗
        </a>
      </div>
    </header>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer({ isMobile }: { isMobile:boolean }) {
  if (isMobile) return (
    <footer className="jk" style={{
      position:"fixed",bottom:0,left:0,right:0,zIndex:50,
      background:"rgba(5,9,19,.97)",backdropFilter:"blur(20px)",
      borderTop:"1px solid rgba(99,102,241,.11)",padding:"8px 16px",
    }}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div className="mn text-slate-600" style={{fontSize:".62rem"}}>
          © 2025 Clockroach ·{" "}
          <a href="https://theblackit.com" target="_blank" rel="noopener noreferrer" style={{color:"#6366f1",textDecoration:"none"}}>theblackit.com</a>
        </div>
        <div className="mn text-slate-600" style={{display:"flex",gap:14,fontSize:".62rem"}}>
          <a href="/privacy" style={{textDecoration:"none",color:"inherit"}}>Privacy</a>
          <a href="/setup" style={{textDecoration:"none",color:"inherit"}}>Docs</a>
          <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={{textDecoration:"none",color:"inherit"}}>GitHub</a>
        </div>
      </div>
    </footer>
  );
  return (
    <footer className="jk" style={{
      position:"fixed",bottom:0,left:0,right:0,zIndex:50,
      height:FTR,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 28px",
      background:"rgba(5,9,19,.94)",backdropFilter:"blur(20px)",
      borderTop:"1px solid rgba(99,102,241,.11)",
    }}>
      <div className="mn text-slate-600" style={{fontSize:".65rem",display:"flex",alignItems:"center",gap:5}}>
        <span>© 2025 Clockroach</span><span style={{color:"#334155"}}>·</span>
        <span>A product by{" "}
          <a href="https://theblackit.com" target="_blank" rel="noopener noreferrer" style={{color:"#6366f1",textDecoration:"none"}}>theblackit.com</a>
        </span>
      </div>
      <div className="mn text-slate-600" style={{display:"flex",gap:18,fontSize:".65rem"}}>
        <a href="/privacy" style={{textDecoration:"none",color:"inherit"}}>Privacy</a>
        <a href="/setup" style={{textDecoration:"none",color:"inherit"}}>Docs</a>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={{textDecoration:"none",color:"inherit"}}>GitHub</a>
        <a href="#" style={{textDecoration:"none",color:"inherit"}}>Chrome Store</a>
      </div>
    </footer>
  );
}

const STARS = Array.from({length:60},(_,i)=>({
  id:i,x:Math.random()*100,y:Math.random()*100,
  r:Math.random()*1.4+.3,d:Math.random()*4,dur:2.5+Math.random()*2.5,
  c:i%5===0?"#a5b4fc":i%7===0?"#34d399":"#f1f5f9",
}));
function Stars() {
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}>
      {STARS.map(s=>(
        <div key={s.id} style={{position:"absolute",left:`${s.x}%`,top:`${s.y}%`,
          width:s.r,height:s.r,borderRadius:"50%",background:s.c,
          animation:`twink ${s.dur}s ${s.d}s ease-in-out infinite`}}/>
      ))}
    </div>
  );
}

function sectionCenter(idx:number) {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  const W=window.innerWidth, H=window.innerHeight;
  return [
    {x:W-90,  y:H-85   },
    {x:W-70,  y:HDR+80 },
    {x:W-65,  y:H*.50  },
    {x:W*.72, y:H-75   },
    {x:W*.60, y:H-75   },
  ][idx];
}
function clampRoach(x:number,y:number) {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  return {
    x:Math.max(PANEL_W+28, Math.min(window.innerWidth -70, x)),
    y:Math.max(HDR+35,     Math.min(window.innerHeight-FTR-70,y)),
  };
}

export default function ClockroachSite() {
  const { scrollYProgress } = useScroll();
  const clockRot  = useTransform(scrollYProgress, [0,1], [0,-(NS-1)*STEP]);

  // Declare motion values at the very top to prevent Temporal Dead Zone closures ReferenceErrors
  const roachMX  = useMotionValue(-100);
  const roachMY  = useMotionValue(-100);
  const roachRot = useMotionValue(-90);

  // Declare refs at the top
  const roachTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const [active,   setActive]   = useState(0);
  const [elapsed,  setElapsed]  = useState(0);
  const [now,      setNow]      = useState(new Date());
  const [scrolling,setScrolling]= useState(false);
  const [roachMoving, setRoachMoving] = useState(false);
  const [mouseActive, setMouseActive] = useState(false);
  const [hoveringInteractive, setHoveringInteractive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(()=>{
    setIsMobile(window.innerWidth < 768);
    const fn=()=>setIsMobile(window.innerWidth<768);
    window.addEventListener("resize",fn);
    return ()=>window.removeEventListener("resize",fn);
  },[]);

  // Track pointer movements for custom cursor
  useEffect(() => {
    if (isMobile) return;

    const handlePointerMove = (e: PointerEvent) => {
      setMouseActive(true);
      
      const mx = e.clientX;
      const my = e.clientY;
      
      // Calculate delta from previous state to orient rotation
      const cx = roachMX.get();
      const cy = roachMY.get();
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 1.5) {
        const targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
        const currentRot = roachRot.get();
        let diff = targetAngle - currentRot;
        while (diff < -180) diff += 360;
        while (diff > 180) diff -= 360;
        
        // Fast, highly responsive rotation transition
        animate(roachRot, currentRot + diff, { duration: 0.12, ease: "easeOut" });
        setRoachMoving(true);
      }
      
      // Map instantly to prevent cursor lag
      roachMX.set(mx);
      roachMY.set(my);
      
      // Stop leg animation when mouse stops moving
      clearTimeout(roachTimeoutRef.current);
      roachTimeoutRef.current = setTimeout(() => {
        setRoachMoving(false);
      }, 100);
    };

    const handlePointerLeave = () => {
      setMouseActive(false);
      setRoachMoving(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      clearTimeout(roachTimeoutRef.current);
    };
  }, [isMobile, roachMX, roachMY, roachRot]);

  // Update active section state based on scroll position in viewport
  useEffect(() => {
    const handleScroll = () => {
      const vh = window.innerHeight;
      const mid = window.scrollY + vh * 0.42;
      for (let i = SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(`section-${SECTIONS[i].id}`);
        if (el && el.offsetTop <= mid) {
          setActive(i);
          return;
        }
      }
      setActive(0);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Smooth scroll handler to elements on link clicks
  const goTo = useCallback((i:number)=>{
    const id = SECTIONS[i].id;
    const el = document.getElementById(`section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  useEffect(()=>{const t=setInterval(()=>setElapsed(e=>e+1),1000);return()=>clearInterval(t);},[]);
  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);  return()=>clearInterval(t);},[]);

  // Event handler for interactive element hovers
  const handlePointerOver = useCallback((e: React.PointerEvent) => {
    if (isMobile) return;
    const target = e.target as HTMLElement;
    const isInteractive = target.closest("a, button, input, select, [role='button']") !== null;
    setHoveringInteractive(isInteractive);
  }, [isMobile]);

  const sec = SECTIONS[active];
  const mfh = isMobile ? FTR : FTR;

  return (
    <div 
      onPointerOver={handlePointerOver}
      className={`w-full min-h-screen relative bg-[#07091a] font-['Plus_Jakarta_Sans'] ${!isMobile ? "custom-cursor-active" : ""}`}
      style={{ overflowY: "visible" }}
    >
      <Stars/>
      
      {/* Dynamic Background Radial Glow behind the Clock */}
      {!isMobile && (
        <motion.div style={{position:"fixed",zIndex:1,left:0,top:"50%",translateY:"-50%",width:CR*2.8,height:CR*2.8,borderRadius:"50%",pointerEvents:"none"}}
          animate={{background:`radial-gradient(circle,${sec.accent}18 0%,${sec.accent}06 38%,transparent 68%)`}}
          transition={{duration:.9}}
        />
      )}

      {/* Grid background */}
      <div style={{position:"fixed",inset:0,zIndex:1,opacity:.6,
        backgroundImage:"linear-gradient(rgba(99,102,241,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,.04) 1px,transparent 1px)",
        backgroundSize:"52px 52px",pointerEvents:"none"}}/>

      {/* Persistent Left Panel (Fixed Semicircle Clock) */}
      {!isMobile && (
        <div style={{position:"fixed",left:0,top:0,height:"100vh",width:PANEL_W,overflow:"visible",zIndex:10,pointerEvents:"none"}}>
          <div style={{position:"absolute",left:0,top:"50%",width:0,height:0}}>
            <motion.div style={{rotate:clockRot,transformOrigin:"0px 0px",position:"absolute",width:0,height:0}}>
              <div style={{position:"absolute",left:-CR,top:-CR,width:CR*2,height:CR*2}}>
                <ClockFace active={active} elapsed={elapsed} now={now}/>
              </div>
            </motion.div>
            
            {/* Ticking pill above the clock center */}
            <div style={{position:"absolute",left:CR*.22,top:-36,zIndex:12}}>
              <div className="mn" style={{padding:"8px 16px",borderRadius:12,textAlign:"center",background:"rgba(7,11,22,.82)",backdropFilter:"blur(18px)",border:"1px solid rgba(16,185,129,.3)",boxShadow:"0 0 24px rgba(16,185,129,.12)"}}>
                <div style={{fontSize:".58rem",letterSpacing:"0.14em",color:"#475569",marginBottom:3}}>TIME ON SITE</div>
                <div style={{fontSize:"1.05rem",fontWeight:700,color:"#34d399",letterSpacing:"0.08em",textShadow:"0 0 14px rgba(16,185,129,.75)"}}>{hms(elapsed)}</div>
              </div>
            </div>
          </div>
          
          {/* Semicircle indicator pointer */}
          <div style={{position:"absolute",left:CR-2,top:"50%",transform:"translateY(-50%)",zIndex:15}}>
            <svg width="20" height="42" viewBox="0 0 20 42">
              <polygon points="20,0 20,42 2,21" fill={sec.accent} opacity=".9"/>
              <polygon points="20,8 20,34 10,21" fill="rgba(5,9,20,.75)"/>
            </svg>
          </div>
          <motion.div style={{position:"absolute",left:CR-2,top:"50%",transform:"translateY(-50%)",width:2,height:56,marginTop:-28,zIndex:14}}
            animate={{background:`linear-gradient(180deg,transparent,${sec.accent},transparent)`,boxShadow:`0 0 16px ${sec.accent}`}}
            transition={{duration:.7}}
          />
          <div style={{position:"absolute",left:CR+22,top:"50%",transform:"translateY(-50%)",zIndex:16,pointerEvents:"none"}}>
            <AnimatePresence mode="wait">
              <motion.div key={active}
                initial={{opacity:0,x:-6}} animate={{opacity:1,x:0}} exit={{opacity:0,x:6}}
                transition={{duration:.25}}
                style={{writingMode:"vertical-rl",textOrientation:"mixed",transform:"rotate(180deg)",fontFamily:"'JetBrains Mono',monospace",fontWeight:700,fontSize:".7rem",letterSpacing:"0.18em",color:sec.accent,textShadow:`0 0 16px ${sec.accent}`,lineHeight:1,userSelect:"none"}}
              >{sec.label}</motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Floating Roach Entity (GPU Bound Custom Cursor) */}
      {!isMobile && mouseActive && (
        <motion.div
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            zIndex: 99999, // Render on top of everything
            pointerEvents: "none",
            x: roachMX,
            y: roachMY,
            rotate: roachRot,
            transformOrigin: "12px -0.6px", // Lock origin to the very tip of the arrowhead pointer! (-2 / 125 * 37.4 = -0.6px)
            marginLeft: -12,
            marginTop: 0.6, // Reverse offset to map pointer precisely
          }}
          animate={{
            scale: hoveringInteractive ? 1.25 : 1.0,
          }}
          transition={{ duration: 0.15 }}
        >
          <Roach run={roachMoving || hoveringInteractive} sz={24} isCursor={true}/>
        </motion.div>
      )}

      {/* Floating Side Pill navigation for sections */}
      {!isMobile && (
        <div style={{
          position: "fixed",
          right: 28,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          alignItems: "center"
        }}>
          {SECTIONS.map((s, i) => {
            const on = i === active;
            return (
              <button 
                key={s.id} 
                onClick={() => goTo(i)} 
                className="group relative flex items-center justify-end"
                style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                <span 
                  className="mn font-bold text-[0.62rem] tracking-widest text-[#f1f5f9] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    marginRight: 12,
                    padding: "4px 8px",
                    borderRadius: 6,
                    background: "rgba(9, 14, 28, 0.8)",
                    border: "1px solid rgba(99, 102, 241, 0.2)",
                    pointerEvents: "none",
                    textShadow: on ? `0 0 10px ${s.accent}` : "none"
                  }}
                >
                  {s.label}
                </span>
                <div style={{
                  width: on ? 10 : 6, 
                  height: on ? 10 : 6, 
                  borderRadius: "50%", 
                  background: on ? s.accent : "rgba(100,116,139,.35)", 
                  boxShadow: on ? `0 0 10px ${s.accent}` : "none", 
                  transition: "all 0.3s"
                }}/>
              </button>
            )
          })}
        </div>
      )}

      {/* Mobile dot indicator */}
      {isMobile && (
        <div style={{position:"fixed",bottom:12,left:0,right:0,display:"flex",justifyContent:"center",gap:8,zIndex:40}}>
          {SECTIONS.map((s,i)=>(
            <button key={s.id} onClick={()=>goTo(i)} style={{width:i===active?22:7,height:7,borderRadius:999,cursor:"pointer",border:"none",padding:0,background:i===active?s.accent:"rgba(100,116,139,.3)",transition:"all .35s"}}/>
          ))}
        </div>
      )}

      {/* Continuous page content container */}
      <div style={{
        marginLeft: isMobile ? 0 : `${PANEL_W}px`,
        paddingTop: `${HDR}px`,
        paddingBottom: `${FTR}px`,
        width: isMobile ? "100%" : `calc(100% - ${PANEL_W}px)`,
        minHeight: "100vh",
        position: "relative",
        zIndex: 5,
      }}>
        <div style={{ width: "100%" }}>
          {/* Section 0: HOME */}
          <section id="section-hero" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S0 elapsed={elapsed} isMobile={isMobile} />
          </section>
          
          {/* Section 1: WHY US */}
          <section id="section-problem" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S1 isMobile={isMobile} />
          </section>

          {/* Section 2: SOLUTION */}
          <section id="section-solution" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S2 isMobile={isMobile} />
          </section>

          {/* Section 3: SETUP */}
          <section id="section-howitworks" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S3 isMobile={isMobile} />
          </section>

          {/* Section 4: COMPARE */}
          <section id="section-comparison" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S4 isMobile={isMobile} />
          </section>

          {/* Section 5: FAQ */}
          <section id="section-faq" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S5 isMobile={isMobile} />
          </section>

          {/* Section 6: GET IT */}
          <section id="section-getit" style={{ minHeight: "75vh", display: "flex", alignItems: "center", padding: "40px 0" }}>
            <S6 isMobile={isMobile} />
          </section>
        </div>
      </div>

      {/* Scroll Explore Hint */}
      {!isMobile && active===0 && (
        <motion.div
          initial={{opacity:0}} animate={{opacity:1}}
          transition={{delay:1.5}}
          style={{position:"fixed",bottom:FTR+18,left:PANEL_W+10,right:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:6,zIndex:11,pointerEvents:"none"}}
        >
          <span className="mn text-slate-600" style={{fontSize:".65rem",letterSpacing:"0.14em"}}>SCROLL TO EXPLORE</span>
          <motion.div animate={{y:[0,7,0]}} transition={{repeat:Infinity,duration:1.4,ease:"easeInOut"}}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 8l5 5 5-5" stroke="#475569" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </motion.div>
        </motion.div>
      )}

      <Header now={now} elapsed={elapsed} isMobile={isMobile}/>
      <Footer isMobile={isMobile}/>
    </div>
  );
}
