import React, { Suspense, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { overallMetrics, performanceHistory, wordCloudData, getReasonDetail } from '@/app/data/mockData';
import { ImpactQuadrantChart, csatData, resolutionData } from './ImpactQuadrantChart';
import { TrendingUp, TrendingDown, Minus, Activity, Calendar as CalendarIcon, Filter, Users, Building2, ChevronDown, Target, Sparkles, CheckCircle2, Award, Trophy, Star, Medal, ScatterChart, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, TooltipProps } from 'recharts';
import { SafeResponsiveContainer } from '@/app/components/ui/SafeResponsiveContainer';
import { differenceInCalendarDays, format, subDays, endOfDay } from 'date-fns';
import { DateRange } from "react-day-picker";
import { cn } from "@/app/components/ui/utils";
import { Button } from "@/app/components/ui/button";
import { Calendar } from "@/app/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/app/components/ui/popover";
import { motion, AnimatePresence } from 'motion/react';

const DrillDownPanel = React.lazy(() =>
  import('./DrillDownPanel').then(module => ({ default: module.DrillDownPanel }))
);

const DEMO_TODAY = new Date(2026, 5, 17);

const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-none shadow-lg border border-slate-200 min-w-[140px]">
        <p className="text-[#4A4A4A] text-sm font-medium mb-2">{label}</p>
        <div className="flex flex-col gap-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <span
                className="text-lg font-bold"
                style={{ color: entry.color }}
              >
                {entry.value}%
              </span>
              {/* Optional: Add label if needed, but per design image it's just the value */}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
};

