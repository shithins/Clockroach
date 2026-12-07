import React, { useState, useEffect, useCallback } from "react";
import {
  motion,
  useTransform,
  AnimatePresence,
  useScroll,
} from "motion/react";
import { faqs } from "../data/faqs";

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
  { id:"hero",        label:"HOME",      angle:90,                     accent:"#17B26A", dim:"rgba(23,178,106,0.14)" },
  { id:"problem",     label:"WHY US",    angle:90 + STEP,              accent:"#C08552", dim:"rgba(192,133,82,0.14)" },
  { id:"solution",    label:"SOLUTION",  angle:90 + 2 * STEP,          accent:"#17B26A", dim:"rgba(23,178,106,0.14)" },
  { id:"howitworks",  label:"SETUP",     angle:90 + 3 * STEP,          accent:"#D9A066", dim:"rgba(217,160,102,0.14)" },
  { id:"comparison",  label:"COMPARE",   angle:90 + 4 * STEP,          accent:"#C08552", dim:"rgba(192,133,82,0.14)" },
  { id:"faq",         label:"FAQ",       angle:90 + 5 * STEP,          accent:"#17B26A", dim:"rgba(23,178,106,0.14)" },
  { id:"getit",       label:"GET IT",    angle:(90 + 6 * STEP) % 360,  accent:"#17B26A", dim:"rgba(23,178,106,0.14)" },
];

const hms = (s: number) =>
  [Math.floor(s/3600), Math.floor((s%3600)/60), s%60]
    .map(n => String(n).padStart(2,"0")).join(":");

// ─── Cockroach SVG ────────────────────────────────────────────────────────────
function Roach({ sz=52, run=false, rot=-90 }: { sz?:number; run?:boolean; rot?:number }) {
  const h = sz * 1.56;
  return (
    <div style={{
      width:sz, height:h, flexShrink:0,
      transform:`rotate(${rot}deg)`,
      animation: run ? "bob .22s ease-in-out infinite" : "none",
      filter:"drop-shadow(0 0 10px rgba(23,178,106,.75)) drop-shadow(0 2px 6px rgba(0,0,0,.9))",
    }}>
      <svg width={sz} height={h} viewBox="0 0 80 125" style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id="rb" cx="42%" cy="28%"><stop offset="0%" stopColor="#C08552" stopOpacity=".9"/><stop offset="100%" stopColor="#0B1512" stopOpacity="0"/></radialGradient>
          <radialGradient id="rw" cx="42%" cy="22%"><stop offset="0%" stopColor="#8B5A3C" stopOpacity=".8"/><stop offset="100%" stopColor="#0B1512" stopOpacity="0"/></radialGradient>
          <radialGradient id="rp" cx="36%" cy="26%"><stop offset="0%" stopColor="#D9A066" stopOpacity="1"/><stop offset="100%" stopColor="#2A1B12" stopOpacity="0"/></radialGradient>
        </defs>
        <path d="M32,112 Q25,120 20,125" stroke="#0B1512" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        <path d="M48,112 Q55,120 60,125" stroke="#0B1512" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        <ellipse cx="40" cy="89" rx="22" ry="25" fill="#2A1B12"/>
        <ellipse cx="40" cy="89" rx="22" ry="25" fill="url(#rb)"/>
        {[75,87,99].map(cy=><ellipse key={cy} cx="40" cy={cy} rx={22-(cy-75)/8} ry="2.4" fill="#0B1512" opacity=".42"/>)}
        <path d="M18,62 Q16,90 21,111 Q40,118 59,111 Q64,90 62,62 Q51,57 40,57 Q29,57 18,62Z" fill="#3A2418"/>
        <path d="M18,62 Q16,90 21,111 Q40,118 59,111 Q64,90 62,62 Q51,57 40,57 Q29,57 18,62Z" fill="url(#rw)" opacity=".55"/>
        <line x1="40" y1="59" x2="40" y2="111" stroke="#1F140E" strokeWidth="1.2" opacity=".7"/>
        <ellipse cx="40" cy="42" rx="23" ry="20" fill="#4A2C1C"/>
        <ellipse cx="40" cy="42" rx="23" ry="20" fill="url(#rp)" opacity=".65"/>
        <ellipse cx="40" cy="21" rx="14" ry="13" fill="#1F140E"/>
        <ellipse cx="33" cy="18" rx="4.5" ry="5.5" fill="#6E3A24"/>
        <ellipse cx="47" cy="18" rx="4.5" ry="5.5" fill="#6E3A24"/>
        <ellipse cx="32" cy="16.2" rx="3" ry="3.4" fill="#B4532A"/>
        <ellipse cx="46" cy="16.2" rx="3" ry="3.4" fill="#B4532A"/>
        <ellipse cx="31" cy="15" rx="1.1" ry="1.4" fill="rgba(244,240,232,.52)"/>
        <ellipse cx="45" cy="15" rx="1.1" ry="1.4" fill="rgba(244,240,232,.52)"/>
        <path d="M36,30.5 Q40,35 44,30.5" stroke="#0B1512" strokeWidth="2" fill="none" strokeLinecap="round"/>
        <path d="M36,12 Q24,1 11,-11 Q5,-18 1,-25" stroke="#0B1512" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <path d="M44,12 Q56,1 69,-11 Q75,-18 79,-25" stroke="#0B1512" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <circle cx="1" cy="-25" r="2.2" fill="#1F140E"/>
        <circle cx="79" cy="-25" r="2.2" fill="#1F140E"/>
        <g style={{transformOrigin:"22px 57px",animation:run?"legL .18s ease-in-out infinite alternate":"none"}}>
          <path d="M23,41 L11,32 L3,23" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M19,56 L5,53 L-3,62" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M21,71 L6,77 L-2,90" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        </g>
        <g style={{transformOrigin:"58px 57px",animation:run?"legR .18s ease-in-out infinite alternate":"none"}}>
          <path d="M57,41 L69,32 L77,23" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M61,56 L75,53 L83,62" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
          <path d="M59,71 L74,77 L82,90" stroke="#1F140E" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        </g>
      </svg>
    </div>
  );
}

