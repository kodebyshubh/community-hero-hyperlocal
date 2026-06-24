import React, { useState } from 'react';
import { X, ThumbsUp, MapPin, Calendar, CheckCircle2, ShieldCheck, MessageSquare, ArrowRight, CornerDownRight, Sparkles } from 'lucide-react';
import { Issue, IssueStatus, Comment } from '../types';
import { CATEGORY_INFO, STATUS_STYLING } from '../data/mockIssues';

interface IssueDetailModalProps {
  issue: Issue;
  onClose: () => void;
  onUpvote: (id: string) => void;
  onVerify: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  isAdminMode: boolean;
  onUpdateStatus: (id: string, status: IssueStatus, note: string, photo?: string) => void;
}

export default function IssueDetailModal({
  issue,
  onClose,
  onUpvote,
  onVerify,
  onAddComment,
  isAdminMode,
  onUpdateStatus
}: IssueDetailModalProps) {
  const [commentText, setCommentText] = useState('');
  const [newStatus, setNewStatus] = useState<IssueStatus>(issue.status);
  const [adminNote, setAdminNote] = useState('');
  const [resolutionPhoto, setResolutionPhoto] = useState('');
  const [statusSuccess, setStatusSuccess] = useState(false);

  const category = CATEGORY_INFO[issue.category] || CATEGORY_INFO['Other'];
  const statusStyle = STATUS_STYLING[issue.status] || STATUS_STYLING['Reported'];

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(issue.id, commentText.trim());
    setCommentText('');
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const noteText = adminNote.trim() || `Status updated to ${newStatus}`;
    onUpdateStatus(issue.id, newStatus, noteText, resolutionPhoto.trim() || undefined);
    setAdminNote('');
    setResolutionPhoto('');
    setStatusSuccess(true);
    setTimeout(() => setStatusSuccess(false), 3000);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const statusProgress: IssueStatus[] = ['Reported', 'Verified', 'In Progress', 'Resolved'];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Modal Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-fade-in">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${category.bg} ${category.color} border ${category.border}`}>
              <span>{category.label}</span>
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold ${statusStyle.bg} ${statusStyle.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
              {statusStyle.label}
            </span>
          </div>
          <button
            id="close-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-8 flex-1">
          {/* Main Layout Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Side: Photo & Key Action Cards */}
            <div className="space-y-6">
              {/* Image Frame */}
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-800 shadow-xs bg-slate-50 dark:bg-slate-950">
                <img
                  src={issue.image}
                  alt={issue.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Citizen Validation Station */}
              <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-5 border border-slate-100 dark:border-slate-800/80">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Citizen Verification Station</h4>
                <div className="grid grid-cols-2 gap-3">
                  {/* Upvote */}
                  <button
                    id={`modal-upvote-${issue.id}`}
                    onClick={() => onUpvote(issue.id)}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-center transition-all ${
                      issue.votedByMe
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <ThumbsUp className={`w-5 h-5 mb-1.5 ${issue.votedByMe ? 'fill-emerald-500' : ''}`} />
                    <span className="text-sm font-extrabold">{issue.upvotes} Upvotes</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {issue.votedByMe ? 'You upvoted' : 'Increase priority'}
                    </span>
                  </button>

                  {/* Verify */}
                  <button
                    id={`modal-verify-${issue.id}`}
                    onClick={() => onVerify(issue.id)}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-center transition-all ${
                      issue.verifiedByMe
                        ? 'bg-sky-500/10 border-sky-500/30 text-sky-600 dark:text-sky-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className={`w-5 h-5 mb-1.5 ${issue.verifiedByMe ? 'fill-sky-500/20' : ''}`} />
                    <span className="text-sm font-extrabold">{issue.verifications} Witnesses</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {issue.verifiedByMe ? 'You verified' : 'Confirm witnessing'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Side: Issue Description, Location, Timeline */}
            <div className="space-y-6">
              {/* Headline & Description */}
              <div className="space-y-2.5">
                <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
                  {issue.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    {formatDate(issue.reportedAt)}
                  </span>
                  <span>•</span>
                  <span>Reported by: <strong className="font-semibold text-slate-700 dark:text-slate-300">{issue.reportedBy.name}</strong></span>
                </div>
                <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed pt-2">
                  {issue.description}
                </p>
              </div>

              {/* Location Box */}
              <div className="bg-emerald-500/5 rounded-2xl p-4 border border-emerald-500/10 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                  <MapPin className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tracking-wider uppercase">Exact Location</h4>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{issue.location.address}</p>
                  <p className="text-xs text-slate-500">Neighborhood: {issue.location.neighborhood} • Pin: {issue.location.lng}E, {issue.location.lat}N</p>
                </div>
              </div>

              {/* Autonomous AI Triage Log */}
              {issue.agentActivityLog && (
                <div className="bg-slate-900 text-white rounded-2xl p-4.5 border border-slate-800/80 space-y-3 relative overflow-hidden text-left">
                  <div className="absolute -right-3 -top-3 opacity-5 pointer-events-none">
                    <Sparkles className="w-24 h-24 text-emerald-500" />
                  </div>
                  
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 relative z-10">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
                      <h4 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">
                        Autonomous AI Triage Log
                      </h4>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">
                      Executed: {new Date(issue.agentActivityLog.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {issue.agentActivityLog.autoFlaggedPriority && (
                    <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-2 rounded-xl text-[10px] font-bold flex items-center gap-1.5 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      SYSTEM ALERT: Critical hazard pattern detected. Auto-escalated to PRIORITY DISPATCH queue.
                    </div>
                  )}

                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {issue.agentActivityLog.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-2.5 items-start text-[11px]">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                          step.status === 'critical' ? 'bg-rose-500' :
                          step.status === 'warning' ? 'bg-amber-500' :
                          step.status === 'success' ? 'bg-emerald-500' :
                          'bg-sky-400'
                        }`} />
                        <div className="space-y-0.5">
                          <span className="font-extrabold text-slate-300 uppercase tracking-wide block text-[9px]">{step.title}</span>
                          <p className="text-slate-400 leading-normal">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {issue.agentActivityLog.departmentNotification && (
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/60 mt-1 text-[10px] font-mono text-slate-300">
                      <span className="text-slate-500 font-extrabold block uppercase tracking-wider text-[9px] mb-1">DRAFT DEPT NOTIFICATION:</span>
                      "{issue.agentActivityLog.departmentNotification}"
                    </div>
                  )}
                </div>
              )}

              {/* Status Roadmap Visual */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Resolution Roadmap</h4>
                <div className="relative flex justify-between items-center w-full px-2">
                  {/* Background line */}
                  <div className="absolute top-3.5 left-6 right-6 h-1 bg-slate-100 dark:bg-slate-800 z-0" />
                  
                  {/* Colored progress bar */}
                  <div 
                    className="absolute top-3.5 left-6 h-1 bg-emerald-500 transition-all duration-300 z-0"
                    style={{
                      width: `${(statusProgress.indexOf(issue.status) / (statusProgress.length - 1)) * 90}%`
                    }}
                  />

                  {/* Status Steps */}
                  {statusProgress.map((stepName, idx) => {
                    const currentIdx = statusProgress.indexOf(issue.status);
                    const isDone = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    const stageEvent = issue.timeline?.find((e) => e.status === stepName);
                    
                    return (
                      <div key={stepName} className="flex flex-col items-center z-10 relative flex-1 text-center">
                        <div 
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 font-bold text-xs transition-all ${
                            isCurrent
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950 scale-110 shadow-md shadow-emerald-500/20'
                              : isDone
                              ? 'bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900'
                              : 'bg-white border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span className={`text-[10px] font-extrabold tracking-tight mt-1.5 ${isCurrent ? 'text-emerald-500 font-black' : isDone ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}`}>
                          {stepName}
                        </span>
                        {stageEvent ? (
                          <span className="text-[8px] text-slate-400 dark:text-slate-500 font-semibold mt-0.5 max-w-[70px] leading-tight block">
                            {new Date(stageEvent.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}<br/>
                            {new Date(stageEvent.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })}
                          </span>
                        ) : (
                          <span className="text-[8px] text-slate-300 dark:text-slate-700 font-bold block mt-0.5">
                            Pending
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Authority View Control Panel (Only visible in admin view) */}
          {isAdminMode && (
            <div className="bg-slate-900 text-white dark:bg-slate-950 rounded-2xl p-6 border-2 border-emerald-500/20 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-extrabold text-white">Authority Dashboard Panel</h3>
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    Admin Active
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                As a verified community administrator, you can update this civic issue's status on the public roadmap. Provide a dispatch note and optionally upload or input a resolution photo to verify completion.
              </p>

              {/* Administrative Quick Action Presets */}
              <div className="space-y-1.5 bg-slate-800/40 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Quick Fill Presets:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewStatus('Resolved');
                      setAdminNote('Pothole fully repaired by Public Works. Cured hot asphalt layer applied to level the road surface.');
                      setResolutionPhoto('https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=800&q=80');
                    }}
                    className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition"
                  >
                    🛠️ Pothole Patched
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewStatus('Resolved');
                      setAdminNote('Broken streetlight replaced with upgraded, high-efficiency low-flicker LED system.');
                      setResolutionPhoto('https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3?auto=format&fit=crop&w=800&q=80');
                    }}
                    className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition"
                  >
                    💡 Streetlight Fixed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewStatus('Resolved');
                      setAdminNote('Sidewalk garbage pile cleaned up, sanitized, and anti-litter placard installed.');
                      setResolutionPhoto('https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80');
                    }}
                    className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition"
                  >
                    🧹 Sidewalk Sanitized
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewStatus('In Progress');
                      setAdminNote('Engineering department has excavated leak point; welding replacement pipeline structure.');
                      setResolutionPhoto('https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80');
                    }}
                    className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition"
                  >
                    💧 Pipe Repair Crew
                  </button>
                </div>
              </div>

              <form onSubmit={handleStatusSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Status Selection */}
                  <div className="md:col-span-4 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">New Progress State</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as IssueStatus)}
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="Reported">Reported</option>
                      <option value="Verified">Verified</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  {/* Dispatch / Update Note */}
                  <div className="md:col-span-8 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Official Action / Resolution Note</label>
                    <input
                      type="text"
                      placeholder="e.g. Dispatched Public Works crew for inspection..."
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3.5 py-2 text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Resolution Photo Input */}
                  <div className="md:col-span-8 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Resolution / Proof Photo URL (Optional)</label>
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/... or paste any web photo URL"
                      value={resolutionPhoto}
                      onChange={(e) => setResolutionPhoto(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3.5 py-2 text-xs placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  {/* Submit Action */}
                  <div className="md:col-span-4 flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm py-2 px-4 rounded-xl transition-all shadow-md hover:shadow-emerald-500/10 flex items-center justify-center gap-1"
                    >
                      Update Progress
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </form>
              {statusSuccess && (
                <div className="text-xs font-bold text-emerald-400 animate-fade-in">
                  ✓ Issue status updated and timeline log appended successfully!
                </div>
              )}
            </div>
          )}

          {/* Secondary Grid: Action History vs Comments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
            {/* Action History Log */}
            <div className="space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
                Public Action Timeline
              </h3>
              
              <div className="relative border-l-2 border-slate-100 dark:border-slate-800 pl-5 ml-2.5 space-y-5">
                {issue.timeline.map((event, index) => {
                  const sStyle = STATUS_STYLING[event.status] || STATUS_STYLING['Reported'];
                  return (
                    <div key={index} className="relative group">
                      {/* Left Dot */}
                      <span className={`absolute -left-[26px] top-1 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${sStyle.dot}`} />
                      
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                            {event.status}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatDate(event.timestamp)}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-500" /> Authorized Actor: {event.updatedBy}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                          {event.note}
                        </p>
                        {event.photo && (
                          <div className="mt-2 rounded-xl overflow-hidden max-w-xs border border-slate-200 dark:border-slate-800 shadow-xs max-h-40">
                            <img src={event.photo} alt={`${event.status} proof`} className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Comments Box */}
            <div className="space-y-4 flex flex-col">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
                <span>Citizen Conversation</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-xs text-slate-600 dark:text-slate-300">
                  {issue.comments.length} Comments
                </span>
              </h3>

              {/* Comments List */}
              <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-2 flex-1">
                {issue.comments.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 font-medium">
                    No comments yet. Start the conversation to coordinate community action.
                  </div>
                ) : (
                  issue.comments.map((comment) => (
                    <div 
                      key={comment.id} 
                      className={`p-3 rounded-2xl flex gap-3 text-xs ${
                        comment.isAdmin 
                          ? 'bg-slate-900 text-white dark:bg-slate-950/80 border border-slate-800/80' 
                          : 'bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/60'
                      }`}
                    >
                      <img 
                        src={comment.avatar} 
                        alt={comment.author} 
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200/50" 
                      />
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold flex items-center gap-1">
                            {comment.author}
                            {comment.isAdmin && (
                              <span className="bg-emerald-500 text-slate-950 text-[8px] font-black uppercase px-1 rounded">
                                Admin
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatDate(comment.timestamp)}
                          </span>
                        </div>
                        <p className={comment.isAdmin ? 'text-slate-300' : 'text-slate-600 dark:text-slate-350'}>
                          {comment.text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Input */}
              <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2 shrink-0">
                <input
                  type="text"
                  placeholder="Share details, offer support, or ask for updates..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-4 rounded-xl transition flex items-center justify-center"
                >
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
