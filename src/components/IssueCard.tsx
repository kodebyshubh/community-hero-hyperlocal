import React from 'react';
import { ThumbsUp, MapPin, Eye, MessageSquare, Calendar, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Issue } from '../types';
import { CATEGORY_INFO, STATUS_STYLING } from '../data/mockIssues';

interface IssueCardProps {
  key?: string;
  issue: Issue;
  onUpvote: (id: string) => void;
  onVerify: (id: string) => void;
  onSelect: (issue: Issue) => void;
}

export default function IssueCard({
  issue,
  onUpvote,
  onVerify,
  onSelect,
}: IssueCardProps) {
  const category = CATEGORY_INFO[issue.category] || CATEGORY_INFO['Other'];
  const statusStyle = STATUS_STYLING[issue.status] || STATUS_STYLING['Reported'];

  const getSeverityStyle = (sev?: string) => {
    switch (sev) {
      case 'Critical':
        return 'bg-rose-500/90 dark:bg-rose-950/90 text-white border-rose-400 dark:border-rose-900/80';
      case 'High':
        return 'bg-amber-500/90 dark:bg-amber-950/90 text-slate-950 dark:text-amber-300 border-amber-400 dark:border-amber-800/80';
      case 'Medium':
        return 'bg-yellow-400/90 dark:bg-yellow-950/90 text-slate-950 dark:text-yellow-300 border-yellow-300 dark:border-yellow-850/80';
      case 'Low':
      default:
        return 'bg-slate-500/90 dark:bg-slate-950/90 text-white border-slate-400 dark:border-slate-800/80';
    }
  };

  // Format date relative or neat readable format
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <article 
      id={`issue-card-${issue.id}`}
      className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-lg hover:border-slate-200/80 dark:hover:border-slate-700/80 transition-all duration-300 flex flex-col h-full cursor-pointer"
      onClick={() => onSelect(issue)}
    >
      {/* Card Header Media */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-850">
        <img
          src={issue.image}
          alt={issue.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Category Pill & Severity Floating */}
        <div className="absolute top-3.5 left-3.5 z-10 flex flex-col gap-1.5 items-start">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-md backdrop-blur-md ${category.bg} ${category.color} border ${category.border}`}>
            <span>{category.label}</span>
          </span>
          {issue.severity && (
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider shadow-md backdrop-blur-md border ${getSeverityStyle(issue.severity)}`}>
              <span>{issue.severity.toUpperCase()} SEVERITY</span>
            </span>
          )}
        </div>

        {/* Status Pill Floating */}
        <div className="absolute top-3.5 right-3.5 z-10">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold shadow-md backdrop-blur-md ${statusStyle.bg} ${statusStyle.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
            {statusStyle.label}
          </span>
        </div>

        {/* Neighborhood Overlay */}
        <div className="absolute bottom-3 left-3 z-10 bg-slate-950/70 backdrop-blur-xs px-2.5 py-1 rounded-md text-[11px] font-bold text-white tracking-wide uppercase">
          {issue.location.neighborhood}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Metadata Row */}
          <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs font-medium mb-2.5">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(issue.reportedAt)}
            </span>
            <span>•</span>
            <span className="truncate">By {issue.reportedBy.name}</span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1 mb-2">
            {issue.title}
          </h3>

          {/* Description Snippet */}
          <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
            {issue.description}
          </p>

          {/* Location Details */}
          <div className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400 text-xs mb-4">
            <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{issue.location.address}</span>
          </div>
        </div>

        {/* Interactive Bar */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1">
            {/* Upvote Button */}
            <button
              id={`upvote-btn-${issue.id}`}
              onClick={() => onUpvote(issue.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                issue.votedByMe
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-300'
              }`}
              title="Upvote this issue to raise its priority"
            >
              <ThumbsUp className={`w-3.5 h-3.5 ${issue.votedByMe ? 'fill-slate-950' : ''}`} />
              <span>{issue.upvotes}</span>
            </button>

            {/* Verify/Witness Button */}
            <button
              id={`verify-btn-${issue.id}`}
              onClick={() => onVerify(issue.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                issue.verifiedByMe
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-300'
              }`}
              title="Verify you witnessed this problem"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{issue.verifications}</span>
            </button>
          </div>

          {/* Comments count / Action CTA */}
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-xs font-bold">
            <span className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-300">
              <MessageSquare className="w-3.5 h-3.5" />
              {issue.comments.length}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
