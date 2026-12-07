import React, { useState, useEffect } from 'react';
import { X, Save, Copy, Check, FileText, Sparkles } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { dataService } from '../../../services/dataService';
import { clsx } from 'clsx';

interface LessonNotesDrawerProps {
  lessonId: string;
  lessonTitleBn: string;
  isOpen: boolean;
  onClose: () => void;
}

export const LessonNotesDrawer: React.FC<LessonNotesDrawerProps> = ({
  lessonId,
  lessonTitleBn,
  isOpen,
  onClose,
}) => {
  const [content, setContent] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const existing = dataService.getLessonNote(lessonId);
      setContent(existing?.content || '');
      setLastSavedAt(existing?.updatedAt || null);
    }
  }, [lessonId, isOpen]);

  const handleSave = () => {
    const saved = dataService.saveLessonNote(lessonId, content);
    setLastSavedAt(saved.updatedAt);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-dark-900/40 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-surface-200 animate-slide-in">
        {/* Header */}
        <div className="p-4 border-b border-surface-200 flex items-center justify-between bg-surface-50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-dark-900">ব্যক্তিগত পাঠ নোট</h3>
              <p className="text-[10px] text-dark-500 font-mono truncate max-w-[240px]">
                {lessonTitleBn}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-900 hover:bg-surface-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Text Area */}
        <div className="flex-1 p-4 flex flex-col space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-dark-400">
            <span>কুইক মেমো ও রিভিশন পয়েন্টার</span>
            {lastSavedAt && (
              <span className="text-emerald-700 font-semibold">
                ✓ সংরক্ষিত: {new Date(lastSavedAt).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="গুরুত্বপূর্ণ পয়েন্ট, পরীক্ষার জন্য নিজের ট্রিক বা কনফিউজিং তথ্য এখানে লিখে রাখুন..."
            className="flex-1 w-full p-3.5 rounded-xl border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500 font-sans leading-relaxed resize-none shadow-xs"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-dark-400 pt-1">
            <span>{content.length} অক্ষর • {content.trim() ? content.trim().split(/\s+/).length : 0} শব্দ</span>
            <span>অটো-সিঙ্ক সক্রিয়</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-surface-200 bg-surface-50 flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            disabled={!content.trim()}
            icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copied ? 'কপি হয়েছে' : 'কপি করুন'}
          </Button>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={onClose}>
              বন্ধ করুন
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleSave}
              icon={<Save className="w-3.5 h-3.5" />}
            >
              সংরক্ষণ করুন
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
