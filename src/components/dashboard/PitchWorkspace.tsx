"use client";

import { StartupIdea } from "@/types";
import { cn } from "@/lib/utils";
import { Skull, Activity } from "lucide-react";

interface PitchWorkspaceProps {
  idea: StartupIdea;
  onUpdate: (field: keyof StartupIdea, value: string) => void;
  onKillStartup: () => void;
  isAnalyzing: boolean;
}

export function PitchWorkspace({ idea, onUpdate, onKillStartup, isAnalyzing }: PitchWorkspaceProps) {
  return (
    <div className="flex flex-col gap-8 p-8 h-full overflow-y-auto">
      <div className="flex justify-between items-center border-b border-border pb-4">
        <h2 className="text-lg font-sans font-black uppercase tracking-widest">Pitch Data Entry</h2>
        <button 
          onClick={onKillStartup}
          className="flex items-center gap-2 px-4 py-2 bg-transparent hover:bg-destructive text-destructive hover:text-white border border-destructive transition-colors text-xs font-mono font-bold uppercase"
        >
          <Skull size={14} />
          [ Terminate Sequence ]
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono">
        <InputGroup 
          label="Startup Name" 
          value={idea.name} 
          onChange={(v) => onUpdate("name", v)} 
        />
        <InputGroup 
          label="Target Market" 
          value={idea.market} 
          onChange={(v) => onUpdate("market", v)} 
        />
        <InputGroup 
          label="The Problem" 
          value={idea.problem} 
          onChange={(v) => onUpdate("problem", v)} 
          textarea
        />
        <InputGroup 
          label="Your Solution" 
          value={idea.solution} 
          onChange={(v) => onUpdate("solution", v)} 
          textarea
        />
        <InputGroup 
          label="Business Model" 
          value={idea.businessModel} 
          onChange={(v) => onUpdate("businessModel", v)} 
          className="md:col-span-2"
        />
      </div>

      <div className="mt-8 p-6 bg-secondary border border-border">
        <div className="flex items-center gap-3 mb-2 font-mono">
          <Activity size={16} className={cn(isAnalyzing ? "text-primary animate-spin" : "text-muted-foreground")} />
          <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
            {isAnalyzing ? "Processing Matrix..." : "System Status: Idle"}
          </h3>
        </div>
        <p className="text-xs font-mono text-muted-foreground">
          Modify parameters above to re-trigger evaluation algorithm.
        </p>
      </div>
    </div>
  );
}

function InputGroup({ label, value, onChange, textarea, className }: { label: string, value: string, onChange: (v: string) => void, textarea?: boolean, className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest flex items-center gap-2">
        <span className="w-1.5 h-1.5 bg-primary/50 block" />
        {label}
      </label>
      {textarea ? (
        <textarea 
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-input border border-border px-4 py-3 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-none font-mono text-xs min-h-[120px] resize-none"
        />
      ) : (
        <input 
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-input border border-border px-4 py-3 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-none font-mono text-xs"
        />
      )}
    </div>
  );
}
