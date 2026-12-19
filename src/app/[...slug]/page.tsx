"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {useState, useEffect, Suspense } from "react";
import {
 Layers3, Code2, ShieldCheck, LayoutDashboard, FolderKanban, Sparkles, FileSearch, FileText,
 Target, ShieldAlert, ListTodo, Users, Library, Files, ChartNoAxesCombined,
 History, Settings, Bell, Search, Plus, ChevronDown, Menu, X, ArrowUpRight,
 ArrowRight, CheckCircle2, AlertTriangle, Clock3, Upload, Download, Copy,
 MoreHorizontal, Filter, CalendarDays, CircleHelp, Moon, Sun, Check, Zap,
 TrendingUp, MessageSquare, Eye, Trash2, Pencil, Send, FileUp, Globe,
 SlidersHorizontal, LockKeyhole, UserRound, Building2, ExternalLink, MessageCircle} from "lucide-react";

const nav = [
 {label:"OVERVIEW",items:[["Dashboard","/dashboard",LayoutDashboard],["Projects","/projects",FolderKanban],["New Analysis","/analyze",Sparkles]]},
 {label:"INTELLIGENCE",items:[["Requirements","/requirements",FileSearch],["Brief Builder","/brief-builder",FileText],["Scope Management","/scope",Target],["Risk Analysis","/risk-analysis",ShieldAlert]]},
 {label:"EXECUTION",items:[["Task Planner","/task-planner",ListTodo],["Client Portal","/client-portal",Users],["Templates","/templates",Library],["Development Studio","/studio",Code2]]},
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
 const [selectedTemplate,setSelectedTemplate]=useState("");
  const [analysisResult,setAnalysisResult]=useState<any>(null);
  const [query,setQuery]=useState("");
 const [input,setInput]=useState("");
 const [uploaded,setUploaded]=useState("");
 const [selected,setSelected]=useState<string[]>(["User authentication","Dashboard analytics"]);
 const [brief,setBrief]=useState("PROJECT BRIEF\n\nProject objective: To be confirmed\n\nConfirmed requirements:\n• User authentication\n• Dashboard analytics\n\nTarget users: To be confirmed\nDeliverables: To be confirmed\nBudget: To be confirmed\nTimeline: To be confirmed\nAcceptance criteria: To be confirmed");
 const [dark,setDark]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [sent,setSent]=useState(false);
  const [saveFeedback,setSaveFeedback]=useState("");
const [liveProjects,setLiveProjects]=useState<any[]>([]);
const [projectsLoading,setProjectsLoading]=useState(true);

useEffect(()=>{
  let active=true;
  fetch("/api/projects")
    .then(async r=>{
      if(!r.ok) throw new Error("Unable to load projects");
      return r.json();
    })
    .then(data=>{if(active)setLiveProjects(data.projects||[]);})
    .catch(err=>console.error("Dashboard:",err))
    .finally(()=>{if(active)setProjectsLoading(false);});
  return ()=>{active=false;};
},[]);

  const [analysisError,setAnalysisError]=useState("");
  const [analyzing,setAnalyzing]=useState(false);
  const [discovery,setDiscovery]=useState<any>(null);
  const [translation,setTranslation]=useState<{original:string;english:string}|null>(null);
  const [translationBusy,setTranslationBusy]=useState(false);
  const [translationError,setTranslationError]=useState("");
  const [selectedFeatures,setSelectedFeatures]=useState<string[]>([]);
  const [customFeature,setCustomFeature]=useState("");
  const [clarificationAnswers,setClarificationAnswers]=useState<{question:string;answer:string}[]>([]);
  const [finalizing,setFinalizing]=useState(false);
  const [guidedStage,setGuidedStage]=useState<"idea"|"translation"|"features"|"clarify"|"review"|"complete">("idea");
  const [intakeFiles,setIntakeFiles]=useState<File[]>([]);
  const [referenceUrl,setReferenceUrl]=useState("");
  const [voiceLanguage,setVoiceLanguage]=useState("en-IN");
  const [voiceMessage,setVoiceMessage]=useState("");
  const [listening,setListening]=useState(false);

 const [notifications,setNotifications]=useState(true);
 const [tab,setTab]=useState("Overview");
 const [added,setAdded]=useState(false);
 const [severity,setSeverity]=useState("All");
 const [notes,setNotes]=useState("");
 const [approved,setApproved]=useState(false);
const [activeProjectId,setActiveProjectId]=useState("");
const [selectedProjectIds,setSelectedProjectIds]=useState<string[]>([]);
const [projectActionMessage,setProjectActionMessage]=useState("");
const [projectActionBusy,setProjectActionBusy]=useState(false);
const [selectedAnalysisId,setSelectedAnalysisId]=useState("");
const activeProject = liveProjects.find((p:any)=>p.id===activeProjectId) || liveProjects[0] || null;
useEffect(()=>{
  const pendingProject = sessionStorage.getItem("samanvaya_open_project");
  if (pendingProject) {
    setActiveProjectId(pendingProject);
    sessionStorage.removeItem("samanvaya_open_project");
  }
},[]);

const selectedSavedAnalysis = (activeProject?.analysisHistory || []).find((a:any)=>a.id===selectedAnalysisId);
const activeRecord = selectedSavedAnalysis || (
  analysisResult && analysisResult.projectId===activeProject?.id
    ? analysisResult
    : activeProject?.latestAnalysis
);
const projectAnalysis = activeRecord?.analysis || {};
const confirmedItems = Array.isArray(projectAnalysis.confirmed) ? projectAnalysis.confirmed : [];
const unclearItems = Array.isArray(projectAnalysis.unclear) ? projectAnalysis.unclear : [];
const missingItems = Array.isArray(projectAnalysis.missing) ? projectAnalysis.missing : [];
const projectQuestions = activeRecord?.prioritizedQuestions || activeRecord?.prioritized_questions || [];
const recommendations = Array.isArray(projectAnalysis.recommendations) ? projectAnalysis.recommendations : [];
const projectRisks = Array.isArray(projectAnalysis.risks) ? projectAnalysis.risks : [];
const projectTasks = Array.isArray(projectAnalysis.tasks) ? projectAnalysis.tasks : [];
const industryConsiderations = Array.isArray(projectAnalysis.industryConsiderations) ? projectAnalysis.industryConsiderations : [];
const projectChecklist = Array.isArray(activeRecord?.checklist) ? activeRecord.checklist : [];
const projectBriefText = activeRecord?.brief?.text || "";
const projectName = activeProject?.name || "No project selected";

const visibleProjects = liveProjects.filter((p:any)=>
  String(p.name || "").toLowerCase().includes(query.toLowerCase())
);

const toggleProjectSelection = (id:string) => {
  setSelectedProjectIds(current =>
    current.includes(id) ? current.filter(x=>x!==id) : [...current,id]
  );
};

const selectAllVisibleProjects = () => {
  const ids = visibleProjects.map((p:any)=>p.id);
  const allSelected = ids.length > 0 && ids.every((id:string)=>selectedProjectIds.includes(id));
  setSelectedProjectIds(current =>
    allSelected ? current.filter(id=>!ids.includes(id)) : [...new Set([...current,...ids])]
  );
};

const openProject = (id:string) => {
  setActiveProjectId(id);
  sessionStorage.setItem("samanvaya_open_project",id);
  window.location.href="/brief-builder";
};

const deleteOneProject = async (id:string) => {
  const project = liveProjects.find((p:any)=>p.id===id);
  if (!project || !window.confirm(
    `Delete "${project.name}" and its saved analyses and development history? This cannot be undone.`
  )) return;

  setProjectActionBusy(true);
  setProjectActionMessage("");

  try {
    const response = await fetch(`/api/projects/${id}`,{method:"DELETE"});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Project deletion failed.");

    setLiveProjects(current=>current.filter((p:any)=>p.id!==id));
    setSelectedProjectIds(current=>current.filter(x=>x!==id));
    if (activeProjectId===id) {
      const remaining = liveProjects.filter((p:any)=>p.id!==id);
      setActiveProjectId(remaining[0]?.id || "");
    }
    setProjectActionMessage(`"${project.name}" was deleted successfully.`);
  } catch (error) {
    setProjectActionMessage(error instanceof Error ? error.message : "Could not delete project.");
  } finally {
    setProjectActionBusy(false);
  }
};

const deleteSelectedProjects = async () => {
  const ids = selectedProjectIds.filter(id=>liveProjects.some((p:any)=>p.id===id));
  if (!ids.length) return;

  if (!window.confirm(
    `Delete ${ids.length} selected project(s), including their saved analyses and development history? This cannot be undone.`
  )) return;

  setProjectActionBusy(true);
  setProjectActionMessage("");

  const deleted:string[]=[];
  const failed:string[]=[];

  for (const id of ids) {
    try {
      const response=await fetch(`/api/projects/${id}`,{method:"DELETE"});
      const result=await response.json();
      if (!response.ok) throw new Error(result.error || "Deletion failed");
      deleted.push(id);
    } catch {
      failed.push(id);
    }
  }

  setLiveProjects(current=>current.filter((p:any)=>!deleted.includes(p.id)));
  setSelectedProjectIds(failed);

  if (deleted.includes(activeProjectId)) {
    const remaining=liveProjects.filter((p:any)=>!deleted.includes(p.id));
    setActiveProjectId(remaining[0]?.id || "");
  }

  setProjectActionMessage(
    failed.length
      ? `${deleted.length} deleted. ${failed.length} could not be deleted; they remain selected.`
      : `${deleted.length} project(s) deleted successfully.`
  );
  setProjectActionBusy(false);
};


useEffect(()=>{
  if(activeProject?.id && !activeProjectId) setActiveProjectId(activeProject.id);
},[activeProject?.id,activeProjectId]);

useEffect(()=>{
  setSelectedAnalysisId("");
},[activeProject?.id]);

useEffect(()=>{
  if(projectBriefText) setBrief(projectBriefText);
},[activeProject?.id,activeRecord?.id,activeRecord?.analysisId]);


 const addIntakeFiles=(files: FileList | File[])=>{
    const allowed=["image/jpeg","image/png","image/webp","application/pdf"];
    const accepted=Array.from(files).filter(f=>allowed.includes(f.type)&&f.size<=8*1024*1024);
    setIntakeFiles(current=>[...current,...accepted]
      .filter((f,i,a)=>a.findIndex(x=>x.name===f.name&&x.size===f.size)===i).slice(0,4));
  };

  const makeIntakeForm=(englishOverride?:string)=>{
    const form=new FormData();
    form.append("request",input.trim());
    if(englishOverride) form.append("englishRequest",englishOverride);
    form.append("referenceUrl",referenceUrl.trim());
    intakeFiles.forEach(file=>form.append("files",file));
    return form;
  };

  const toggleVoice=()=>{
    if(listening){
      try{(window as any).__samanvayaRecognition?.stop();}catch{}
      setVoiceMessage("Finishing this recording and translating it into English...");
      return;
    }

    if(translationBusy){
      setVoiceMessage("Please wait for the current translation to finish.");
      return;
    }

    const w=window as any;
    const Speech=w.SpeechRecognition||w.webkitSpeechRecognition;

    if(!Speech){
      setVoiceMessage("Voice input is not supported. Try Chrome.");
      return;
    }

    const recognition=new Speech();
    let spokenText="";

    recognition.lang=voiceLanguage;
    recognition.continuous=true;
    recognition.interimResults=false;

    recognition.onresult=(event:any)=>{
      for(let i=event.resultIndex;i<event.results.length;i++){
        if(event.results[i].isFinal){
          const phrase=event.results[i][0]?.transcript?.trim();
          if(phrase) spokenText=(spokenText+" "+phrase).trim();
        }
      }

      if(spokenText){
        setVoiceMessage("Speech captured. Keep speaking or stop to translate this segment.");
      }
    };

    recognition.onerror=(event:any)=>{
      setListening(false);
      (window as any).__samanvayaRecognition=null;
      setVoiceMessage(
        event.error==="not-allowed"
          ?"Microphone permission denied. Allow microphone access."
          :"Microphone error. Please try again."
      );
    };

    recognition.onend=async()=>{
      setListening(false);
      (window as any).__samanvayaRecognition=null;

      const segment=spokenText.trim();

      if(!segment){
        setVoiceMessage("No speech detected. Start recording and try again.");
        return;
      }

      setTranslationBusy(true);
      setTranslationError("");
      setVoiceMessage("Translating this recording into English...");

      try{
        const response=await fetch("/api/translate",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          credentials:"same-origin",
          body:JSON.stringify({text:segment})
        });

        const data=await response.json();

        if(!response.ok||!data.success){
          throw new Error(data.error||"Translation failed.");
        }

        const english=(data.englishText||"").trim();
        if(!english) throw new Error("Gemini returned an empty translation.");

        setInput(current=>[current.trim(),english].filter(Boolean).join("\n"));

        setTranslation(previous=>({
          original:[previous?.original||"",data.originalText||segment].filter(Boolean).join("\n"),
          english:[previous?.english||"",english].filter(Boolean).join("\n")
        }));

        setGuidedStage("idea");
        setVoiceMessage("English translation added. You can record another segment now.");

      }catch(error){
        const message=error instanceof Error?error.message:"Voice translation failed.";
        setTranslationError(message);
        setVoiceMessage("Translation failed. Please record that segment again.");
      }finally{
        setTranslationBusy(false);
      }
    };

    try{
      recognition.start();
      (window as any).__samanvayaRecognition=recognition;
      setListening(true);
      setVoiceMessage("Listening… speak in your selected language.");
    }catch{
      setListening(false);
      setVoiceMessage("Could not start microphone.");
    }
  };

  const runAnalysis=async()=>{
    if(input.trim().length<3 && intakeFiles.length===0 && !referenceUrl.trim()){
      setAnalysisError("Please describe your project in at least 3 characters.");
      return;
    }

    setAnalysisError("");
    setAnalysisResult(null);
    setDiscovery(null);
    setSelectedFeatures([]);
    setClarificationAnswers([]);
    setSent(false);

    if(!input.trim()){
      await continueToDiscovery("");
      return;
    }

    setTranslationBusy(true);
    setTranslationError("");
    setAnalyzing(false);

    try{
      const response=await fetch("/api/translate",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        credentials:"same-origin",
        body:JSON.stringify({text:input.trim()})
      });
      const data=await response.json();
      if(!response.ok || !data.success){
        throw new Error(data.error || "Translation failed. Please try again.");
      }
      setTranslation({
        original:data.originalText || input.trim(),
        english:data.englishText || ""
      });
      setGuidedStage("translation");
    }catch(error){
      setTranslationError(error instanceof Error?error.message:"Unable to translate your request.");
    }finally{
      setTranslationBusy(false);
    }
  };

  const continueToDiscovery=async(english:string)=>{
    setAnalyzing(true);
    setAnalysisError("");
    try{
      const response=await fetch("/api/discover",{
        method:"POST",
        body:makeIntakeForm(english)
      });
      const data=await response.json();
      if(!response.ok || !data.success){
        throw new Error(data.error || "Project discovery failed. Please try again.");
      }
      setDiscovery(data);
      setSelectedFeatures((data.recommendations||[])
        .filter((item:any)=>item.priority==="high")
        .map((item:any)=>item.title));
      setGuidedStage("features");
    }catch(error){
      setAnalysisError(error instanceof Error?error.message:"Unable to connect to discovery service.");
    }finally{
      setAnalyzing(false);
    }
  };

  const toggleFeature=(feature:string)=>{
    setSelectedFeatures(current=>
      current.includes(feature)?current.filter(item=>item!==feature):[...current,feature]
    );
  };

  const addCustomFeature=()=>{
    const feature=customFeature.trim();
    if(!feature)return;
    if(!selectedFeatures.some(item=>item.toLowerCase()===feature.toLowerCase())){
      setSelectedFeatures(current=>[...current,feature]);
    }
    setCustomFeature("");
  };

  const finalizeProject=async()=>{
    if(!selectedFeatures.length){
      setAnalysisError("Select at least one feature before continuing.");
      return;
    }

    setFinalizing(true);
    setAnalysisError("");

    try{
      const form=makeIntakeForm();
      if(translation?.english) form.append("englishRequest",translation.english);
      form.append("approvedFeatures",JSON.stringify(selectedFeatures));
      form.append("clarificationAnswers",JSON.stringify(clarificationAnswers));
      const response=await fetch("/api/finalize",{
        method:"POST",
        body:form
      });
      const data=await response.json();
      if(!response.ok || !data.success){
        throw new Error(data.error || "Project finalization failed.");
      }

      setAnalysisResult(data);
      setBrief(data.brief?.text || "");
      setActiveProjectId(data.projectId);
      setGuidedStage("complete");
      setSent(true);
      const projectsResponse=await fetch("/api/projects");
      if(projectsResponse.ok){
        const projectsData=await projectsResponse.json();
        setLiveProjects(projectsData.projects||[]);
      }
    }catch(error){
      setAnalysisError(error instanceof Error?error.message:"Unable to finalize the project.");
    }finally{
      setFinalizing(false);
    }
  };

  const saveProject=async()=>{
    if(!analysisResult?.projectId){
      setSaveFeedback("Run an analysis before saving a project.");
      return;
    }
    setSaveFeedback("Verifying saved project...");
    try{
      const response=await fetch("/api/projects");
      if(!response.ok) throw new Error("Could not verify the saved project.");
      const data=await response.json();
      const saved=(data.projects||[]).find((project:any)=>project.id===analysisResult.projectId);
      if(!saved) throw new Error("The project was not found in your workspace.");
      setLiveProjects(data.projects||[]);
      setActiveProjectId(saved.id);
      setSaveFeedback("Project saved successfully in your SAMANVAYA workspace.");
    }catch(error){
      setSaveFeedback(error instanceof Error?error.message:"Unable to verify project save.");
    }
  };

 const copy=(s:string)=>{
    navigator.clipboard.writeText(s);
    alert("Copied successfully");
  };

  const download=()=>{
    const blob=new Blob([brief],{type:"text/plain"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="samanvaya-project-brief.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  };
 const heading=({dashboard:"Dashboard",projects:"Projects",analyze:"New Analysis",requirements:"Requirement Intelligence","brief-builder":"Brief Builder",scope:"Scope Management","risk-analysis":"Risk Analysis","task-planner":"Task Planner","client-portal":"Client Portal",templates:"Project Templates",documents:"Document Intelligence",analytics:"Reports & Analytics",history:"Version History",settings:"Workspace Settings"} as Record<string,string>)[page]||"Dashboard";
 const subtitle=({dashboard:"Your project intelligence at a glance.",projects:"Organize and monitor all your project work.",analyze:"Turn a project request into structured intelligence.",requirements:"Understand what is known, unclear, missing or conflicting.", "brief-builder":"Create and refine evidence-backed project briefs.",scope:"Monitor changes and protect the agreed project scope.","risk-analysis":"Identify and review potential project risks.","task-planner":"Turn confirmed deliverables into an actionable plan.","client-portal":"Review project details and capture client decisions.",templates:"Start faster with structured project templates.",documents:"Bring your project documents into one review workspace.",analytics:"Understand project completeness and execution health.",history:"Track changes across project request versions.",settings:"Manage your account and workspace preferences."} as Record<string,string>)[page]||"Welcome to SAMANVAYA.";

 const card=(label:string,value:string,detail:string,icon:any,color:string)=><div className="metric-card"><div className={"metric-icon "+color}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
 const button=(label:string,action:()=>void,icon:any=Plus)=> <button className="action-btn" onClick={action}>{icon&&<icon.type/>}{label}</button>;

 const table=(headers:string[],rows:string[][])=><div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{j===0?<b>{v}</b>:v}</td>)}</tr>)}</tbody></table></div>;
 const status=(s:string)=><span className={"status-pill "+s.toLowerCase().replaceAll(" ","-")}>{s}</span>;
 const panel=(title:string,children:React.ReactNode,action?:React.ReactNode)=><section className="panel"><div className="panel-heading"><h3>{title}</h3>{action}</div>{children}</section>;

 return <div className="page-body">
  <div className="page-title"><div><div className="breadcrumb">WORKSPACE / {heading.toUpperCase()}</div><h1>{heading}</h1><p>{subtitle}</p></div><div className="title-actions">{page!=="settings"&&<button className="outline-btn" onClick={()=>alert("Demo action completed.")}><Download size={15}/> Export</button>}<button className="primary" onClick={()=>location.href="/analyze"}><Plus size={16}/> New analysis</button></div></div>

  