// ─── Clockroach lockup ────────────────────────────────────────────────────────
export function ClockroachLogo({ h = 32, iconOnly = false }: { h?: number; iconOnly?: boolean }) {
  if (iconOnly) {
    return <img src="/favicon.svg" width={h} height={h} alt="Clockroach — free time tracker for companies" style={{display:"block"}} />;
  }
  return (
    <img
      src="/clockroach-lockup.svg"
      height={h}
      alt="Clockroach — free time tracker for companies"
      style={{ display: "block", height: h, width: "auto" }}
    />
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
      <circle cx={C} cy={C} r={R-1} fill="rgba(19,28,23,.9)" stroke="rgba(23,178,106,.5)" strokeWidth="1.5"/>
      {[0,60,120,180,240,300].map(a=>(
        <line key={a} x1={C+(R-4)*sx(a)} y1={C+(R-4)*cy2(a)} x2={C+(R-2)*sx(a)} y2={C+(R-2)*cy2(a)} stroke="rgba(23,178,106,.4)" strokeWidth="1.2"/>
      ))}
      <line x1={C} y1={C} x2={C+(R-7)*sx(h)}  y2={C+(R-7)*cy2(h)}  stroke="#EFE3D0" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1={C} y1={C} x2={C+(R-5)*sx(m)}  y2={C+(R-5)*cy2(m)}  stroke="#D9A066" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1={C} y1={C} x2={C+(R-3)*sx(s)}  y2={C+(R-3)*cy2(s)}  stroke="#17B26A" strokeWidth="1"   strokeLinecap="round"/>
      <circle cx={C} cy={C} r="2.5" fill="#17B26A"/>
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
      background:"rgba(11,21,18,.97)", border:"1px solid rgba(23,178,106,.35)",
      boxShadow:"0 0 50px rgba(23,178,106,.22), 0 24px 60px rgba(0,0,0,.85)"
    }}>
      <div style={{display:"flex",alignItems:"center",gap:6,padding:"10px 14px",background:"rgba(19,28,23,.9)",borderBottom:"1px solid rgba(23,178,106,.13)", borderTopLeftRadius: 17, borderTopRightRadius: 17}}>
        {["#B4532A","#D9A066","#17B26A"].map(c=><div key={c} style={{width:11,height:11,borderRadius:"50%",background:c,opacity:.75}}/>)}
        <span className="mn text-slate-500" style={{fontSize:".62rem",marginLeft:8}}>clockroach · extension</span>
        <div style={{marginLeft:"auto"}}><Roach sz={15} run={mockRunning}/></div>
      </div>
      <div style={{padding:"14px 14px 10px",background:"rgba(19,28,23,.8)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
          <span className="mn font-bold text-indigo-300" style={{fontSize:".72rem",letterSpacing:"0.12em"}}>CLOCKROACH</span>
          <span className={`mn ${mockRunning ? 'text-emerald-400' : 'text-slate-500'}`} style={{
            fontSize:".62rem",padding:"2px 8px",borderRadius:999,
            background:mockRunning ? "rgba(23,178,106,.1)" : "rgba(154,168,160,.1)",
            border:mockRunning ? "1px solid rgba(23,178,106,.28)" : "1px solid rgba(154,168,160,.2)"
          }}>
            {mockRunning ? "● TRACKING" : "○ PAUSED"}
          </span>
        </div>
        <div style={{textAlign:"center",padding:"8px 0"}}>
          <div className="mn font-black text-[#4FD08A]" style={{
            fontSize:"2.2rem",letterSpacing:"0.08em",
            textShadow: mockRunning ? "0 0 20px rgba(23,178,106,.65)" : "none"
          }}>{hms(mockElapsed)}</div>
          <div className="mn text-slate-500" style={{fontSize:".62rem",marginTop:2}}>TIME ON TASK</div>
        </div>
      </div>
      <div style={{padding:"10px 14px",display:"flex",flexDirection:"column",gap:8,position:"relative"}}>
        <div 
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderRadius:10,padding:"9px 12px",
            background:"rgba(23,178,106,.09)",border:"1px solid rgba(23,178,106,.2)",cursor:"pointer"}}
        >
          <div>
            <div className="mn text-slate-500" style={{fontSize:".58rem"}}>PROJECT</div>
            <div className="jk font-bold text-white" style={{fontSize:".84rem"}}>{selectedProject}</div>
          </div>
          <svg width="13" height="13" fill="none" style={{
            transform: dropdownOpen ? "rotate(180deg)" : "none",
            transition: "transform 0.2s"
          }}><path d="M2.5 5l4 4 4-4" stroke="#17B26A" strokeWidth="1.5" strokeLinecap="round"/></svg>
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
            border: "1px solid rgba(23,178,106,0.3)"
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
          className="mn font-black text-[#0B1512]" 
          style={{
            width:"100%",padding:"11px 0",borderRadius:10,fontSize:".75rem",letterSpacing:"0.1em",
            background: mockRunning ? "linear-gradient(135deg,#A34A24,#8E3B16)" : "linear-gradient(135deg,#17B26A,#0E8C52)",
            boxShadow: mockRunning ? "0 0 20px rgba(180,83,42,.35)" : "0 0 20px rgba(23,178,106,.35)",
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
          <stop offset="0%" stopColor="#1B2A22" stopOpacity=".98"/>
          <stop offset="70%" stopColor="#101A15" stopOpacity=".99"/>
          <stop offset="100%" stopColor="#0B1512" stopOpacity="1"/>
        </radialGradient>
        <radialGradient id="cr" cx="50%" cy="50%" r="50%">
          <stop offset="84%" stopColor="#17B26A" stopOpacity="0"/>
          <stop offset="93%" stopColor="#17B26A" stopOpacity=".2"/>
          <stop offset="97%" stopColor="#17B26A" stopOpacity=".6"/>
          <stop offset="100%" stopColor="#17B26A" stopOpacity=".9"/>
        </radialGradient>
        <filter id="lg" x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="hg" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <circle cx={0} cy={0} r={R+55} fill="none" stroke="rgba(23,178,106,.035)" strokeWidth="100"/>
      <circle cx={0} cy={0} r={R} fill="url(#cf)"/>
      <circle cx={0} cy={0} r={R} fill="url(#cr)" style={{animation:"gring 3.2s ease-in-out infinite"}}/>
      <circle cx={0} cy={0} r={R*.99}  fill="none" stroke="rgba(23,178,106,.48)" strokeWidth="1.2"/>
      <circle cx={0} cy={0} r={R*.972} fill="none" stroke="rgba(23,178,106,.14)" strokeWidth=".6"/>
      <circle cx={0} cy={0} r={R*.84}  fill="none" stroke="rgba(23,178,106,.1)"  strokeWidth=".8"/>
      <circle cx={0} cy={0} r={R*.62}  fill="none" stroke="rgba(23,178,106,.08)" strokeWidth=".8"/>
      {Array.from({length:36},(_,i)=>{const a=i*10,r=R*.74;return <circle key={i} cx={sx(a)*r} cy={cy2(a)*r} r={i%3===0?1.6:.8} fill={i%3===0?"rgba(23,178,106,.35)":"rgba(23,178,106,.14)"}/>;  })}
      {Array.from({length:60},(_,i)=>{const a=i*6,mj=i%5===0;return <line key={i} x1={sx(a)*R*(mj?.878:.916)} y1={cy2(a)*R*(mj?.878:.916)} x2={sx(a)*R*.958} y2={cy2(a)*R*.958} stroke={mj?"rgba(23,178,106,.52)":"rgba(23,178,106,.18)"} strokeWidth={mj?"2":"1"}/>;  })}
      {SECTIONS.map((sec,i)=>{
        const a=sec.angle,x=sx(a)*LR,y=cy2(a)*LR,on=i===active;
        return (
          <g key={sec.id} transform={`translate(${x},${y})`}>
            {on && <circle cx={0} cy={0} r={22} fill={sec.dim}/>}
            <circle cx={0} cy={0} r={on?7:4} fill={on?sec.accent:"rgba(23,178,106,.3)"} filter={on?"url(#lg)":undefined} style={on?{animation:"blink 2s ease-in-out infinite"}:{}}/>
            {on && <circle cx={0} cy={0} r={14} fill={sec.accent} opacity=".12"/>}
          </g>
        );
      })}
      <line x1={0} y1={0} x2={sx(ch)*LR*.42} y2={cy2(ch)*LR*.42} stroke="#EFE3D0" strokeWidth="4.5" strokeLinecap="round" opacity=".65"/>
      <line x1={0} y1={0} x2={sx(cm)*LR*.56} y2={cy2(cm)*LR*.56} stroke="#D9A066" strokeWidth="2.5" strokeLinecap="round" opacity=".6"/>
      <line x1={0} y1={0} x2={sx(esec)*LR*.60} y2={cy2(esec)*LR*.60} stroke="#17B26A" strokeWidth="1.5" strokeLinecap="round" filter="url(#hg)" opacity=".85"/>
      <line x1={0} y1={0} x2={sx(emin)*LR*.42} y2={cy2(emin)*LR*.42} stroke="#4FD08A" strokeWidth="1" strokeLinecap="round" opacity=".5"/>
      <circle cx={0} cy={0} r={17} fill="#1A2620" stroke="rgba(23,178,106,.5)" strokeWidth="1.5"/>
      <circle cx={0} cy={0} r={9}  fill="rgba(23,178,106,.75)"/>
      <circle cx={0} cy={0} r={4}  fill="#EFE3D0"/>
    </svg>
  );
}

