import { useState } from "react";

const SECTIONS = {
  session: {
    label: "Session Type", icon: "🎯", color: "#0284C7",
    fields: [
      { key: "sessionType", label: "What kind of session is this?", type: "select", options: ["Build Session","Strategy / Brainstorm","Bug Fix","Review / Feedback","Estimating / Bid Work","Other"] },
      { key: "objective", label: "What does DONE look like today?", type: "textarea", placeholder: "e.g. The Bridge scan button works end-to-end, tasks appear in Firebase, no manual steps required." },
    ]
  },
  app: {
    label: "App / Project", icon: "🏗️", color: "#0284C7",
    fields: [
      { key: "appName", label: "Which app / project?", type: "select", options: ["The Bridge","ClearBid","Coastal Estimating App","coastalplumbingswfl.com","CoWork Briefing","GC Research Tool","Skill Builder","Coastal HQ","Other"] },
      { key: "currentState", label: "Current state (what's working right now)", type: "textarea", placeholder: "e.g. Frontend deploys to Netlify. Firebase writes tasks. Calendar scan works. Email scan button is placeholder only." },
      { key: "broken", label: "What's broken or missing?", type: "textarea", placeholder: "e.g. The Railway worker can't authenticate M365 independently — session-bound OAuth only." },
    ]
  },
  constraints: {
    label: "Constraints", icon: "🔒", color: "#F59E0B",
    fields: [
      { key: "constraints", label: "What must NOT change / must be respected?", type: "textarea", placeholder: "e.g. Never rebuild from scratch. Firebase URL is coastal---ops (3 dashes). No dark navy — sky blue + white only." },
      { key: "triedAlready", label: "What have you already tried that didn't work?", type: "textarea", placeholder: "e.g. Tried passing M365 token to Railway env var — fails because token is session-bound." },
    ]
  },
  output: {
    label: "Output", icon: "📦", color: "#10B981",
    fields: [
      { key: "outputType", label: "What should Claude produce?", type: "multicheck", options: ["Working code","Updated file(s) for GitHub","Strategic recommendation","Document / SOP","Mockup first, then build","Analysis only"] },
      { key: "deployTarget", label: "Where does this deploy?", type: "select", options: ["Not applicable","Netlify (auto on GitHub commit)","Railway (auto on GitHub commit)","Vercel (auto on GitHub commit)","Supabase","Manual / local only"] },
      { key: "reviewFirst", label: "Mockup / review before coding?", type: "toggle" },
    ]
  },
  extra: {
    label: "Extra Context", icon: "💬", color: "#8B5CF6",
    fields: [
      { key: "extraContext", label: "Anything else Claude should know before starting", type: "textarea", placeholder: "Team members involved, deadline, budget sensitivity, related past sessions, etc." },
    ]
  }
};

const INFRA = {
  "GitHub":    "DClemons941 · token expires Apr 18 2026 · use token in remote URL for all git ops",
  "Firebase":  "coastal---ops (3 dashes) · DB: coastal---ops-default-rtdb.firebaseio.com · all REST calls need ?auth=<JWT>",
  "Railway":   "coastal-ops-worker · main file worker.js · auto-deploys on GitHub commit",
  "Netlify":   "Pro · delightful-churros-477f88.netlify.app · auto-deploys ~90s on GitHub commit",
  "Vercel":    "coastal-estimating · auto-deploys on GitHub commit",
  "Supabase":  "project ID: slbhvfhgfblgaznxviza · tables: bids, watch_list, notes",
  "Azure AD":  "Client ID: 0aa475dc · Tenant: 70345a84 · client secret expires Sep 16 2026",
  "M365":      "davidc@coastalplumbingswfl.com · MCP is session-bound only · cannot be used from deployed apps",
};

const STANDING_RULES = [
  "Never rebuild from scratch — always iterate on what exists",
  "Brand: #38BDF8 sky blue + white — never dark navy on Coastal apps",
  "Firebase URL always has 3 dashes: coastal---ops",
  "Git ops use token embedded in remote URL (api.github.com is blocked by proxy)",
  "Firebase REST calls require ?auth=<JWT> on every request",
  "M365 MCP is session-bound — no external deployed app can call it independently",
  "Mockup before build unless explicitly told otherwise",
  "End long sessions with a handover doc before closing",
  "ClearBid must remain legally/operationally separate from Coastal Plumbing",
];

