"use client";
import Link from "next/link";
import { useState } from "react";
import { Layers3, Mail, Lock, ArrowRight } from "lucide-react";

export default function Login() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  return <main className="auth-page"><Link href="/" className="logo"><Layers3/> briefready<span>.</span></Link><section className="auth-card"><span className="eyebrow">WELCOME BACK</span><h1>Sign in to your workspace.</h1><p>Continue turning project complexity into clarity.</p><form onSubmit={e=>{e.preventDefault();window.location.href="/dashboard";}}><label>Email address</label><div className="auth-input"><Mail/><input type="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div><label>Password</label><div className="auth-input"><Lock/><input type="password" required placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="primary auth-submit">Sign in <ArrowRight size={16}/></button></form><div className="auth-note">Demo frontend only. No real authentication is connected.</div><p className="auth-switch">New to BriefReady? <Link href="/signup">Create an account</Link></p></section><span className="auth-footer">THE ROSTERS · BRIEFREADY</span></main>;
}