// ─── Section content ──────────────────────────────────────────────────────────
function S0({ elapsed, isMobile }: { elapsed:number; isMobile:boolean }) {
  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",display:"flex",flexDirection:"column",gap:0,overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"4px 10px",borderRadius:999,marginBottom:18,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)",alignSelf:"flex-start"}}>
        <span style={{width:5,height:5,borderRadius:"50%",background:"#17B26A",animation:"blink 1.6s ease-in-out infinite",display:"inline-block"}}/>
        <span className="text-indigo-300" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>CHROME EXTENSION · SELF-HOSTED · OPEN SOURCE</span>
      </div>
      <h1 className="font-black text-white" style={{fontSize:"2rem",lineHeight:1.1,marginBottom:12}}>
        A free time tracker for companies<br/>
        <span className="gi" style={{color:"#5FD39A"}}>that own their data</span>
      </h1>
      <p style={{color:"#9AA8A0",lineHeight:1.6,marginBottom:20,fontSize:".88rem"}}>
        Clockroach is a Chrome time tracker for teams. It records project and billable hours in the browser, then writes every entry to a <em className="text-white not-italic font-semibold">Supabase database or Google Sheet</em> your company controls — with no Clockroach server in between and no monthly per-seat fees.
      </p>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:12}}>
        <a href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja" target="_blank" rel="noopener noreferrer" className="jk bgi" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,padding:"13px 0",borderRadius:11,fontWeight:700,color:"#0B1512",textDecoration:"none",background:"linear-gradient(135deg,#17B26A,#0E8C52)",fontSize:".88rem",boxShadow:"0 0 20px rgba(23,178,106,.3)"}}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="#0B1512" strokeWidth="1.5"/><path d="M8 4.5v7M4.5 8h7" stroke="#0B1512" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Get Clockroach — free
        </a>
        <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,padding:"12px 0",fontWeight:600,color:"#9AA8A0",textDecoration:"none",fontSize:".88rem"}}>
          How self-hosted time tracking works →
        </a>
      </div>
      <div className="mn" style={{textAlign:"center",color:"#7E8C83",fontSize:".7rem",marginBottom:20,letterSpacing:"0.03em"}}>
        Free for unlimited employees · $10 Team · open source
      </div>
      <div style={{display:"flex",gap:0,borderRadius:14,overflow:"hidden",border:"1px solid rgba(23,178,106,.15)"}}>
        {[["100%","Data Ownership","#17B26A"],["<10 min","Team Setup Time","#17B26A"],["0","Clockroach servers","#D9A066"]].map(([v,l,c])=>(
          <div key={l} style={{flex:1,padding:"12px 0",textAlign:"center",background:"rgba(19,28,23,.6)",borderRight:"1px solid rgba(23,178,106,.1)"}}>
            <div className="mn font-black" style={{fontSize:"1.05rem",color:c as string,marginBottom:2}}>{v}</div>
            <div style={{color:"#7E8C83",fontSize:".62rem"}}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="max-w-[960px] w-full mx-auto px-6 md:px-12 flex items-center justify-center gap-16 h-full">
      <div style={{flex:1,minWidth:0}}>
        <div className="mn" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"5px 12px",borderRadius:999,marginBottom:24,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)"}}>
          <span style={{width:6,height:6,borderRadius:"50%",background:"#17B26A",animation:"blink 1.6s ease-in-out infinite",display:"inline-block"}}/>
          <span className="text-indigo-300" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>CHROME EXTENSION · SELF-HOSTED · OPEN SOURCE</span>
        </div>
        <h1 className="font-black text-white" style={{fontSize:"clamp(2rem,2.8vw,3.2rem)",lineHeight:1.06,marginBottom:16}}>
          A free time tracker for companies<br/> <span className="gi" style={{color:"#5FD39A"}}>that own their data</span>
        </h1>
        <p style={{color:"#9AA8A0",lineHeight:1.68,marginBottom:24,maxWidth:500,fontSize:".95rem"}}>
          Clockroach is a Chrome time tracker for teams. It records project and billable hours in the browser, then writes every entry to a <em className="text-white not-italic font-semibold">Supabase database or Google Sheet</em> your company controls — with no Clockroach server in between and no monthly per-seat fees.
        </p>
        <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:14}}>
          <a href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja" target="_blank" rel="noopener noreferrer" className="jk bgi" style={{display:"flex",alignItems:"center",gap:9,padding:"12px 24px",borderRadius:12,fontWeight:700,color:"#0B1512",textDecoration:"none",background:"linear-gradient(135deg,#17B26A,#0E8C52)",fontSize:".9rem",boxShadow:"0 0 24px rgba(23,178,106,.3)"}}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="#0B1512" strokeWidth="1.5"/><path d="M8 4.5v7M4.5 8h7" stroke="#0B1512" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Get Clockroach — free
          </a>
          <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",gap:7,padding:"12px 22px",fontWeight:600,color:"#D6D0C4",textDecoration:"none",fontSize:".9rem"}}>
            How self-hosted time tracking works →
          </a>
        </div>
        <div className="mn" style={{color:"#7E8C83",fontSize:".74rem",letterSpacing:"0.03em",marginBottom:24}}>
          Free for unlimited employees · $10 Team · open source
        </div>
        <div style={{display:"flex",gap:28,paddingTop:18,borderTop:"1px solid rgba(23,178,106,.12)"}}>
          {[["100%","Data Ownership"],["<10 min","Team Setup Time"],["0","Clockroach servers"]].map(([v,l])=>(
            <div key={l}><div className="mn font-bold text-indigo-300" style={{fontSize:"1.05rem"}}>{v}</div><div style={{color:"#7E8C83",marginTop:2,fontSize:".72rem"}}>{l}</div></div>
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
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(180,83,42,.1)",border:"1px solid rgba(180,83,42,.28)"}}>
        <span className="text-rose-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>WHY TEAMS SWITCH</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Why teams outgrow<br/> <span style={{color:"#C08552"}}>per-seat time trackers</span>
      </h2>
      <p style={{color:"#D6D0C4",lineHeight:1.65,marginBottom:20,fontSize:".88rem"}}>
        Most SaaS time trackers keep every entry on the vendor's servers and charge per seat. For agencies, consultancies, and remote teams handling client or employee data, that means recurring cost and a data-processing conversation with every new client. Clockroach removes the middleman: time entries go straight to infrastructure your company already controls.
      </p>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {[
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#D9A066"}}><path d="M12 3 2 21h20L12 3z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>,t:"Vendor-hosted time data",d:"Employee logs and client billables sitting in a vendor's cloud add compliance work and limit what you can control."},
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#C08552"}}><circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 .8-3 2s1.3 2 3 2 3 .8 3 2-1.3 2-3 2a3 3 0 0 1-3-1.5"/></svg>,t:"Recurring per-seat costs",d:"Paying per employee every month for time tracking adds up as the team grows."},
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#17B26A"}}><path d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3z"/><path d="m8.5 11.5 2.5 2.5 4.5-4.5"/></svg>,t:"No middleman",d:"Clockroach writes from the browser to your own Supabase or Google Sheet, so there is no Clockroach server holding the data."}
        ].map(f=>(
          <div key={f.t} className="glass2" style={{padding:"12px 14px",display:"flex",alignItems:"flex-start",gap:12}}>
            <span style={{display:"flex",flexShrink:0,marginTop:1}}>{f.i}</span>
            <div><div className="font-bold text-white" style={{fontSize:".82rem",marginBottom:3}}>{f.t}</div>
            <div style={{color:"#9AA8A0",lineHeight:1.5,fontSize:".75rem"}}>{f.d}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:20,background:"rgba(180,83,42,.1)",border:"1px solid rgba(180,83,42,.28)",alignSelf:"flex-start"}}>
        <span className="text-rose-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>WHY TEAMS SWITCH</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.7rem)",lineHeight:1.12,marginBottom:16}}>
        Why teams outgrow<br/> <span style={{color:"#C08552"}}>per-seat time trackers</span>
      </h2>
      <p style={{color:"#D6D0C4",lineHeight:1.68,marginBottom:24,maxWidth:680,fontSize:".95rem"}}>
        Most SaaS time trackers keep every entry on the vendor's servers and charge per seat. For agencies, consultancies, and remote teams handling client or employee data, that means recurring cost and a data-processing conversation with every new client. Clockroach removes the middleman: time entries go straight to infrastructure your company already controls.
      </p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,maxWidth:800}}>
        {[
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#D9A066"}}><path d="M12 3 2 21h20L12 3z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>,t:"Vendor-hosted time data",d:"Employee logs and client billables sitting in a vendor's cloud add compliance work and limit what you can control."},
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#C08552"}}><circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 .8-3 2s1.3 2 3 2 3 .8 3 2-1.3 2-3 2a3 3 0 0 1-3-1.5"/></svg>,t:"Recurring per-seat costs",d:"Paying per employee every month for time tracking adds up as the team grows."},
          {i:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color:"#17B26A"}}><path d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3z"/><path d="m8.5 11.5 2.5 2.5 4.5-4.5"/></svg>,t:"No middleman",d:"Clockroach writes from the browser to your own Supabase or Google Sheet, so there is no Clockroach server holding the data."}
        ].map(f=>(
          <div key={f.t} className="glass2" style={{padding:"16px 14px",border:"1px solid rgba(180,83,42,.18)"}}>
            <div style={{display:"flex",marginBottom:8}}>{f.i}</div>
            <div className="font-bold text-white" style={{fontSize:".84rem",marginBottom:5}}>{f.t}</div>
            <div style={{color:"#9AA8A0",lineHeight:1.55,fontSize:".76rem"}}>{f.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function S2({ isMobile }: { isMobile:boolean }) {
  const iconProps = {
    width: 20, height: 20, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const, "aria-hidden": true
  };
  const features = [
    {
      i: <svg {...iconProps} style={{color:"#17B26A"}}><ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path d="M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>,
      h3: "Self-hosted time tracker",
      p: "Time entries go straight to your Supabase project or Google Sheet. There is no Clockroach server in the middle."
    },
    {
      i: <svg {...iconProps} style={{color:"#D9A066"}}><path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13 5l-2 14"/></svg>,
      h3: "Open-source time tracker",
      p: "Read the code, self-host the stack, or fork it. Nothing about how Clockroach handles time data is hidden."
    },
    {
      i: <svg {...iconProps} style={{color:"#C08552"}}><rect x="7" y="5" width="3" height="14" rx="1"/><rect x="14" y="5" width="3" height="14" rx="1"/></svg>,
      h3: "Pause instead of guessing",
      p: "Pause a timer for a break or interruption and resume later without inflating the task or losing the entry."
    },
    {
      i: <svg {...iconProps} style={{color:"#17B26A"}}><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>,
      h3: "An always-on timer",
      p: "Keep the current project and task visible in the Chrome side panel or floating bar. The desktop widget is part of the Team licence."
    },
    {
      i: <svg {...iconProps} style={{color:"#D9A066"}}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>,
      h3: "Smart reminders (Team)",
      p: "Part of the $10 Team licence: Clockroach nudges the team when a timer is missing, running too long, or the day is ending."
    },
    {
      i: <svg {...iconProps} style={{color:"#17B26A"}}><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>,
      h3: "Reports and weekly approvals (Team)",
      p: "Part of the $10 Team licence: managers filter by person, project, department and date, then approve a week before payroll or billing."
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)"}}>
        <span className="text-emerald-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>BUILT FOR DATA OWNERSHIP</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        A self-hosted time tracker,<br/> <span className="ge" style={{color:"#4FD08A"}}>not a data broker</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginTop:16}}>
        {features.map(f => (
          <div key={f.h3} className="glass2" style={{padding:"14px 16px",border:"1px solid rgba(23,178,106,.18)"}}>
            <div style={{height:22,display:"flex",alignItems:"center",marginBottom:8}}>{f.i}</div>
            <h3 className="font-bold text-white" style={{fontSize:".88rem",marginBottom:4}}>{f.h3}</h3>
            <p style={{color:"#9AA8A0",lineHeight:1.55,fontSize:".78rem"}}>{f.p}</p>
          </div>
        ))}
      </div>
      <p style={{color:"#7E8C83",fontSize:".74rem",marginTop:14,lineHeight:1.5}}>
        Read the <a href="/setup" style={{color:"#4FD08A"}}>self-hosted time tracker setup guide</a> or see <a href="/pricing" style={{color:"#4FD08A"}}>pricing for companies</a>.
      </p>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)",alignSelf:"flex-start"}}>
        <span className="text-emerald-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>BUILT FOR DATA OWNERSHIP</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.8rem)",lineHeight:1.12,marginBottom:16}}>
        A self-hosted time tracker,<br/> <span className="ge" style={{color:"#4FD08A"}}>not a data broker</span>
      </h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14,maxWidth:820}}>
        {features.map(f => (
          <div key={f.h3} className="glass2" style={{padding:"18px 20px",borderRadius:14,border:"1px solid rgba(23,178,106,.18)"}}>
            <div style={{height:22,display:"flex",alignItems:"center",marginBottom:8}}>{f.i}</div>
            <h3 className="font-bold text-white" style={{fontSize:".95rem",marginBottom:6}}>{f.h3}</h3>
            <p style={{color:"#9AA8A0",lineHeight:1.58,fontSize:".82rem"}}>{f.p}</p>
          </div>
        ))}
      </div>
      <p style={{color:"#7E8C83",fontSize:".8rem",marginTop:16,lineHeight:1.5}}>
        Read the <a href="/setup" style={{color:"#4FD08A"}}>self-hosted time tracker setup guide</a> or see <a href="/pricing" style={{color:"#4FD08A"}}>pricing for companies</a>.
      </p>
    </div>
  );
}

