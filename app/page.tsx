'use client';
import ProjectPulse from '@/components/ProjectPulse';
import React from 'react';


import { Building2, Layers3, ShieldCheck, ChartNoAxesCombined } from 'lucide-react';
import { Button } from '@/components/ui/button';
import styles from './home.module.css';

export default function Home(){return <div className={styles.page}>
 
 <header className={styles.header}><a href="/" className={styles.brand}><span className={styles.logo}>P</span><span>palomite<span className={styles.brandSub}>PROJECT INTELLIGENCE</span></span></a><nav className={styles.nav}><a href="#projects">Your projects</a><a href="#approach">The workspace</a></nav><Button asChild variant="outline"><a href="/workspace">Open workspace</a></Button></header>
 <main><section className={styles.hero}><div className={styles.heroCopy}><span className={styles.eyebrow}><span/> CLARITY AT EVERY STAGE</span><h1>Project costs.<br/><em>Under control.</em></h1><p>Review vendor quotes, check available balances and manage pickup appointments across your projects.</p><div className={styles.heroActions}><Button asChild size="lg"><a href="/workspace">Open project overview</a></Button><span><ShieldCheck size={15}/> Secure account access</span></div></div><ProjectPulse/></section>
 <section className={styles.projects} id="projects"><div className={styles.sectionTitle}><div><span className={styles.eyebrow}>THREE DISTINCT WORKSPACES</span><h2>One place to stay in control.</h2></div><p>Each project has its own records,<br/>budgets and accountability.</p></div><div className={styles.cards}>{[{name:'Palomita Dental',type:'CONSTRUCTION FINANCE',text:'Budget clarity from first permit to final finish.',icon:Building2,id:'dental',number:'01'},{name:'Welby Storage',type:'CONSTRUCTION FINANCE',text:'Every commitment. Every cost. A clearer outlook.',icon:ChartNoAxesCombined,id:'welby',number:'02'},{name:'Palomita Layout',type:'ROOMS & EXECUTION',text:'Bring room activity and project progress into focus.',icon:Layers3,id:'layout',number:'03'}].map(p=><a className={styles.projectCard} href={'/workspace?project='+p.id} key={p.id}><div className={styles.cardTop}><span className={styles.cardIcon}><p.icon size={24}/></span><span>{p.number}</span></div><span className={styles.cardType}>{p.type}</span><h3>{p.name}</h3><p>{p.text}</p><div className={styles.cardBottom}>Open project</div></a>)}</div></section>
 <section className={styles.approach} id="approach"><span className={styles.eyebrow}>BUILT AROUND THE DETAILS</span><h2>Confidence comes<br/>from a clearer view.</h2><div className={styles.principles}><div><b>01</b><h3>Know your position</h3><p>Source budgets, actual spend and commitments stay connected.</p></div><div><b>02</b><h3>Keep work moving</h3><p>Capture expenses, decisions, issues and progress where they belong.</p></div><div><b>03</b><h3>Make the next call</h3><p>Filter project records and export the detail behind every view.</p></div></div></section></main>
 <footer className={styles.footer}><span>palomite<span>Project intelligence, thoughtfully connected.</span></span><a href="/workspace">Go to workspace</a></footer>
 </div>}
