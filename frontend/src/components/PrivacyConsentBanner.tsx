'use client';

import React, { useState, useEffect } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';

export default function PrivacyConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('superclinic_privacy_consent');
    if (!saved) {
      setVisible(true);
    }
  }, []);

  const handleSave = (status: 'accepted_all' | 'essential_only' | 'custom') => {
    localStorage.setItem(
      'superclinic_privacy_consent',
      JSON.stringify({
        status,
        essential: true,
        analytics: status === 'accepted_all' ? true : status === 'essential_only' ? false : analyticsEnabled,
        savedAt: new Date().toISOString()
      })
    );
    setShowPreferences(false);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-lg z-40">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <Cookie className="w-4 h-4" />
            </div>
            <h4 className="font-extrabold text-sm text-slate-900">We Value Your Privacy</h4>
          </div>
          <button
            onClick={() => handleSave('essential_only')}
            aria-label="Dismiss privacy banner"
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          SuperClinic (by MediTrack Software Solutions LLP) uses strictly necessary storage to keep your clinical &amp; pharmacy session secure, and optional preferences to enhance speed. We never use patient medical history for ad targeting.
        </p>

        {showPreferences && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Strictly Necessary Session Storage
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Always On</span>
            </div>
            <label className="flex items-center justify-between cursor-pointer pt-1">
              <span className="text-slate-600">Performance &amp; Workflow Preferences</span>
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="rounded border-slate-300 text-teal-600"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {showPreferences ? (
            <button
              type="button"
              onClick={() => handleSave('custom')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowPreferences(true)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
            >
              Manage Preferences
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave('essential_only')}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={() => handleSave('accepted_all')}
            className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition ml-auto"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