{page==="dashboard"&&<div style={{display:"grid",gap:25,color:"#172554"}}>
  <div style={{padding:"34px 32px",borderRadius:20,background:"linear-gradient(120deg,#101d40,#263e75 65%,#5369ad)",color:"white",display:"flex",justifyContent:"space-between",alignItems:"center",gap:20,flexWrap:"wrap",boxShadow:"0 15px 35px rgba(24,39,75,.16)"}}>
    <div>
      <div style={{fontSize:11,letterSpacing:2,fontWeight:800,color:"#b9c9f5"}}>SAMANVAYA WORKSPACE</div>
      <h1 style={{fontSize:32,fontWeight:850,letterSpacing:-1,margin:"12px 0 8px"}}>Build clarity. Deliver better.</h1>
      <p style={{color:"#dbe5ff",margin:0,fontSize:14}}>Your complete project command centre.</p>
    </div>
    <a href="/analyze" style={{background:"#fff",color:"#20376b",padding:"14px 21px",borderRadius:11,textDecoration:"none",fontWeight:800,whiteSpace:"nowrap"}}>＋ Create new project</a>
  </div>

  {projectsLoading?<div className="panel" style={{padding:30}}>Loading your workspace...</div>:<>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:15}}>
      {[
        ["TOTAL PROJECTS",liveProjects.length,"#304b91","◫"],
        ["ACTIVE PROJECTS",liveProjects.filter(p=>["active","in_progress","planning"].includes(String(p.status).toLowerCase())).length,"#087e8b","↗"],
        ["COMPLETED",liveProjects.filter(p=>String(p.status).toLowerCase()==="completed").length,"#13845c","✓"],
        ["NEEDS ATTENTION",liveProjects.filter(p=>(p.latestAnalysis?.analysis?.unclear?.length||0)+(p.latestAnalysis?.analysis?.missing?.length||0)>0).length,"#c47a22","!"]
      ].map(([label,value,color,symbol])=><div key={String(label)} style={{background:"#fff",padding:22,border:"1px solid #e7ebf2",borderRadius:16,boxShadow:"0 4px 16px rgba(20,35,70,.035)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontSize:10,fontWeight:800,letterSpacing:1,color:"#7c879b"}}>{label}</span>
          <span style={{background:"#f1f4fa",color:String(color),borderRadius:9,padding:"8px 11px",fontWeight:900}}>{symbol}</span>
        </div>
        <div style={{fontSize:36,fontWeight:850,color:String(color),marginTop:12}}>{value}</div>
      </div>)}
    </div>

    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1.7fr) minmax(260px,1fr)",gap:18}}>
      <section style={{background:"#fff",border:"1px solid #e7ebf2",borderRadius:17,padding:24,boxShadow:"0 4px 16px rgba(20,35,70,.035)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginBottom:19}}>
          <div><h2 style={{fontSize:19,fontWeight:850,margin:0}}>Your projects</h2><p style={{fontSize:12,color:"#8994a7",margin:"5px 0"}}>Latest activity in your workspace</p></div>
          <a href="/projects" style={{color:"#405ba1",fontWeight:800,fontSize:12,textDecoration:"none"}}>VIEW ALL →</a>
        </div>
        {liveProjects.length===0?<div style={{padding:"35px 10px",textAlign:"center",background:"#f7f9fc",borderRadius:13}}>
          <div style={{fontSize:35}}>✦</div>
          <h3 style={{fontSize:17}}>Your workspace starts here</h3>
          <p style={{fontSize:13,color:"#7b879a"}}>Create a project and let SAMANVAYA turn your idea into a structured plan.</p>
          <a href="/analyze" style={{color:"#405ba1",fontWeight:800}}>Start your first project →</a>
        </div>:liveProjects.slice(0,7).map(project=><div key={project.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,padding:"16px 2px",borderTop:"1px solid #edf0f5"}}>
          <div style={{minWidth:0}}>
            <div style={{fontWeight:750,fontSize:14,color:"#263654"}}>{project.name}</div>
            <div style={{fontSize:11,color:"#8994a7",marginTop:5}}>{new Date(project.created_at).toLocaleDateString()} · {project.latestAnalysis?"Analysis saved":"Analysis pending"}</div>
          </div>
          <span style={{padding:"6px 10px",background:"#eef2ff",color:"#4055a0",fontSize:10,fontWeight:800,borderRadius:20,whiteSpace:"nowrap"}}>{project.status||"Planning"}</span>
        </div>)}
      </section>

      <section style={{background:"#fff",border:"1px solid #e7ebf2",borderRadius:17,padding:24,boxShadow:"0 4px 16px rgba(20,35,70,.035)"}}>
        <h2 style={{fontSize:19,fontWeight:850,margin:"0 0 5px"}}>Project intelligence</h2>
        <p style={{fontSize:12,color:"#8994a7",margin:"0 0 15px"}}>Insights from your saved AI analyses</p>
        {[
          ["Confirmed requirements",liveProjects.reduce((n,p)=>n+(p.latestAnalysis?.analysis?.confirmed?.length||0),0),"#087e8b"],
          ["Items needing clarification",liveProjects.reduce((n,p)=>n+(p.latestAnalysis?.analysis?.unclear?.length||0),0),"#c47a22"],
          ["Missing decisions",liveProjects.reduce((n,p)=>n+(p.latestAnalysis?.analysis?.missing?.length||0),0),"#bd4965"]
        ].map(([label,value,color])=><div key={String(label)} style={{padding:"17px 0",borderTop:"1px solid #edf0f5"}}>
          <div style={{fontSize:12,color:"#758198"}}>{label}</div>
          <div style={{fontSize:29,fontWeight:850,color:String(color),marginTop:4}}>{value}</div>
        </div>)}
        <div style={{marginTop:12,padding:13,borderRadius:10,background:"#f3f6fc",fontSize:11,lineHeight:1.7,color:"#66758d"}}>All figures are calculated from projects saved in your workspace. Empty workspace figures remain zero until real project data exists.</div>
      </section>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:14}}>
      {[
        ["Project analysis","Turn client ideas into structured project specifications.","/analyze","✧"],
        ["Requirements","Review and organize project expectations.","/requirements","☷"],
        ["Brief builder","Create and edit professional project briefs.","/brief-builder","▤"],
        ["Task planning","Organize project work and milestones.","/task-planner","✓"]
      ].map(([title,description,url,symbol])=><a key={String(title)} href={String(url)} style={{padding:19,borderRadius:14,background:"#fff",border:"1px solid #e7ebf2",textDecoration:"none",color:"#263654"}}>
        <div style={{fontSize:22,color:"#5269aa"}}>{symbol}</div>
        <div style={{fontWeight:800,marginTop:11}}>{title}</div>
        <div style={{fontSize:12,color:"#8490a4",lineHeight:1.6,marginTop:5}}>{description}</div>
        <div style={{fontSize:12,color:"#405ba1",fontWeight:800,marginTop:12}}>Open module →</div>
      </a>)}
    </div>
  </>}