export default function App() {
  const [values, setValues] = useState({ sessionType:"Build Session", appName:"The Bridge", outputType:[], deployTarget:"Not applicable", reviewFirst:true });
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState("session");
  const [infraSelected, setInfraSelected] = useState([]);

  const set = (key, val) => setValues(p => ({ ...p, [key]: val }));
  const toggleMulti = (key, val) => setValues(p => { const a = p[key]||[]; return { ...p, [key]: a.includes(val) ? a.filter(x=>x!==val) : [...a,val] }; });
  const toggleInfra = key => setInfraSelected(p => p.includes(key) ? p.filter(x=>x!==key) : [...p,key]);

  const buildPrompt = () => {
    const L = [];
    L.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    L.push("COASTAL PLUMBING · CLAUDE SESSION BRIEFING");
    L.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    L.push(`SESSION TYPE:  ${values.sessionType||"—"}`);
    L.push(`APP / PROJECT: ${values.appName||"—"}`);
    L.push("");
    if (values.objective)     { L.push("🎯 DONE LOOKS LIKE:"); L.push(values.objective); L.push(""); }
    if (values.currentState)  { L.push("✅ CURRENT STATE (what works):"); L.push(values.currentState); L.push(""); }
    if (values.broken)        { L.push("❌ BROKEN / MISSING:"); L.push(values.broken); L.push(""); }
    if (values.constraints)   { L.push("🔒 HARD CONSTRAINTS:"); L.push(values.constraints); L.push(""); }
    if (values.triedAlready)  { L.push("🚫 ALREADY TRIED (didn't work):"); L.push(values.triedAlready); L.push(""); }
    if ((values.outputType||[]).length) { L.push(`📦 EXPECTED OUTPUT: ${values.outputType.join(", ")}`); }
    if (values.deployTarget && values.deployTarget !== "Not applicable") { L.push(`🚀 DEPLOY TARGET: ${values.deployTarget}`); }
    L.push(`👁 MOCKUP FIRST: ${values.reviewFirst ? "Yes — show me before coding" : "No — build directly"}`);
    L.push("");
    if (infraSelected.length) {
      L.push("🔧 INFRASTRUCTURE IN PLAY:");
      infraSelected.forEach(k => L.push(`  · ${k}: ${INFRA[k]}`));
      L.push("");
    }
    L.push("📌 STANDING RULES (always apply):");
    STANDING_RULES.forEach(r => L.push(`  · ${r}`));
    if (values.extraContext)  { L.push(""); L.push("💬 ADDITIONAL CONTEXT:"); L.push(values.extraContext); }
    L.push("");
    L.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    L.push("Ready. What's the first task?");
    L.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    return L.join("\n");
  };

  const copy = async () => {
    await navigator.clipboard.writeText(buildPrompt());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const inp = { width:"100%", background:"#fff", border:"1.5px solid #bae6fd", borderRadius:8, padding:"10px 12px", color:"#0f172a", fontSize:13, outline:"none", fontFamily:"inherit", boxSizing:"border-box" };
  const lbl = { display:"block", fontSize:10, fontWeight:700, color:"#475569", letterSpacing:0.5, textTransform:"uppercase", marginBottom:7 };
  const sectionKeys = Object.keys(SECTIONS);

  return (
    <div style={{ fontFamily:"'DM Sans',system-ui,sans-serif", background:"#f0f9ff", minHeight:"100vh", color:"#0f172a" }}>

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#0284C7,#38BDF8)", padding:"22px 20px 18px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:4 }}>
          <div style={{ width:40,height:40,borderRadius:10,background:"rgba(255,255,255,0.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>🌊</div>
          <div>
            <div style={{ fontSize:8,color:"rgba(255,255,255,0.75)",letterSpacing:3,textTransform:"uppercase" }}>Coastal Plumbing of SWFL</div>
            <div style={{ fontSize:18,fontWeight:900,color:"#fff",letterSpacing:-0.5 }}>Claude Session Briefing</div>
          </div>
        </div>
        <div style={{ fontSize:11,color:"rgba(255,255,255,0.85)",lineHeight:1.6 }}>
          Fill out the tabs · Hit Copy · Paste at the start of any Claude session.<br/>
          <strong style={{color:"#fff"}}>Full context from prompt one. No warm-up rounds.</strong>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex",overflowX:"auto",background:"#fff",borderBottom:"1px solid #e0f2fe",padding:"0 16px" }}>
        {sectionKeys.map(k => {
          const s = SECTIONS[k]; const active = activeSection===k;
          return <button key={k} onClick={()=>setActiveSection(k)} style={{ padding:"10px 14px",background:"transparent",border:"none",borderBottom:`2px solid ${active?s.color:"transparent"}`,color:active?s.color:"#94a3b8",fontSize:10,fontWeight:active?800:500,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit" }}>{s.icon} {s.label}</button>;
        })}
        <button onClick={()=>setActiveSection("infra")} style={{ padding:"10px 14px",background:"transparent",border:"none",borderBottom:`2px solid ${activeSection==="infra"?"#F59E0B":"transparent"}`,color:activeSection==="infra"?"#F59E0B":"#94a3b8",fontSize:10,fontWeight:activeSection==="infra"?800:500,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit" }}>🔧 Infrastructure</button>
      </div>

      {/* Form */}
      <div style={{ padding:"18px 16px 140px" }}>
        {activeSection !== "infra" && SECTIONS[activeSection] && (
          <div>
            <div style={{ fontSize:12,fontWeight:800,color:SECTIONS[activeSection].color,marginBottom:16 }}>{SECTIONS[activeSection].icon} {SECTIONS[activeSection].label}</div>
            {SECTIONS[activeSection].fields.map(f => (
              <div key={f.key} style={{ marginBottom:18 }}>
                <label style={lbl}>{f.label}</label>
                {f.type==="select" && <select value={values[f.key]||""} onChange={e=>set(f.key,e.target.value)} style={{...inp,appearance:"auto"}}>{f.options.map(o=><option key={o}>{o}</option>)}</select>}
                {f.type==="textarea" && <textarea value={values[f.key]||""} onChange={e=>set(f.key,e.target.value)} placeholder={f.placeholder} rows={3} style={{...inp,resize:"vertical",lineHeight:1.6}}/>}
                {f.type==="multicheck" && <div style={{display:"flex",flexWrap:"wrap",gap:7}}>{f.options.map(o=>{const sel=(values[f.key]||[]).includes(o);return<button key={o} onClick={()=>toggleMulti(f.key,o)} style={{padding:"6px 12px",borderRadius:8,cursor:"pointer",background:sel?"#e0f2fe":"#fff",border:`1.5px solid ${sel?"#38BDF8":"#cbd5e1"}`,color:sel?"#0284C7":"#64748b",fontSize:11,fontWeight:sel?700:400,fontFamily:"inherit"}}>{sel?"✓ ":""}{o}</button>;})}</div>}
                {f.type==="toggle" && <div style={{display:"flex",gap:8}}>{[true,false].map(v=><button key={String(v)} onClick={()=>set(f.key,v)} style={{flex:1,padding:"10px",borderRadius:8,cursor:"pointer",background:values[f.key]===v?"#e0f2fe":"#fff",border:`1.5px solid ${values[f.key]===v?"#38BDF8":"#cbd5e1"}`,color:values[f.key]===v?"#0284C7":"#94a3b8",fontSize:11,fontWeight:values[f.key]===v?800:400,fontFamily:"inherit"}}>{v?"✅ Yes — mockup first":"🚀 No — build directly"}</button>)}</div>}
              </div>
            ))}
          </div>
        )}

        {activeSection==="infra" && (
          <div>
            <div style={{ fontSize:12,fontWeight:800,color:"#F59E0B",marginBottom:6 }}>🔧 Infrastructure In Play</div>
            <div style={{ fontSize:10,color:"#64748b",marginBottom:16,lineHeight:1.5 }}>Select only what's relevant to this session.</div>
            {Object.entries(INFRA).map(([k,v]) => {
              const sel = infraSelected.includes(k);
              return <div key={k} onClick={()=>toggleInfra(k)} style={{ background:sel?"#e0f2fe":"#fff",border:`1.5px solid ${sel?"#38BDF8":"#e2e8f0"}`,borderLeft:`4px solid ${sel?"#0284C7":"#cbd5e1"}`,borderRadius:8,padding:"11px 13px",marginBottom:8,cursor:"pointer" }}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{fontSize:12,fontWeight:700,color:sel?"#0284C7":"#334155"}}>{k}</div>{sel&&<div style={{fontSize:9,color:"#0284C7",fontWeight:800}}>✓ INCLUDED</div>}</div>
                <div style={{fontSize:10,color:"#64748b",marginTop:2,lineHeight:1.4}}>{v}</div>
              </div>;
            })}
          </div>
        )}

        {/* Preview */}
        <div style={{ marginTop:24 }}>
          <div style={{ fontSize:10,fontWeight:700,color:"#475569",letterSpacing:0.5,textTransform:"uppercase",marginBottom:10 }}>📋 Preview — what Claude receives</div>
          <pre style={{ background:"#0f172a",color:"#e2e8f0",borderRadius:10,padding:"14px",fontSize:10,lineHeight:1.7,overflowX:"auto",whiteSpace:"pre-wrap",border:"1px solid #1e3a5f",maxHeight:240,overflowY:"auto",fontFamily:"monospace" }}>{buildPrompt()}</pre>
        </div>
      </div>

      {/* Sticky Copy Bar */}
      <div style={{ position:"fixed",bottom:0,left:0,right:0,background:"#fff",borderTop:"2px solid #e0f2fe",padding:"12px 16px 28px" }}>
        <button onClick={copy} style={{ width:"100%",padding:"15px",background:copied?"linear-gradient(135deg,#10B981,#059669)":"linear-gradient(135deg,#0284C7,#38BDF8)",border:"none",borderRadius:12,color:"#fff",fontSize:15,fontWeight:900,cursor:"pointer",fontFamily:"inherit",boxShadow:"0 4px 20px rgba(2,132,199,0.3)",transition:"all 0.2s" }}>
          {copied ? "✓ Copied — paste into Claude" : "📋 Copy Session Briefing →"}
        </button>
        <div style={{ textAlign:"center",fontSize:9,color:"#94a3b8",marginTop:7 }}>Fill tabs above · Copy · Paste at start of any Claude session</div>
      </div>
    </div>
  );
}
