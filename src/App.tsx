import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Guitar,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { SongCard } from './components/SongCard';
import { SongFormModal } from './components/SongFormModal';
import {
  applyToSession,
  cancelSession,
  createSong,
  deleteSong,
  fetchSongs,
  joinWaitlist,
  leaveWaitlist,
  toggleSongStatus,
  updateSong,
} from './lib/api';
import { getSavedMember, saveMemberSession } from './lib/auth';
import { isSupabaseConfigured } from './lib/supabase';
import { Member, SessionSlot, Song, SongFormInput } from './types';

type FilterTab = 'all' | 'recruiting' | 'confirmed' | 'mine';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<Member | null>(() => getSavedMember());
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [songModalOpen, setSongModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadSongs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSongs();
      setSongs(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '곡 목록 로딩 실패');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSongs();
  }, [loadSongs]);

  const handleLoginSuccess = (member: Member) => {
    setCurrentUser(member);
    saveMemberSession(member);
    showToast('success', `${member.name}님, 환영해요! 원하는 세션에 지원해보세요.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveMemberSession(null);
    showToast('success', '로그아웃되었어요.');
  };

  const handleOpenAddSong = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setEditingSong(null);
    setSongModalOpen(true);
  };

  const handleOpenEditSong = (song: Song) => {
    setEditingSong(song);
    setSongModalOpen(true);
  };

  const handleSaveSong = async (input: SongFormInput, songId?: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (songId) {
      await updateSong(songId, input);
      showToast('success', '곡 정보가 수정되었어요.');
    } else {
      await createSong(input, currentUser);
      showToast('success', '새 합주곡이 등록되었어요! 모집중!');
    }
    await loadSongs();
  };

  const handleApply = async (song: Song, session: SessionSlot) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await applyToSession(song, session, currentUser);
      showToast('success', `"${song.title}" - ${session.name} 지원 완료!`);
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '지원에 실패했어요.');
    }
  };

  const handleCancel = async (session: SessionSlot) => {
    try {
      await cancelSession(session.id);
      showToast('success', `${session.name} 지원을 취소했어요.`);
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '취소에 실패했어요.');
    }
  };

  const handleJoinWaitlist = async (song: Song, session: SessionSlot) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await joinWaitlist(song, session, currentUser);
      showToast('success', `"${song.title}" - ${session.name} 줄서기 완료!`);
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '줄서기에 실패했어요.');
    }
  };

  const handleLeaveWaitlist = async (waitlistId: string) => {
    try {
      await leaveWaitlist(waitlistId);
      showToast('success', '줄서기를 취소했어요.');
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '줄서기 취소에 실패했어요.');
    }
  };

  const handleToggleStatus = async (song: Song) => {
    const nextStatus = song.status === 'recruiting' ? 'confirmed' : 'recruiting';
    try {
      await toggleSongStatus(song.id, nextStatus);
      showToast(
        'success',
        nextStatus === 'confirmed'
          ? `"${song.title}" 합주가 확정되었어요!`
          : `"${song.title}" 다시 모집중으로 열렸어요.`
      );
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '상태 변경 실패');
    }
  };

  const handleDelete = async (song: Song) => {
    try {
      await deleteSong(song.id);
      showToast('success', `"${song.title}" 곡이 삭제되었어요.`);
      await loadSongs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '삭제 실패');
    }
  };

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return songs.filter((song) => {
      if (filter === 'recruiting' && song.status !== 'recruiting') return false;
      if (filter === 'confirmed' && song.status !== 'confirmed') return false;
      if (filter === 'mine') {
        if (!currentUser) return false;
        const applied = song.sessions.some((s) => s.applicant_id === currentUser.id);
        const created = song.created_by === currentUser.id;
        if (!applied && !created) return false;
      }
      if (!q) return true;
      const inTitle = song.title.toLowerCase().includes(q);
      const inArtist = song.artist.toLowerCase().includes(q);
      const inMember = song.sessions.some((s) =>
        (s.applicant_name || '').toLowerCase().includes(q)
      );
      return inTitle || inArtist || inMember;
    });
  }, [songs, filter, search, currentUser]);

  const counts = useMemo(() => {
    return {
      all: songs.length,
      recruiting: songs.filter((s) => s.status === 'recruiting').length,
      confirmed: songs.filter((s) => s.status === 'confirmed').length,
    };
  }, [songs]);

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-stone-800">
      {/* 상단 네비게이션 */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#F6F5F1]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A6B5D] text-white shadow-sm">
              <Guitar className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-stone-800 sm:text-lg">
                합주곡 정해봐요
              </h1>
              <p className="hidden text-xs text-stone-500 sm:block">
                하고 싶은 곡 올리고 세션 지원하기 (악기+보컬 중복 가능)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSongs}
              title="새로고침"
              className="rounded-xl border border-stone-200 bg-white p-2 text-stone-500 hover:bg-stone-50 hover:text-stone-800"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700">
                  <User className="h-3.5 w-3.5 text-[#4A6B5D]" />
                  {currentUser.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="로그아웃"
                  className="rounded-xl border border-stone-200 bg-white p-2 text-stone-400 hover:bg-stone-50 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                로그인
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenAddSong}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A6B5D] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3D594D] sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              곡 추가
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* 로컬 데모 모드 안내 배너 */}
        {!isSupabaseConfigured && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800 sm:text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">로컬 테스트 모드</span>로 실행 중이에요. 현재
              브라우저에만 저장되며, 친구들과 실시간 공유 및 도메인 배포를 하려면{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">README.md</code>{' '}
              안내에 따라 무료 Supabase 키를 연결해주세요.
            </div>
          </div>
        )}

        {/* 필터 & 검색 */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `전체 (${counts.all})` },
                { id: 'recruiting', label: `모집중 (${counts.recruiting})` },
                { id: 'confirmed', label: `합주 확정 (${counts.confirmed})` },
                { id: 'mine', label: '내 참여곡' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  filter === tab.id
                    ? 'bg-stone-800 text-white shadow-sm'
                    : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="곡명, 가수, 멤버 검색..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm text-stone-800 placeholder-stone-400 focus:border-stone-400 focus:outline-none"
            />
          </div>
        </div>

        {/* 곡 목록 그리드 */}
        {loading && songs.length === 0 ? (
          <div className="py-20 text-center text-sm text-stone-500">
            합주곡 목록을 불러오는 중...
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 py-16 text-center">
            <p className="text-sm text-stone-500">
              {filter === 'mine' && !currentUser
                ? '로그인하면 내가 올리거나 지원한 곡을 모아볼 수 있어요.'
                : '조건에 맞는 합주곡이 없어요. 첫 곡을 추가해보세요!'}
            </p>
            <button
              type="button"
              onClick={filter === 'mine' && !currentUser ? () => setAuthModalOpen(true) : handleOpenAddSong}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4A6B5D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D594D]"
            >
              <Plus className="h-4 w-4" />
              {filter === 'mine' && !currentUser ? '로그인하기' : '곡 추가하기'}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredSongs.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                currentUser={currentUser}
                onRequireAuth={() => setAuthModalOpen(true)}
                onApply={handleApply}
                onCancel={handleCancel}
                onJoinWaitlist={handleJoinWaitlist}
                onLeaveWaitlist={handleLeaveWaitlist}
                onEdit={handleOpenEditSong}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>

      {/* 토스트 알림 */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-4">
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-800'
                : 'border-rose-200 bg-rose-50/95 text-rose-800'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <SongFormModal
        isOpen={songModalOpen}
        editingSong={editingSong}
        onClose={() => {
          setSongModalOpen(false);
          setEditingSong(null);
        }}
        onSubmit={handleSaveSong}
      />
    </div>
  );
}
