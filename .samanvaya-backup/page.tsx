"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {useState, Suspense } from "react";
import {
 Layers3, ShieldCheck, LayoutDashboard, FolderKanban, Sparkles, FileSearch, FileText,
 Target, ShieldAlert, ListTodo, Users, Library, Files, ChartNoAxesCombined,
 History, Settings, Bell, Search, Plus, ChevronDown, Menu, X, ArrowUpRight,
 ArrowRight, CheckCircle2, AlertTriangle, Clock3, Upload, Download, Copy,
 MoreHorizontal, Filter, CalendarDays, CircleHelp, Moon, Sun, Check, Zap,
 TrendingUp, MessageSquare, Eye, Trash2, Pencil, Send, FileUp, Globe,
 SlidersHorizontal, LockKeyhole, UserRound, Building2, ExternalLink
} from "lucide-react";

const nav = [
 {label:"OVERVIEW",items:[["Dashboard","/dashboard",LayoutDashboard],["Projects","/projects",FolderKanban],["New Analysis","/analyze",Sparkles]]},
 {label:"INTELLIGENCE",items:[["Requirements","/requirements",FileSearch],["Brief Builder","/brief-builder",FileText],["Scope Management","/scope",Target],["Risk Analysis","/risk-analysis",ShieldAlert]]},
 {label:"EXECUTION",items:[["Task Planner","/task-planner",ListTodo],["Client Portal","/client-portal",Users],["Templates","/templates",Library]]},
 {label:"INSIGHTS",items:[["Documents","/documents",Files],["Analytics","/analytics",ChartNoAxesCombined],["Version History","/history",History]]},
 {label:"WORKSPACE",items:[["Settings","/settings",Settings]]}
];

const projects=[
 {name:"SKYTRACE Observation Platform",type:"Web application",status:"In progress",progress:72,date:"18 Dec 2026",owner:"You"},
 {name:"Smart Agriculture System",type:"IoT / Embedded",status:"In review",progress:48,date:"22 Dec 2026",owner:"Team"},
 {name:"Business Website",type:"Website",status:"Planning",progress:25,date:"28 Dec 2026",owner:"You"},
 {name:"Mobile Learning Platform",type:"Mobile application",status:"Completed",progress:100,date:"02 Dec 2026",owner:"Team"}
];

const requirements=[
 ["User authentication","Confirmed","The system shall support user login.","High"],
 ["Dashboard analytics","Confirmed","Display project progress and key metrics.","Medium"],
 ["Modern interface","Unclear","Define visual style and design references.","Medium"],
 ["Delivery date","Missing","No agreed delivery date was provided.","High"],
 ["Budget limit","Missing","Budget has not been specified.","High"],
 ["Payment processing","Conflict","Free service and paid subscription are both mentioned.","High"],
 ["Mobile responsiveness","Confirmed","The interface must support mobile devices.","Medium"]
];

const tasks=["Finalize requirement specifications","Design dashboard wireframes","Implement authentication screens","Develop project analysis module","Test responsive layouts"];

const questions=["What is the expected project delivery date?","Who will provide the required content and assets?","What is the approved budget range?","Which user roles need access?","What defines successful project acceptance?"];

const templates=["Website Development","Mobile Application","IoT / Embedded System","AI / Machine Learning","E-commerce Platform","Research Project","SaaS Product","Portfolio Website"];