</div>}
{page==="projects"&&<div style={{display:"grid",gap:18}}>
  <div>
    <h2 style={{fontSize:25,fontWeight:800}}>Project portfolio</h2>
    <p className="muted">Manage, open and organize all projects saved in your workspace.</p>
  </div>

  <div className="metrics-grid">
    {card("Total projects",String(liveProjects.length),"Saved projects",<FolderKanban/>,"purple")}
    {card("Planning",String(liveProjects.filter((p:any)=>p.status==="planning").length),"Awaiting decisions",<Clock3/>,"orange")}
    {card("Completed",String(liveProjects.filter((p:any)=>p.status==="completed").length),"Closed projects",<CheckCircle2/>,"green")}
  </div>

  <div className="toolbar">
    <div className="searchbox">
      <Search/>
      <input placeholder="Search saved projects..." value={query} onChange={e=>setQuery(e.target.value)}/>
    </div>
    <a className="primary" href="/analyze">＋ New project</a>
  </div>

  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",padding:"14px 16px",background:"#fff",border:"1px solid #e5eaf2",borderRadius:12}}>
    <label style={{display:"flex",alignItems:"center",gap:9,fontWeight:700,fontSize:13,cursor:"pointer"}}>
      <input
        type="checkbox"
        checked={visibleProjects.length>0 && visibleProjects.every((p:any)=>selectedProjectIds.includes(p.id))}
        onChange={selectAllVisibleProjects}
        disabled={visibleProjects.length===0 || projectActionBusy}
      />
      Select all ({visibleProjects.length})
    </label>
    <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
      <span style={{fontSize:13,color:"#64748b"}}>{selectedProjectIds.length} selected</span>
      <button
        className="outline-btn"
        disabled={!selectedProjectIds.length || projectActionBusy}
        onClick={deleteSelectedProjects}
        style={{color:"#b42318",borderColor:"#f0b7b2",opacity:!selectedProjectIds.length || projectActionBusy?0.5:1}}
      >
        <Trash2 size={15}/> {projectActionBusy?"Deleting...":"Delete selected"}
      </button>
    </div>
  </div>

  {projectActionMessage&&
    <div role="status" style={{padding:13,borderRadius:10,background:"#f0f7ff",color:"#244b80",fontSize:13}}>
      {projectActionMessage}
    </div>
  }

  {projectsLoading
    ? <div className="panel" style={{padding:30}}>Loading your projects...</div>
    : visibleProjects.length===0
      ? <div className="panel" style={{padding:30}}>
          {liveProjects.length===0?"No saved projects yet. Start by analysing a client request.":"No projects match your search."}
        </div>
      : <div className="project-grid">
          {visibleProjects.map((p:any)=>{
            const isSelected=selectedProjectIds.includes(p.id);
            const isActive=activeProjectId===p.id;
            return <article className="project-card" key={p.id}
              style={{border:isSelected?"2px solid #6962dc":isActive?"2px solid #8a83ed":"1px solid #e5eaf2",position:"relative"}}
            >
              <div className="project-card-top">
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={isSelected}
                    onChange={()=>toggleProjectSelection(p.id)}
                  />
                  <div className="project-avatar">{p.name?.[0]||"P"}</div>
                </div>
                <span>{p.status}</span>
              </div>

              <h3>{p.name}</h3>
              <p>{p.description||"Project workspace"}</p>

              <div style={{fontSize:12,color:"#8490a4",marginTop:12}}>
                Created: {p.created_at?new Date(p.created_at).toLocaleDateString():"—"}
              </div>

              {p.latestAnalysis&&
                <small style={{display:"block",marginTop:12}}>
                  AI analysis saved · {p.latestAnalysis.analysis?.confirmed?.length||0} confirmed requirements
                </small>
              }

              {isActive&&
                <span style={{display:"inline-block",marginTop:10,fontSize:11,fontWeight:800,color:"#5146bd",background:"#f0efff",padding:"5px 9px",borderRadius:20}}>
                  ACTIVE PROJECT
                </span>
              }

              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:16}}>
                <button
                  className="outline-btn"
                  onClick={()=>setActiveProjectId(p.id)}
                  disabled={projectActionBusy}
                  style={{borderColor:isActive?"#766be0":"#dce2ec",color:isActive?"#5146bd":undefined}}
                >
                  {isActive?"Selected":"Select project"}
                </button>
                <button className="primary" onClick={()=>openProject(p.id)} disabled={projectActionBusy}>
                  <ExternalLink size={14}/> Open project
                </button>
                <button
                  className="outline-btn"
                  onClick={()=>deleteOneProject(p.id)}
                  disabled={projectActionBusy}
                  style={{color:"#b42318",borderColor:"#f0b7b2"}}
                >
                  <Trash2 size={14}/> Delete
                </button>
              </div>
            </article>;
          })}
        </div>
  }
