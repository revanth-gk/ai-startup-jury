"use client";

import Link from "next/link";
import { ArrowRight, Activity, ShieldAlert, Cpu } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col p-8 md:p-16 bg-background relative overflow-hidden">
      
      <div className="z-10 max-w-5xl mt-20">
        <div className="mb-12 border-l-4 border-primary pl-4 py-1">
          <span className="text-xs uppercase font-mono tracking-widest text-primary block mb-2">System Initialized</span>
          <span className="text-sm font-mono text-muted-foreground uppercase">Protocol: Due Diligence // V1.0</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-sans font-black tracking-tighter mb-8 uppercase leading-tight">
          Subject your startup <br />
          to <span className="text-primary border-b-4 border-primary">algorithmic scrutiny</span>
        </h1>
        
        <p className="text-lg font-mono text-muted-foreground mb-16 max-w-2xl leading-relaxed">
          The first AI-powered investment committee. Receive multi-perspective scrutiny, live viability scores, and professional due diligence reports in seconds.
        </p>

        <div className="flex flex-col md:flex-row gap-6 items-start mb-24 font-mono">
          <Link href="/boardroom">
            <button className="px-8 py-4 bg-primary text-primary-foreground text-sm font-bold uppercase tracking-widest flex items-center gap-4 hover:bg-white hover:text-black transition-colors">
              [ Initiate Evaluation ] <ArrowRight size={16} />
            </button>
          </Link>
          <button className="px-8 py-4 bg-transparent border border-border text-foreground text-sm font-bold uppercase tracking-widest hover:border-primary transition-colors">
            View Protocol Docs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left border-t border-border pt-12">
          <FeatureCard 
            icon={<Activity size={20} />}
            title="Real-time Scoring"
            description="Dynamic PMF, Risk, and Market Potential metrics that calculate instantaneously upon data entry."
          />
          <FeatureCard 
            icon={<ShieldAlert size={20} />}
            title="Stress Testing"
            description="Execute 'Kill My Startup' protocols to expose fatal flaws before capital deployment."
          />
          <FeatureCard 
            icon={<Cpu size={20} />}
            title="Multi-Agent Debate"
            description="Parallel cognitive processing by Investor, Auditor, and Mentor personas simulating a boardroom clash."
          />
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-8 left-8 z-10 flex flex-col gap-1 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
        <span>Venture Jury AI // Session Active</span>
        <span>Node: 0x48A9F // Status: Secure</span>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="w-10 h-10 bg-secondary flex items-center justify-center border border-border text-primary">
        {icon}
      </div>
      <h3 className="font-mono font-bold uppercase tracking-wide text-sm">{title}</h3>
      <p className="text-xs font-mono text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