function S3({ isMobile }: { isMobile:boolean }) {
  const steps = [
    {
      n: "01",
      t: "Install the Chrome extension and create your workspace.",
      time: "~1 min",
      c: "#D9A066"
    },
    {
      n: "02",
      t: "Connect your Supabase project or Google Sheet once for the team.",
      time: "~2 min",
      c: "#17B26A"
    },
    {
      n: "03",
      t: "Invite the team, start a timer, and watch entries land in your database.",
      time: "Instant",
      c: "#17B26A"
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(217,160,102,.1)",border:"1px solid rgba(217,160,102,.28)"}}>
        <span className="text-violet-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>SETUP IN MINUTES</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Set up your work time tracker<br/> <span className="gv" style={{color:"#E7C08A"}}>in three steps</span>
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
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:11,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)"}}>
        <span className="text-emerald-400">✓</span>
        <span style={{color:"#9AA8A0",fontSize:".8rem"}}>Works with <strong className="text-white">Supabase</strong> or <strong className="text-white">Google Sheets</strong>. Check our <a href="/setup" className="text-emerald-400 font-semibold underline">self-hosted time tracker setup guide</a>.</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(217,160,102,.1)",border:"1px solid rgba(217,160,102,.28)",alignSelf:"flex-start"}}>
        <span className="text-violet-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>SETUP IN MINUTES</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.8rem)",lineHeight:1.12,marginBottom:20}}>
        Set up your work time tracker<br/> <span className="gv" style={{color:"#E7C08A"}}>in three steps</span>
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
      <div style={{display:"flex",alignItems:"center",gap:10,marginTop:16,padding:"12px 18px",borderRadius:11,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)",maxWidth:800}}>
        <span className="text-emerald-400" style={{fontSize:"1.1rem"}}>✓</span>
        <span style={{color:"#9AA8A0",fontSize:".84rem"}}>Works with <strong className="text-white">Supabase</strong>, <strong className="text-white">Google Sheets</strong>, or your own REST endpoint — read the <a href="/setup" className="text-emerald-400 font-semibold hover:underline">self-hosted time tracker setup guide</a>.</span>
      </div>
    </div>
  );
}

