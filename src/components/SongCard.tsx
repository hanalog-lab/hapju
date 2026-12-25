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
  onJoinWaitlist: (song: Song, session: SessionSlot) => Promise<void>;
  onLeaveWaitlist: (waitlistId: string) => Promise<void>;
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
  onJoinWaitlist,
  onLeaveWaitlist,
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

  const handleJoinWaitlistClick = async (session: SessionSlot) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setBusySessionId(session.id);
    try {
      await onJoinWaitlist(song, session);
    } finally {
      setBusySessionId(null);
    }
  };

  const handleLeaveWaitlistClick = async (sessionId: string, waitlistId: string) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setBusySessionId(sessionId);
    try {
      await onLeaveWaitlist(waitlistId);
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
      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
        isRecruiting
          ? 'border-stone-200/90 bg-white hover:border-stone-300'
          : 'border-stone-200 bg-stone-50/70'
      }`}
    >
      <div>
        {/* 상단 상태 & 작성자 액션 */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isRecruiting ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                모집중
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                합주 확정
              </span>
            )}
            <span className="text-xs text-stone-400">올린 사람: {song.created_by_name}</span>
          </div>

          {isOwner && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(song)}
                disabled={busyAction}
                title="곡/세션 수정"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggle}
                disabled={busyAction}
                title={isRecruiting ? '모집 마감(합주 확정)' : '다시 모집중으로 변경'}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#4A6B5D]"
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
                className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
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
              <h3 className="text-lg font-bold text-stone-800">{song.title}</h3>
              {song.artist && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-stone-500">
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
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
              >
                <Youtube className="h-3.5 w-3.5" />
                듣기
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {song.memo && (
            <p className="mt-2 rounded-xl bg-stone-100/80 px-3 py-2 text-xs text-stone-600">
              {song.memo}
            </p>
          )}
        </div>

        {/* 모집 진행률 */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-stone-400">세션 현황</span>
            <span className="font-semibold text-stone-600">
              {filledCount} / {totalCount} 완료
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                filledCount === totalCount && totalCount > 0
                  ? 'bg-emerald-500/80'
                  : 'bg-[#4A6B5D]/80'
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
            const waitlist = session.waitlist || [];
            const myWaitlist = currentUser
              ? waitlist.find((w) => w.member_id === currentUser.id)
              : undefined;

            return (
              <div
                key={session.id}
                className={`rounded-xl border px-3 py-2 text-sm transition ${
                  isMine
                    ? 'border-[#4A6B5D]/35 bg-[#4A6B5D]/5'
                    : isTaken
                      ? 'border-stone-200/80 bg-stone-50/70'
                      : 'border-stone-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-stone-700">{session.name}</span>
                    {vocalDup && (
                      <span
                        title="다른 악기와 중복 지원 가능"
                        className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-200/80 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
                      >
                        <Mic className="h-2.5 w-2.5" />
                        중복가능
                      </span>
                    )}
                  </div>

                  <div className="ml-2 flex shrink-0 items-center gap-1.5">
                    {isTaken ? (
                      <>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                            isMine
                              ? 'bg-[#4A6B5D]/15 text-[#3D594D]'
                              : 'bg-stone-200/70 text-stone-700'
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
                            className="rounded-lg border border-stone-200 px-2 py-0.5 text-xs text-stone-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            {isBusy ? '...' : '취소'}
                          </button>
                        )}
                        {!isMine && isRecruiting && (
                          myWaitlist ? (
                            <button
                              type="button"
                              onClick={() => handleLeaveWaitlistClick(session.id, myWaitlist.id)}
                              disabled={isBusy}
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                            >
                              {isBusy ? '...' : '줄취소'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleJoinWaitlistClick(session)}
                              disabled={isBusy}
                              className="rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-xs font-medium text-stone-600 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                            >
                              {isBusy ? '...' : '줄서기'}
                            </button>
                          )
                        )}
                      </>
                    ) : isRecruiting ? (
                      <button
                        type="button"
                        onClick={() => handleApplyClick(session)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#4A6B5D] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#3D594D] disabled:opacity-50"
                      >
                        <UserPlus className="h-3 w-3" />
                        {isBusy ? '처리중' : '지원하기'}
                      </button>
                    ) : (
                      <span className="text-xs text-stone-400">빈 자리</span>
                    )}
                  </div>
                </div>

                {waitlist.length > 0 && (
                  <p className="mt-1.5 pl-1 text-xs text-amber-700/90">
                    ↳ {waitlist.map((w) => w.member_name).join(', ')}님이 줄서있어요
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isOwner && (
        <div className="mt-4 flex items-center justify-end border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={handleToggle}
            disabled={busyAction}
            className={`w-full rounded-xl py-2 text-xs font-semibold transition ${
              isRecruiting
                ? 'bg-stone-100 text-stone-700 hover:bg-[#4A6B5D] hover:text-white'
                : 'border border-stone-200 text-stone-600 hover:bg-stone-100'
            }`}
          >
            {isRecruiting ? '모집 마감 / 합주 확정하기' : '다시 모집중으로 열기'}
          </button>
        </div>
      )}
    </div>
  );
};
