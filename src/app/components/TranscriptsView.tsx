import React, { useState, useEffect } from 'react';
import { mockTranscripts, Transcript } from '@/app/data/mockData';
import { ArrowLeft, Search, Filter, ChevronDown, ChevronRight, MessageSquare, Clock, User, Star, X, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';

interface TranscriptsViewProps {
  filters?: { topic?: string; driver?: string };
  onBack?: () => void;
  onClearFilters?: () => void;
}

export const TranscriptsView: React.FC<TranscriptsViewProps> = ({ filters = {}, onBack, onClearFilters }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Blackouts', 'Streaming Issues']);
  const [sentimentFilter, setSentimentFilter] = useState<'all' | Transcript['sentiment']>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTranscript, setSelectedTranscript] = useState<Transcript | null>(null);

  // Group transcripts by category
  const groupedTranscripts = mockTranscripts.reduce((acc, transcript) => {
    if (!acc[transcript.category]) {
      acc[transcript.category] = [];
    }
    acc[transcript.category].push(transcript);
    return acc;
  }, {} as Record<string, Transcript[]>);

  const categories = Object.keys(groupedTranscripts).sort();

  // When filters are applied, automatically expand the relevant category and set search term
  useEffect(() => {
    if (filters.topic) {
      // Auto-expand the category that matches the topic
      const matchingCategory = categories.find(cat =>
        cat.toLowerCase().includes(filters.topic!.toLowerCase()) ||
        filters.topic!.toLowerCase().includes(cat.toLowerCase())
      );

      if (matchingCategory && !expandedCategories.includes(matchingCategory)) {
        setExpandedCategories(prev => [...prev, matchingCategory]);
      }
    }
  }, [filters, categories]);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const filteredCategories = categories.filter(category => {
    const matchesTopic = !filters.topic ||
      category.toLowerCase().includes(filters.topic.toLowerCase()) ||
      filters.topic.toLowerCase().includes(category.toLowerCase());
    if (!matchesTopic) return false;

    const categoryTranscripts = groupedTranscripts[category].filter(
      transcript => sentimentFilter === 'all' || transcript.sentiment === sentimentFilter
    );

    // If search term matches category name, show it
    if (category.toLowerCase().includes(searchTerm.toLowerCase()) && categoryTranscripts.length > 0) return true;

    // If search term matches any transcript in the category, show the category
    return categoryTranscripts.some(t =>
      t.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const clearFilters = () => {
    onClearFilters?.();
  };

  const hasActiveFilters = filters.topic || filters.driver;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0076CE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0076CE] rounded-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to dashboard
        </button>
      )}

      {/* Active Filters Banner */}
      {hasActiveFilters && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-indigo-50 border border-indigo-200 rounded-sm p-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Filter className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-900">
                Viewing transcripts for: <span className="font-bold">{filters.topic}</span> → <span className="font-bold">{filters.driver}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              aria-label="Clear transcript context"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </motion.div>
      )}

      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#4A4A4A]">Interaction Transcripts</h1>
          <p className="text-slate-500 mt-1">Review and analyze customer conversations by contact driver.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 md:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search transcripts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-full md:w-64 shadow-sm"
            />
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilters(current => !current)}
              className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-none text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors shadow-sm bg-white"
              aria-haspopup="menu"
              aria-expanded={showFilters}
            >
              <Filter className="w-4 h-4" />
              {sentimentFilter === 'all' ? 'All sentiment' : sentimentFilter}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {showFilters && (
              <div className="absolute right-0 top-full z-20 mt-2 w-44 border border-slate-200 bg-white py-1 shadow-lg" role="menu">
                {(['all', 'positive', 'neutral', 'negative'] as const).map(sentiment => (
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={sentimentFilter === sentiment}
                    key={sentiment}
                    onClick={() => {
                      setSentimentFilter(sentiment);
                      setShowFilters(false);
                    }}
                    className={`block w-full px-3 py-2 text-left text-sm capitalize hover:bg-slate-50 ${sentimentFilter === sentiment ? 'font-semibold text-[#0076CE]' : 'text-slate-700'}`}
                  >
                    {sentiment === 'all' ? 'All sentiment' : sentiment}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Categorized List */}
      <div className="space-y-6">
        {filteredCategories.length > 0 ? (
          filteredCategories.map(category => {
            const transcripts = groupedTranscripts[category].filter(t => {
              const matchesSentiment = sentimentFilter === 'all' || t.sentiment === sentimentFilter;
              const matchesSearch = searchTerm === '' ||
                t.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                t.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
                t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                category.toLowerCase().includes(searchTerm.toLowerCase());
              return matchesSentiment && matchesSearch;
            });

            if (transcripts.length === 0) return null;

            const isExpanded = expandedCategories.includes(category);

            // Check if this category matches the filtered topic
            const isFilteredCategory = filters.topic && (
              category.toLowerCase().includes(filters.topic.toLowerCase()) ||
              filters.topic.toLowerCase().includes(category.toLowerCase())
            );

            return (
              <div key={category} className={`bg-white rounded-sm shadow-sm overflow-hidden transition-all ${
                isFilteredCategory ? 'border-2 border-indigo-400 shadow-indigo-100' : 'border border-slate-200'
              }`}>
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 transition-colors border-b border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1 rounded-none transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-lg font-bold text-slate-800">{category}</h2>
                      <span className="px-2.5 py-0.5 rounded-none bg-slate-200 text-slate-600 text-xs font-bold">
                        {transcripts.length}
                      </span>
                    </div>
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="divide-y divide-slate-300">
                        {transcripts.map(transcript => (
                          <button
                            type="button"
                            key={transcript.id}
                            onClick={() => setSelectedTranscript(transcript)}
                            className="block w-full p-4 text-left hover:bg-indigo-50/30 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                          >
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-mono text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-sm">
                                  {transcript.id}
                                </span>
                                <span className="font-bold text-[#4A4A4A]">{transcript.customerName}</span>
                                <span className="text-slate-300 mx-1">•</span>
                                <div className="flex items-center gap-1 text-xs text-slate-500">
                                   <Clock className="w-3 h-3" /> {transcript.date}
                                </div>
                              </div>
                              <div className={`text-xs font-bold px-2 py-1 rounded-none uppercase tracking-wider ${
                                transcript.sentiment === 'positive' ? 'bg-emerald-50 text-emerald-700' :
                                transcript.sentiment === 'negative' ? 'bg-red-50 text-red-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {transcript.sentiment}
                              </div>
                            </div>

                            <p className="text-sm text-slate-600 mb-3 pl-1 border-l-2 border-slate-200 ml-1">
                              {transcript.summary}
                            </p>

                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-4 text-slate-500">
                                <span className="flex items-center gap-1">
                                  <User className="w-3 h-3" /> Agent: <span className="font-medium text-slate-700">{transcript.agentName}</span>
                                </span>
                                <span className="flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3" /> Duration: {transcript.duration}
                                </span>
                              </div>
                              {typeof transcript.rsat === 'number' && (
                                <div className="flex items-center gap-1 font-bold text-slate-700">
                                  RSAT: <span className={transcript.rsat >= 80 ? 'text-emerald-600' : 'text-red-600'}>{transcript.rsat}%</span>
                                  <Star className={`w-3 h-3 ${transcript.rsat >= 80 ? 'text-emerald-500 fill-emerald-500' : 'text-slate-300'}`} />
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-sm border border-slate-200 border-dashed">
            <p className="text-slate-500">No transcripts found matching your search.</p>
          </div>
        )}
      </div>

      <Dialog open={!!selectedTranscript} onOpenChange={(open) => !open && setSelectedTranscript(null)}>
        <DialogContent className="max-w-2xl bg-white">
          {selectedTranscript && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-[#4A4A4A]">
                  <FileText className="h-5 w-5 text-[#0076CE]" />
                  Transcript {selectedTranscript.id}
                </DialogTitle>
                <DialogDescription>
                  {selectedTranscript.category} · {selectedTranscript.date} · {selectedTranscript.duration}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="rounded-sm border border-slate-200 bg-slate-50 p-4 text-slate-700">
                  {selectedTranscript.summary}
                </div>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div><dt className="text-xs text-slate-500">Customer</dt><dd className="font-semibold text-slate-800">{selectedTranscript.customerName}</dd></div>
                  <div><dt className="text-xs text-slate-500">Agent</dt><dd className="font-semibold text-slate-800">{selectedTranscript.agentName}</dd></div>
                  <div><dt className="text-xs text-slate-500">RSAT</dt><dd className="font-semibold text-slate-800">{selectedTranscript.rsat ?? '—'}%</dd></div>
                  <div><dt className="text-xs text-slate-500">Resolution</dt><dd className="font-semibold text-slate-800">{selectedTranscript.resolution ?? '—'}%</dd></div>
                </dl>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