function S4({ isMobile }: { isMobile:boolean }) {
  const rows = [
    {
      attr: "Price",
      clockroach: "Free unlimited employees; $10 Team (all workspaces)",
      competitors: "Monthly per-seat subscription"
    },
    {
      attr: "Data storage",
      clockroach: "Your Supabase or Google Sheets",
      competitors: "Vendor's cloud"
    },
    {
      attr: "Source code",
      clockroach: "Open",
      competitors: "Closed"
    },
    {
      attr: "Data processing",
      clockroach: "Your policies and DPA with your database provider",
      competitors: "Depends on the vendor's DPA"
    },
    {
      attr: "Billing",
      clockroach: "One-time, no subscription",
      competitors: "Recurring per seat"
    }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(192,133,82,.1)",border:"1px solid rgba(192,133,82,.28)"}}>
        <span className="text-blue-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>HOW IT COMPARES</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.75rem",lineHeight:1.12,marginBottom:14}}>
        How Clockroach compares with typical time trackers
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {rows.map(r => (
          <div key={r.attr} className="glass2" style={{padding:"14px",borderRadius:12,border:"1px solid rgba(192,133,82,.2)"}}>
            <div className="mn text-slate-400 font-bold" style={{fontSize:".7rem",marginBottom:8,textTransform:"uppercase"}}>{r.attr}</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              <div style={{padding:"8px 10px",borderRadius:8,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.3)"}}>
                <div className="mn text-emerald-400 font-bold" style={{fontSize:".62rem"}}>CLOCKROACH</div>
                <div className="font-bold text-white" style={{fontSize:".82rem"}}>{r.clockroach}</div>
              </div>
              <div style={{padding:"8px 10px",borderRadius:8,background:"rgba(244,240,232,.03)",border:"1px solid rgba(244,240,232,.07)"}}>
                <div className="mn text-slate-400" style={{fontSize:".62rem"}}>TYPICAL PER-SEAT TOOLS</div>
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
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(192,133,82,.1)",border:"1px solid rgba(192,133,82,.28)",alignSelf:"flex-start"}}>
        <span className="text-blue-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>HOW IT COMPARES</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.6rem,2.3vw,2.5rem)",lineHeight:1.15,marginBottom:20}}>
        How Clockroach compares with typical time trackers
      </h2>
      <div className="glass2" style={{borderRadius:16,overflow:"hidden",border:"1px solid rgba(192,133,82,.2)",maxWidth:820}}>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left"}}>
          <thead>
            <tr style={{background:"rgba(11,21,18,.75)",borderBottom:"1px solid rgba(192,133,82,.15)"}}>
              <th style={{padding:"14px 18px",fontSize:".72rem",letterSpacing:"0.08em",color:"#9AA8A0"}} className="mn">CRITERIA</th>
              <th style={{padding:"14px 18px",fontSize:".75rem",letterSpacing:"0.08em",color:"#4FD08A",background:"rgba(23,178,106,.08)"}} className="mn">CLOCKROACH</th>
              <th style={{padding:"14px 18px",fontSize:".72rem",letterSpacing:"0.08em",color:"#9AA8A0"}} className="mn">TYPICAL PER-SEAT TOOLS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.attr} style={{borderBottom:idx===rows.length-1?"none":"1px solid rgba(244,240,232,.06)"}}>
                <td style={{padding:"16px 18px",fontWeight:600,color:"#EFE3D0",fontSize:".88rem"}}>{r.attr}</td>
                <td style={{padding:"16px 18px",fontWeight:700,color:"#4FD08A",background:"rgba(23,178,106,.05)",fontSize:".88rem"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span>{r.clockroach}</span>
                  </div>
                </td>
                <td style={{padding:"16px 18px",color:"#9AA8A0",fontSize:".88rem"}}>{r.competitors}</td>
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


  const toggle = (i: number) => {
    setOpenIndex(openIndex === i ? null : i);
  };

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%"}}>
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"4px 10px",borderRadius:999,marginBottom:16,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)"}}>
        <span className="text-cyan-400" style={{fontSize:".65rem",letterSpacing:"0.1em"}}>FAQ</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Frequently asked questions <span style={{color:"#5FD39A"}}>about free time tracking for companies</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
        {faqs.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div 
              key={faq.q}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => toggle(i)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } }}
              className="glass2"
              style={{
                borderRadius: 14,
                padding: "14px 16px",
                border: isOpen ? "1px solid rgba(23,178,106,.45)" : "1px solid rgba(23,178,106,.15)",
                background: isOpen ? "rgba(23,178,106,.06)" : "rgba(19,28,23,.6)",
                cursor: "pointer",
                transition: "all 0.25s ease"
              }}
            >
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
                <span className="font-bold text-white" style={{fontSize:".84rem",lineHeight:1.35}}>{faq.q}</span>
                <span className="text-cyan-400 font-bold" style={{fontSize:".8rem",transform:isOpen?"rotate(180deg)":"rotate(0deg)",transition:"transform 0.2s"}}>▼</span>
              </div>
              <div style={{display:isOpen?"block":"none",color:"#9AA8A0",lineHeight:1.55,fontSize:".78rem",marginTop:10,paddingTop:8,borderTop:"1px solid rgba(23,178,106,.15)"}}>
                {faq.a}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:11,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)"}}>
        <span className="text-cyan-400">💡</span>
        <span style={{color:"#9AA8A0",fontSize:".78rem"}}>Have technical questions? Check our <a href="/setup" className="text-cyan-400 font-semibold underline">self-hosted time tracker setup guide</a>.</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center h-full">
      <div className="mn" style={{display:"inline-flex",alignItems:"center",padding:"5px 12px",borderRadius:999,marginBottom:18,background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.28)",alignSelf:"flex-start"}}>
        <span className="text-cyan-400" style={{fontSize:".7rem",letterSpacing:"0.12em"}}>FAQ</span>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.7rem,2.4vw,2.7rem)",lineHeight:1.12,marginBottom:20}}>
        Frequently asked questions <span style={{color:"#5FD39A"}}>about free time tracking for companies</span>
      </h2>
      <div style={{display:"flex",flexDirection:"column",gap:12,maxWidth:800}}>
        {faqs.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div 
              key={faq.q}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => toggle(i)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } }}
              className="glass2"
              style={{
                borderRadius: 14,
                padding: "16px 20px",
                border: isOpen ? "1px solid rgba(23,178,106,.45)" : "1px solid rgba(23,178,106,.15)",
                background: isOpen ? "rgba(23,178,106,.07)" : "rgba(19,28,23,.6)",
                cursor: "pointer",
                transition: "all 0.25s ease",
                boxShadow: isOpen ? "0 0 24px rgba(23,178,106,.1)" : "none"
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
                  background: isOpen ? "rgba(23,178,106,.2)" : "rgba(23,178,106,.1)",
                  color: isOpen ? "#5FD39A" : "#9AA8A0",
                  fontSize: ".7rem",
                  transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.25s ease, background 0.2s"
                }}>
                  ▼
                </div>
              </div>
              <div style={{
                display: isOpen ? "block" : "none",
                marginTop: 12,
                paddingTop: 12,
                borderTop: "1px solid rgba(23,178,106,.15)",
                color: "#9AA8A0",
                lineHeight: 1.65,
                fontSize: ".84rem"
              }}>
                {faq.a}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginTop:16,padding:"10px 16px",borderRadius:11,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)",maxWidth:800}}>
        <span className="text-cyan-400" style={{fontSize:"1.1rem"}}>💡</span>
        <span style={{color:"#9AA8A0",fontSize:".82rem"}}>Have a question about your database configuration? Check our <a href="/setup" className="text-cyan-400 font-semibold hover:underline">self-hosted time tracker setup guide</a> or <a href="/contact" className="text-cyan-400 font-semibold hover:underline">contact the time tracker team</a>.</span>
      </div>
    </div>
  );
}