export const Dashboard: React.FC<{ onNavigateToTranscripts?: (topic: string, driver: string) => void }> = ({ onNavigateToTranscripts }) => {
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(DEMO_TODAY, 6),
    to: new Date(DEMO_TODAY),
  });
  const [selectedBPO, setSelectedBPO] = useState<string>('all');
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [selectedContactReason, setSelectedContactReason] = useState<string>('all');
  const [contactReasonDrillDown, setContactReasonDrillDown] = useState<{
    topic: string;
    category: string;
  } | null>(null);
  const [chartMetricType, setChartMetricType] = useState<'csat' | 'resolution'>('csat');
  const [hoveredBadge, setHoveredBadge] = useState<{ name: string; type: string; x: number; y: number } | null>(null);

  const handleNavigateToTranscripts = (topic: string, driver: string) => {
    if (onNavigateToTranscripts) {
      onNavigateToTranscripts(topic, driver);
    }
  };

  const handleContactReasonClick = (topic: string, category: string) => {
    setContactReasonDrillDown({ topic, category });
  };

  const last30DaysHistory = useMemo(() => {
    // Get the last 30 entries from performanceHistory
    // Assuming performanceHistory is sorted by date ascending (oldest to newest)
    return performanceHistory.slice(-30);
  }, []);

  const selectedTrendHistory = useMemo(() => {
    if (!date?.from) return last30DaysHistory.slice(-14);

    const end = endOfDay(date.to ?? date.from);
    const history = performanceHistory
      .filter(item => new Date(item.fullDate) <= end)
      .slice(-14);

    return history.length > 0 ? history : last30DaysHistory.slice(-14);
  }, [date]);

  // Filtered metrics based on selected contact reason
  const filteredMetrics = useMemo(() => {
    if (selectedContactReason === 'all') {
      return {
        overallMetrics,
        interactions: 24532,
        surveyResponses: 18204,
        transcriptsUploaded: 23891,
        activeAgents: 544,
        quartiles: [
          { rsat: 88, resolution: 85, agents: 142 },
          { rsat: 82, resolution: 78, agents: 138 },
          { rsat: 58, resolution: 61, agents: 135 },
          { rsat: 45, resolution: 52, agents: 129 }
        ]
      };
    }

    // Get contact reason details
    const wordCloudItem = wordCloudData.find(item => item.text === selectedContactReason);
    if (!wordCloudItem) {
      return {
        overallMetrics,
        interactions: 24532,
        surveyResponses: 18204,
        transcriptsUploaded: 23891,
        activeAgents: 544,
        quartiles: [
          { rsat: 88, resolution: 85, agents: 142 },
          { rsat: 82, resolution: 78, agents: 138 },
          { rsat: 58, resolution: 61, agents: 135 },
          { rsat: 45, resolution: 52, agents: 129 }
        ]
      };
    }

    const baseVolume = Math.round(wordCloudItem.value * 28.5);

    // Get actual CSAT and Resolution values from the chart data - this is the source of truth
    const chartData = csatData.find(item => item.name === selectedContactReason);
    const rsatValue = chartData?.actualCsat || 64;
    const resolutionValue = chartData?.actualResolution || 65;

    const reasonDetail = getReasonDetail(selectedContactReason, 'CSAT', wordCloudItem.sentiment, baseVolume, rsatValue, resolutionValue);

    // Distribute 544 agents across quartiles based on contact reason performance
    // Better performing contact reasons have more agents in higher quartiles
    const isPositive = wordCloudItem.sentiment === 'positive';
    const agentDistribution = isPositive
      ? [150, 145, 130, 119] // More agents in top quartiles for positive
      : [120, 125, 140, 159]; // More agents in bottom quartiles for negative

    // Determine quartile ranges based on performance and type
    let quartiles;

    if (isPositive && rsatValue >= 78) {
      // Maintain: High performance with small range (both Q1 and Q4 high)
      quartiles = [
        { rsat: Math.min(95, rsatValue + 10), resolution: Math.min(95, resolutionValue + 8), agents: agentDistribution[0] },
        { rsat: Math.min(90, rsatValue + 5), resolution: Math.min(90, resolutionValue + 4), agents: agentDistribution[1] },
        { rsat: Math.max(75, rsatValue - 5), resolution: Math.max(75, resolutionValue - 4), agents: agentDistribution[2] },
        { rsat: Math.max(75, rsatValue - 8), resolution: Math.max(75, resolutionValue - 6), agents: agentDistribution[3] }
      ];
    } else if (!isPositive && rsatValue < 50) {
      // Best Practice Opportunity: Wide range (low Q4, decent Q1)
      quartiles = [
        { rsat: Math.min(95, rsatValue + 20), resolution: Math.min(95, resolutionValue + 15), agents: agentDistribution[0] },
        { rsat: Math.min(90, rsatValue + 10), resolution: Math.min(90, resolutionValue + 8), agents: agentDistribution[1] },
        { rsat: Math.max(40, rsatValue - 10), resolution: Math.max(45, resolutionValue - 8), agents: agentDistribution[2] },
        { rsat: Math.max(30, rsatValue - 20), resolution: Math.max(35, resolutionValue - 15), agents: agentDistribution[3] }
      ];
    } else {
      // Process Opportunity: Medium range, both quartiles relatively low
      quartiles = [
        { rsat: Math.min(95, rsatValue + 12), resolution: Math.min(95, resolutionValue + 10), agents: agentDistribution[0] },
        { rsat: Math.min(90, rsatValue + 6), resolution: Math.min(90, resolutionValue + 5), agents: agentDistribution[1] },
        { rsat: Math.max(40, rsatValue - 6), resolution: Math.max(45, resolutionValue - 5), agents: agentDistribution[2] },
        { rsat: Math.max(30, rsatValue - 12), resolution: Math.max(35, resolutionValue - 10), agents: agentDistribution[3] }
      ];
    }

    return {
      overallMetrics: [
        {
          title: 'CSAT Score',
          metrics: [
            { label: 'JibeAI Predicted', value: `${rsatValue}%`, change: 0.8, trend: 'up' as const },
            { label: 'Customer Actual', value: `${rsatValue - 2}%`, change: 1.2, trend: 'up' as const },
            { label: 'Goal', value: '65%', change: 0, trend: 'neutral' as const }
          ]
        },
        {
          title: 'Resolution Rate',
          metrics: [
            { label: 'JibeAI Predicted', value: `${resolutionValue}%`, change: -0.5, trend: 'down' as const },
            { label: 'Customer Actual', value: `${resolutionValue - 2}%`, change: 0.2, trend: 'neutral' as const },
            { label: 'Goal', value: '70%', change: 0, trend: 'neutral' as const }
          ]
        }
      ],
      interactions: Math.round(baseVolume * 0.8),
      surveyResponses: Math.round(baseVolume * 0.6),
      transcriptsUploaded: Math.round(baseVolume * 0.75),
      activeAgents: 544,
      quartiles
    };
  }, [selectedContactReason]);

  const scopedMetrics = useMemo(() => {
    const selectedDayCount = date?.from
      ? Math.max(1, differenceInCalendarDays(date.to ?? date.from, date.from) + 1)
      : 7;
    if (selectedBPO === 'all' && selectedTeam === 'all' && selectedDayCount === 7) return filteredMetrics;

    const bpoProfile = selectedBPO === 'intouch'
      ? { volume: 0.54, score: 2 }
      : selectedBPO === 'teleperformance'
        ? { volume: 0.46, score: -2 }
        : { volume: 1, score: 0 };
    const teamNumber = selectedTeam === 'all' ? 0 : Number(selectedTeam.replace('team', ''));
    const teamVolume = teamNumber === 0 ? 1 : 0.17 + teamNumber * 0.012;
    const teamScore = teamNumber === 0 ? 0 : teamNumber - 3;
    const volumeMultiplier = bpoProfile.volume * teamVolume * (selectedDayCount / 7);
    const scoreAdjustment = bpoProfile.score + teamScore;
    const adjustPercent = (value: string) => `${Math.max(0, Math.min(100, Math.round(parseFloat(value) + scoreAdjustment)))}%`;

    return {
      ...filteredMetrics,
      overallMetrics: filteredMetrics.overallMetrics.map(group => ({
        ...group,
        metrics: group.metrics.map((metric, index) => index === 2 ? metric : { ...metric, value: adjustPercent(String(metric.value)) })
      })),
      interactions: Math.max(1, Math.round(filteredMetrics.interactions * volumeMultiplier)),
      surveyResponses: Math.max(1, Math.round(filteredMetrics.surveyResponses * volumeMultiplier)),
      transcriptsUploaded: Math.max(1, Math.round(filteredMetrics.transcriptsUploaded * volumeMultiplier)),
      activeAgents: Math.max(1, Math.round(filteredMetrics.activeAgents * volumeMultiplier)),
      quartiles: filteredMetrics.quartiles.map(quartile => ({
        ...quartile,
        rsat: Math.max(0, Math.min(100, quartile.rsat + scoreAdjustment)),
        resolution: Math.max(0, Math.min(100, quartile.resolution + scoreAdjustment)),
        agents: Math.max(1, Math.round(quartile.agents * volumeMultiplier))
      }))
    };
  }, [date, filteredMetrics, selectedBPO, selectedTeam]);

  return (
    <div className="max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

      {/* Filter Bar */}
      <div className="sticky top-20 z-30 flex items-center gap-4 mb-2 bg-white p-4 rounded-sm border border-slate-200 shadow-sm overflow-x-auto">
        <Filter className="w-4 h-4 text-[#4A4A4A]" />

        {/* Date Range Picker */}
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-[300px] justify-start text-left font-normal bg-white border-slate-200 hover:bg-slate-50",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-[#4A4A4A]" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, "LLL dd, y")} -{" "}
                      {format(date.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(date.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pick a date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="flex">
                {/* Quick select presets */}
                <div className="border-r border-slate-200 p-2 space-y-1">
                  <button
                    onClick={() => setDate({ from: new Date(DEMO_TODAY), to: new Date(DEMO_TODAY) })}
                    className="text-left px-2 py-1.5 text-sm hover:bg-slate-100 rounded-sm transition-colors whitespace-nowrap block"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => {
                      const yesterday = subDays(DEMO_TODAY, 1);
                      setDate({ from: yesterday, to: yesterday });
                    }}
                    className="text-left px-2 py-1.5 text-sm hover:bg-slate-100 rounded-sm transition-colors whitespace-nowrap block"
                  >
                    Yesterday
                  </button>
                  <button
                    onClick={() => setDate({ from: subDays(DEMO_TODAY, 6), to: new Date(DEMO_TODAY) })}
                    className="text-left px-2 py-1.5 text-sm hover:bg-slate-100 rounded-sm transition-colors whitespace-nowrap block"
                  >
                    Last 7 days
                  </button>
                  <button
                    onClick={() => setDate({ from: subDays(DEMO_TODAY, 29), to: new Date(DEMO_TODAY) })}
                    className="text-left px-2 py-1.5 text-sm hover:bg-slate-100 rounded-sm transition-colors whitespace-nowrap block"
                  >
                    Last 30 days
                  </button>
                </div>
                {/* Calendar */}
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={(range, selectedDay) => {
                    // Custom logic to enforce:
                    // 1. Click once to select start
                    // 2. Click again to select end
                    // 3. Click again (anywhere) to start NEW selection

                    // If we already have a complete range (start and end),
                    // any click should reset and start a new range from the clicked day.
                    if (date?.from && date?.to && selectedDay) {
                      setDate({ from: selectedDay, to: undefined });
                      return;
                    }

                    // Otherwise, let the library handle the logic (completing the range,
                    // or adjusting start if no end selected yet)
                    setDate(range);
                  }}
                  numberOfMonths={2}
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* BPO Filter */}
        <div className="relative group">
          <div className="flex items-center gap-2 border border-slate-200 rounded-md px-3 py-2 bg-white min-w-[180px]">
            <Building2 className="w-4 h-4 text-[#4A4A4A]" />
            <select
              value={selectedBPO}
              onChange={(e) => setSelectedBPO(e.target.value)}
              className="bg-transparent text-sm text-[#4A4A4A] font-medium focus:outline-none w-full appearance-none cursor-pointer"
            >
              <option value="all">All BPOs</option>
              <option value="intouch">InTouch</option>
              <option value="teleperformance">Teleperformance</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#4A4A4A] absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Team Filter */}
        <div className="relative group">
          <div className="flex items-center gap-2 border border-slate-200 rounded-md px-3 py-2 bg-white min-w-[160px]">
            <Users className="w-4 h-4 text-[#4A4A4A]" />
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="bg-transparent text-sm text-[#4A4A4A] font-medium focus:outline-none w-full appearance-none cursor-pointer"
            >
              <option value="all">All Teams</option>
              <option value="team1">Team 1</option>
              <option value="team2">Team 2</option>
              <option value="team3">Team 3</option>
              <option value="team4">Team 4</option>
              <option value="team5">Team 5</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#4A4A4A] absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Contact Reason Filter */}
        <div className="relative group">
          <div className="flex items-center gap-2 border border-slate-200 rounded-md px-3 py-2 bg-white min-w-[200px]">
            <Target className="w-4 h-4 text-[#4A4A4A]" />
            <select
              value={selectedContactReason}
              onChange={(e) => setSelectedContactReason(e.target.value)}
              className="bg-transparent text-sm text-[#4A4A4A] font-medium focus:outline-none w-full appearance-none cursor-pointer"
            >
              <option value="all">All Contact Reasons</option>
              {csatData.map(reason => (
                <option key={reason.id} value={reason.name}>{reason.name}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#4A4A4A] absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Prediction Accuracy */}
        <div className="flex items-center gap-2 border border-slate-200 rounded-md px-3 py-2 bg-white h-[42px]">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">JibeAI Accuracy:</span>
            <span className="text-sm font-bold text-emerald-600">94.2%</span>
          </div>
        </div>

      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-3 mb-2">
        {scopedMetrics.overallMetrics.map((group, idx) => {
          const jibeaiMetric = group.metrics[0];
          const actualMetric = group.metrics[1];
          const goalMetric = group.metrics[2];

          // Parse numeric values
          const jibeaiValue = parseFloat(String(jibeaiMetric.value));
          const goalValue = parseFloat(String(goalMetric.value));

          // Determine if at/above goal
          const isAtOrAboveGoal = jibeaiValue >= goalValue;
          const scoreColor = isAtOrAboveGoal ? 'text-emerald-600' : 'text-[#D8282B]';

          // Get trend data for this metric
          const trendData = idx === 0
            ? selectedTrendHistory.map(d => d.actualRsat)
            : selectedTrendHistory.map(d => d.actualResolution);

          const maxValue = Math.max(...trendData);
          const minValue = Math.min(...trendData);

          return (
            <div key={idx} className="md:col-span-4 bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#0076CE] shadow-sm p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#0076CE] flex items-center gap-2">
                  {idx === 0 ? <CheckCircle2 className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                  {group.title}
                  {selectedContactReason === 'all' ? (
                    <span className="text-[#4A4A4A]"> - Overall</span>
                  ) : (
                    <span className="text-[#4A4A4A]"> - {selectedContactReason}</span>
                  )}
                </h3>
                <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${actualMetric.trend === 'up' ? 'bg-emerald-50 text-emerald-700' : actualMetric.trend === 'down' ? 'bg-red-50 text-[#D8282B]' : 'bg-slate-50 text-slate-700'}`}>
                  {actualMetric.change > 0 ? '+' : ''}{actualMetric.change}%
                  {actualMetric.trend === 'up' ? <TrendingUp className="w-3 h-3" /> : actualMetric.trend === 'down' ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                </div>
              </div>

              {/* Main metrics in a row */}
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">JibeAI Score</div>
                  <div className={`text-2xl font-bold ${scoreColor}`}>{jibeaiMetric.value}</div>
                </div>
                <div className="h-12 w-px bg-slate-200"></div>
                <div className="flex-1">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">Customer Actual</div>
                  <div className="text-2xl font-bold text-[#4A4A4A]">{actualMetric.value}</div>
                </div>
                <div className="h-12 w-px bg-slate-200"></div>
                <div className="flex-1">
                  <div className="text-[10px] text-slate-500 mb-1 uppercase">Goal</div>
                  <div className="text-2xl font-bold text-[#4A4A4A]">{goalMetric.value}</div>
                </div>
              </div>

              {/* Trend chart */}
              <div className="border-t border-slate-100 pt-3">
                <div className="text-[10px] text-slate-500 mb-2">14-Day Trend</div>
                <div className="h-16 relative">
                  <SafeResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData.map((val, i) => ({ value: val, day: i + 1 }))} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                      <defs>
                        <linearGradient id={`gradient-${idx}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0076CE" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#0076CE" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <YAxis domain={[minValue - 2, maxValue + 2]} hide />
                      <Tooltip
                        content={({ active, payload }: TooltipProps<number, string>) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-slate-900 text-white px-2 py-1 rounded text-xs font-semibold">
                                {payload[0].value?.toFixed(1)}%
                              </div>
                            );
                          }
                          return null;
                        }}
                        cursor={{ stroke: '#0076CE', strokeWidth: 1, strokeDasharray: '3 3' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#0076CE"
                        strokeWidth={2}
                        fill={`url(#gradient-${idx})`}
                        dot={false}
                      />
                    </AreaChart>
                  </SafeResponsiveContainer>
                  <div className="absolute top-1 left-1 text-[9px] font-semibold text-slate-400">{maxValue.toFixed(0)}%</div>
                  <div className="absolute bottom-1 left-1 text-[9px] font-semibold text-slate-400">{minValue.toFixed(0)}%</div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Data Summary Box */}
        <div className="md:col-span-3 bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#0076CE] shadow-sm p-4">
          <h3 className="text-base font-bold text-[#0076CE] mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Summary
            {selectedContactReason === 'all' ? (
              <span className="text-[#4A4A4A]"> - Overall</span>
            ) : (
              <span className="text-[#4A4A4A]"> - {selectedContactReason}</span>
            )}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Interactions</span>
              <span className="text-lg font-bold text-[#4A4A4A]">{scopedMetrics.interactions.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Survey Responses</span>
              <span className="text-lg font-bold text-[#4A4A4A]">{scopedMetrics.surveyResponses.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Transcripts Uploaded</span>
              <span className="text-lg font-bold text-[#4A4A4A]">{scopedMetrics.transcriptsUploaded.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Active Agent Count</span>
              <span className="text-lg font-bold text-[#4A4A4A]">{scopedMetrics.activeAgents}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quartile Stats Box */}
      <div className="bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#0076CE] shadow-sm mb-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 sm:divide-x divide-slate-200">
          {scopedMetrics.quartiles.map((quartile, idx) => {
            const quartileIcons = [
              <Trophy className="w-3.5 h-3.5" key="trophy" />,
              <Award className="w-3.5 h-3.5" key="award" />,
              <Star className="w-3.5 h-3.5" key="star" />,
              <Medal className="w-3.5 h-3.5" key="medal" />
            ];

            return (
            <div key={idx} className="p-4">
              <h4 className="text-xs font-bold text-[#0076CE] uppercase mb-3 flex items-center gap-1.5">
                {quartileIcons[idx]}
                Quartile {idx + 1}
                {selectedContactReason === 'all' ? (
                  <span className="text-[#4A4A4A]"> - Overall</span>
                ) : (
                  <span className="text-[#4A4A4A]"> - {selectedContactReason}</span>
                )}
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">CSAT:</span>
                  <span className="font-bold text-[#4A4A4A]">{quartile.rsat}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Resolution:</span>
                  <span className="font-bold text-[#4A4A4A]">{quartile.resolution}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Agents:</span>
                  <span className="font-bold text-[#0076CE]">{quartile.agents}</span>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Impact Quadrant Chart and Contact Reasons List */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-2 mb-2">
        {/* Graph - 3 columns */}
        <div className="xl:col-span-3 bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#0076CE] shadow-sm">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-bold text-[#0076CE] flex items-center gap-2">
                <ScatterChart className="w-5 h-5" />
                Contact Reason Impact Analysis
              </h3>
              <span className="text-xs text-slate-500 italic">Click any point for details</span>
            </div>
            <div className="flex items-center gap-0.5 bg-slate-100 rounded p-0.5">
              <button
                onClick={() => setChartMetricType('csat')}
                className={`px-2 py-0.5 text-xs font-semibold rounded transition-all ${
                  chartMetricType === 'csat'
                    ? 'bg-white text-[#0076CE] shadow-sm'
                    : 'text-slate-600 hover:text-[#4A4A4A]'
                }`}
              >
                CSAT
              </button>
              <button
                onClick={() => setChartMetricType('resolution')}
                className={`px-2 py-0.5 text-xs font-semibold rounded transition-all ${
                  chartMetricType === 'resolution'
                    ? 'bg-white text-[#0076CE] shadow-sm'
                    : 'text-slate-600 hover:text-[#4A4A4A]'
                }`}
              >
                RESOLUTION
              </button>
            </div>
          </div>
          <div className="p-2">
            <ImpactQuadrantChart
              metricType={chartMetricType}
              onContactReasonClick={handleContactReasonClick}
              selectedContactReason={selectedContactReason === 'all' ? undefined : selectedContactReason}
            />
          </div>
        </div>

        {/* Contact Reasons List - 1 column */}
        <div className="bg-white rounded-lg border border-slate-200 border-l-4 border-l-[#0076CE] shadow-sm">
          <div className="px-4 py-4 border-b border-slate-200 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0076CE] flex items-center gap-1.5 flex-shrink-0">
                <TrendingDown className="w-3.5 h-3.5" />
                <span className="whitespace-nowrap">Impact Ranking - {chartMetricType === 'csat' ? 'CSAT' : 'Resolution'}</span>
              </h3>
              {selectedContactReason !== 'all' && (
                <button
                  onClick={() => setSelectedContactReason('all')}
                  className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-600 hover:text-[#0076CE] hover:bg-slate-50 rounded transition-colors flex-shrink-0"
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
            <span className="text-[10px] text-slate-500 italic">Click any reason to view details</span>
          </div>
          <div className="p-4 relative">
            <div className="space-y-3">
              {(chartMetricType === 'csat' ? csatData : resolutionData)
                .slice()
                .sort((a, b) => {
                  // Sort by impact score (combination of csatImpact and volumeChange)
                  const scoreA = a.csatImpact * 0.6 + a.volumeChange * 0.4;
                  const scoreB = b.csatImpact * 0.6 + b.volumeChange * 0.4;
                  return scoreB - scoreA;
                })
                .map((reason, idx) => {
                  const scoreValue = chartMetricType === 'csat' ? reason.actualCsat : reason.actualResolution;
                  const isSelected = selectedContactReason !== 'all' && selectedContactReason === reason.name;
                  const isGreyedOut = selectedContactReason !== 'all' && selectedContactReason !== reason.name;

                  // Calculate opportunity type based on quartile logic
                  const wordCloudItem = wordCloudData.find(item => item.text === reason.name);
                  const isPositive = wordCloudItem?.sentiment === 'positive';
                  let opportunityType = 'Process Opportunity';

                  if (isPositive && scoreValue >= 78) {
                    opportunityType = 'Maintain';
                  } else if (!isPositive && scoreValue < 50) {
                    opportunityType = 'Best Practice';
                  }

                  return (
                    <div
                      key={reason.name}
                      className={`flex items-center justify-between text-sm p-2 rounded transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0076CE]/10'
                          : isGreyedOut
                            ? 'opacity-30'
                            : 'hover:bg-slate-50'
                      }`}
                      onClick={() => handleContactReasonClick(reason.name, chartMetricType === 'csat' ? 'CSAT' : 'Resolution')}
                      onMouseMove={(e) => {
                        setHoveredBadge({
                          name: reason.name,
                          type: opportunityType,
                          x: e.clientX,
                          y: e.clientY
                        });
                      }}
                      onMouseLeave={() => setHoveredBadge(null)}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className={`text-xs font-bold w-5 flex-shrink-0 ${isSelected ? 'text-[#0076CE]' : 'text-slate-400'}`}>#{idx + 1}</span>
                        <span className={`font-medium truncate ${isSelected ? 'text-[#0076CE] font-semibold' : 'text-[#4A4A4A]'}`}>{reason.name}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold flex-shrink-0 ml-2 ${
                          opportunityType === 'Best Practice'
                            ? 'bg-green-700 text-white'
                            : opportunityType === 'Process Opportunity'
                            ? 'bg-amber-500 text-white'
                            : 'bg-[#0076CE] text-white'
                        }`}
                      >
                        {opportunityType === 'Best Practice' ? 'BP' : opportunityType === 'Process Opportunity' ? 'PO' : 'M'}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>

      {/* Badge Tooltip */}
      {hoveredBadge && (
        <div
          className="fixed bg-white text-[#4A4A4A] px-3 py-1.5 rounded text-xs font-semibold shadow-lg border border-slate-200 z-[200] pointer-events-none"
          style={{
            left: `${hoveredBadge.x + 10}px`,
            top: `${hoveredBadge.y + 10}px`
          }}
        >
          {hoveredBadge.type}
        </div>
      )}

      {/* Drill-down panel for Contact Reasons from Quadrant Chart */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {contactReasonDrillDown && (() => {
            const wordCloudItem = wordCloudData.find(item => item.text === contactReasonDrillDown.topic);
            if (!wordCloudItem) return null;

            const baseVolume = Math.round(wordCloudItem.value * 28.5);

            // Get actual CSAT and Resolution values from the chart data - this is the source of truth
            const chartDataSource = contactReasonDrillDown.category === 'CSAT' ? csatData : resolutionData;
            const chartData = chartDataSource.find(item => item.name === contactReasonDrillDown.topic);
            const actualCsat = chartData?.actualCsat || 64;
            const actualResolution = chartData?.actualResolution || 65;

            const reasonData = getReasonDetail(
              contactReasonDrillDown.topic,
              contactReasonDrillDown.category,
              wordCloudItem.sentiment,
              baseVolume,
              actualCsat,
              actualResolution
            );

            // Get quartile data for this contact reason
            const contactReasonQuartiles = selectedContactReason === contactReasonDrillDown.topic
              ? scopedMetrics.quartiles
              : (() => {
                  // Calculate quartiles for this specific contact reason
                  const isPositive = wordCloudItem.sentiment === 'positive';
                  const agentDistribution = isPositive
                    ? [150, 145, 130, 119]
                    : [120, 125, 140, 159];

                  // Use same logic as filteredMetrics
                  if (isPositive && actualCsat >= 78) {
                    // Maintain: High performance with small range
                    return [
                      { rsat: Math.min(95, actualCsat + 10), resolution: Math.min(95, actualResolution + 8), agents: agentDistribution[0] },
                      { rsat: Math.min(90, actualCsat + 5), resolution: Math.min(90, actualResolution + 4), agents: agentDistribution[1] },
                      { rsat: Math.max(75, actualCsat - 5), resolution: Math.max(75, actualResolution - 4), agents: agentDistribution[2] },
                      { rsat: Math.max(75, actualCsat - 8), resolution: Math.max(75, actualResolution - 6), agents: agentDistribution[3] }
                    ];
                  } else if (!isPositive && actualCsat < 50) {
                    // Best Practice Opportunity: Wide range
                    return [
                      { rsat: Math.min(95, actualCsat + 20), resolution: Math.min(95, actualResolution + 15), agents: agentDistribution[0] },
                      { rsat: Math.min(90, actualCsat + 10), resolution: Math.min(90, actualResolution + 8), agents: agentDistribution[1] },
                      { rsat: Math.max(40, actualCsat - 10), resolution: Math.max(45, actualResolution - 8), agents: agentDistribution[2] },
                      { rsat: Math.max(30, actualCsat - 20), resolution: Math.max(35, actualResolution - 15), agents: agentDistribution[3] }
                    ];
                  } else {
                    // Process Opportunity: Medium range
                    return [
                      { rsat: Math.min(95, actualCsat + 12), resolution: Math.min(95, actualResolution + 10), agents: agentDistribution[0] },
                      { rsat: Math.min(90, actualCsat + 6), resolution: Math.min(90, actualResolution + 5), agents: agentDistribution[1] },
                      { rsat: Math.max(40, actualCsat - 6), resolution: Math.max(45, actualResolution - 5), agents: agentDistribution[2] },
                      { rsat: Math.max(30, actualCsat - 12), resolution: Math.max(35, actualResolution - 10), agents: agentDistribution[3] }
                    ];
                  }
                })();

            return (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-[90]"
                  onClick={() => setContactReasonDrillDown(null)}
                />
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                  className="fixed top-0 right-0 w-full md:w-[85vw] lg:w-[1200px] h-full bg-white shadow-2xl z-[100] overflow-y-auto border-l border-slate-200"
                >
                  <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading insight…</div>}>
                    <DrillDownPanel
                      word={contactReasonDrillDown.topic}
                      data={reasonData}
                      quartiles={contactReasonQuartiles}
                      onClose={() => setContactReasonDrillDown(null)}
                      onNavigateToTranscripts={handleNavigateToTranscripts}
                    />
                  </Suspense>
                </motion.div>
              </>
            );
          })()}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};
