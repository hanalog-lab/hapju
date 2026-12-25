import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Mic,
  Music2,
  RotateCcw,
  Trash2,
  UserCheck,
  UserPlus,
  Youtube,
} from 'lucide-react';
import { isVocalSession, Member, SessionSlot, Song } from '../types';

interface SongCardProps {
  song: Song;
  currentUser: Member | null;
  onRequireAuth: () => void;
  onApply: (song: Song, session: SessionSlot) => Promise<void>;
  onCancel: (session: SessionSlot) => Promise<void>;
  onEdit: (song: Song) => void;
  onToggleStatus: (song: Song) => Promise<void>;
  onDelete: (song: Song) => Promise<void>;
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `https://${trimmed}`;
}

export const SongCard: React.FC<SongCardProps> = ({
  song,
  currentUser,
  onRequireAuth,
  onApply,
  onCancel,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const isOwner = Boolean(currentUser && song.created_by === currentUser.id);
  const isRecruiting = song.status === 'recruiting';
  const filledCount = song.sessions.filter((s) => Boolean(s.applicant_id)).length;
  const totalCount = song.sessions.length;
  const progressPercent = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  const handleApplyClick = async (session: SessionSlot) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setBusySessionId(session.id);
    try {
      await onApply(song, session);
    } finally {
      setBusySessionId(null);
    }
  };

  const handleCancelClick = async (session: SessionSlot) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setBusySessionId(session.id);
    try {
      await onCancel(session);
    } finally {
      setBusySessionId(null);
    }
  };

  const handleToggle = async () => {
    setBusyAction(true);
    try {
      await onToggleStatus(song);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`"${song.title}" 곡을 정말 삭제할까요?`)) return;
    setBusyAction(true);
    try {
      await onDelete(song);
    } finally {
      setBusyAction(false);
    }
  };

  const safeYoutubeUrl = normalizeUrl(song.youtube_url);

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
        isRecruiting
          ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
          : 'border-indigo-500/30 bg-slate-900/60'
      }`}
    >
      <div>
        {/* 상단 상태 & 작성자 액션 */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isRecruiting ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                모집중
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/40">
                <CheckCircle2 className="h-3.5 w-3.5" />
                합주 확정
              </span>
            )}
            <span className="text-xs text-slate-400">올린 사람: {song.created_by_name}</span>
          </div>

          {isOwner && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(song)}
                disabled={busyAction}
                title="곡/세션 수정"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggle}
                disabled={busyAction}
                title={isRecruiting ? '모집 마감(합주 확정)' : '다시 모집중으로 변경'}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-indigo-300"
              >
                {isRecruiting ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busyAction}
                title="곡 삭제"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* 곡 제목 & 아티스트 */}
        <div className="mb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-white">{song.title}</h3>
              {song.artist && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-400">
                  <Music2 className="h-3.5 w-3.5" />
                  {song.artist}
                </p>
              )}
            </div>

            {safeYoutubeUrl && (
              <a
                href={safeYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
              >
                <Youtube className="h-3.5 w-3.5" />
                듣기
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {song.memo && (
            <p className="mt-2 rounded-xl bg-slate-950/70 px-3 py-2 text-xs text-slate-300">
              {song.memo}
            </p>
          )}
        </div>

        {/* 모집 진행률 */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-slate-400">세션 현황</span>
            <span className="font-semibold text-slate-200">
              {filledCount} / {totalCount} 완료
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                filledCount === totalCount && totalCount > 0
                  ? 'bg-emerald-400'
                  : 'bg-indigo-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 세션 목록 */}
        <div className="space-y-2">
          {song.sessions.map((session) => {
            const isMine = Boolean(currentUser && session.applicant_id === currentUser.id);
            const isTaken = Boolean(session.applicant_id);
            const vocalDup = isVocalSession(session.name, session.allow_duplicate);
            const isBusy = busySessionId === session.id;

            return (
              <div
                key={session.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition ${
                  isMine
                    ? 'border-indigo-500/50 bg-indigo-500/10'
                    : isTaken
                      ? 'border-slate-800 bg-slate-950/50'
                      : 'border-slate-800/80 bg-slate-950/80'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium text-slate-200">{session.name}</span>
                  {vocalDup && (
                    <span
                      title="다른 악기와 중복 지원 가능"
                      className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
                    >
                      <Mic className="h-2.5 w-2.5" />
                      중복가능
                    </span>
                  )}
                </div>

                <div className="ml-2 flex shrink-0 items-center gap-2">
                  {isTaken ? (
                    <>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                          isMine
                            ? 'bg-indigo-500/25 text-indigo-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        <UserCheck className="h-3 w-3" />
                        {session.applicant_name}
                      </span>
                      {(isMine || isOwner) && isRecruiting && (
                        <button
                          type="button"
                          onClick={() => handleCancelClick(session)}
                          disabled={isBusy}
                          className="rounded-lg border border-slate-700 px-2 py-0.5 text-xs text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                        >
                          {isBusy ? '...' : '취소'}
                        </button>
                      )}
                    </>
                  ) : isRecruiting ? (
                    <button
                      type="button"
                      onClick={() => handleApplyClick(session)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/90 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <UserPlus className="h-3 w-3" />
                      {isBusy ? '처리중' : '지원하기'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">빈 자리</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isOwner && (
        <div className="mt-4 flex items-center justify-end border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={handleToggle}
            disabled={busyAction}
            className={`w-full rounded-xl py-2 text-xs font-semibold transition ${
              isRecruiting
                ? 'bg-slate-800 text-slate-200 hover:bg-indigo-600 hover:text-white'
                : 'border border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {isRecruiting ? '모집 마감 / 합주 확정하기' : '다시 모집중으로 열기'}
          </button>
        </div>
      )}
    </div>
  );
};
