import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin, Info, ThumbsUp, CheckCircle2, Layers, SlidersHorizontal, Eye } from 'lucide-react';
import { Issue, IssueCategory, IssueStatus } from '../types';
import { CATEGORY_INFO, STATUS_STYLING } from '../data/mockIssues';

interface MockMapProps {
  issues: Issue[];
  onUpvote: (id: string) => void;
  onVerify: (id: string) => void;
  onSelectIssue: (issue: Issue) => void;
}

// Bounding box mapping for Oakwood Township centered near Austin, TX
const TOWN_BOUNDS = {
  minLat: 30.2500,
  maxLat: 30.2850,
  minLng: -97.7700,
  maxLng: -97.7100
};

// Maps percentage grid (0-100) to Austin coordinate bounds
function projectCoords(gridLat: number, gridLng: number): [number, number] {
  const lat = TOWN_BOUNDS.minLat + (gridLat / 100) * (TOWN_BOUNDS.maxLat - TOWN_BOUNDS.minLat);
  const lng = TOWN_BOUNDS.minLng + (gridLng / 100) * (TOWN_BOUNDS.maxLng - TOWN_BOUNDS.minLng);
  return [lat, lng];
}

export default function MockMap({
  issues,
  onUpvote,
  onVerify,
  onSelectIssue
}: MockMapProps) {
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);

  const categories = ['Pothole', 'Water Leakage', 'Broken Streetlight', 'Garbage & Waste', 'Vandalism', 'Other'];
  const statuses = ['Reported', 'Verified', 'In Progress', 'Resolved'];

  // Filter issues
  const filteredIssues = issues.filter(issue => {
    const matchCat = categoryFilter === 'all' || issue.category === categoryFilter;
    const matchStatus = statusFilter === 'all' || issue.status === statusFilter;
    return matchCat && matchStatus;
  });

  // Sync selected issue if issues update (like upvote/verify count changing)
  useEffect(() => {
    if (selectedIssue) {
      const updated = issues.find(i => i.id === selectedIssue.id);
      if (updated) {
        setSelectedIssue(updated);
      }
    }
  }, [issues, selectedIssue]);

  // Handle opening full detail from Leaflet popups
  useEffect(() => {
    const handleOpenDetail = (e: Event) => {
      const issueId = (e as CustomEvent).detail;
      const found = issues.find(i => i.id === issueId);
      if (found) {
        onSelectIssue(found);
      }
    };

    window.addEventListener('open-issue-detail', handleOpenDetail);
    return () => {
      window.removeEventListener('open-issue-detail', handleOpenDetail);
    };
  }, [issues, onSelectIssue]);

  // Leaflet map initialization
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Center of Oakwood District
    const centerLat = TOWN_BOUNDS.minLat + (TOWN_BOUNDS.maxLat - TOWN_BOUNDS.minLat) / 2;
    const centerLng = TOWN_BOUNDS.minLng + (TOWN_BOUNDS.maxLng - TOWN_BOUNDS.minLng) / 2;

    // Create the map object
    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true
    });

    // Mount OpenStreetMap standard tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Create marker layer group
    const markerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    markerGroupRef.current = markerGroup;

    // Clean up on unmount
    return () => {
      map.remove();
      mapRef.current = null;
      markerGroupRef.current = null;
    };
  }, []);

  // Update map markers when issues or filters change
  useEffect(() => {
    if (!mapRef.current || !markerGroupRef.current) return;

    const markerGroup = markerGroupRef.current;
    markerGroup.clearLayers();

    filteredIssues.forEach(issue => {
      const [lat, lng] = projectCoords(issue.location.lat, issue.location.lng);

      // Status color code setup (red=reported, yellow=verified, blue=in progress, green=resolved)
      let markerColor = '#f43f5e'; // red
      let glowColor = 'rgba(244, 63, 94, 0.4)'; // red glow

      if (issue.status === 'Verified') {
        markerColor = '#eab308'; // yellow
        glowColor = 'rgba(234, 179, 8, 0.4)';
      } else if (issue.status === 'In Progress') {
        markerColor = '#0284c7'; // blue
        glowColor = 'rgba(2, 132, 199, 0.4)';
      } else if (issue.status === 'Resolved') {
        markerColor = '#10b981'; // green
        glowColor = 'rgba(16, 185, 129, 0.4)';
      }

      // Dynamic custom marker HTML with radar ping animation
      const customIcon = L.divIcon({
        html: `
          <div class="flex items-center justify-center relative" style="width: 32px; height: 32px;">
            <div class="absolute w-7 h-7 rounded-full animate-ping opacity-75" style="background-color: ${glowColor}; animation-duration: 2.2s;"></div>
            <div class="w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 shadow-md flex items-center justify-center" style="background-color: ${markerColor};">
              <div class="w-1 h-1 bg-white rounded-full"></div>
            </div>
          </div>
        `,
        className: 'custom-leaflet-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      // Render standard popup
      const popupContent = `
        <div class="p-1.5 space-y-1.5 font-sans" style="max-width: 200px;">
          <div class="flex items-center gap-1">
            <span class="text-[9px] font-extrabold uppercase px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${issue.category}</span>
            <span class="text-[9px] font-extrabold px-1 py-0.5 rounded bg-emerald-500/10 text-emerald-600">${issue.status}</span>
          </div>
          <h5 class="font-extrabold text-xs text-slate-900 leading-tight m-0" style="font-size: 11px;">${issue.title}</h5>
          <p class="text-[10px] text-slate-500 m-0 leading-snug line-clamp-2">${issue.description}</p>
          <div class="pt-1 flex justify-between items-center border-t border-slate-100 mt-1">
            <span class="text-[9px] text-slate-400 font-bold">👍 ${issue.upvotes} • ✔️ ${issue.verifications}</span>
            <button 
              onclick="window.dispatchEvent(new CustomEvent('open-issue-detail', { detail: '${issue.id}' }))"
              style="background-color: #10b981; color: #020617; border: none; font-weight: 800; font-size: 9px; padding: 2px 6px; border-radius: 4px; cursor: pointer;"
            >
              Logs →
            </button>
          </div>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon: customIcon })
        .bindPopup(popupContent, { minWidth: 180, closeButton: false })
        .addTo(markerGroup);

      // On pin click, update selected sidebar item too
      marker.on('click', () => {
        setSelectedIssue(issue);
      });
    });

    // Auto-fit bounds if we have pins to show
    if (filteredIssues.length > 0) {
      const coordinates = filteredIssues.map(issue => projectCoords(issue.location.lat, issue.location.lng));
      const bounds = L.latLngBounds(coordinates);
      mapRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [categoryFilter, statusFilter, filteredIssues]);

  return (
    <div id="civic-map-tab" className="bg-slate-50 dark:bg-slate-950 p-4 md:p-6 rounded-3xl border border-slate-100 dark:border-slate-900/60 flex flex-col h-[calc(100vh-100px)] space-y-4">
      {/* Header bar with filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs">
        <div>
          <h2 className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Layers className="w-4.5 h-4.5 text-emerald-500" />
            Live Civic Incident Map
          </h2>
          <p className="text-[11px] text-slate-400 font-medium">Real-time OpenStreetMap rendering showing reported community issues.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setSelectedIssue(null);
              }}
              className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Status Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setSelectedIssue(null);
              }}
              className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {statuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Map Division */}
      <div className="flex-1 min-h-0 relative rounded-2xl border border-slate-200 dark:border-slate-800/85 bg-slate-100 dark:bg-slate-900 overflow-hidden flex flex-col md:flex-row shadow-xs">
        
        {/* Real Leaflet Map Division */}
        <div className="flex-1 h-full relative z-10 min-h-[300px]">
          <div ref={mapContainerRef} className="w-full h-full" style={{ outline: 'none' }} />
          {filteredIssues.length === 0 && (
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] z-[1000] flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center shadow-lg max-w-sm space-y-3">
                <p className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">No issues found</p>
                <p className="text-[11px] text-slate-400">There are no reports matching your selected status or category filters on the map.</p>
                <button
                  onClick={() => {
                    setCategoryFilter('all');
                    setStatusFilter('all');
                  }}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black rounded-lg transition"
                >
                  Reset Map Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Detail Sidebar overlay */}
        <div className="w-full md:w-80 shrink-0 bg-white dark:bg-slate-900 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex flex-col p-5 space-y-4 overflow-y-auto">
          <h3 className="text-xs font-black tracking-wider text-slate-400 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Info className="w-4 h-4 text-emerald-500" />
            Selected Report Detail
          </h3>

          {selectedIssue ? (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {/* Thumbnail */}
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 relative border border-slate-100 dark:border-slate-800">
                  <img
                    src={selectedIssue.image}
                    alt={selectedIssue.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[9px] font-extrabold text-slate-950 shadow-md bg-emerald-400">
                    {selectedIssue.category}
                  </span>
                </div>

                {/* Title & Neighborhood */}
                <div className="space-y-1">
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                    {selectedIssue.title}
                  </h4>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-500" />
                    {selectedIssue.location.address}
                  </p>
                </div>

                {/* Description snippet */}
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {selectedIssue.description}
                </p>

                {/* Status Badge */}
                <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850">
                  <span className="text-[9px] font-black uppercase text-slate-400">Current Status</span>
                  <span className="text-[10px] font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {selectedIssue.status}
                  </span>
                </div>

                {/* Local Social Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onUpvote(selectedIssue.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[10px] font-extrabold border transition-all cursor-pointer ${
                      selectedIssue.votedByMe
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    Upvote ({selectedIssue.upvotes})
                  </button>

                  <button
                    onClick={() => onVerify(selectedIssue.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[10px] font-extrabold border transition-all cursor-pointer ${
                      selectedIssue.verifiedByMe
                        ? 'bg-sky-500 border-sky-500 text-slate-950 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirm ({selectedIssue.verifications})
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <button
                id="map-open-detail-btn"
                onClick={() => onSelectIssue(selectedIssue)}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[11px] py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 cursor-pointer border-none"
              >
                <Eye className="w-4 h-4" />
                View Full Timeline Logs
              </button>
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-center p-6 space-y-2 my-auto">
              <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-400">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">No Pin Selected</p>
              <p className="text-[11px] text-slate-400 max-w-[200px] leading-relaxed">
                Click any incident point on the OpenStreetMap interactive canvas to inspect municipal works and community verification logs.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
