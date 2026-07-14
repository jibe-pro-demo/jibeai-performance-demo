import React, { useState, useMemo } from 'react';
import { AgentPerformance } from '@/app/data/mockData';
import {
  ArrowLeft, MessageSquare, Clock, CheckCircle2,
  Star, AlertCircle, FileText
} from 'lucide-react';
import { format, subHours } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/app/components/ui/dialog";

interface AgentDetailViewProps {
  agent: AgentPerformance;
  topic: string;
  type: 'top' | 'bottom';
  onBack: () => void;
}

interface Interaction {
  id: string;
  date: Date;
  summary: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  duration: string;
  resolution: boolean;
  rsat: number; // This is now 0 or 1 for individual interactions (0 = Dissatisfied, 1 = Satisfied)
  transcript: string;
}

const DEMO_REFERENCE_DATE = new Date(2026, 6, 14, 12, 0, 0);

const hashSeed = (value: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const createSeededRandom = (seed: number) => {
  let state = seed || 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

export const AgentDetailView: React.FC<AgentDetailViewProps> = ({ agent, topic, type, onBack }) => {
  const [selectedInteraction, setSelectedInteraction] = useState<Interaction | null>(null);

  // Generate deterministic mock data for this agent + topic
  const data = useMemo(() => {
    const seed = hashSeed(`${agent.id}:${agent.name}:${topic}:${type}`);
    const random = createSeededRandom(seed);
    const displaySeed = seed % 100;

    const summary = type === 'top'
      ? `${agent.name} demonstrates exceptional empathy when handling "${topic}" inquiries. They consistently use the "Acknowledge & Validate" technique before moving to technical troubleshooting, which diffuses tension immediately. Their transcripts show a 40% higher usage of reassurance phrases like "I can certainly help with that" compared to the team average.`
      : `${agent.name} struggles with the technical nuances of "${topic}", often jumping to complex solutions before verifying basic account status. Transcripts reveal a pattern of "dead air" silence while searching for knowledge base articles, leading to customer frustration. There is a tendency to sound defensive when customers express dissatisfaction with the product.`;

    // Generate 12 interactions
    const interactions: Interaction[] = Array.from({ length: 12 }, (_, i) => {
      const isPositive = type === 'top' ? random() > 0.2 : random() > 0.7;
      const sentiment = isPositive ? 'positive' : (random() > 0.5 ? 'neutral' : 'negative');

      // Changed to binary satisfaction (0 or 1) for individual interactions
      const rsat = type === 'top'
        ? (isPositive ? 1 : (random() > 0.7 ? 1 : 0)) // Mostly satisfied for top
        : (sentiment === 'negative' ? 0 : (random() > 0.5 ? 1 : 0)); // Mostly dissatisfied for bottom

      const date = subHours(DEMO_REFERENCE_DATE, i * 5 + (seed % 10));
      const device = random() > 0.5 ? 'mobile' : 'desktop';
      const durationMinutes = Math.floor(random() * 10) + 5;
      const durationSeconds = Math.floor(random() * 60);
      const resolution = type === 'top' ? true : random() > 0.6;

      return {
        id: `INT-${10000 + i * 342 + displaySeed}`,
        date,
        summary: `Customer contacted regarding ${topic} issue on ${device}.`,
        sentiment,
        duration: `${durationMinutes}m ${durationSeconds}s`,
        resolution,
        rsat,
        transcript: generateTranscript(agent.name, topic, sentiment, date)
      };
    });

    return { summary, interactions };
  }, [agent, topic, type]);

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors font-medium mb-2 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Overview
      </button>

      {/* Header Section */}
      <div className="bg-white p-4 sm:p-6 rounded-sm border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-full border-2 border-slate-100 bg-[#0076CE]/10 text-[#0076CE] flex items-center justify-center text-xl font-bold" aria-hidden="true">
            {agent.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2)}
          </div>
          <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center text-sm font-bold text-white ${type === 'top' ? 'bg-emerald-500' : 'bg-red-500'}`}>
            {agent.rank}
          </div>
        </div>

        <div className="flex-1 w-full min-w-0">
          <div className="flex flex-col lg:flex-row lg:justify-between items-start gap-4">
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-[#4A4A4A]">{agent.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-slate-500 text-sm mt-1">
                <span className={`px-2 py-0.5 rounded-none text-xs font-bold uppercase ${type === 'top' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                  {type === 'top' ? 'Top Performer' : 'Needs Coaching'}
                </span>
                <span>•</span>
                <span>ID: AGT-{agent.id.padStart(4, '0')}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 text-left lg:text-right w-full lg:w-auto">
              <div>
                <div className="text-3xl font-bold text-[#4A4A4A]">{agent.rsat}%</div>
                <div className="text-xs text-slate-500 uppercase tracking-wider font-medium">Avg RSAT</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-[#4A4A4A]">{agent.resolution}%</div>
                <div className="text-xs text-slate-500 uppercase tracking-wider font-medium">Resolution</div>
              </div>
            </div>
          </div>

          <div className="mt-6 bg-slate-50 p-4 rounded-none border border-slate-200">
            <h3 className="text-sm font-bold text-[#4A4A4A] mb-2 flex items-center gap-2">
              {type === 'top' ? <Star className="w-4 h-4 text-emerald-500" /> : <AlertCircle className="w-4 h-4 text-red-500" />}
              {type === 'top' ? 'Success Analysis' : 'Performance Gap Analysis'}
            </h3>
            <p className="text-slate-700 text-sm leading-relaxed">
              {data.summary}
            </p>
          </div>
        </div>
      </div>

      {/* Interactions List */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <h3 className="font-bold text-[#4A4A4A] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-slate-500" />
            Recent Interactions: {topic}
          </h3>
          <span className="text-xs font-medium text-slate-500">
            Showing last {data.interactions.length} interactions
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <div className="col-span-2">Date / ID</div>
            <div className="col-span-1">RSAT</div>
            <div className="col-span-5">Summary</div>
            <div className="col-span-2">Stats</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          {data.interactions.map((interaction) => (
            <div key={interaction.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-4 sm:px-6 py-4 items-center hover:bg-indigo-50/30 transition-colors group">
              <div className="md:col-span-2">
                <div className="font-bold text-[#4A4A4A]">{format(interaction.date, 'MMM dd')}</div>
                <div className="text-xs text-slate-400 font-mono">{interaction.id}</div>
              </div>

              <div className="md:col-span-1">
                <div className={`text-xs font-bold uppercase ${
                  interaction.rsat === 1 ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {interaction.rsat === 1 ? 'Satisfied' : 'Dissatisfied'}
                </div>
              </div>

              <div className="md:col-span-5 min-w-0">
                <p className="text-sm text-slate-600 md:truncate md:pr-4">{interaction.summary}</p>
                <div className="flex gap-2 mt-1">
                  <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm ${
                    interaction.sentiment === 'positive' ? 'bg-emerald-100 text-emerald-700' :
                    interaction.sentiment === 'negative' ? 'bg-red-100 text-red-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {interaction.sentiment}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="flex flex-col gap-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {interaction.duration}
                  </span>
                  <span className={`flex items-center gap-1 ${interaction.resolution ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3 h-3" /> {interaction.resolution ? 'Resolved' : 'Open'}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2 md:text-right">
                <button
                  onClick={() => setSelectedInteraction(interaction)}
                  className="inline-flex w-full md:w-auto justify-center items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline px-2 py-2 md:py-1 rounded-sm hover:bg-indigo-50 transition-colors"
                >
                  <FileText className="w-3 h-3" />
                  View Transcript
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transcript Modal */}
      <InteractionModal
        isOpen={!!selectedInteraction}
        onClose={() => setSelectedInteraction(null)}
        interaction={selectedInteraction}
        agentName={agent.name}
      />
    </div>
  );
};

const InteractionModal = ({ isOpen, onClose, interaction, agentName }: { isOpen: boolean, onClose: () => void, interaction: Interaction | null, agentName: string }) => {
  if (!interaction) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-3xl max-h-[90vh] sm:max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-white border-slate-200">
        <DialogHeader className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mr-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold text-[#4A4A4A]">Transcript Review</DialogTitle>
                <DialogDescription className="text-slate-500 text-xs flex flex-wrap gap-x-3 gap-y-1 mt-1">
                  <span>ID: {interaction.id}</span>
                  <span>•</span>
                  <span>{format(interaction.date, 'PPpp')}</span>
                </DialogDescription>
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end">
              <span className={`text-lg font-bold ${
                interaction.rsat === 1 ? 'text-emerald-600' : 'text-red-600'
              }`}>
                RSAT: {interaction.rsat === 1 ? 'Satisfied' : 'Dissatisfied'}
              </span>
              <span className="text-xs text-slate-400">Customer Feedback Score</span>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-50">
          <div className="bg-white border border-slate-200 shadow-sm p-4 sm:p-8 max-w-2xl mx-auto space-y-6 font-mono text-sm">
            {interaction.transcript.split('\n').map((line, idx) => {
              const isAgent = line.startsWith('Agent:');
              const isSystem = line.startsWith('System:');

              if (isSystem) return <div key={idx} className="text-center text-xs text-slate-400 py-2 border-y border-slate-50 my-4 italic">{line}</div>;

              return (
                <div key={idx} className={`flex gap-2 sm:gap-4 ${isAgent ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${
                    isAgent ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {isAgent ? 'A' : 'C'}
                  </div>
                  <div className={`flex-1 min-w-0 p-3 rounded-lg break-words ${
                    isAgent
                      ? 'bg-indigo-50 text-slate-800 rounded-tr-none'
                      : 'bg-slate-100 text-slate-800 rounded-tl-none'
                  }`}>
                    <div className="font-bold text-xs mb-1 text-slate-500">{isAgent ? agentName : 'Customer'}</div>
                    <p>{line.replace(/^(Agent|Customer):/, '').trim()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const generateTranscript = (agentName: string, topic: string, sentiment: string, interactionDate: Date) => {
  const intro = `System: Chat started at ${format(interactionDate, 'HH:mm:ss')}
Agent: Hi, thank you for contacting support. My name is ${agentName}. How can I help you today?
Customer: Hi, I'm having issues with ${topic}. It's really frustrating.`;

  let body = '';

  if (sentiment === 'positive') {
    body = `Agent: I completely understand how frustrating that must be. I can certainly help you get that sorted out right away.
Customer: Thanks, I just want it to work.
Agent: I can see your account here. Let me just run a quick diagnostic... Okay, it looks like a simple configuration mismatch. I've sent a reset signal now.
Customer: Oh wow, it's working already! That was fast.
Agent: I'm glad to hear that! Is there anything else I can help you with regarding your account?
Customer: No that's it. You've been great, thanks!`;
  } else {
    body = `Agent: Okay. What seems to be the problem exactly?
Customer: It's just not loading. I've tried everything.
Agent: Did you try restarting your device?
Customer: Yes, three times. That's why I'm calling you.
Agent: Well I need you to try it again while I'm on the line.
Customer: This is a waste of time. Can I speak to a supervisor?
Agent: I'm just trying to follow the protocol. If you don't want to troubleshoot I can't help you.
Customer: This is ridiculous. I'm cancelling my service.`;
  }

  const outro = `Agent: Thank you for contacting us. Have a good day.
System: Chat ended.`;

  return `${intro}\n${body}\n${outro}`;
};