function S6({ isMobile }: { isMobile:boolean }) {
  const trustIcon = {
    width: 18, height: 18, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const, "aria-hidden": true
  };
  const trust = [
    { label: "Open Source", color: "#17B26A", icon: <svg {...trustIcon}><path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13 5l-2 14"/></svg> },
    { label: "One-time licence", color: "#D9A066", icon: <svg {...trustIcon}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg> },
    { label: "Your data", color: "#17B26A", icon: <svg {...trustIcon}><path d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3z"/><path d="m8.5 11.5 2.5 2.5 4.5-4.5"/></svg> }
  ];

  if (isMobile) return (
    <div className="jk" style={{padding:"28px 20px 20px",overflowY:"auto",height:"100%",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}}>
      <div style={{width:64,height:64,borderRadius:18,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:18,background:"rgba(23,178,106,.12)",border:"1px solid rgba(23,178,106,.3)",boxShadow:"0 0 36px rgba(23,178,106,.15)"}}>
        <Roach sz={36} run/>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"1.85rem",lineHeight:1.12,marginBottom:12}}>
        Start tracking time<br/> <span className="ge" style={{color:"#4FD08A"}}>in a workspace you own</span>
      </h2>
      <p style={{color:"#9AA8A0",lineHeight:1.6,marginBottom:20,maxWidth:340,fontSize:".85rem"}}>
        Install the Chrome extension, connect your database, and invite your team. Free for unlimited employees; the $10 one-time Team licence adds reports, worksheet, reminders, approvals and the desktop app.
      </p>
      <a href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja" target="_blank" rel="noopener noreferrer" className="jk bge" style={{display:"flex",alignItems:"center",gap:8,padding:"13px 24px",borderRadius:14,fontWeight:800,color:"#0B1512",textDecoration:"none",background:"linear-gradient(135deg,#17B26A,#0E8C52)",fontSize:".95rem",marginBottom:10,width:"100%",justifyContent:"center",boxShadow:"0 0 24px rgba(23,178,106,.25)"}}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="#0B1512" strokeWidth="1.5"/><path d="M6 9l2.5 2.5L12.5 7" stroke="#0B1512" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        Get Clockroach — free
      </a>
      <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,padding:"12px 24px",fontWeight:600,color:"#9AA8A0",textDecoration:"none",fontSize:".9rem",marginBottom:16,width:"100%"}}>
        How self-hosted time tracking works →
      </a>
      <div className="mn" style={{textAlign:"center",color:"#7E8C83",fontSize:".7rem",marginBottom:16}}>
        Free for unlimited employees · $10 Team · open source
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,width:"100%"}}>
        {trust.map(({label,color,icon})=>(
          <div key={label} style={{borderRadius:12,padding:"10px 6px",display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)"}}>
            <span style={{display:"flex",color}}>{icon}</span>
            <span className="mn text-slate-400" style={{fontSize:".56rem",letterSpacing:"0.06em"}}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[900px] w-full mx-auto px-6 md:px-12 flex flex-col justify-center items-center text-center h-full">
      <div style={{width:72,height:72,borderRadius:22,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:20,background:"rgba(23,178,106,.12)",border:"1px solid rgba(23,178,106,.3)",boxShadow:"0 0 48px rgba(23,178,106,.15)"}}>
        <Roach sz={42} run/>
      </div>
      <h2 className="font-black text-white" style={{fontSize:"clamp(1.8rem,2.5vw,3rem)",lineHeight:1.12,marginBottom:14}}>
        Start tracking time<br/> <span className="ge" style={{color:"#4FD08A"}}>in a workspace you own</span>
      </h2>
      <p style={{color:"#9AA8A0",lineHeight:1.65,marginBottom:28,maxWidth:520,fontSize:".95rem"}}>
        Install the Chrome extension, connect your database, and invite your team. Free for unlimited employees; the $10 one-time Team licence adds reports, worksheet, reminders, approvals and the desktop app.
      </p>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center",marginBottom:14}}>
        <a href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja" target="_blank" rel="noopener noreferrer" className="jk bge" style={{display:"flex",alignItems:"center",gap:10,padding:"13px 28px",borderRadius:14,fontWeight:800,color:"#0B1512",textDecoration:"none",background:"linear-gradient(135deg,#17B26A,#0E8C52)",fontSize:".95rem",boxShadow:"0 0 28px rgba(23,178,106,.25)"}}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="#0B1512" strokeWidth="1.5"/><path d="M6 9l2.5 2.5L12.5 7" stroke="#0B1512" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Get Clockroach — free
        </a>
        <a href="/setup" className="glass2 jk" style={{display:"flex",alignItems:"center",gap:7,padding:"13px 28px",fontWeight:600,color:"#D6D0C4",textDecoration:"none",fontSize:".95rem"}}>
          How self-hosted time tracking works →
        </a>
      </div>
      <div className="mn" style={{textAlign:"center",color:"#7E8C83",fontSize:".78rem",marginBottom:24,letterSpacing:"0.03em"}}>
        Free for unlimited employees · $10 Team · open source
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,width:"100%",maxWidth:380}}>
        {trust.map(({label,color,icon})=>(
          <div key={label} style={{borderRadius:12,padding:"12px 10px",display:"flex",flexDirection:"column",alignItems:"center",gap:6,background:"rgba(23,178,106,.07)",border:"1px solid rgba(23,178,106,.18)"}}>
            <span style={{display:"flex",color}}>{icon}</span>
            <span className="mn text-slate-400" style={{fontSize:".6rem",letterSpacing:"0.1em"}}>{label}</span>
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
    { href: "/pricing", label: "Pricing" },
    { href: "/setup", label: "Self-hosting" },
    { href: "/privacy", label: "Privacy" },
  ];

  if (isMobile) return (
    <header className="jk" style={{
      position:"fixed",top:0,left:0,right:0,zIndex:50,
      height:HDR,display:"flex",alignItems:"center",padding:"0 16px",
      background:"rgba(19,28,23,.96)",backdropFilter:"blur(26px)",
      borderBottom:"1px solid rgba(23,178,106,.14)",
    }}>
      <ClockroachLogo h={38}/>
      <div style={{flex:1}}/>
      <div className="mn" style={{
        display:"flex",alignItems:"center",gap:6,marginRight:10,
        padding:"6px 11px",borderRadius:10,
        background:"rgba(23,178,106,.1)",border:"1px solid rgba(23,178,106,.22)",
      }}>
        <span style={{width:5,height:5,borderRadius:"50%",background:"#17B26A",flexShrink:0,animation:"pulse 1.6s ease-in-out infinite",display:"inline-block"}}/>
        <span style={{fontSize:".75rem",fontWeight:700,color:"#4FD08A",letterSpacing:"0.04em"}}>{hms(elapsed)}</span>
      </div>
      <a href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja" target="_blank" rel="noopener noreferrer" className="jk" style={{
        padding:"7px 14px",borderRadius:8,fontWeight:700,color:"white",
        textDecoration:"none",fontSize:".78rem",whiteSpace:"nowrap",
        background:"linear-gradient(135deg,#17B26A,#0E8C52)",
        boxShadow:"0 0 20px rgba(23,178,106,.35)",
      }}>
        Add to Chrome ↗
      </a>
    </header>
  );
  
  return (
    <header className="jk" style={{
      position:"fixed",top:0,left:0,right:0,zIndex:50,
      height:HDR,display:"flex",alignItems:"center",padding:"0 24px",gap:20,
      background:"rgba(19,28,23,.92)",backdropFilter:"blur(26px)",
      borderBottom:"1px solid rgba(23,178,106,.14)",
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
                ? 'border-[#17B26A]/30 text-[#5FD39A] bg-[#17B26A]/10' 
                : 'border-transparent text-[#9AA8A0] hover:text-slate-100 hover:bg-[#9AA8A0]/10'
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
          href="https://chromewebstore.google.com/detail/clockroach/acnlacpclalmgflndfbgmnfdlgbgeeja"
          target="_blank"
          rel="noopener noreferrer"
          className="jk bgi px-4 py-1.5 rounded-lg font-bold text-[#0B1512] text-[0.8rem] transition-all bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-lg hover:shadow-indigo-500/25 shrink-0"
          style={{ textDecoration: "none" }}
        >
          Add to Chrome ↗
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
      background:"rgba(19,28,23,.97)",backdropFilter:"blur(20px)",
      borderTop:"1px solid rgba(23,178,106,.11)",padding:"8px 16px",
    }}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div className="mn text-slate-600" style={{fontSize:".62rem"}}>
          © 2026 Clockroach · Updated Dec 2026 ·{" "}
          <a href="https://theblackit.com" target="_blank" rel="noopener noreferrer" style={{color:"#17B26A",textDecoration:"none"}}>theblackit.com</a>
        </div>
        <div className="mn text-slate-600" style={{display:"flex",gap:14,fontSize:".62rem"}}>
          <a href="/privacy" style={{textDecoration:"none",color:"inherit"}}>Privacy</a>
          <a href="/pricing" style={{textDecoration:"none",color:"inherit"}}>Pricing for companies</a>
          <a href="/setup" style={{textDecoration:"none",color:"inherit"}}>Self-hosted setup</a>
          <a href="https://github.com/shithins/Clockroach" target="_blank" rel="noopener noreferrer" style={{textDecoration:"none",color:"inherit"}}>Clockroach on GitHub</a>
        </div>
      </div>
    </footer>
  );
  return (
    <footer className="jk" style={{
      position:"fixed",bottom:0,left:0,right:0,zIndex:50,
      height:FTR,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 28px",
      background:"rgba(19,28,23,.94)",backdropFilter:"blur(20px)",
      borderTop:"1px solid rgba(23,178,106,.11)",
    }}>
      <div className="mn text-slate-600" style={{fontSize:".65rem",display:"flex",alignItems:"center",gap:5}}>
        <span>© 2026 Clockroach</span><span style={{color:"#3A4A42"}}>·</span>
        <span>Updated Dec 2026</span><span style={{color:"#3A4A42"}}>·</span>
        <span>A product by{" "}
          <a href="https://theblackit.com" target="_blank" rel="noopener noreferrer" style={{color:"#17B26A",textDecoration:"none"}}>theblackit.com</a>
        </span>
      </div>
      <div className="mn text-slate-600" style={{display:"flex",gap:18,fontSize:".65rem"}}>
        <a href="/privacy" style={{textDecoration:"none",color:"inherit"}}>Privacy</a>
        <a href="/pricing" style={{textDecoration:"none",color:"inherit"}}>Pricing for companies</a>
        <a href="/setup" style={{textDecoration:"none",color:"inherit"}}>Self-hosted setup</a>
        <a href="https://github.com/shithins/Clockroach" target="_blank" rel="noopener noreferrer" style={{textDecoration:"none",color:"inherit"}}>Clockroach on GitHub</a>
        <a href="/setup" style={{textDecoration:"none",color:"inherit"}}>Install free tracker</a>
      </div>
    </footer>
  );
}

const starHash = (i:number, salt:number) => {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const STARS = Array.from({length:60},(_,i)=>({
  id:i,x:starHash(i,1)*100,y:starHash(i,2)*100,
  r:starHash(i,3)*1.4+.3,d:starHash(i,4)*4,dur:2.5+starHash(i,5)*2.5,
  c:i%5===0?"#D9A066":i%7===0?"#4FD08A":"#F4F0E8",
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

  const [active,   setActive]   = useState(0);
  const [elapsed,  setElapsed]  = useState(0);
  const [now,      setNow]      = useState(() => new Date(0));
  const [scrolling,setScrolling]= useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(()=>{
    setIsMobile(window.innerWidth < 768);
    const fn=()=>setIsMobile(window.innerWidth<768);
    window.addEventListener("resize",fn);
    return ()=>window.removeEventListener("resize",fn);
  },[]);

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
  useEffect(()=>{setNow(new Date()); const t=setInterval(()=>setNow(new Date()),1000);  return()=>clearInterval(t);},[]);

  const sec = SECTIONS[active];
  const mfh = isMobile ? FTR : FTR;

  return (
    <div 
      className="w-full min-h-screen relative bg-[#0B1512] font-['Plus_Jakarta_Sans']"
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
        backgroundImage:"linear-gradient(rgba(23,178,106,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(23,178,106,.04) 1px,transparent 1px)",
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
              <div className="mn" style={{padding:"8px 16px",borderRadius:12,textAlign:"center",background:"rgba(11,21,18,.82)",backdropFilter:"blur(18px)",border:"1px solid rgba(23,178,106,.3)",boxShadow:"0 0 24px rgba(23,178,106,.12)"}}>
                <div style={{fontSize:".58rem",letterSpacing:"0.14em",color:"#5F6B63",marginBottom:3}}>TIME ON SITE</div>
                <div style={{fontSize:"1.05rem",fontWeight:700,color:"#4FD08A",letterSpacing:"0.08em",textShadow:"0 0 14px rgba(23,178,106,.75)"}}>{hms(elapsed)}</div>
              </div>
            </div>
          </div>
          
          {/* Semicircle indicator pointer */}
          <div style={{position:"absolute",left:CR-2,top:"50%",transform:"translateY(-50%)",zIndex:15}}>
            <svg width="20" height="42" viewBox="0 0 20 42">
              <polygon points="20,0 20,42 2,21" fill={sec.accent} opacity=".9"/>
              <polygon points="20,8 20,34 10,21" fill="rgba(11,21,18,.75)"/>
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
                  className="mn font-bold text-[0.62rem] tracking-widest text-[#F4F0E8] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    marginRight: 12,
                    padding: "4px 8px",
                    borderRadius: 6,
                    background: "rgba(19,28,23, 0.8)",
                    border: "1px solid rgba(23,178,106, 0.2)",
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
                  background: on ? s.accent : "rgba(154,168,160,.35)", 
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
            <button key={s.id} onClick={()=>goTo(i)} style={{width:i===active?22:7,height:7,borderRadius:999,cursor:"pointer",border:"none",padding:0,background:i===active?s.accent:"rgba(154,168,160,.3)",transition:"all .35s"}}/>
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
              <path d="M5 8l5 5 5-5" stroke="#5F6B63" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </motion.div>
        </motion.div>
      )}

      <Header now={now} elapsed={elapsed} isMobile={isMobile}/>
      <Footer isMobile={isMobile}/>
    </div>
  );
}