</div>}{page==="analyze"&&<div className="analysis-layout">
    <div className="panel">
      <div className="panel-heading"><h3><Sparkles/> Request analyzer</h3><span className="status-pill in-progress">SAMANVAYA Intelligence</span></div>
      <label className="field-label">PROJECT REQUEST</label>
      <textarea
        className="large-textarea"
        placeholder="Describe the project, paste client requirements, or dictate. You can also paste an image here..."
        value={input}
        onChange={e=>setInput(e.target.value)}
        onPaste={e=>{
          const images=Array.from(e.clipboardData.items)
            .filter(item=>item.type.startsWith("image/"))
            .map(item=>item.getAsFile())
            .filter(Boolean) as File[];
          if(images.length){e.preventDefault();addIntakeFiles(images);}
        }}
      />
      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginTop:10}}>
        <label className="outline-btn" style={{cursor:"pointer"}}>
          <Upload size={15}/> Add images / PDF
          <input hidden type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={e=>{if(e.target.files)addIntakeFiles(e.target.files);e.currentTarget.value="";}}/>
        </label>
        <button type="button" className="outline-btn" onClick={toggleVoice}>
          {listening?"Stop voice input":"🎙 Voice to text"}
        </button>
        <select value={voiceLanguage} onChange={e=>setVoiceLanguage(e.target.value)} aria-label="Voice language"
          style={{padding:9,border:"1px solid #cbd5e1",borderRadius:8}}>
          <option value="en-IN">English (India)</option>
          <option value="te-IN">Telugu</option>
          <option value="hi-IN">Hindi</option>
          <option value="ta-IN">Tamil</option>
          <option value="kn-IN">Kannada</option>
          <option value="ml-IN">Malayalam</option>
          <option value="bn-IN">Bengali</option>
          <option value="mr-IN">Marathi</option>
          <option value="gu-IN">Gujarati</option>
          <option value="pa-IN">Punjabi</option>
          <option value="ur-IN">Urdu</option>
          <option value="es-ES">Spanish</option>
          <option value="fr-FR">French</option>
          <option value="de-DE">German</option>
          <option value="ar-SA">Arabic</option>
        </select>
      </div>
      {voiceMessage&&<small role="status" style={{display:"block",marginTop:6}}>{voiceMessage}</small>}
      <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();addIntakeFiles(e.dataTransfer.files);}}
        style={{marginTop:10,padding:12,border:"1px dashed #818cf8",borderRadius:10,fontSize:12}}>
        Drag and drop JPG, PNG, WEBP or PDF files here, or paste an image into the description.
        Maximum 4 files, 8 MB each.
      </div>
      {intakeFiles.length>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:9}}>
        {intakeFiles.map((file,index)=><span key={file.name+file.size}
          style={{padding:"6px 9px",background:"#eef2ff",borderRadius:8,fontSize:12,color:"#3730a3"}}>
          {file.name}
          <button type="button" onClick={()=>setIntakeFiles(current=>current.filter((_,i)=>i!==index))}> × </button>
        </span>)}
      </div>}
      <label className="field-label" style={{display:"block",marginTop:14}}>REFERENCE WEBSITE (OPTIONAL)</label>
      <input type="url" value={referenceUrl} onChange={e=>setReferenceUrl(e.target.value)}
        placeholder="https://example.com"
        style={{width:"100%",padding:11,border:"1px solid #cbd5e1",borderRadius:9}}/>
      <small style={{display:"block",marginTop:5}}>Reference URL is stored as a link; the website is not fetched.</small>
      <div className="field-footer">
        <span>{input.length} characters</span>
        <button className="text-link" onClick={()=>setInput("Build a modern website for my business with a contact form, responsive design, user authentication and an admin dashboard.")}>Use sample request</button>
      </div>
      <button className="primary full-btn" disabled={analyzing||translationBusy} onClick={runAnalysis}>
        <Sparkles size={16}/> {translationBusy?"Translating request...":"Translate request"}
      </button>
      {translationError&&<p role="alert" style={{color:"#dc2626",marginTop:12}}>{translationError}</p>}
      {guidedStage==="translation"&&translation&&<div style={{marginTop:24,padding:20,borderRadius:16,border:"1px solid #a5b4fc",display:"grid",gap:16}}>
        <div>
          <h3 style={{fontWeight:700,marginBottom:8}}>Original request</h3>
          <div style={{whiteSpace:"pre-wrap",padding:14,borderRadius:10,background:"rgba(148,163,184,0.10)"}}>{translation.original}</div>
        </div>
        <div>
          <h3 style={{fontWeight:700,marginBottom:8}}>English translation — review and edit</h3>
          <textarea
            value={translation.english}
            onChange={event=>setTranslation(current=>current?{...current,english:event.target.value}:current)}
            rows={6}
            style={{width:"100%",padding:14,borderRadius:10,border:"1px solid #a5b4fc",background:"transparent",color:"inherit",resize:"vertical"}}
          />
        </div>
        <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
          <button type="button" className="secondary" onClick={()=>setGuidedStage("idea")}>Back to original</button>
          <button type="button" className="primary" disabled={!translation.english.trim()||analyzing} onClick={()=>continueToDiscovery(translation.english.trim())}>
            {analyzing?"Preparing discovery...":"Continue to discovery"}
          </button>
        </div>
      </div>}
      {discovery&&guidedStage!=="complete"&&guidedStage!=="translation"&&<div style={{marginTop:24,display:"grid",gap:18}}>
        <div style={{padding:18,borderRadius:13,background:"#eef2ff",border:"1px solid #c7d2fe"}}>
          <div style={{fontSize:11,fontWeight:800,letterSpacing:1,color:"#4338ca"}}>PROJECT DISCOVERY</div>
          <h3 style={{fontSize:20,fontWeight:800,color:"#172554",margin:"8px 0"}}>{discovery.projectCategory}</h3>
          <p style={{fontSize:13,lineHeight:1.7,color:"#475569",margin:0}}>{discovery.projectSummary}</p>
        </div>

        <div>
          <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"center"}}>
            <h3 style={{margin:0,color:"#172554"}}>Choose the features you need</h3>
            <span style={{fontSize:12,color:"#64748b"}}>{selectedFeatures.length} selected</span>
          </div>
          <p style={{fontSize:13,color:"#64748b"}}>These are AI suggestions, not confirmed client requirements. Select only what belongs in your project.</p>
          <div style={{display:"grid",gap:10}}>
            {(discovery.recommendations||[]).map((feature:any,index:number)=>{
              const checked=selectedFeatures.includes(feature.title);
              return <label key={feature.title+"-"+index} style={{display:"flex",gap:12,alignItems:"flex-start",padding:14,borderRadius:12,border:checked?"2px solid #6366f1":"1px solid #e2e8f0",background:checked?"#eef2ff":"#fff",cursor:"pointer"}}>
                <input type="checkbox" checked={checked} onChange={()=>toggleFeature(feature.title)} style={{marginTop:4}}/>
                <span style={{flex:1}}>
                  <span style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
                    <strong style={{fontSize:14,color:"#1e293b"}}>{feature.title}</strong>
                    <small style={{color:"#64748b"}}>{feature.category} · {feature.priority} priority</small>
                  </span>
                  <span style={{display:"block",fontSize:12,lineHeight:1.6,color:"#64748b",marginTop:5}}>{feature.description}</span>
                </span>
              </label>;
            })}
          </div>
        </div>

        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <input value={customFeature} onChange={e=>setCustomFeature(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addCustomFeature();}}} placeholder="Add your own feature..." style={{flex:1,minWidth:180,padding:12,border:"1px solid #cbd5e1",borderRadius:9}}/>
          <button type="button" className="outline-btn" onClick={addCustomFeature}>Add feature</button>
        </div>

        {selectedFeatures.length>0&&<div style={{padding:14,borderRadius:11,background:"#f8fafc",border:"1px solid #e2e8f0"}}>
          <strong style={{fontSize:13,color:"#334155"}}>Your selected scope</strong>
          <div style={{display:"flex",gap:7,flexWrap:"wrap",marginTop:10}}>
            {selectedFeatures.map(feature=><button type="button" key={feature} onClick={()=>toggleFeature(feature)} title="Remove feature" style={{border:"1px solid #c7d2fe",background:"#eef2ff",color:"#3730a3",borderRadius:20,padding:"6px 10px",fontSize:12,cursor:"pointer"}}>{feature} ×</button>)}
          </div>
        </div>}

        <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
          <button type="button" className="outline-btn" onClick={()=>{setDiscovery(null);setGuidedStage("idea");setSelectedFeatures([]);}}>Start over</button>
          <button type="button" className="primary" disabled={!selectedFeatures.length} onClick={()=>setGuidedStage("review")}>Review selected scope <ArrowRight size={15}/></button>
        </div>

        {guidedStage==="review"&&<div style={{padding:18,borderRadius:13,border:"1px solid #a5b4fc",background:"#f8faff"}}>
          <h3 style={{margin:"0 0 8px",color:"#172554"}}>Review before finalizing</h3>
          <p style={{fontSize:13,color:"#64748b",lineHeight:1.6}}>The following features will be saved as user-approved scope. They will remain separate from evidence extracted from the original request.</p>
          <ul style={{paddingLeft:20,color:"#334155",fontSize:13,lineHeight:1.9}}>
            {selectedFeatures.map(feature=><li key={feature}>{feature}</li>)}
          </ul>
          <div style={{display:"grid",gap:12,marginTop:16}}>
            <strong style={{fontSize:13,color:"#334155"}}>Optional clarifications</strong>
            {(discovery.questions||[]).slice(0,4).map((question:string,index:number)=>{
              const existing=clarificationAnswers.find(item=>item.question===question)?.answer||"";
              return <label key={question} style={{display:"grid",gap:6,fontSize:12,color:"#475569"}}>
                {question}
                <input value={existing} onChange={e=>setClarificationAnswers(current=>[
                  ...current.filter(item=>item.question!==question),
                  ...(e.target.value.trim()?[{question,answer:e.target.value}]:[])
                ])} placeholder="Optional answer..." style={{padding:10,border:"1px solid #cbd5e1",borderRadius:8}}/>
              </label>;
            })}
          </div>
          <button type="button" className="primary full-btn" disabled={finalizing} onClick={finalizeProject} style={{marginTop:18}}>
            {finalizing?"Finalizing and saving...":"Confirm scope and create project"}
          </button>
        </div>}
      </div>}
      {analysisError&&<p className="error-message" role="alert">{analysisError}</p>}
      {analyzing&&<p className="muted">Asking SAMANVAYA to explore relevant features. No project is saved at this stage...</p>}
    </div>
    <div className="panel analyzer-side">
      <h3>What you'll receive</h3>
      {["Confirmed requirements with evidence","Unclear wording and ambiguities","Missing information checklist","Potential conflicts","Risk indicators","Prioritised client questions","Project brief"].map(x=><div className="feature-line" key={x}><CheckCircle2/>{x}</div>)}
      <div className="notice"><ShieldAlert/> Your original request is retained for evidence review.</div>
    </div>
    {analysisResult&&<div className="panel analysis-result">
      <h3><CheckCircle2/> Project analysis completed</h3>
      <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",margin:"14px 0"}}>
        <button className="primary" onClick={saveProject}>Save project</button>
        {saveFeedback&&<span role="status" style={{fontSize:13,color:"#166534"}}>{saveFeedback}</span>}
        <span style={{fontSize:12,color:"#64748b"}}>Analysis is automatically saved; this action verifies it in your workspace.</span>
      </div>
      <div className="metrics-grid">
        {card("Project ID",String(analysisResult.projectId||"Saved"),"Supabase record",<FolderKanban/>,"purple")}
        {card("Analysis ID",String(analysisResult.analysisId||"Saved"),"Saved analysis",<FileText/>,"blue")}
      </div>
      <h3>Analysis results</h3>
<div style={{display:"grid",gap:22,marginTop:24}}>
        <div>
          <div style={{fontSize:12,fontWeight:800,color:"#64748b",letterSpacing:1.5}}>PROJECT OVERVIEW</div>
          <h2 style={{fontSize:25,fontWeight:800,color:"#172554",margin:"8px 0"}}>{analysisResult.brief?.title || "Project analysis"}</h2>
          <p style={{color:"#526078",lineHeight:1.8}}>{analysisResult.originalRequest}</p>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12}}>
          {[
            ["Confirmed",analysisResult.analysis?.confirmed?.length||0,"#059669"],
            ["Needs clarification",analysisResult.analysis?.unclear?.length||0,"#d97706"],
            ["Missing decisions",analysisResult.analysis?.missing?.length||0,"#dc5670"],
            ["Client questions",analysisResult.prioritizedQuestions?.length||0,"#4f46e5"]
          ].map(([label,value,color])=><div key={String(label)} style={{padding:18,borderRadius:13,background:"#f8fafc",border:"1px solid #e2e8f0"}}>
            <div style={{fontSize:12,color:"#64748b"}}>{label}</div>
            <div style={{fontSize:29,fontWeight:800,color:String(color),marginTop:7}}>{value}</div>
          </div>)}
        </div>

        <section>
          <h3 style={{fontSize:18,fontWeight:800,color:"#172554"}}>Confirmed requirements</h3>
          {(analysisResult.analysis?.confirmed||[]).length===0?<p style={{color:"#64748b"}}>No requirements have been explicitly confirmed yet.</p>:
          (analysisResult.analysis.confirmed).map((item:any,i:number)=><div key={i} style={{padding:15,marginTop:9,border:"1px solid #d1fae5",borderRadius:12,background:"#f0fdf4"}}>
            <div style={{fontWeight:700,color:"#166534"}}>{item.requirement}</div>
            <div style={{fontSize:12,color:"#64748b",marginTop:7}}>Client evidence: “{item.evidence}”</div>
          </div>)}
        </section>

        <section>
          <h3 style={{fontSize:18,fontWeight:800,color:"#172554"}}>Requirements needing clarification</h3>
          {(analysisResult.analysis?.unclear||[]).map((item:any,i:number)=><div key={i} style={{padding:15,marginTop:9,border:"1px solid #fde68a",borderRadius:12,background:"#fffbeb"}}>
            <strong style={{color:"#92400e"}}>{item.requirement}</strong>
            <p style={{fontSize:13,color:"#64748b",marginBottom:0}}>{item.reason}</p>
          </div>)}
        </section>

        <section>
          <h3 style={{fontSize:18,fontWeight:800,color:"#172554"}}>Information still required</h3>
          <div style={{display:"grid",gap:8}}>
            {(analysisResult.analysis?.missing||[]).map((item:string,i:number)=><div key={i} style={{padding:12,borderRadius:9,background:"#fff1f2",color:"#9f1239",fontSize:14}}>• {item}</div>)}
          </div>
        </section>

        <section>
          <h3 style={{fontSize:18,fontWeight:800,color:"#172554"}}>Questions for the client</h3>
          {(analysisResult.prioritizedQuestions||[]).map((item:any,i:number)=><div key={i} style={{padding:14,marginTop:8,border:"1px solid #e2e8f0",borderRadius:11,background:"#fff"}}>
            <span style={{fontSize:10,fontWeight:800,color:item.priority==="high"?"#dc2626":"#4f46e5"}}>{String(item.priority||"normal").toUpperCase()} PRIORITY</span>
            <div style={{fontWeight:600,color:"#25334a",marginTop:5}}>{item.question}</div>
          </div>)}
        </section>

        <div style={{padding:20,borderRadius:14,background:"#eef2ff",border:"1px solid #c7d2fe"}}>
          <h3 style={{margin:"0 0 8px",color:"#312e81"}}>Your project brief is ready</h3>
          <p style={{fontSize:13,color:"#4338ca"}}>The generated brief has been transferred to the Brief Builder. Review and edit it before sharing.</p>
          <a href="/brief-builder" style={{display:"inline-block",background:"#3730a3",color:"#fff",padding:"11px 18px",borderRadius:9,textDecoration:"none",fontWeight:700}}>Open Brief Builder →</a>
        </div>
      </div>
    </div>}
  </div>} 

  {page==="requirements"&&<div style={{display:"grid",gap:18}}>
  <h2>Requirements management</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  <div className="metrics-grid">
    {card("Confirmed",String(confirmedItems.length),"Supported by client evidence",<CheckCircle2/>,"green")}
    {card("Unclear",String(unclearItems.length),"Needs clarification",<CircleHelp/>,"orange")}
    {card("Missing",String(missingItems.length),"Client decisions needed",<AlertTriangle/>,"red")}
    {card("Questions",String(projectQuestions.length),"Ready for client review",<MessageCircle/>,"purple")}
  </div>
  {panel("Confirmed requirements",confirmedItems.length?confirmedItems.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-number">{i+1}</div><div className="requirement-main"><b>{r.requirement}</b><p>Evidence: “{r.evidence}”</p></div>{status("Confirmed")}</div>):<p>No explicitly confirmed requirements in this project yet.</p>)}
  {panel("Requirements requiring clarification",unclearItems.length?unclearItems.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-number">{i+1}</div><div className="requirement-main"><b>{r.requirement}</b><p>{r.reason}</p><small>Evidence: {r.evidence}</small></div>{status("Unclear")}</div>):<p>No unclear requirements recorded.</p>)}
  {panel("Missing project decisions",missingItems.length?missingItems.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-number">{i+1}</div><div className="requirement-main"><b>{r}</b><p>Request clarification from the client.</p></div>{status("Missing")}</div>):<p>No missing decisions recorded.</p>)}
{panel("✨ Recommended improvements — review these suggestions",recommendations.length?recommendations.map((r:any,i:number)=><div className="requirement-row" key={i} style={{padding:16,marginBottom:10,border:"1px solid #c4b5fd",borderLeft:"5px solid #7c3aed",borderRadius:12,background:"linear-gradient(100deg,#f5f3ff,#fff 75%)"}}><div className="requirement-number" style={{background:"#ede9fe",color:"#6d28d9"}}>{i+1}</div><div className="requirement-main"><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><b style={{color:"#4c1d95"}}>{r.title}</b><span style={{fontSize:10,fontWeight:800,color:"#6d28d9",background:"#ede9fe",padding:"4px 8px",borderRadius:20}}>AI SUGGESTION</span></div><p style={{color:"#475569"}}>{r.description}</p><small style={{color:"#6d28d9"}}>{r.category} · {r.priority} priority · Not client-approved</small></div>{status("Suggestion")}</div>):<p>No additional recommendations were generated for this project.</p>)}
{panel("Industry considerations",industryConsiderations.length?industryConsiderations.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-number">{i+1}</div><div className="requirement-main"><b>{r.title}</b><p>{r.description}</p></div>{status("Review")}</div>):<p>No industry-specific considerations were returned.</p>)}
</div>}{page==="brief-builder"&&<div style={{display:"grid",gap:18}}>
  <h2>Project brief builder</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:16}}>
    {panel("Original client request",<p style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{activeProject?.original_request||"No original request available."}</p>)}
    {panel("Proposed project brief",<>
      <div className="editor-tools"><button onClick={()=>copy(brief)}><Copy/> Copy</button><button onClick={download}><Download/> Download</button><button onClick={()=>setBrief(brief+"\n\nAdditional notes: To be confirmed.")}><Plus/> Add section</button></div>
      <textarea className="brief-document" value={brief} onChange={e=>setBrief(e.target.value)} placeholder="Run an analysis to generate the proposed brief."/>
      <div className="field-footer">Edit before sharing. Suggested additions are proposals, not client-approved requirements.</div>
    </>)}
  </div>
  {panel("✨ Suggested additions — approval required",recommendations.length?recommendations.map((r:any,i:number)=><div className="requirement-row" key={i} style={{padding:16,marginBottom:10,border:"1px solid #c4b5fd",borderLeft:"5px solid #7c3aed",borderRadius:12,background:"linear-gradient(100deg,#f5f3ff,#fff 75%)"}}><div className="requirement-main"><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><b style={{color:"#4c1d95"}}>{r.title}</b><span style={{fontSize:10,fontWeight:800,color:"#6d28d9",background:"#ede9fe",padding:"4px 8px",borderRadius:20}}>AI SUGGESTION</span></div><p style={{color:"#475569"}}>{r.description}</p><small style={{color:"#6d28d9"}}>{r.category} · {r.priority} priority · Not client-approved</small></div>{status("Suggestion")}</div>):<p>No additional suggestions available.</p>)}
  <section style={{border:"1px solid #c7d2fe",borderRadius:18,overflow:"hidden",background:"#f8faff",marginTop:8}}>
    <div style={{padding:22,background:"linear-gradient(120deg,#111827,#312e81 65%,#4f46e5)",color:"#fff"}}>
      <div style={{fontSize:10,fontWeight:800,letterSpacing:2,color:"#c7d2fe"}}>SAMANVAYA · GENERATED PRODUCT CONCEPT</div>
      <h2 style={{fontSize:24,margin:"8px 0"}}>{projectName} — Live Dashboard Preview</h2>
      <p style={{fontSize:13,color:"#e0e7ff",margin:0}}>{projectAnalysis.projectSummary||"A visual concept generated from the analyzed project requirements."}</p>
      <div style={{display:"inline-block",marginTop:12,padding:"5px 10px",borderRadius:20,background:"#ffffff20",fontSize:11}}>Illustrative product preview · {projectAnalysis.projectCategory||"Project workspace"}</div>
    </div>
    <div style={{padding:18}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:12}}>
        {[
          ["Confirmed requirements",confirmedItems.length,"#059669"],
          ["Suggested features",recommendations.length,"#7c3aed"],
          ["Project risks",projectRisks.length,"#dc2626"],
          ["Open decisions",unclearItems.length+missingItems.length,"#d97706"]
        ].map(([label,value,color])=><div key={String(label)} style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:15}}>
          <div style={{fontSize:11,color:"#64748b"}}>{label}</div><div style={{fontSize:27,fontWeight:800,color:String(color),marginTop:5}}>{value}</div>
        </div>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:14,marginTop:16}}>
        <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:16}}>
          <b style={{color:"#172554"}}>Core capabilities</b>
          {(confirmedItems.slice(0,4).map((r:any)=>r.requirement).concat(recommendations.slice(0,3).map((r:any)=>r.title))).map((item:string,i:number)=><div key={i} style={{padding:"9px 0",borderBottom:"1px solid #f1f5f9",fontSize:12,color:"#475569"}}>{item}</div>)}
          {!confirmedItems.length&&!recommendations.length&&<p style={{fontSize:12,color:"#94a3b8"}}>Capabilities will appear after project analysis.</p>}
        </div>
        <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:16}}>
          <b style={{color:"#172554"}}>Operational watchlist</b>
          {projectRisks.slice(0,4).map((r:any,i:number)=><div key={i} style={{padding:"9px 0",borderBottom:"1px solid #f1f5f9"}}><div style={{fontSize:12,fontWeight:700,color:"#991b1b"}}>{r.title}</div><div style={{fontSize:11,color:"#64748b"}}>{r.impact} impact · {r.likelihood} likelihood</div></div>)}
          {!projectRisks.length&&<p style={{fontSize:12,color:"#94a3b8"}}>No generated risks to display.</p>}
        </div>
      </div>
      <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:16,marginTop:14}}>
        <b style={{color:"#172554"}}>Implementation roadmap</b>
        {(projectTasks.slice(0,5)).map((task:any,i:number)=><div key={i} style={{display:"flex",gap:12,padding:"11px 0",borderBottom:"1px solid #f1f5f9",alignItems:"flex-start"}}>
          <span style={{width:25,height:25,display:"grid",placeItems:"center",borderRadius:8,background:"#eef2ff",color:"#4338ca",fontWeight:800,fontSize:11}}>{i+1}</span>
          <div><b style={{fontSize:12,color:"#334155"}}>{task.title}</b><p style={{fontSize:11,color:"#64748b",margin:"3px 0"}}>{task.phase} · {task.priority} priority</p></div>
        </div>)}
        {!projectTasks.length&&<p style={{fontSize:12,color:"#94a3b8"}}>The project roadmap will appear after analysis.</p>}
      </div>
      <p style={{fontSize:11,color:"#64748b",margin:"14px 0 0"}}>This is a concept preview generated from the analysis, not a deployed or fully functional client application. Final screens and live data connections are defined during product design and development.</p>
    </div>
  </section>

  <div className="metrics-grid">
    {card("Confirmed details",String(activeRecord?.brief?.fields?.filter((f:any)=>f.confirmed).length||0),"Verified brief fields",<CheckCircle2/>,"green")}
    {card("Open decisions",String(missingItems.length+unclearItems.length),"Still needs client input",<AlertTriangle/>,"orange")}
    {card("Deliverables",String(activeRecord?.brief?.deliverables?.length||projectChecklist.length),"Extracted from analysis",<FileText/>,"blue")}
  </div>
