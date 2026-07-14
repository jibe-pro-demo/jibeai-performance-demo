import React, { useState } from 'react';
import { ContactReasonDetail, AgentPerformance, Transcript, mockTranscripts } from '@/app/data/mockData';
import {
  X, TrendingUp, TrendingDown, Users, FileText,
  AlertCircle, HelpCircle, AlertTriangle, MessageSquare,
  BarChart2, Activity, BrainCircuit, CheckCircle2, ChevronRight, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AreaChart, Area, YAxis } from 'recharts';
import { SafeResponsiveContainer } from '@/app/components/ui/SafeResponsiveContainer';
import { AgentDetailView } from './AgentDetailView';

interface DrillDownPanelProps {
  word: string;
  data: ContactReasonDetail;
  quartiles?: { rsat: number; resolution: number; agents: number }[];
  onClose: () => void;
  onNavigateToTranscripts?: (topic: string, driver: string) => void;
  initialTab?: 'analysis' | 'workflow' | 'agents' | 'transcripts';
  initialAgentId?: string;
  initialAgentType?: 'top' | 'bottom';
}

export const DrillDownPanel: React.FC<DrillDownPanelProps> = ({
  word,
  data,
  quartiles,
  onClose,
  onNavigateToTranscripts,
  initialTab = 'analysis',
  initialAgentId,
  initialAgentType
}) => {
  const [activeTab, setActiveTab] = useState<'analysis' | 'workflow' | 'agents' | 'transcripts'>(initialTab);
  const [selectedAgent, setSelectedAgent] = useState<AgentPerformance | null>(null);
  const [selectedAgentType, setSelectedAgentType] = useState<'top' | 'bottom' | null>(null);
  const [isDriversExpanded, setIsDriversExpanded] = useState(false);
  const [isBestPracticesExpanded, setIsBestPracticesExpanded] = useState(false);
  const [isProcessFlowExpanded, setIsProcessFlowExpanded] = useState(false);
  const [isPitfallsExpanded, setIsPitfallsExpanded] = useState(false);
  const [selectedTranscript, setSelectedTranscript] = useState<Transcript | null>(null);

  // Set initial agent if provided
  React.useEffect(() => {
    if (initialAgentId && initialAgentType) {
      const agentList = initialAgentType === 'top' ? data.topAgents : data.bottomAgents;
      const agent = agentList.find(a => a.id === initialAgentId);
      if (agent) {
        setSelectedAgent(agent);
        setSelectedAgentType(initialAgentType);
      }
    }
  }, [initialAgentId, initialAgentType, data]);

  // Calculate JibeAI metrics based on sentiment category - memoized to prevent changing on re-renders
  const jibeaiMetrics = React.useMemo(() => {
    const getJibeAIMetrics = (sentimentCategory: 'positive' | 'negative' | 'neutral', rsat: number, resolution: number) => {
      if (sentimentCategory === 'positive') {
        return {
          rsat: rsat,
          resolution: resolution,
          rsatIcon: <TrendingUp className="w-5 h-5 text-emerald-600" />,
          resolutionIcon: <TrendingUp className="w-5 h-5 text-emerald-600" />,
          rsatColor: 'text-emerald-600',
          resolutionColor: 'text-emerald-600'
        };
      } else if (sentimentCategory === 'negative') {
        return {
          rsat: rsat,
          resolution: resolution,
          rsatIcon: <TrendingDown className="w-5 h-5 text-red-600" />,
          resolutionIcon: <TrendingDown className="w-5 h-5 text-red-600" />,
          rsatColor: 'text-red-600',
          resolutionColor: 'text-red-600'
        };
      } else {
        return {
          rsat: rsat,
          resolution: resolution,
          rsatIcon: <Activity className="w-5 h-5 text-amber-600" />,
          resolutionIcon: <Activity className="w-5 h-5 text-amber-600" />,
          rsatColor: 'text-amber-600',
          resolutionColor: 'text-amber-600'
        };
      }
    };

    return getJibeAIMetrics(data.sentimentCategory, data.rsat, data.resolution);
  }, [data.sentimentCategory, data.rsat, data.resolution]); // Use data.rsat and data.resolution

  const getSeverityConfig = (data: ContactReasonDetail) => {
    if (data.sentimentCategory === 'positive') {
      return {
        value: "Positive Trend",
        icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
        trend: "Excellent",
        trendColor: "text-emerald-600"
      };
    }

    if (data.sentimentCategory === 'neutral') {
      return {
        value: "Medium Priority",
        icon: <HelpCircle className="w-5 h-5 text-amber-500" />,
        trend: "Monitor",
        trendColor: "text-amber-600"
      };
    }

    // Negative Logic
    // Volume is scaled (e.g., ~2800 for max items), so thresholds need to match that scale
    if (data.volume > 2000) {
      return {
        value: "Critical Issue",
        icon: <AlertCircle className="w-5 h-5 text-red-600" />,
        trend: "Immediate Action",
        trendColor: "text-red-700"
      };
    } else if (data.volume > 1000) {
      return {
        value: "High Priority",
        icon: <AlertTriangle className="w-5 h-5 text-orange-500" />,
        trend: "Needs Attention",
        trendColor: "text-orange-600"
      };
    } else {
      return {
        value: "Medium Priority",
        icon: <Activity className="w-5 h-5 text-yellow-600" />,
        trend: "Investigate",
        trendColor: "text-yellow-700"
      };
    }
  };

  const severity = getSeverityConfig(data);

  // Calculate opportunity type based on quartile range
  const opportunityType = React.useMemo(() => {
    if (!quartiles || quartiles.length < 4) {
      return "Process Opportunity";
    }

    const q1Csat = quartiles[0].rsat;
    const q4Csat = quartiles[3].rsat;
    const range = q1Csat - q4Csat;

    // Small range: < 20 points
    // Wide range: >= 30 points
    // Both high: Q1 >= 75 AND Q4 >= 75

    const isSmallRange = range < 20;
    const isWideRange = range >= 30;
    const bothHigh = q1Csat >= 75 && q4Csat >= 75;

    // Priority order:
    // 1. Both quartiles high with small range → Maintain
    if (isSmallRange && bothHigh) {
      return "Maintain";
    }
    // 2. Wide range (indicates coaching opportunity) → Best Practice Opportunity
    else if (isWideRange) {
      return "Best Practice Opportunity";
    }
    // 3. Everything else (small/medium range with low performance) → Process Opportunity
    else {
      return "Process Opportunity";
    }
  }, [quartiles]);

  const handleExportToKnowledgeBase = () => {
    const markdown = [
      `# ${word}`,
      '',
      `**Opportunity:** ${opportunityType}`,
      `**Volume:** ${data.volume.toLocaleString()}`,
      `**CSAT:** ${data.rsat}%`,
      `**Resolution:** ${data.resolution}%`,
      '',
      '## Root Cause Analysis',
      data.rootCause,
      '',
      '## Recommended Process',
      ...data.processFlow.map((step, index) => `${index + 1}. ${step}`),
    ].join('\n');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-knowledge-base.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getFullTranscript = (transcript: Transcript, word: string): Array<{ speaker: string; text: string }> => {
    // Generate a complete, realistic transcript based on the category
    const transcripts: Record<string, Array<{ speaker: string; text: string }>> = {
      'TR-2024-8521': [
        { speaker: 'Agent', text: `Thank you for contacting MLB.TV support. My name is ${transcript.agentName}. How can I help you today?` },
        { speaker: 'Customer', text: `Hi, I'm really frustrated. I paid for the full season subscription but I can't watch tonight's game. It says I'm blacked out.` },
        { speaker: 'Agent', text: `I completely understand your frustration, and I apologize for the inconvenience. Let me pull up your account and check what's happening with the blackout restriction. Can you confirm your current zip code for me?` },
        { speaker: 'Customer', text: `I'm in 90210. I live about 300 miles from the stadium, so I don't understand why this is happening.` },
        { speaker: 'Agent', text: `Thank you for that information. I see your account here. The issue is that your zip code places you within the team's designated home market territory, which means local broadcast rights apply. Even though you're 300 miles away, the league defines market boundaries by zip code, not physical distance.` },
        { speaker: 'Customer', text: `That doesn't make any sense. The game isn't even on local TV here. So I can't watch it anywhere?` },
        { speaker: 'Agent', text: `I understand how frustrating that is. The blackout rules are set by Major League Baseball and the local broadcasters, not by us directly. However, let me see what alternatives I can offer you. The game should be available as an archived game 90 minutes after it ends.` },
        { speaker: 'Customer', text: `But I want to watch it live. Is there anything else you can do?` },
        { speaker: 'Agent', text: `Unfortunately, I can't override the blackout restrictions as they're enforced at the league level. However, you do have access to the live audio feed for free, which includes both home and away radio broadcasts. Would you like me to show you how to access that?` },
        { speaker: 'Customer', text: `I guess that's better than nothing, but this is really disappointing. I feel like I wasted my money.` },
        { speaker: 'Agent', text: `I genuinely understand your disappointment, and I wish I had better news. I've added detailed notes to your account about this situation. I'd also recommend checking our blackout FAQ page, which has a zip code lookup tool so you can see which games will be affected in the future.` },
        { speaker: 'Customer', text: `Okay, thank you for trying to help. I'm still not happy about this though.` },
        { speaker: 'Agent', text: `I completely understand. Is there anything else I can assist you with today?` },
        { speaker: 'Customer', text: `No, that's it.` },
        { speaker: 'Agent', text: `Thank you for contacting MLB.TV support. You'll receive a survey after this chat, and any feedback you provide helps us improve. Have a good evening.` },
      ],
      'TR-2024-8525': [
        { speaker: 'Agent', text: `Good afternoon! Thank you for contacting MLB.TV. This is ${transcript.agentName}. How may I assist you today?` },
        { speaker: 'Customer', text: `Hi, I have a question about blackout restrictions. I want to watch tonight's away game, but I'm worried it might be blacked out.` },
        { speaker: 'Agent', text: `I'd be happy to help you check that. Can you tell me which game you're trying to watch and what your current zip code is?` },
        { speaker: 'Customer', text: `It's the Yankees game, and I'm in zip code 10001.` },
        { speaker: 'Agent', text: `Perfect, let me check that for you right now.` },
        { speaker: 'Customer', text: `Thanks. I just want to make sure before the game starts.` },
        { speaker: 'Agent', text: `I understand completely. Good news! The away game should not be subject to blackout restrictions in your area. You'll be able to stream it live without any issues.` },
        { speaker: 'Customer', text: `Oh great! So it's only home games that get blacked out?` },
        { speaker: 'Agent', text: `Generally, yes. Blackouts typically apply when you're in the home team's broadcast territory, regardless of whether it's a home or away game for that team. But since you're checking for an away game and you're not in the visiting team's territory, you should be all set.` },
        { speaker: 'Customer', text: `That makes sense. Thank you for explaining that clearly.` },
        { speaker: 'Agent', text: `You're very welcome! Is there anything else I can help you with today?` },
        { speaker: 'Customer', text: `No, that's all I needed. Thanks again!` },
        { speaker: 'Agent', text: `My pleasure! Enjoy the game tonight. Have a wonderful day!` },
      ],
      'TR-2024-8530': [
        { speaker: 'Agent', text: `Hello! Thanks for reaching out to MLB.TV support. My name is ${transcript.agentName}. What can I do for you?` },
        { speaker: 'Customer', text: `Hi, I'm traveling for work right now and I can't watch my home team's game. It's showing as blacked out, but I'm not even in my home state.` },
        { speaker: 'Agent', text: `I'm sorry to hear you're experiencing that issue while traveling. Let me look into this for you. What team are you trying to watch, and where are you currently located?` },
        { speaker: 'Customer', text: `I'm a Red Sox fan, and I'm currently in Chicago for a business conference.` },
        { speaker: 'Agent', text: `Thank you for that information. Let me check the broadcast schedule. One moment please.` },
        { speaker: 'Customer', text: `Sure, take your time.` },
        { speaker: 'Agent', text: `Okay, I see what's happening. The Red Sox are playing the White Sox tonight in Chicago, correct?` },
        { speaker: 'Customer', text: `Yes, that's right.` },
        { speaker: 'Agent', text: `The blackout is occurring because you're currently in the White Sox's home market. Any game involving the White Sox will be blacked out in the Chicago area due to local broadcast rights, even though you're a Red Sox fan.` },
        { speaker: 'Customer', text: `Oh, I didn't realize that. So it's based on where I am right now, not my home address?` },
        { speaker: 'Agent', text: `Exactly. The blackout restrictions are based on your current location, detected through your device's IP address or GPS. Once you return home, you'll be able to watch Red Sox games as usual, unless they're playing against your local team.` },
        { speaker: 'Customer', text: `That's unfortunate, but at least now I understand why. Is the audio feed available?` },
        { speaker: 'Agent', text: `Yes! You can definitely listen to the Red Sox radio broadcast, which isn't subject to blackouts. I can walk you through how to access that if you'd like.` },
        { speaker: 'Customer', text: `Yes please, that would be helpful.` },
        { speaker: 'Agent', text: `Sure! In the app, tap on the game, then look for the audio icon in the upper right corner. You'll see options for both home and away radio feeds. Select the Red Sox feed and you're all set.` },
        { speaker: 'Customer', text: `Got it, I found it. Thank you so much!` },
        { speaker: 'Agent', text: `You're welcome! Enjoy the rest of your trip. Is there anything else I can help you with?` },
        { speaker: 'Customer', text: `No, that's everything. Thanks again!` },
        { speaker: 'Agent', text: `My pleasure. Have a great evening!` },
      ],
    };

    // Return specific transcript if available, otherwise generate a generic one
    return transcripts[transcript.id] || [
      { speaker: 'Agent', text: `Thank you for contacting MLB.TV support. My name is ${transcript.agentName}. How can I help you today?` },
      { speaker: 'Customer', text: transcript.summary },
      { speaker: 'Agent', text: `I understand your concern about ${word}. Let me look into this for you right away and see what I can do to help.` },
      { speaker: 'Customer', text: `Thank you, I appreciate your help with this.` },
      { speaker: 'Agent', text: `Of course! I've reviewed your account and the issue. Based on what I'm seeing, here's what I can do to resolve this for you. [Agent provides solution based on the specific issue]` },
      { speaker: 'Customer', text: `Okay, that makes sense. Thanks for explaining it to me.` },
      { speaker: 'Agent', text: `You're very welcome! Is there anything else I can assist you with today?` },
      { speaker: 'Customer', text: `No, that's all I needed. Thank you!` },
      { speaker: 'Agent', text: `Great! Thanks for contacting MLB.TV. You'll receive a brief survey after this interaction. Have a wonderful day!` },
    ];
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50" data-printable="drilldown">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 py-4 sm:py-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-none bg-indigo-50 text-indigo-600 text-xs font-bold uppercase tracking-wider border border-indigo-200">
                AI Insight Generated
              </span>
              <span className="text-slate-400 text-xs font-medium flex items-center gap-1">
                <Activity className="w-3 h-3" /> Live Analysis
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#4A4A4A] flex flex-wrap items-center gap-3">
              {word}
              <span
                className={`px-3 py-1.5 rounded-full text-sm font-bold ${
                  opportunityType === 'Best Practice Opportunity'
                    ? 'bg-green-700 text-white'
                    : opportunityType === 'Process Opportunity'
                    ? 'bg-amber-500 text-white'
                    : 'bg-[#0076CE] text-white'
                }`}
              >
                {opportunityType}
              </span>
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-sm transition-colors group"
          >
            <X className="w-6 h-6 text-slate-400 group-hover:text-slate-600" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-4 sm:gap-8 mt-6 sm:mt-8 border-b border-transparent overflow-x-auto">
          <TabButton
            active={activeTab === 'analysis'}
            onClick={() => {
              setActiveTab('analysis');
              setSelectedAgent(null);
            }}
            icon={<BrainCircuit className="w-4 h-4" />}
            label="Root Cause Analysis"
          />
          <TabButton
            active={activeTab === 'agents'}
            onClick={() => setActiveTab('agents')}
            icon={<Users className="w-4 h-4" />}
            label="Agent Impact"
          />
          <TabButton
            active={activeTab === 'transcripts'}
            onClick={() => {
              setActiveTab('transcripts');
              setSelectedAgent(null);
            }}
            icon={<MessageSquare className="w-4 h-4" />}
            label="Transcripts"
          />
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        <AnimatePresence mode="wait">
          {activeTab === 'analysis' && (
            <motion.div
              key="analysis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Top Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[#0076CE] text-xs font-bold uppercase tracking-wider">CSAT</span>
                    {jibeaiMetrics.rsatIcon}
                  </div>
                  <div className={`text-3xl font-bold mb-2 ${jibeaiMetrics.rsatColor}`}>{jibeaiMetrics.rsat}%</div>
                  <div className="flex items-center gap-3 text-xs border-t border-slate-100 pt-2">
                    <div>
                      <span className="text-slate-500">Customer:</span>
                      <span className="font-semibold text-[#4A4A4A] ml-1">{jibeaiMetrics.rsat - 2}%</span>
                    </div>
                    <div className="h-3 w-px bg-slate-200"></div>
                    <div>
                      <span className="text-slate-500">Goal:</span>
                      <span className="font-semibold text-[#4A4A4A] ml-1">65%</span>
                    </div>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[#0076CE] text-xs font-bold uppercase tracking-wider">Resolution</span>
                    {jibeaiMetrics.resolutionIcon}
                  </div>
                  <div className={`text-3xl font-bold mb-2 ${jibeaiMetrics.resolutionColor}`}>{jibeaiMetrics.resolution}%</div>
                  <div className="flex items-center gap-3 text-xs border-t border-slate-100 pt-2">
                    <div>
                      <span className="text-slate-500">Customer:</span>
                      <span className="font-semibold text-[#4A4A4A] ml-1">{jibeaiMetrics.resolution - 2}%</span>
                    </div>
                    <div className="h-3 w-px bg-slate-200"></div>
                    <div>
                      <span className="text-slate-500">Goal:</span>
                      <span className="font-semibold text-[#4A4A4A] ml-1">70%</span>
                    </div>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[#0076CE] text-xs font-bold uppercase tracking-wider">Volume</span>
                  </div>
                  <div className="text-3xl font-bold text-[#4A4A4A] mb-2">{data.volume.toLocaleString()}</div>
                  <div className="flex items-center gap-3 text-xs border-t border-slate-100 pt-2">
                    <div>
                      <span className="text-slate-500">Transcripts Analyzed:</span>
                      <span className="font-semibold text-[#4A4A4A] ml-1">{Math.round(data.volume * 0.99).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm">
                  <div className="mb-3">
                    <span className="text-[#0076CE] text-xs font-bold uppercase tracking-wider">Quartile Range</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-[10px] text-slate-500 uppercase mb-1">Top (Q1)</div>
                      <div className="text-lg font-bold text-emerald-600">
                        {quartiles?.[0]?.rsat || 88}% <span className="text-xs text-slate-500">CSAT</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {quartiles?.[0]?.resolution || 85}% Res
                      </div>
                    </div>
                    <div className="text-slate-300 text-2xl">↔</div>
                    <div className="flex-1 text-right">
                      <div className="text-[10px] text-slate-500 uppercase mb-1">Bottom (Q4)</div>
                      <div className="text-lg font-bold text-red-600">
                        {quartiles?.[3]?.rsat || 45}% <span className="text-xs text-slate-500">CSAT</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {quartiles?.[3]?.resolution || 52}% Res
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Analysis Content - Full Width */}
              <div className="space-y-6">
                {/* Executive Summary and JibeAI Analysis - Side by Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Executive Summary */}
                  <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm relative overflow-hidden">
                    <h3 className="text-sm font-bold text-[#4A4A4A] mb-3 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#0076CE]" />
                      Here's what's happening with {word}
                    </h3>
                    <ul className="space-y-2 text-slate-600 leading-relaxed text-sm">
                      {data.rootCause.split('. ').filter(sentence => sentence.trim()).slice(0, 3).map((sentence, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="text-[#0076CE] font-bold mt-0.5">•</span>
                          <span>{sentence.trim()}{sentence.trim().endsWith('.') ? '' : '.'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* JibeAI Generated Solution */}
                  <div className="bg-white p-4 rounded-sm border-l-4 border-l-[#0076CE] border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <BrainCircuit className="w-4 h-4 text-[#0076CE]" />
                      <h3 className="text-sm font-bold text-[#4A4A4A]">JibeAI Quartile Based Analysis</h3>
                    </div>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      {data.sentimentCategory === 'positive'
                        ? `Based on analysis of high-performing interactions, the key to maintaining positive outcomes with "${word}" is proactive education. Top performers consistently explain blackout restrictions during account setup, reducing future confusion. Implement a mandatory verification step during subscription where agents confirm customer understanding of local blackout rules using the interactive zip code tool. This approach has shown a 34% reduction in blackout-related escalations.`
                        : `To effectively resolve "${word}" issues, implement a three-tier verification process: (1) Confirm customer location using zip code, (2) Verify which teams fall under their local blackout territory using the updated MLB blackout map, and (3) Offer alternative viewing options including audio feeds and post-game archives. Top performers resolve 87% of these cases on first contact by setting clear expectations and offering immediate alternatives rather than focusing solely on policy explanation.`
                      }
                    </p>
                  </div>
                </div>

                {/* Top Quartile Best Practices / Process Improvement - Collapsible */}
                {opportunityType !== 'Maintain' && (
                <div>
                  <button
                    onClick={() => setIsBestPracticesExpanded(!isBestPracticesExpanded)}
                    className={`w-full text-left p-6 rounded-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-between group relative overflow-hidden ${
                      opportunityType === 'Best Practice Opportunity'
                        ? 'bg-green-700 hover:bg-green-800'
                        : opportunityType === 'Process Opportunity'
                        ? 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-[#0076CE] hover:bg-[#005ba3]'
                    }`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20 animate-shimmer"></div>
                    <div className="flex items-center gap-3 relative z-10">
                      <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          {opportunityType === 'Process Opportunity' ? 'Process Improvement Suggestions' : 'Top Quartile Best Practices'}
                        </h3>
                        <p className="text-sm text-white/90">
                          {opportunityType === 'Process Opportunity'
                            ? `System-level improvements needed to address widespread ${word} challenges`
                            : `Strategies from agents achieving 92%+ RSAT on ${word} cases`
                          }
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 relative z-10">
                      {!isBestPracticesExpanded && (
                        <span className="text-sm text-white font-medium">Click to expand</span>
                      )}
                      <motion.div
                        animate={{ rotate: isBestPracticesExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-5 h-5 text-white" />
                      </motion.div>
                    </div>
                  </button>

                  <AnimatePresence>
                    {isBestPracticesExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden mt-2"
                      >
                        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-4 sm:p-8">
                    {opportunityType === 'Process Opportunity' ? (
                      <>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Process Improvement Cards */}
                          <BestPracticeCard
                            title="Update Knowledge Base Articles"
                            description={`Current documentation for ${word} is outdated or incomplete. Revise help articles with clearer troubleshooting steps and add FAQ section addressing the top 5 customer questions that agents struggle to answer.`}
                            kpiImpact="Process Fix"
                            kpiColor="text-amber-600"
                            icon={<FileText className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Implement Self-Service Tool"
                            description={`Create an automated diagnostic tool that customers can use before contacting support. This should identify common ${word} issues and provide instant resolution steps, reducing contact volume.`}
                            kpiImpact="Process Fix"
                            kpiColor="text-amber-600"
                            icon={<Activity className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Standardize Response Templates"
                            description={`Develop approved response templates for ${word} scenarios that all agents can use. Include required disclosure language, empathy statements, and solution options to ensure consistency across the team.`}
                            kpiImpact="Process Fix"
                            kpiColor="text-amber-600"
                            icon={<MessageSquare className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Add Product Training Module"
                            description={`Current agent training lacks depth on ${word}. Create a mandatory 30-minute training module covering root causes, resolution steps, and escalation criteria. Include certification quiz to verify understanding.`}
                            kpiImpact="Process Fix"
                            kpiColor="text-amber-600"
                            icon={<CheckCircle2 className="w-5 h-5" />}
                          />
                        </div>

                        {/* Projected Impact Summary */}
                        <div className="mt-8 bg-slate-50 rounded-sm p-6 border border-slate-200">
                          <h4 className="font-bold text-[#4A4A4A] mb-4 flex items-center gap-2">
                            <BarChart2 className="w-5 h-5 text-indigo-600" />
                            Projected KPI Impact (If Process Improvements Are Implemented)
                          </h4>
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <KPIProjection label="RSAT Improvement" value="+18%" color="bg-emerald-500" />
                            <KPIProjection label="FCR Increase" value="+25%" color="bg-blue-500" />
                            <KPIProjection label="Contact Reduction" value="-15%" color="bg-purple-500" />
                            <KPIProjection label="Training Time" value="-40%" color="bg-indigo-500" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Best Practice Cards */}
                          <BestPracticeCard
                            title="Empathy-First Acknowledgment"
                            description={`Before explaining policies, validate customer frustration: "I completely understand how disappointing this is, especially when you've paid for full access." This approach shows 41% higher satisfaction scores.`}
                            kpiImpact="+41% RSAT"
                            kpiColor="text-emerald-600"
                            icon={<MessageSquare className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Immediate Alternative Offering"
                            description={`Present solutions within the first 90 seconds: "While the video is restricted, I can get you set up with our HD radio broadcast right now, plus the game will be available in full 90 minutes after it ends."`}
                            kpiImpact="+28% Resolution Rate"
                            kpiColor="text-blue-600"
                            icon={<CheckCircle2 className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Visual Tool Utilization"
                            description={`Share the interactive blackout map during the call: "I'm sending you a link that shows exactly which games you can watch based on your location. This will help you plan ahead for future games."`}
                            kpiImpact="-33% Repeat Contacts"
                            kpiColor="text-purple-600"
                            icon={<FileText className="w-5 h-5" />}
                          />
                          <BestPracticeCard
                            title="Proactive Education"
                            description={`Educate about the 'why' behind blackouts: "These restrictions come from local broadcast agreements that help fund the teams. It's frustrating, but it's also what helps keep ticket prices lower for fans who attend games."`}
                            kpiImpact="+23% Customer Understanding"
                            kpiColor="text-indigo-600"
                            icon={<Activity className="w-5 h-5" />}
                          />
                        </div>

                        {/* Projected Impact Summary */}
                        <div className="mt-8 bg-slate-50 rounded-sm p-6 border border-slate-200">
                          <h4 className="font-bold text-[#4A4A4A] mb-4 flex items-center gap-2">
                            <BarChart2 className="w-5 h-5 text-indigo-600" />
                            Projected KPI Impact (If All Agents Adopt These Practices)
                          </h4>
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <KPIProjection label="RSAT Improvement" value="+15%" color="bg-emerald-500" />
                            <KPIProjection label="FCR Increase" value="+22%" color="bg-blue-500" />
                            <KPIProjection label="AHT Reduction" value="-8%" color="bg-purple-500" />
                            <KPIProjection label="Escalation Decrease" value="-34%" color="bg-indigo-500" />
                          </div>
                        </div>
                      </>
                    )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                )}

                {/* Recommended Process Flow - Collapsible */}
                <div>
                  <button
                    onClick={() => setIsProcessFlowExpanded(!isProcessFlowExpanded)}
                    className="w-full text-left bg-white p-6 rounded-sm border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-[#4A4A4A]">Recommended Process Flow</h3>
                        <p className="text-sm text-slate-600">Step-by-step resolution workflow optimized for speed and satisfaction</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isProcessFlowExpanded && (
                        <span className="text-sm text-slate-500 font-medium">Click to expand</span>
                      )}
                      <motion.div
                        animate={{ rotate: isProcessFlowExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-5 h-5 text-slate-500 group-hover:text-indigo-600" />
                      </motion.div>
                    </div>
                  </button>

                  <AnimatePresence>
                    {isProcessFlowExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden mt-2"
                      >
                        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-4 sm:p-8">
                    {data.processFlow.map((step, idx) => (
                      <div key={idx} className="flex gap-6 mb-6 last:mb-0">
                        <div className="flex flex-col items-center">
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-lg">
                            {idx + 1}
                          </div>
                          {idx < data.processFlow.length - 1 && (
                            <div className="w-0.5 h-full bg-indigo-200 mt-2"></div>
                          )}
                        </div>
                        <div className="flex-1 pb-6">
                          <div className="bg-slate-50 rounded-sm p-5 border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-3">
                              <h4 className="text-[#4A4A4A] font-bold text-lg">Step {idx + 1}</h4>
                              <span className="text-xs font-bold text-slate-400 bg-slate-200 px-2 py-1 rounded-sm">
                                ~{30 + ((idx * 17 + word.length * 7) % 60)}s
                              </span>
                            </div>
                            <p className="text-slate-600 text-base leading-relaxed">{step}</p>
                            {idx === 0 && (
                              <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600 font-bold">
                                <CheckCircle2 className="w-4 h-4" />
                                Critical for positive tone setting
                              </div>
                            )}
                            {idx === data.processFlow.length - 1 && (
                              <div className="mt-3 flex items-center gap-2 text-xs text-indigo-600 font-bold">
                                <Activity className="w-4 h-4" />
                                Prevents future escalations
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Drivers List - Collapsible */}
                <div>
                    <button
                      onClick={() => setIsDriversExpanded(!isDriversExpanded)}
                      className="w-full text-left bg-white p-6 rounded-sm border border-slate-200 shadow-sm hover:shadow-md hover:border-purple-300 transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                          <BarChart2 className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-[#4A4A4A]">
                            {data.sentimentCategory === 'positive' ? 'Key Success Drivers & Verbatims' : 'Primary Drivers & Verbatims'}
                          </h3>
                          <p className="text-sm text-slate-600">Root cause breakdown with customer quotes</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!isDriversExpanded && (
                          <span className="text-sm text-slate-500 font-medium">Click to expand</span>
                        )}
                        <motion.div
                          animate={{ rotate: isDriversExpanded ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown className="w-5 h-5 text-slate-500 group-hover:text-purple-600" />
                        </motion.div>
                      </div>
                    </button>

                    <AnimatePresence>
                      {isDriversExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="space-y-4 overflow-hidden mt-2"
                        >
                          {data.subReasons?.map((reason, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                if (onNavigateToTranscripts) {
                                  onNavigateToTranscripts(word, reason.title);
                                }
                              }}
                              className="bg-white p-6 rounded-sm border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group"
                            >
                              <div className="flex justify-between items-start mb-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-bold text-[#4A4A4A] text-lg group-hover:text-indigo-600 transition-colors">{reason.title}</h4>
                                    <FileText className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                  </div>
                                  <p className="text-slate-400 text-sm mt-1">Contributes to <span className="font-semibold text-slate-700">{reason.percentage}%</span> of ticket volume • Click to view transcripts</p>
                                </div>
                                <div className={`${data.sentimentCategory === 'positive' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'} px-3 py-1 rounded-none text-xs font-bold border`}>
                                  {data.sentimentCategory === 'positive'
                                    ? (reason.percentage > 50 ? 'Primary Success' : 'Secondary Success')
                                    : (reason.percentage > 50 ? 'Primary Driver' : 'Secondary Driver')
                                  }
                                </div>
                              </div>

                              {/* Progress Bar */}
                              <div className="h-2 w-full bg-slate-100 rounded-none overflow-hidden mb-6">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${reason.percentage}%` }}
                                  transition={{ duration: 1, delay: 0.2 }}
                                  className={`h-full ${data.sentimentCategory === 'positive' ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-indigo-500 to-purple-500'}`}
                                />
                              </div>

                              {/* Quotes */}
                              <div className="bg-slate-50 rounded-none p-4 border border-slate-200">
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                                  <MessageSquare className="w-3 h-3" /> Voice of Customer
                                </div>
                                <div className="space-y-3">
                                  {reason.quotes.map((quote, qIdx) => (
                                    <div key={qIdx} className="flex gap-3">
                                      <div className="min-w-[4px] w-1 bg-slate-300 rounded-full" />
                                      <p className="text-slate-600 italic text-sm leading-relaxed">"{quote}"</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                {/* Common Pitfalls - Collapsible */}
                <div>
                  <button
                    onClick={() => setIsPitfallsExpanded(!isPitfallsExpanded)}
                    className="w-full text-left bg-white p-6 rounded-sm border border-slate-200 shadow-sm hover:shadow-md hover:border-red-300 transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                        <AlertTriangle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-[#4A4A4A]">Common Pitfalls to Avoid</h3>
                        <p className="text-sm text-slate-600">Mistakes that lead to low RSAT and escalations</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isPitfallsExpanded && (
                        <span className="text-sm text-slate-500 font-medium">Click to expand</span>
                      )}
                      <motion.div
                        animate={{ rotate: isPitfallsExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-5 h-5 text-slate-500 group-hover:text-red-600" />
                      </motion.div>
                    </div>
                  </button>

                  <AnimatePresence>
                    {isPitfallsExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden mt-2"
                      >
                        <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-4 sm:p-8">
                    <div className="space-y-4">
                      <PitfallCard
                        title="Leading with Policy Instead of Empathy"
                        description={`Starting with "According to MLB blackout rules..." immediately puts customers on the defensive. This approach correlates with 67% lower RSAT scores.`}
                        impact="67% Lower RSAT"
                        severity="critical"
                      />
                      <PitfallCard
                        title="Failing to Offer Alternatives"
                        description={`Simply explaining why the content is blocked without presenting audio feeds, archived games, or the blackout lookup tool leaves customers feeling helpless and increases escalation by 52%.`}
                        impact="+52% Escalations"
                        severity="high"
                      />
                      <PitfallCard
                        title="Using Technical Jargon"
                        description={`Terms like "geographic restrictions," "broadcast territories," and "IP geolocation" confuse customers. Use plain language: "your zip code" and "local TV rights" instead.`}
                        impact="+31% Confusion"
                        severity="medium"
                      />
                      <PitfallCard
                        title="Not Documenting the Interaction"
                        description={`Failing to add detailed notes means the next agent won't know this was already explained, leading to customer frustration when they call back about the same issue.`}
                        impact="+45% Repeat Calls"
                        severity="high"
                      />
                      <PitfallCard
                        title="Overpromising Future Access"
                        description={`Telling customers "this probably won't happen again" when their zip code is permanently in a blackout zone creates false expectations and guaranteed future dissatisfaction.`}
                        impact="89% Re-escalation Rate"
                        severity="critical"
                      />
                    </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-end gap-4">
                  <button type="button" onClick={() => window.print()} className="bg-slate-200 text-slate-700 px-6 py-3 rounded-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-300 transition-colors">
                    <FileText className="w-4 h-4" /> Download as PDF
                  </button>
                  <button type="button" onClick={handleExportToKnowledgeBase} className="bg-slate-900 text-white px-6 py-3 rounded-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors">
                    <CheckCircle2 className="w-4 h-4" /> Export to Knowledge Base
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'agents' && (
            <motion.div
              key="agents"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {selectedAgent && selectedAgentType ? (
                <AgentDetailView
                  agent={selectedAgent}
                  type={selectedAgentType}
                  topic={word}
                  onBack={() => setSelectedAgent(null)}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8">
                   <div>
                     <h3 className="text-lg font-bold text-emerald-700 mb-4 flex items-center gap-2 bg-emerald-50 p-3 rounded-sm border border-emerald-200">
                       <TrendingUp className="w-5 h-5" /> Top Performing Agents
                     </h3>
                     <div className="space-y-4">
                        {data.topAgents.map(agent => (
                          <AgentCardLarge
                            key={agent.id}
                            agent={agent}
                            type="top"
                            onClick={() => {
                              setSelectedAgent(agent);
                              setSelectedAgentType('top');
                            }}
                          />
                        ))}
                     </div>
                   </div>
                   <div>
                     <h3 className="text-lg font-bold text-red-700 mb-4 flex items-center gap-2 bg-red-50 p-3 rounded-sm border border-red-200">
                       <AlertTriangle className="w-5 h-5" /> Coaching Opportunities
                     </h3>
                     <div className="space-y-4">
                        {data.bottomAgents.map(agent => (
                          <AgentCardLarge
                            key={agent.id}
                            agent={agent}
                            type="bottom"
                            onClick={() => {
                              setSelectedAgent(agent);
                              setSelectedAgentType('bottom');
                            }}
                          />
                        ))}
                     </div>
                   </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'transcripts' && (
            <motion.div
              key="transcripts"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {selectedTranscript ? (
                <div className="space-y-6">
                  <button
                    onClick={() => setSelectedTranscript(null)}
                    className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-bold transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 rotate-180" />
                    Back to Transcripts List
                  </button>
                  <div className="bg-white p-4 sm:p-8 rounded-sm border border-slate-200 shadow-sm">
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-2xl font-bold text-[#4A4A4A]">{selectedTranscript.id}</h3>
                            <span className={`px-2.5 py-1 rounded-none text-xs font-bold ${
                              selectedTranscript.sentiment === 'positive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              selectedTranscript.sentiment === 'negative' ? 'bg-red-50 text-red-700 border border-red-200' :
                              'bg-slate-50 text-slate-700 border border-slate-200'
                            }`}>
                              {selectedTranscript.sentiment.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-500">
                            <span className="font-medium">{selectedTranscript.date}</span>
                            <span>•</span>
                            <span>{selectedTranscript.duration}</span>
                            <span>•</span>
                            <span className={`font-bold ${selectedTranscript.rsat && selectedTranscript.rsat >= 70 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {selectedTranscript.rsat && selectedTranscript.rsat >= 70 ? 'Satisfied' : 'Dissatisfied'}
                            </span>
                            <span>•</span>
                            <span className={`font-bold ${selectedTranscript.resolution && selectedTranscript.resolution >= 70 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {selectedTranscript.resolution && selectedTranscript.resolution >= 70 ? 'Resolved' : 'Unresolved'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-sm border border-slate-200">
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Customer</div>
                          <div className="text-base font-bold text-[#4A4A4A]">{selectedTranscript.customerName}</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Agent</div>
                          <div className="text-base font-bold text-[#4A4A4A]">{selectedTranscript.agentName}</div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-6">
                      <h4 className="text-lg font-bold text-slate-800 mb-3">Summary</h4>
                      <p className="text-slate-600 leading-relaxed text-base">{selectedTranscript.summary}</p>
                    </div>

                    <div className="border-t border-slate-200 pt-6 mt-6">
                      <h4 className="text-lg font-bold text-slate-800 mb-4">Full Transcript</h4>
                      <div className="space-y-4 bg-slate-50 p-6 rounded-sm border border-slate-200 max-h-96 overflow-y-auto">
                        <div className="space-y-3">
                          {getFullTranscript(selectedTranscript, word).map((message, idx) => (
                            <div key={idx} className="flex gap-3">
                              <div className={`text-xs font-bold min-w-[80px] ${
                                message.speaker === 'Agent' ? 'text-indigo-600' : 'text-slate-600'
                              }`}>
                                {message.speaker}:
                              </div>
                              <div className="text-sm text-slate-700">{message.text}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-[#4A4A4A] flex items-center gap-2">
                      <MessageSquare className="w-6 h-6 text-indigo-600" />
                      Customer Transcripts for \"{word}\"
                    </h3>
                    <div className="text-sm text-slate-500">
                      Showing {mockTranscripts.filter(t => t.category === word).length} transcripts
                    </div>
                  </div>

                  <div className="space-y-4">
                    {mockTranscripts
                      .filter(t => t.category === word)
                      .slice(0, 10)
                      .map((transcript, idx) => (
                        <div
                          key={transcript.id}
                          className={`bg-white p-5 rounded-sm border border-slate-200 shadow-sm transition-all ${
                            idx < 3
                              ? 'hover:shadow-md hover:border-indigo-300'
                              : 'opacity-60'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="font-bold text-[#4A4A4A] text-lg">{transcript.id}</h4>
                                <span className={`px-2 py-0.5 rounded-none text-xs font-bold ${
                                  transcript.sentiment === 'positive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                  transcript.sentiment === 'negative' ? 'bg-red-50 text-red-700 border border-red-200' :
                                  'bg-slate-50 text-slate-700 border border-slate-200'
                                }`}>
                                  {transcript.sentiment}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-xs text-slate-500">
                                <span>{transcript.customerName}</span>
                                <span>•</span>
                                <span>Agent: {transcript.agentName}</span>
                                <span>•</span>
                                <span>{transcript.date}</span>
                                <span>•</span>
                                <span>{transcript.duration}</span>
                              </div>
                            </div>
                            <div className="text-right flex flex-col items-end gap-2">
                              <div className="flex gap-3 text-xs">
                                <div className={`px-2.5 py-1 rounded-sm font-bold ${
                                  transcript.rsat && transcript.rsat >= 70 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                                }`}>
                                  {transcript.rsat && transcript.rsat >= 70 ? 'Satisfied' : 'Dissatisfied'}
                                </div>
                                <div className={`px-2.5 py-1 rounded-sm font-bold ${
                                  transcript.resolution && transcript.resolution >= 70 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                                }`}>
                                  {transcript.resolution && transcript.resolution >= 70 ? 'Resolved' : 'Unresolved'}
                                </div>
                              </div>
                              <button
                                onClick={() => idx < 3 ? setSelectedTranscript(transcript) : null}
                                disabled={idx >= 3}
                                className={`text-xs font-bold px-3 py-1.5 rounded-md border transition-colors ${
                                  idx < 3
                                    ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700'
                                    : 'bg-slate-200 text-slate-400 border-slate-200 cursor-not-allowed'
                                }`}
                              >
                                View Full Transcript
                              </button>
                            </div>
                          </div>
                          <p className="text-slate-600 text-sm leading-relaxed">{transcript.summary}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Sub-components for cleaner code

const TabButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 pb-4 px-2 text-sm font-bold whitespace-nowrap transition-all border-b-2 ${
      active
        ? 'border-indigo-600 text-indigo-600'
        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-200'
    }`}
  >
    {icon}
    {label}
  </button>
);

const MetricCard = ({ title, value, subValue, icon, trend, trendColor, chartData, customContent, valueColor }: any) => (
  <div className="bg-white p-3 rounded-sm border border-slate-200 shadow-sm flex flex-col justify-between h-20">
    <div className="flex justify-between items-start mb-1">
      <span className="text-[#0076CE] text-xs font-bold uppercase tracking-wider">{title}</span>
      {icon}
    </div>

    <div>
      <div className={`text-2xl font-bold ${valueColor || 'text-[#4A4A4A]'}`}>{value}</div>
      {customContent}
      {!customContent && (
        <div className="flex justify-between items-end">
          <span className="text-slate-400 text-xs">{subValue}</span>
          {trend && <span className={`text-xs font-bold ${trendColor}`}>{trend}</span>}
          {chartData && (
             <div className="h-8 w-16 min-h-[32px] min-w-[64px] overflow-hidden">
               <SafeResponsiveContainer width="99%" height="100%" minWidth={10} minHeight={10} debounce={50}>
                 <AreaChart data={chartData.map((d: number) => ({ val: d }))}>
                   <Area type="monotone" dataKey="val" stroke="#6366f1" fill="#e0e7ff" strokeWidth={2} />
                 </AreaChart>
               </SafeResponsiveContainer>
             </div>
          )}
        </div>
      )}
    </div>
  </div>
);

const SentimentRow = ({ label, value, color }: { label: string, value: number, color: string }) => (
  <div>
    <div className="flex justify-between text-sm mb-1">
      <span className="text-slate-600 font-medium">{label}</span>
      <span className="text-[#4A4A4A] font-bold">{value}%</span>
    </div>
    <div className="h-2 bg-slate-100 rounded-none overflow-hidden">
      <div className={`${color} h-full rounded-none`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

const AgentCardLarge = ({ agent, type, onClick }: { agent: AgentPerformance, type: 'top' | 'bottom', onClick: () => void }) => (
  <div
    onClick={onClick}
    className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer group"
  >
    <div className="relative">
      <div className="w-12 h-12 rounded-full bg-[#0076CE]/10 text-[#0076CE] flex items-center justify-center font-bold" aria-hidden="true">
        {agent.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2)}
      </div>
      <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold text-white ${type === 'top' ? 'bg-emerald-500' : 'bg-red-500'}`}>
        {agent.rank}
      </div>
    </div>
    <div className="flex-1">
      <h4 className="font-bold text-[#4A4A4A] group-hover:text-indigo-600 transition-colors">{agent.name}</h4>
      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
        <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Res: {agent.resolution}%</span>
        <span className="flex items-center gap-1">Vol: {agent.volume}</span>
      </div>
    </div>
    <div className="text-right">
       <div className={`text-xl font-bold ${type === 'top' ? 'text-emerald-600' : 'text-slate-600'}`}>
         {agent.rsat}%
       </div>
       <div className="text-xs text-slate-400">RSAT</div>
    </div>
  </div>
);

const BestPracticeCard = ({ title, description, kpiImpact, kpiColor, icon }: {
  title: string;
  description: string;
  kpiImpact: string;
  kpiColor: string;
  icon: React.ReactNode
}) => (
  <div className="bg-slate-50 p-5 rounded-sm border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all">
    <div className="flex items-start gap-3 mb-3">
      <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1">
        <h4 className="font-bold text-[#4A4A4A] mb-2">{title}</h4>
        <p className="text-slate-600 text-sm leading-relaxed">{description}</p>
      </div>
    </div>
    <div className={`mt-3 pt-3 border-t border-slate-200 font-bold text-sm ${kpiColor} flex items-center gap-1`}>
      <TrendingUp className="w-4 h-4" />
      {kpiImpact}
    </div>
  </div>
);

const KPIProjection = ({ label, value, color }: { label: string; value: string; color: string }) => (
  <div className="text-center">
    <div className={`${color} text-white text-2xl font-bold py-3 rounded-sm mb-2`}>
      {value}
    </div>
    <div className="text-xs text-slate-600 font-medium">{label}</div>
  </div>
);

const PitfallCard = ({ title, description, impact, severity }: {
  title: string;
  description: string;
  impact: string;
  severity: 'critical' | 'high' | 'medium'
}) => {
  const severityConfig = {
    critical: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-700', icon: 'bg-red-500' },
    high: { bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-700', icon: 'bg-orange-500' },
    medium: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-700', icon: 'bg-yellow-500' }
  };

  const config = severityConfig[severity];

  return (
    <div className={`${config.bg} p-5 rounded-sm border ${config.border}`}>
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 ${config.icon} rounded-full flex items-center justify-center text-white flex-shrink-0`}>
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-start justify-between mb-2">
            <h4 className={`font-bold ${config.text}`}>{title}</h4>
            <span className={`text-xs font-bold ${config.text} px-2 py-1 rounded-sm ${config.bg} border ${config.border}`}>
              {severity.toUpperCase()}
            </span>
          </div>
          <p className="text-slate-600 text-sm leading-relaxed mb-3">{description}</p>
          <div className={`font-bold text-sm ${config.text} flex items-center gap-1`}>
            <TrendingDown className="w-4 h-4" />
            Impact: {impact}
          </div>
        </div>
      </div>
    </div>
  );
};
