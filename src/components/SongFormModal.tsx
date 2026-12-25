import React, { useEffect, useState } from 'react';
import { Mic, Plus, Trash2, X, Youtube } from 'lucide-react';
import {
  DEFAULT_SESSION_PRESETS,
  isVocalSession,
  SessionDraft,
  Song,
  SongFormInput,
} from '../types';

interface SongFormModalProps {
  isOpen: boolean;
  editingSong: Song | null;
  onClose: () => void;
  onSubmit: (input: SongFormInput, songId?: string) => Promise<void>;
}

const QUICK_SESSION_OPTIONS: SessionDraft[] = [
  { name: '보컬', allow_duplicate: true },
  { name: '기타', allow_duplicate: false },
  { name: '베이스', allow_duplicate: false },
  { name: '키보드', allow_duplicate: false },
  { name: '드럼', allow_duplicate: false },
  { name: '코러스', allow_duplicate: true },
];

export const SongFormModal: React.FC<SongFormModalProps> = ({
  isOpen,
  editingSong,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [memo, setMemo] = useState('');
  const [sessions, setSessions] = useState<SessionDraft[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingSong) {
      setTitle(editingSong.title);
      setArtist(editingSong.artist);
      setYoutubeUrl(editingSong.youtube_url);
      setMemo(editingSong.memo);
      setSessions(
        editingSong.sessions.map((s) => ({
          id: s.id,
          name: s.name,
          allow_duplicate: s.allow_duplicate,
          applicant_id: s.applicant_id,
          applicant_name: s.applicant_name,
        }))
      );
    } else {
      setTitle('');
      setArtist('');
      setYoutubeUrl('');
      setMemo('');
      setSessions(DEFAULT_SESSION_PRESETS.map((s) => ({ ...s })));
    }
  }, [isOpen, editingSong]);

  if (!isOpen) return null;

  const handleAddSession = (preset?: SessionDraft) => {
    if (preset) {
      setSessions((prev) => [...prev, { ...preset }]);
    } else {
      setSessions((prev) => [...prev, { name: '', allow_duplicate: false }]);
    }
  };

  const handleSessionNameChange = (idx: number, value: string) => {
    setSessions((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const autoDup = isVocalSession(value, false);
        return {
          ...item,
          name: value,
          allow_duplicate: autoDup ? true : item.allow_duplicate,
        };
      })
    );
  };

  const handleToggleDuplicate = (idx: number) => {
    setSessions((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, allow_duplicate: !item.allow_duplicate } : item
      )
    );
  };

  const handleRemoveSession = (idx: number) => {
    setSessions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(
        {
          title,
          artist,
          youtube_url: youtubeUrl,
          memo,
          sessions,
        },
        editingSong?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장에 실패했어요.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {editingSong ? '합주곡 수정하기' : '새 합주곡 추가하기'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                곡 제목 <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 한 페이지가 될 수 있게"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                아티스트
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="예: DAY6"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-300">
              <Youtube className="h-4 w-4 text-rose-400" />
              유튜브 / 참고 음원 링크
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              한줄 메모 (키, 난이도, 참고사항 등)
            </label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 원키로 진행, 기타2는 세컨드 리프 위주"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">필요한 세션 설정</h3>
                <p className="text-xs text-slate-400">
                  이름을 직접 고치거나 빼고 더할 수 있어요. 보컬은 다른 악기와 중복 지원됩니다.
                </p>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_SESSION_OPTIONS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleAddSession(preset)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-indigo-500 hover:bg-slate-800"
                >
                  <Plus className="h-3 w-3" />
                  {preset.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleAddSession()}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
              >
                <Plus className="h-3 w-3" />
                직접 추가
              </button>
            </div>

            <div className="space-y-2">
              {sessions.map((session, idx) => (
                <div
                  key={session.id || `new-${idx}`}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2"
                >
                  <input
                    type="text"
                    value={session.name}
                    onChange={(e) => handleSessionNameChange(idx, e.target.value)}
                    placeholder="세션명 (예: 퍼커션)"
                    className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                  />

                  {session.applicant_name && (
                    <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                      지원: {session.applicant_name}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleDuplicate(idx)}
                    title="다른 악기와 중복 지원 가능 여부"
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                      session.allow_duplicate
                        ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Mic className="h-3 w-3" />
                    {session.allow_duplicate ? '중복가능' : '단독'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveSession(idx)}
                    className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    title="세션 삭제"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {sessions.length === 0 && (
                <p className="py-3 text-center text-xs text-slate-500">
                  위 버튼을 눌러 필요한 세션을 추가해주세요.
                </p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? '저장 중...' : editingSong ? '수정 완료' : '모집 시작하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