</div>}{page==="scope"&&<div style={{display:"grid",gap:18}}>
  <h2>Project scope management</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  {panel("Original client request",<p style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{activeProject?.original_request||"No original request available."}</p>)}
  {panel("Included confirmed scope",confirmedItems.length?confirmedItems.map((r:any,i:number)=><div className="requirement-row" key={i}><b>{r.requirement}</b><span>{status("Confirmed")}</span></div>):<p>No confirmed scope items yet.</p>)}
  {panel("Proposed scope requiring approval",unclearItems.map((r:any,i:number)=><div className="requirement-row" key={i}><b>{r.requirement}</b><small>{r.reason}</small>{status("Review")}</div>))}
  {panel("AI-proposed scope additions — not approved",recommendations.length?recommendations.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-main"><b>{r.title}</b><p>{r.description}</p><small>{r.category}</small></div>{status("Suggestion")}</div>):<p>No proposed additions available.</p>)}
  {panel("Industry-specific scope considerations",industryConsiderations.length?industryConsiderations.map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-main"><b>{r.title}</b><p>{r.description}</p></div>{status("Review")}</div>):<p>No industry considerations available.</p>)}
  {panel("Decisions outside confirmed scope",missingItems.map((r:any,i:number)=><div className="requirement-row" key={i}><b>{r}</b>{status("Pending")}</div>))}
  <div className="notice"><AlertTriangle/> AI suggestions and missing decisions are not approved scope changes.</div>
</div>}{page==="risk-analysis"&&<div style={{display:"grid",gap:18}}>
  <h2>Project risk intelligence</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  <div className="metrics-grid">
    {card("Identified gaps",String(unclearItems.length+missingItems.length),"Potential project risks",<ShieldAlert/>,"red")}
    {card("Unclear requirements",String(unclearItems.length),"Scope uncertainty",<AlertTriangle/>,"orange")}
    {card("Missing decisions",String(missingItems.length),"Dependencies to resolve",<Clock3/>,"purple")}
  </div>
  {panel("AI-generated project risk register",projectRisks.length?projectRisks.map((r:any,i:number)=><div className="risk-row" key={i}><div className="risk-icon"><AlertTriangle/></div><div className="requirement-main"><b>{r.title}</b><p>{r.description}</p><small>Impact: {r.impact} · Likelihood: {r.likelihood}</small><p><b>Mitigation:</b> {r.mitigation}</p></div>{status(r.impact||"Review")}</div>):<p>No specific risks were returned by the analysis. Review unclear requirements and missing decisions before delivery.</p>)}
  {panel("Open decisions that may create delivery risks",[...unclearItems.map((r:any)=>({title:r.requirement,detail:r.reason})),...missingItems.map((r:any)=>({title:r,detail:"This decision has not been supplied by the client."}))].map((r:any,i:number)=><div className="requirement-row" key={i}><div className="requirement-main"><b>{r.title}</b><p>{r.detail}</p></div>{status("Review")}</div>))}
</div>}{page==="task-planner"&&<div style={{display:"grid",gap:18}}>
  <h2>Project task planner</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  {panel("Project deliverables",projectChecklist.length?projectChecklist.map((t:any,i:number)=><label className="task-row" key={t.id||i}><input type="checkbox" checked={selected.includes(t.id||t.deliverable)} onChange={()=>setSelected(old=>old.includes(t.id||t.deliverable)?old.filter(x=>x!==(t.id||t.deliverable)):[...old,t.id||t.deliverable])}/><div><b>{t.deliverable}</b><small>Source: confirmed client request</small></div><span className="priority">{selected.includes(t.id||t.deliverable)?"Completed":"Pending"}</span></label>):<p>No confirmed deliverables yet. Confirm requirements before creating execution tasks.</p>)}
  {panel("AI-generated implementation roadmap",projectTasks.length?projectTasks.map((t:any,i:number)=><div className="milestone" key={i}><span>{String(i+1).padStart(2,"0")}</span><div><b>{t.title}</b><p>{t.description}</p><small>Phase: {t.phase} · Priority: {t.priority}{t.dependsOn?.length?" · Depends on: "+t.dependsOn.join(", "):""}</small></div>{status(t.priority||"Planned")}</div>):<p>No project-specific tasks were generated. Re-run analysis to request an implementation roadmap.</p>)}
  {panel("Confirmed deliverables",projectChecklist.length?projectChecklist.map((t:any,i:number)=><div className="requirement-row" key={i}><b>{t.deliverable}</b>{status("Confirmed")}</div>):<p>No confirmed deliverables yet.</p>)}
  <div className="notice">Task suggestions are planning guidance. Completion tracking is currently session-only and is not saved as task records.</div>
</div>}{page==="client-portal"&&<div style={{display:"grid",gap:18}}>
  <h2>Client review and clarification</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  {panel("Project under review",<><h3>{projectName}</h3><p>{activeProject?.description||activeProject?.original_request}</p><span>{activeProject?.status||"Planning"}</span></>)}
  {panel("Questions awaiting client answers",projectQuestions.length?projectQuestions.map((q:any,i:number)=><div className="question-row" key={i}><b>{i+1}</b><div><p>{q.question}</p><small>Priority: {q.priority||"To be reviewed"} · {q.relatedTo||"Project clarification"}</small></div></div>):<p>No clarification questions are available for this project.</p>)}
  {panel("Project brief preview",<pre style={{whiteSpace:"pre-wrap",fontFamily:"inherit",lineHeight:1.7}}>{projectBriefText||"The project brief will appear here after analysis."}</pre>)}
  <div className="notice"><LockKeyhole/> This workspace view is internal. Public client sharing and persisted client responses have not yet been configured.</div>
</div>}{page==="templates"&&<div style={{display:"grid",gap:22}}>
  <div>
    <h2>Project template library</h2>
    <p style={{color:"#64748b"}}>Explore a template, review its suggested structure, then choose when to use it.</p>
  </div>
  <div className="toolbar">
    <div className="searchbox"><Search/><input placeholder="Find a template..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <select value={filter} onChange={e=>setFilter(e.target.value)}>
      <option>All</option><option>Website</option><option>Mobile</option><option>IoT</option><option>AI</option>
    </select>
  </div>
  <div className="template-grid">
    {templates.filter(t=>t.toLowerCase().includes(query.toLowerCase())&&(filter==="All"||t.toLowerCase().includes(filter.toLowerCase()))).map((t,i)=>
      <article className="template-card" key={t} style={{border:selectedTemplate===t?"2px solid #6366f1":undefined,background:selectedTemplate===t?"#eef2ff":"white"}}>
        <div className="template-icon"><Layers3/></div>
        <span className="eyebrow">PROJECT TEMPLATE {String(i+1).padStart(2,"0")}</span>
        <h3>{t}</h3>
        <p>Explore a structured starting point for requirements, architecture, deliverables and project risks.</p>
        <button className="outline-btn" onClick={()=>setSelectedTemplate(t)}>
          Preview template <ArrowRight/>
        </button>
      </article>
    )}
  </div>
  {selectedTemplate&&<div className="panel" style={{border:"1px solid #c7d2fe",background:"linear-gradient(135deg,#eef2ff,#ffffff 65%)",padding:24}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
      <div><span className="eyebrow" style={{color:"#4f46e5"}}>TEMPLATE PREVIEW</span><h2 style={{margin:"8px 0",color:"#1e1b4b"}}>{selectedTemplate}</h2></div>
      <button className="outline-btn" onClick={()=>setSelectedTemplate("")}>Close preview</button>
    </div>
    <p style={{color:"#475569",lineHeight:1.7}}>This template provides a starting structure. SAMANVAYA will analyze the actual client request and distinguish explicit requirements from proposed additions.</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,marginTop:18}}>
      {[
        ["Requirements","Functional needs, user roles and acceptance criteria"],
        ["Architecture","Core modules, integrations and data flow"],
        ["Deliverables","Development outputs and testing milestones"],
        ["Risk review","Security, operational and delivery considerations"],
        ["Client decisions","Budget, timeline, access and approval questions"],
        ["Implementation","Phased development roadmap and dependencies"]
      ].map(([title,detail])=><div key={title} style={{padding:16,borderRadius:12,background:"#fff",border:"1px solid #e0e7ff"}}>
        <b style={{color:"#312e81"}}>{title}</b><p style={{fontSize:13,color:"#64748b",marginBottom:0}}>{detail}</p>
      </div>)}
    </div>
    <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginTop:20}}>
      <button className="primary" onClick={()=>{
        const request="Project type: "+selectedTemplate+"\n\nPlease develop a complete project based on this template. Analyze the requirements, identify missing decisions, recommend project-specific features, risks, industry considerations and an implementation roadmap.\n\nClient requirements and project details:\n";
        setInput(request);
        window.location.href="/analyze";
      }}>Start with this template <ArrowRight/></button>
      <span style={{fontSize:12,color:"#64748b"}}>You will review and edit the request before running analysis.</span>
    </div>
  </div>}
</div>}{page==="documents"&&<>{panel("Document workspace",<><div className="upload-zone document-upload"><FileUp/><h3>Upload project documents</h3><p>Choose PDF, DOCX or TXT files for a future analysis workflow.</p><input type="file" multiple accept=".pdf,.doc,.docx,.txt" onChange={e=>setUploaded(Array.from(e.target.files||[]).map(f=>f.name).join(", "))}/>{uploaded&&<p className="success-message"><CheckCircle2/> Selected: {uploaded}</p>}</div></>)}{panel("Document intelligence capabilities",<div className="feature-grid-small">{["Requirement extraction","Cross-document comparison","Evidence references","Contradiction detection","Document summaries","Change tracking"].map(x=><div className="feature-line" key={x}><CheckCircle2/>{x}</div>)}</div>)}<div className="notice"><AlertTriangle/> File selection is implemented in the browser; document parsing and AI analysis require a future backend.</div></>}

  {page==="analytics"&&<div style={{display:"grid",gap:18}}>
  <h2>Project analytics</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  <div className="metrics-grid">
    {card("Confirmed requirements",String(confirmedItems.length),"From current project",<CheckCircle2/>,"green")}
    {card("Unclear requirements",String(unclearItems.length),"Needs client clarification",<CircleHelp/>,"orange")}
    {card("Missing decisions",String(missingItems.length),"Not yet specified",<AlertTriangle/>,"red")}
    {card("Deliverables",String(projectChecklist.length),"Confirmed work items",<FileText/>,"blue")}
  </div>
  {panel("Requirement distribution",<div className="bar-chart">{[
    ["Confirmed",confirmedItems.length],["Unclear",unclearItems.length],["Missing",missingItems.length]
  ].map(([name,value]:any)=><div className="bar-row" key={name}><span>{name}</span><div><i style={{width:((value/Math.max(confirmedItems.length+unclearItems.length+missingItems.length,1))*100)+"%"}}/></div><b>{value}</b></div>)}</div>)}
  {panel("Project health indicators",<><p>Evidence-backed requirements: {confirmedItems.length}</p><p>Clarification items: {unclearItems.length}</p><p>Outstanding decisions: {missingItems.length}</p><p>Generated deliverables: {projectChecklist.length}</p></>)}
</div>}{page==="history"&&<div style={{display:"grid",gap:18}}>
  <h2>Project history</h2>
  
<div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",padding:14,background:"#f1f5f9",borderRadius:12,marginBottom:18}}>
  <strong style={{fontSize:13,color:"#334155"}}>ACTIVE PROJECT</strong>
  <select value={activeProject?.id||""} onChange={e=>setActiveProjectId(e.target.value)} style={{padding:"10px 14px",border:"1px solid #cbd5e1",borderRadius:8,minWidth:220,background:"white",color:"#1e293b"}}>
    {liveProjects.length===0?<option value="">No saved projects yet</option>:liveProjects.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
  <span style={{fontSize:12,color:"#64748b"}}>{activeProject?.status||"Waiting for project"}</span>
</div>

  {panel("Project creation",<><h3>{projectName}</h3><p>Created: {activeProject?.created_at?new Date(activeProject.created_at).toLocaleString():"Not available"}</p><p>Last updated: {activeProject?.updated_at?new Date(activeProject.updated_at).toLocaleString():"Not available"}</p><p>Total saved versions: {activeProject?.analysisCount ?? 0}</p></>) }
  {panel("Complete analysis version history",(activeProject?.analysisHistory||[]).length?(activeProject.analysisHistory).map((version:any,index:number)=><div className="requirement-row" key={version.id}><div className="requirement-number">{index+1}</div><div className="requirement-main"><b>{index===0?"Latest analysis":`Analysis version ${index+1}`}</b><p>{version.created_at?new Date(version.created_at).toLocaleString():"Date unavailable"}</p><small>Confirmed: {version.analysis?.confirmed?.length||0} · Unclear: {version.analysis?.unclear?.length||0} · Missing: {version.analysis?.missing?.length||0}</small></div><button className="outline-btn" onClick={()=>setSelectedAnalysisId(version.id)}>{selectedAnalysisId===version.id?"Currently open":"Open this version"}</button></div>):<p>No saved analysis versions exist for this project yet.</p>)}
  {panel("Selected analysis",activeRecord?<><p>Analysis source: {activeRecord.source||"SAMANVAYA"}</p><p>Analysis date: {activeRecord.created_at?new Date(activeRecord.created_at).toLocaleString():activeRecord.generatedAt||"Current session"}</p><p>Confirmed requirements: {confirmedItems.length}</p><p>Clarification items: {unclearItems.length}</p><p>Missing decisions: {missingItems.length}</p><p>This version is active across Requirements, Brief Builder, Scope, Risk Analysis and Task Planner.</p></>:<p>No saved analysis found for this project.</p>)}
  {panel("Original request",<p style={{whiteSpace:"pre-wrap"}}>{activeProject?.original_request||"No request stored."}</p>)}
</div>}{page==="settings"&&<><div className="settings-layout"><div>{panel("Profile information",<><p> SAMANVAYA uses an anonymous workspace. No profile name or email address is collected.</p><p><b>Project team</b></p><p>Ankitha Panchagiri</p><p>Aduma Amulya</p><p>Alladi Shailendra</p></>)}{panel("Workspace preferences",<><div className="setting-row"><div><b>Dark appearance</b><small>Switch the workspace appearance</small></div><button className="outline-btn" onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}{dark?"Light mode":"Dark mode"}</button></div><div className="setting-row"><div><b>Email notifications</b><small>Receive workspace notifications</small></div><input type="checkbox" checked={notifications} onChange={e=>setNotifications(e.target.checked)}/></div></>)}{panel("Security and access",<><div className="feature-line"><LockKeyhole/> Password and authentication settings</div><div className="feature-line"><UserRound/> Workspace access and roles</div><button className="outline-btn" onClick={()=>alert("Demo security settings")}>Manage security</button></>)}</div><div>{panel("Workspace details",<><div className="settings-logo"><Layers3/></div><h3>SAMANVAYA Workspace</h3><p className="muted">Anonymous project workspace</p><div className="setting-row"><span>Saved projects</span><b>{liveProjects.length}</b></div><div className="setting-row"><span>Workspace access</span><b>Open</b></div></>)}</div></div></>}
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
