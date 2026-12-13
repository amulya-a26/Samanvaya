import Link from "next/link";
import { ArrowRight, Sparkles, ShieldCheck, FileText, Layers3, CheckCircle2, Target, MessageSquare } from "lucide-react";

export default function Landing() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link href="/" className="logo"><Layers3/> samanvaya<span>.</span></Link>
        <div className="landing-links"><a href="#features">Features</a><a href="#workflow">How it works</a><a href="#about">About</a></div>
        <div className="landing-actions"><Link href="/dashboard">Explore</Link><Link className="primary" href="/dashboard">Get started <ArrowRight size={16}/></Link></div>
      </nav>
      <section className="landing-hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> PROJECT INTELLIGENCE PLATFORM</div>
          <h1>Turn project<br/>ambiguity into<br/><span>clarity.</span></h1>
          <p>Understand requirements. Detect hidden gaps. Manage scope. Build with confidence. SAMANVAYA transforms informal project requests into structured, reviewable project intelligence.</p>
          <div className="hero-buttons"><Link href="/dashboard" className="primary large">Start your workspace <ArrowRight size={17}/></Link><Link href="/dashboard" className="secondary">Explore demo</Link></div>
          <div className="trust"><ShieldCheck size={16}/> Evidence-backed. Human-reviewed. Transparent.</div>
        </div>
        <div className="landing-preview">
          <div className="preview-top"><b>Project intelligence</b><span className="live-tag">DEMO</span></div>
          <div className="preview-score"><div><small>REQUIREMENT COMPLETENESS</small><strong>72%</strong></div><div className="score-ring">72%</div></div>
          <div className="score-track"><span/></div>
          <div className="preview-stat"><span className="green-dot"/> Confirmed requirements <b>12</b></div>
          <div className="preview-stat"><span className="yellow-dot"/> Needs clarification <b>05</b></div>
          <div className="preview-stat"><span className="red-dot"/> Missing information <b>03</b></div>
          <div className="preview-alert"><Sparkles size={17}/> 3 important project risks identified</div>
          <div className="preview-bottom"><CheckCircle2 size={16}/> Every requirement remains traceable to its source.</div>
        </div>
      </section>
      <section className="landing-metrics"><div><b>14+</b><span>Product modules</span></div><div><b>360°</b><span>Project visibility</span></div><div><b>3-way</b><span>Requirement classification</span></div><div><b>100%</b><span>Human decision control</span></div></section>
      <section className="landing-section" id="features">
        <div className="center-heading"><span className="eyebrow">ONE PLATFORM. COMPLETE CLARITY.</span><h2>More than a project brief generator.</h2><p>A complete workspace for understanding, organizing and managing project requirements.</p></div>
        <div className="landing-features">
          <article><FileText/><h3>Requirement intelligence</h3><p>Classify requirements, identify ambiguity and connect every finding to its original evidence.</p></article>
          <article><Target/><h3>Scope protection</h3><p>Compare project versions, identify scope changes and understand their impact.</p></article>
          <article><ShieldCheck/><h3>Risk intelligence</h3><p>Discover potential technical, budget, timeline and dependency risks.</p></article>
          <article><MessageSquare/><h3>Client collaboration</h3><p>Prepare clarification questions and review decisions through a client-facing portal.</p></article>
        </div>
      </section>
      <section className="landing-workflow" id="workflow"><span className="eyebrow">HOW BRIEFREADY WORKS</span><h2>From first message<br/>to confident execution.</h2><div className="workflow-grid"><div><b>01</b><h3>Capture</h3><p>Paste a request or upload project documents.</p></div><div><b>02</b><h3>Understand</h3><p>Analyze requirements, evidence, conflicts and gaps.</p></div><div><b>03</b><h3>Organize</h3><p>Build briefs, tasks, timelines and risk reports.</p></div><div><b>04</b><h3>Collaborate</h3><p>Review, clarify and manage project changes.</p></div></div></section>
      <section className="landing-cta" id="about"><div><span className="eyebrow">BUILT BY THE ROSTERS</span><h2>Make clarity your<br/>first deliverable.</h2><p>Start building better-defined projects with SAMANVAYA.</p></div><Link href="/dashboard" className="primary large">Create account <ArrowRight size={17}/></Link></section>
      <footer className="landing-footer"><Link href="/" className="logo"><Layers3/> samanvaya<span>.</span></Link><p>Built by THE ROSTERS · Sreenidhi Institute of Science and Technology</p><span>© 2026 SAMANVAYA</span></footer>
    </main>
  );
}