function PageContent({page}:{page:string}) {
 const [filter,setFilter]=useState("All");
 const [query,setQuery]=useState("");
 const [input,setInput]=useState("");
 const [uploaded,setUploaded]=useState("");
 const [selected,setSelected]=useState<string[]>(["User authentication","Dashboard analytics"]);
 const [brief,setBrief]=useState("PROJECT BRIEF\n\nProject objective: To be confirmed\n\nConfirmed requirements:\n• User authentication\n• Dashboard analytics\n\nTarget users: To be confirmed\nDeliverables: To be confirmed\nBudget: To be confirmed\nTimeline: To be confirmed\nAcceptance criteria: To be confirmed");
 const [dark,setDark]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [sent,setSent]=useState(false);
 const [notifications,setNotifications]=useState(true);
 const [tab,setTab]=useState("Overview");
 const [added,setAdded]=useState(false);
 const [severity,setSeverity]=useState("All");
 const [notes,setNotes]=useState("");
 const [approved,setApproved]=useState(false);

 const copy=(s:string)=>{navigator.clipboard.writeText(s);alert("Copied successfully");};
 const download=()=>{const blob=new Blob([brief],{type:"text/plain"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="samanvaya-project-brief.txt";a.click();URL.revokeObjectURL(a.href);};
 const heading=({dashboard:"Dashboard",projects:"Projects",analyze:"New Analysis",requirements:"Requirement Intelligence","brief-builder":"Brief Builder",scope:"Scope Management","risk-analysis":"Risk Analysis","task-planner":"Task Planner","client-portal":"Client Portal",templates:"Project Templates",documents:"Document Intelligence",analytics:"Reports & Analytics",history:"Version History",settings:"Workspace Settings"} as Record<string,string>)[page]||"Dashboard";
 const subtitle=({dashboard:"Your project intelligence at a glance.",projects:"Organize and monitor all your project work.",analyze:"Turn a project request into structured intelligence.",requirements:"Understand what is known, unclear, missing or conflicting.", "brief-builder":"Create and refine evidence-backed project briefs.",scope:"Monitor changes and protect the agreed project scope.","risk-analysis":"Identify and review potential project risks.","task-planner":"Turn confirmed deliverables into an actionable plan.","client-portal":"Review project details and capture client decisions.",templates:"Start faster with structured project templates.",documents:"Bring your project documents into one review workspace.",analytics:"Understand project completeness and execution health.",history:"Track changes across project request versions.",settings:"Manage your account and workspace preferences."} as Record<string,string>)[page]||"Welcome to SAMANVAYA.";

 const card=(label:string,value:string,detail:string,icon:any,color:string)=><div className="metric-card"><div className={"metric-icon "+color}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
 const button=(label:string,action:()=>void,icon:any=Plus)=> <button className="action-btn" onClick={action}>{icon&&<icon.type/>}{label}</button>;

 const table=(headers:string[],rows:string[][])=><div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{j===0?<b>{v}</b>:v}</td>)}</tr>)}</tbody></table></div>;
 const status=(s:string)=><span className={"status-pill "+s.toLowerCase().replaceAll(" ","-")}>{s}</span>;
 const panel=(title:string,children:React.ReactNode,action?:React.ReactNode)=><section className="panel"><div className="panel-heading"><h3>{title}</h3>{action}</div>{children}</section>;

 return <div className="page-body">
  <div className="page-title"><div><div className="breadcrumb">WORKSPACE / {heading.toUpperCase()}</div><h1>{heading}</h1><p>{subtitle}</p></div><div className="title-actions">{page!=="settings"&&<button className="outline-btn" onClick={()=>alert("Demo action completed.")}><Download size={15}/> Export</button>}<button className="primary" onClick={()=>location.href="/analyze"}><Plus size={16}/> New analysis</button></div></div>

  {page==="dashboard"&&<>
   <div className="welcome-strip"><div><span className="eyebrow">THURSDAY, 10 DECEMBER 2026</span><h2>Good morning. Let's create clarity.</h2><p>Your workspace has 3 projects that need attention.</p></div><div className="welcome-art"><Sparkles size={38}/></div></div>
   <div className="metrics-grid">{card("Total projects","12","+2 this month",<FolderKanban/>,"purple")}{card("Requirements analyzed","86","+14 this week",<FileSearch/>,"blue")}{card("Unresolved items","23","8 high priority",<CircleHelp/>,"orange")}{card("Risks identified","07","2 need review",<ShieldAlert/>,"red")}</div>
   <div className="dashboard-grid"><div>{panel("Recent projects",<>{projects.slice(0,3).map(p=><div className="project-row" key={p.name}><div className="project-avatar">{p.name[0]}</div><div className="project-info"><b>{p.name}</b><small>{p.type} · {p.date}</small><div className="progress-track"><span style={{width:p.progress+"%"}}/></div></div><div>{status(p.status)}</div></div>)}<Link className="text-link" href="/projects">View all projects <ArrowRight size={14}/></Link></>)}</div><div>{panel("Requirement overview",<><div className="donut"><div><b>72%</b><small>Complete</small></div></div><div className="legend"><span>Confirmed <b>42</b></span><span>Unclear <b>18</b></span><span>Missing <b>09</b></span><span>Conflicts <b>04</b></span></div></>)}</div></div>
   <div className="dashboard-grid"><div>{panel("Priority attention",<>{[["Delivery date not confirmed","High","Timeline"],["Subscription requirement conflict","High","Scope"],["Content ownership unclear","Medium","Responsibility"]].map(x=><div className="attention-row" key={x[0]}><AlertTriangle size={17}/><div><b>{x[0]}</b><small>{x[2]}</small></div>{status(x[1])}</div>)}</>)}</div><div>{panel("Quick actions",<div className="quick-grid">{[["Analyze request","/analyze",Sparkles],["Create project","/projects",Plus],["Review risks","/risk-analysis",ShieldAlert],["Build a brief","/brief-builder",FileText]].map(([n,u,I]:any)=><Link href={u} className="quick-action" key={n}><I/><span>{n}</span><ArrowUpRight/></Link>)}</div>)}</div></div>
  </>}

  {page==="projects"&&<>{<div className="metrics-grid">{card("All projects","12","Across your workspace",<FolderKanban/>,"purple")}{card("In progress","05","Currently active",<Clock3/>,"blue")}{card("In review","03","Awaiting decisions",<Eye/>,"orange")}{card("Completed","04","Successfully closed",<CheckCircle2/>,"green")}</div>}<div className="toolbar"><div className="searchbox"><Search/><input placeholder="Search projects..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>In progress</option><option>In review</option><option>Planning</option><option>Completed</option></select><button className="outline-btn" onClick={()=>setAdded(true)}><Plus size={15}/> Create project</button></div><div className="project-grid">{projects.filter(p=>(filter==="All"||p.status===filter)&&p.name.toLowerCase().includes(query.toLowerCase())).map(p=><article className="project-card" key={p.name}><div className="project-card-top"><div className="project-avatar">{p.name[0]}</div><button onClick={()=>alert("Project options")}><MoreHorizontal/></button></div><h3>{p.name}</h3><p>{p.type}</p><div className="project-card-status">{status(p.status)}<span>{p.progress}%</span></div><div className="progress-track"><span style={{width:p.progress+"%"}}/></div><div className="project-card-bottom"><span><CalendarDays size={13}/> {p.date}</span><span>{p.owner}</span></div></article>)}</div>{added&&<div className="panel inline-form"><h3>Create project</h3><input placeholder="Project name" value={input} onChange={e=>setInput(e.target.value)}/><button className="primary" onClick={()=>{if(input.trim()){alert("Demo project created: "+input);setInput("");setAdded(false)}}}>Create</button><button className="outline-btn" onClick={()=>setAdded(false)}>Cancel</button></div>}</>}

  {page==="analyze"&&<div className="analysis-layout"><div className="panel"><div className="panel-heading"><h3><Sparkles/> Request analyzer</h3>{status("Demo mode")}</div><label className="field-label">PROJECT REQUEST</label><textarea className="large-textarea" placeholder="Paste the client's original project message here..." value={input} onChange={e=>setInput(e.target.value)}/><div className="field-footer"><span>{input.length} characters</span><button className="text-link" onClick={()=>setInput("Build a modern website quickly for my business. It should have a contact form and look professional.")}>Use sample request</button></div><div className="upload-zone"><Upload/><b>Attach supporting documents</b><span>PDF, DOCX or TXT · Interface preview only</span><input type="file" accept=".pdf,.doc,.docx,.txt" onChange={e=>setUploaded(e.target.files?.[0]?.name||"")}/>{uploaded&&<small>{uploaded}</small>}</div><button className="primary full-btn" onClick={()=>{if(input.trim().length<10){alert("Enter a longer request first.");return}setSent(true)}}><Sparkles size={16}/> Analyze project request</button><small className="muted">Demo analysis is illustrative and does not call an AI service.</small></div><div className="panel analyzer-side"><h3>What you'll receive</h3>{["Confirmed requirements with evidence","Unclear wording and ambiguities","Missing information checklist","Potential conflicts","Risk indicators","Prioritised client questions","Editable project brief"].map(x=><div className="feature-line" key={x}><CheckCircle2/>{x}</div>)}<div className="notice"><ShieldAlert/> The original request is retained for evidence review.</div></div>{sent&&<div className="panel analysis-result"><h3>Analysis preview <span className="demo-tag">DEMO DATA</span></h3><div className="metrics-grid">{card("Confirmed","02","Explicitly stated",<Check/>,"green")}{card("Unclear","02","Needs clarification",<CircleHelp/>,"orange")}{card("Missing","04","Not specified",<AlertTriangle/>,"red")}{card("Conflicts","01","Needs review",<ShieldAlert/>,"purple")}</div><p>Illustrative results generated for frontend demonstration. Visit Requirement Intelligence to review the sample findings.</p><Link className="text-link" href="/requirements">Open requirement analysis <ArrowRight/></Link></div>}</div>}

  {page==="requirements"&&<>{<div className="metrics-grid">{card("Confirmed","42","Evidence available",<CheckCircle2/>,"green")}{card("Unclear","18","Needs clarification",<CircleHelp/>,"orange")}{card("Missing","09","Not specified",<AlertTriangle/>,"red")}{card("Conflicts","04","Contradictions detected",<ShieldAlert/>,"purple")}</div>}<div className="toolbar"><div className="searchbox"><Search/><input placeholder="Search requirements..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Confirmed</option><option>Unclear</option><option>Missing</option><option>Conflict</option></select></div>{panel("Requirement register",<>{requirements.filter(r=>(filter==="All"||r[1]===filter)&&r[0].toLowerCase().includes(query.toLowerCase())).map((r,i)=><div className="requirement-row" key={i}><div className="requirement-number">{String(i+1).padStart(2,"0")}</div><div className="requirement-main"><b>{r[0]}</b><p>{r[2]}</p><small>Source: Demo project request · Evidence review available</small></div><div>{status(r[1])}</div><div className="priority">{r[3]}</div></div>)}</>)}</>}

  {page==="brief-builder"&&<div className="editor-layout">{panel("Project brief editor",<><div className="editor-tools"><button onClick={()=>copy(brief)}><Copy/> Copy</button><button onClick={download}><Download/> Download</button><button onClick={()=>setBrief(brief+"\\n\\nAdditional notes: To be confirmed.")}><Plus/> Add section</button></div><textarea className="brief-document" value={brief} onChange={e=>setBrief(e.target.value)}/><div className="field-footer">Editable draft · Unresolved fields are not automatically filled.</div></>)}<div>{panel("Brief completeness",<><div className="donut"><div><b>72%</b><small>Complete</small></div></div><div className="feature-line"><CheckCircle2/> Confirmed information included</div><div className="feature-line"><AlertTriangle/> Open fields need review</div></>)}{panel("Suggested sections",<>{["Project overview","Objectives","Scope and deliverables","Requirements","Timeline","Budget","Acceptance criteria"].map(x=><div className="check-item" key={x}><CheckCircle2/>{x}</div>)}</>)}</div></div>}

  {page==="scope"&&<><div className="metrics-grid">{card("Original requirements","24","Baseline version",<FileText/>,"purple")}{card("Added requirements","06","Since baseline",<Plus/>,"orange")}{card("Removed requirements","02","Requires review",<Trash2/>,"red")}{card("Modified requirements","04","Changed details",<Pencil/>,"blue")}</div>{panel("Scope comparison",<><div className="comparison-banner"><div><small>ORIGINAL VERSION</small><b>Project request v1.0</b></div><ArrowRight/><div><small>CURRENT VERSION</small><b>Project request v2.0</b></div></div>{[["Added","User notification system","New functionality requested"],["Modified","Authentication flow","Social login added"],["Removed","Legacy contact page","Removed from latest request"],["Added","Admin analytics panel","New reporting requirement"]].map((r,i)=><div className="change-row" key={i}><span className={"change-tag "+r[0].toLowerCase()}>{r[0]}</span><div><b>{r[1]}</b><small>{r[2]}</small></div><button className="outline-btn" onClick={()=>alert("Change detail preview")}>Review</button></div>)}</>)}<div className="notice"><AlertTriangle/> Scope changes are suggestions for review. They do not imply client approval or an agreed change.</div></>}

  {page==="risk-analysis"&&<><div className="metrics-grid">{card("Total risks","07","Across all categories",<ShieldAlert/>,"red")}{card("Critical","02","Immediate review",<AlertTriangle/>,"red")}{card("Moderate","03","Mitigation suggested",<Clock3/>,"orange")}{card("Low","02","Monitor",<CheckCircle2/>,"green")}</div>{panel("Risk register",<>{[["Undefined delivery date","Timeline","Critical","Agree on delivery milestones"],["Unconfirmed budget","Financial","Critical","Request a budget range"],["Unclear requirements","Scope","Moderate","Clarify ambiguous language"],["External API dependency","Technical","Moderate","Confirm API availability"],["Content ownership","Operational","Low","Identify content owner"]].map((r,i)=><div className="risk-row" key={i}><div className="risk-icon"><AlertTriangle/></div><div className="requirement-main"><b>{r[0]}</b><small>{r[1]} risk</small><p>Suggested mitigation: {r[3]}</p></div>{status(r[2])}<button className="outline-btn" onClick={()=>alert("Risk details")}>Review</button></div>)}</>)}</>}

  {page==="task-planner"&&<>{panel("Project milestones",<div className="milestones">{["Requirements","Design","Development","Testing","Delivery"].map((x,i)=><div className="milestone" key={x}><span>{String(i+1).padStart(2,"0")}</span><b>{x}</b><small>{i===0?"In progress":"Planned"}</small></div>)}</div>)}{panel("Task board",<><div className="toolbar"><span className="muted">Tasks suggested from confirmed deliverables</span><button className="outline-btn" onClick={()=>setAdded(true)}><Plus/> Add task</button></div>{tasks.map((t,i)=><label className="task-row" key={t}><input type="checkbox" checked={selected.includes(t)} onChange={()=>setSelected(s=>s.includes(t)?s.filter(x=>x!==t):[...s,t])}/><div><b>{t}</b><small>Suggested task · {i<2?"High":"Medium"} priority</small></div><span className="priority">{i<2?"High":"Medium"}</span></label>)}{added&&<div className="inline-form"><input placeholder="New task name" value={input} onChange={e=>setInput(e.target.value)}/><button className="primary" onClick={()=>{if(input.trim()){alert("Task added to demo plan");setInput("");setAdded(false)}}}>Add</button></div>}</>)}</>}

  {page==="client-portal"&&<><div className="welcome-strip"><div><span className="eyebrow">CLIENT REVIEW WORKSPACE</span><h2>Project review and decisions</h2><p>Review the proposed brief and respond to unresolved items.</p></div><Globe size={35}/></div>{panel("Project brief for client review",<><div className="client-detail"><small>PROJECT</small><h3>Business Website Development</h3><span>Review version 1.0 · Demo workspace</span></div>{questions.map((q,i)=><div className="question-row" key={q}><b>{i+1}</b><p>{q}</p><select><option>Awaiting response</option><option>Confirmed</option><option>Needs discussion</option></select></div>)}<textarea className="standard-textarea" placeholder="Additional client comments..." value={notes} onChange={e=>setNotes(e.target.value)}/><button className="primary" onClick={()=>setSent(true)}><Send/> Submit review</button>{sent&&<p className="success-message"><CheckCircle2/> Demo review submitted.</p>}</>)}<div className="notice"><LockKeyhole/> Client portal is a frontend preview. No public sharing or real approval records are created.</div></>}

  {page==="templates"&&<><div className="toolbar"><div className="searchbox"><Search/><input placeholder="Find a template..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Website</option><option>Mobile</option><option>IoT</option><option>AI</option></select></div><div className="template-grid">{templates.filter(t=>t.toLowerCase().includes(query.toLowerCase())&&(filter==="All"||t.toLowerCase().includes(filter.toLowerCase()))).map((t,i)=><article className="template-card" key={t}><div className="template-icon"><Layers3/></div><span className="eyebrow">PROJECT TEMPLATE {String(i+1).padStart(2,"0")}</span><h3>{t}</h3><p>Structured requirements, deliverables, risks and clarification prompts for your project.</p><button className="outline-btn" onClick={()=>{setInput("New project based on "+t);location.href="/analyze"}}>Use template <ArrowRight/></button></article>)}</div></>}

  {page==="documents"&&<>{panel("Document workspace",<><div className="upload-zone document-upload"><FileUp/><h3>Upload project documents</h3><p>Choose PDF, DOCX or TXT files for a future analysis workflow.</p><input type="file" multiple accept=".pdf,.doc,.docx,.txt" onChange={e=>setUploaded(Array.from(e.target.files||[]).map(f=>f.name).join(", "))}/>{uploaded&&<p className="success-message"><CheckCircle2/> Selected: {uploaded}</p>}</div></>)}{panel("Document intelligence capabilities",<div className="feature-grid-small">{["Requirement extraction","Cross-document comparison","Evidence references","Contradiction detection","Document summaries","Change tracking"].map(x=><div className="feature-line" key={x}><CheckCircle2/>{x}</div>)}</div>)}<div className="notice"><AlertTriangle/> File selection is implemented in the browser; document parsing and AI analysis require a future backend.</div></>}

  {page==="analytics"&&<><div className="metrics-grid">{card("Completeness score","72%","+8% this month",<TrendingUp/>,"green")}{card("Evidence coverage","89%","Across confirmed items",<ShieldCheck/>,"blue")}{card("Open questions","18","5 high priority",<CircleHelp/>,"orange")}{card("Project risks","07","2 critical",<ShieldAlert/>,"red")}</div><div className="dashboard-grid"><div>{panel("Requirement distribution",<div className="bar-chart">{[["Confirmed",75],["Unclear",42],["Missing",22],["Conflicts",12]].map(([n,v]:any)=><div className="bar-row" key={n}><span>{n}</span><div><i style={{width:v+"%"}}/></div><b>{v}%</b></div>)}</div>)}</div><div>{panel("Project health",<div className="health-score"><b>72</b><span>/ 100</span><p>Overall demo health indicator</p><span className="status-pill in-progress">Needs attention</span></div>)}</div></div>{panel("Evaluation indicators",table(["Measure","Current","Target","Status"],[["Evidence validity","89%","100%","In progress"],["Requirement completeness","72%","90%","In progress"],["Open high-priority gaps","05","0","Needs action"],["User task completion","Not tested","90%","Pending"]]))}</>}

  {page==="history"&&<>{panel("Request version timeline",<><div className="version-row"><div className="version-dot active-dot"/><div><b>Version 2.0 · Latest</b><small>10 December 2026 · Current project request</small><p>4 modified, 6 added and 2 removed requirements.</p></div><span className="status-pill in-progress">Current</span></div><div className="version-row"><div className="version-dot"/><div><b>Version 1.0 · Original</b><small>06 December 2026 · Initial request</small><p>Original scope and first requirement baseline.</p></div><button className="outline-btn" onClick={()=>alert("Original version preview")}>View</button></div></>)}{panel("Version comparison",<><div className="comparison-banner"><span>Version 1.0</span><ArrowRight/><span>Version 2.0</span></div><p className="muted">Review the changes before treating any updated requirement as agreed.</p><button className="primary" onClick={()=>alert("Demo comparison opened")}>Compare versions</button></>)}</>}

  {page==="settings"&&<><div className="settings-layout"><div>{panel("Profile information",<><label className="field-label">DISPLAY NAME</label><input className="setting-input" defaultValue="SAMANVAYA User"/><label className="field-label">EMAIL ADDRESS</label><input className="setting-input" defaultValue="demo@example.com"/><label className="field-label">ORGANIZATION</label><input className="setting-input" defaultValue="THE ROSTERS"/><button className="primary" onClick={()=>alert("Demo profile updated")}>Save changes</button></>)}{panel("Workspace preferences",<><div className="setting-row"><div><b>Dark appearance</b><small>Switch the workspace appearance</small></div><button className="outline-btn" onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}{dark?"Light mode":"Dark mode"}</button></div><div className="setting-row"><div><b>Email notifications</b><small>Receive workspace notifications</small></div><input type="checkbox" checked={notifications} onChange={e=>setNotifications(e.target.checked)}/></div></>)}{panel("Security and access",<><div className="feature-line"><LockKeyhole/> Password and authentication settings</div><div className="feature-line"><UserRound/> Workspace access and roles</div><button className="outline-btn" onClick={()=>alert("Demo security settings")}>Manage security</button></>)}</div><div>{panel("Workspace details",<><div className="settings-logo"><Layers3/></div><h3>SAMANVAYA Workspace</h3><p className="muted">Personal demo workspace</p><div className="setting-row"><span>Workspace plan</span><b>Demo</b></div><div className="setting-row"><span>Projects</span><b>12</b></div><div className="setting-row"><span>Members</span><b>03</b></div></>)}</div></div></>}
 </div>;
}

function WorkspaceContent() {
 const pathname=usePathname();
 const page=pathname.split("/").filter(Boolean)[0]||"dashboard";
 const [collapsed,setCollapsed]=useState(false);
 const [mobile,setMobile]=useState(false);
 const [dark,setDark]=useState(false);
 const [search,setSearch]=useState("");
 const [notifications,setNotifications]=useState(false);
 const title=({dashboard:"Dashboard",projects:"Projects",analyze:"New Analysis",requirements:"Requirements","brief-builder":"Brief Builder",scope:"Scope Management","risk-analysis":"Risk Analysis","task-planner":"Task Planner","client-portal":"Client Portal",templates:"Templates",documents:"Documents",analytics:"Analytics",history:"Version History",settings:"Settings"} as Record<string,string>)[page]||"Dashboard";
 const isActive=(url:string)=>pathname===url;
 return <div className={"app-shell "+(dark?"dark-mode":"")}>
  <aside className={"sidebar "+(collapsed?"collapsed":"")+(mobile?" mobile-open":"")}>
   <Link href="/dashboard" className="logo sidebar-logo"><Layers3/> {!collapsed&&<>samanvaya<span>.</span></>}</Link>
   <div className="workspace-switch"><div className="workspace-avatar">BR</div>{!collapsed&&<div><b>My workspace</b><small>Personal workspace</small></div>}<ChevronDown size={14}/></div>
   <div className="side-nav">{nav.map(group=><div className="nav-group" key={group.label}><small>{!collapsed&&group.label}</small>{group.items.map(([name,url,Icon]:any)=><Link href={url} key={url} onClick={()=>setMobile(false)} className={"side-link "+(isActive(url)?"selected":"")} title={name}><Icon size={18}/>{!collapsed&&<span>{name}</span>}</Link>)}</div>)}</div>
   {!collapsed&&<div className="sidebar-help"><CircleHelp/><b>Need some help?</b><p>Explore how SAMANVAYA works.</p><Link href="/analyze">Open workspace <ArrowRight/></Link></div>}
   <button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)}>{collapsed?"Expand sidebar":"Collapse sidebar"}</button>
  </aside>
  <div className="app-main">
   <header className="topbar"><button className="mobile-menu" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button><div className="top-search"><Search/><input placeholder="Search projects, requirements..." value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch("")}><X size={14}/></button>}</div><div className="topbar-actions"><button title="Toggle appearance" onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button><button title="Notifications" onClick={()=>setNotifications(!notifications)}><Bell/><i/></button><div className="user-meta"><b>SAMANVAYA</b><small>Open workspace</small></div></div></header>
   {notifications&&<div className="notification-pop"><b>Notifications</b><p>3 requirements need clarification.</p><p>2 project risks need review.</p><button onClick={()=>setNotifications(false)}>Close</button></div>}
   <PageContent page={page}/>
   <footer className="app-footer"><span>© 2026 SAMANVAYA · THE ROSTERS</span><span>Evidence first. Clarity always.</span></footer>
  </div>
 </div>;
}


export default function Workspace() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading SAMANVAYA...</div>}>
      <WorkspaceContent />
    </Suspense>
  );
}
