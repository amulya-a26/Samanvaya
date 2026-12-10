"use client";
import Link from "next/link";
import { useState } from "react";
import { Layers3, User, Mail, Lock, ArrowRight } from "lucide-react";

export default function Signup() {
 const [name,setName]=useState("");const [email,setEmail]=useState("");const [password,setPassword]=useState("");
 return <main className="auth-page"><Link href="/" className="logo"><Layers3/> briefready<span>.</span></Link><section className="auth-card"><span className="eyebrow">CREATE YOUR WORKSPACE</span><h1>Let's build something clear.</h1><p>Create your BriefReady account to explore the platform.</p><form onSubmit={e=>{e.preventDefault();window.location.href="/dashboard";}}><label>Full name</label><div className="auth-input"><User/><input required placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/></div><label>Email address</label><div className="auth-input"><Mail/><input required type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div><label>Password</label><div className="auth-input"><Lock/><input required minLength={6} type="password" placeholder="At least 6 characters" value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="primary auth-submit">Create account <ArrowRight size={16}/></button></form><div className="auth-note">Demo frontend only. Account details are not saved.</div><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></section><span className="auth-footer">THE ROSTERS · BRIEFREADY</span></main>;
}
