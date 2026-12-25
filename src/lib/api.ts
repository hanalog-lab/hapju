import {
  isVocalSession,
  Member,
  SessionSlot,
  Song,
  SongFormInput,
  SongStatus,
  WaitlistEntry,
} from '../types';
import { hashPassword } from './auth';
import { isSupabaseConfigured, supabase } from './supabase';

// ============================================================================
// Local Demo Storage (Supabase 환경변수 설정 전 로컬 테스트용 폴백)
// ============================================================================
const LOCAL_MEMBERS_KEY = 'band_jam_demo_members';
const LOCAL_SONGS_KEY = 'band_jam_demo_songs';

interface LocalMemberRecord extends Member {
  password_hash: string;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function loadLocalMembers(): LocalMemberRecord[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_MEMBERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalMembers(members: LocalMemberRecord[]): void {
  localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(members));
}

function loadLocalSongs(): Song[] {
  try {
    const raw = localStorage.getItem(LOCAL_SONGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const seedSongId = generateId();
  const seed: Song[] = [
    {
      id: seedSongId,
      title: '좋은 밤 좋은 꿈',
      artist: '너드커넥션',
      youtube_url: 'https://www.youtube.com/watch?v=g1L0R5P0-kU',
      memo: '기타2는 어쿠스틱이나 클린톤으로 들어가도 좋을 듯!',
      status: 'recruiting',
      created_by: 'demo-user',
      created_by_name: '민수(예시)',
      created_at: new Date().toISOString(),
      sessions: [
        {
          id: generateId(),
          song_id: seedSongId,
          name: '보컬',
          allow_duplicate: true,
          sort_order: 0,
          applicant_id: null,
          applicant_name: null,
        },
        {
          id: generateId(),
          song_id: seedSongId,
          name: '기타1',
          allow_duplicate: false,
          sort_order: 1,
          applicant_id: 'demo-user',
          applicant_name: '민수(예시)',
        },
        {
          id: generateId(),
          song_id: seedSongId,
          name: '기타2',
          allow_duplicate: false,
          sort_order: 2,
          applicant_id: null,
          applicant_name: null,
        },
        {
          id: generateId(),
          song_id: seedSongId,
          name: '베이스',
          allow_duplicate: false,
          sort_order: 3,
          applicant_id: null,
          applicant_name: null,
        },
        {
          id: generateId(),
          song_id: seedSongId,
          name: '드럼',
          allow_duplicate: false,
          sort_order: 4,
          applicant_id: null,
          applicant_name: null,
        },
      ],
    },
  ];
  saveLocalSongs(seed);
  return seed;
}

function saveLocalSongs(songs: Song[]): void {
  localStorage.setItem(LOCAL_SONGS_KEY, JSON.stringify(songs));
}

// ============================================================================
// Public API (Supabase 또는 Local Demo 자동 선택)
// ============================================================================

export async function loginOrRegister(
  name: string,
  password: string,
  mode: 'login' | 'register'
): Promise<Member> {
  const cleanName = name.trim();
  const cleanPw = password.trim();
  if (!cleanName) throw new Error('이름을 입력해주세요.');
  if (cleanPw.length < 2) throw new Error('비밀번호는 2자 이상 입력해주세요.');

  const passwordHash = await hashPassword(cleanPw);

  if (!isSupabaseConfigured || !supabase) {
    const members = loadLocalMembers();
    const existing = members.find((m) => m.name === cleanName);

    if (mode === 'login') {
      if (!existing) {
        throw new Error('등록되지 않은 이름이에요. "새 멤버 등록" 탭에서 먼저 등록해주세요.');
      }
      if (existing.password_hash !== passwordHash) {
        throw new Error('비밀번호가 일치하지 않아요.');
      }
      return { id: existing.id, name: existing.name, created_at: existing.created_at };
    }

    if (existing) {
      throw new Error('이미 등록된 이름이에요. "로그인" 탭을 이용해주세요.');
    }
    const created: LocalMemberRecord = {
      id: generateId(),
      name: cleanName,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    };
    saveLocalMembers([...members, created]);
    return { id: created.id, name: created.name, created_at: created.created_at };
  }

  // Supabase mode
  const { data: existing, error: fetchError } = await supabase
    .from('members')
    .select('id, name, password_hash, created_at')
    .eq('name', cleanName)
    .maybeSingle();

  if (fetchError) throw new Error(`로그인 확인 중 오류: ${fetchError.message}`);

  if (mode === 'login') {
    if (!existing) {
      throw new Error('등록되지 않은 이름이에요. "새 멤버 등록" 탭에서 먼저 등록해주세요.');
    }
    if (existing.password_hash !== passwordHash) {
      throw new Error('비밀번호가 일치하지 않아요.');
    }
    return { id: existing.id, name: existing.name, created_at: existing.created_at };
  }

  if (existing) {
    throw new Error('이미 등록된 이름이에요. "로그인" 탭을 이용해주세요.');
  }

  const { data: inserted, error: insertError } = await supabase
    .from('members')
    .insert({ name: cleanName, password_hash: passwordHash })
    .select('id, name, created_at')
    .single();

  if (insertError || !inserted) {
    throw new Error(`멤버 등록 실패: ${insertError?.message || '알 수 없는 오류'}`);
  }
  return inserted;
}

export async function fetchSongs(): Promise<Song[]> {
  if (!isSupabaseConfigured || !supabase) {
    return loadLocalSongs().sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  const { data, error } = await supabase
    .from('songs')
    .select('*, song_sessions(*, session_waitlist(*))')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`곡 목록을 불러오지 못했어요: ${error.message}`);

  return (data || []).map((row: Record<string, unknown>) => {
    const rawSessions = (row.song_sessions as (SessionSlot & {
      session_waitlist?: WaitlistEntry[];
    })[]) || [];
    const normalizedSessions: SessionSlot[] = [...rawSessions]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => {
        const rawWaitlist = s.session_waitlist || s.waitlist || [];
        return {
          ...s,
          waitlist: [...rawWaitlist].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          ),
        };
      });
    return {
      id: row.id as string,
      title: row.title as string,
      artist: (row.artist as string) || '',
      youtube_url: (row.youtube_url as string) || '',
      memo: (row.memo as string) || '',
      status: row.status as SongStatus,
      created_by: (row.created_by as string | null) ?? null,
      created_by_name: row.created_by_name as string,
      created_at: row.created_at as string,
      sessions: normalizedSessions,
    };
  });
}

export async function createSong(input: SongFormInput, user: Member): Promise<Song> {
  const validSessions = input.sessions
    .map((s) => ({
      ...s,
      name: s.name.trim(),
      allow_duplicate: isVocalSession(s.name, s.allow_duplicate),
    }))
    .filter((s) => s.name.length > 0);

  if (!input.title.trim()) throw new Error('곡 제목을 입력해주세요.');
  if (validSessions.length === 0) throw new Error('필요한 세션을 최소 1개 이상 추가해주세요.');

  if (!isSupabaseConfigured || !supabase) {
    const songId = generateId();
    const newSong: Song = {
      id: songId,
      title: input.title.trim(),
      artist: input.artist.trim(),
      youtube_url: input.youtube_url.trim(),
      memo: input.memo.trim(),
      status: 'recruiting',
      created_by: user.id,
      created_by_name: user.name,
      created_at: new Date().toISOString(),
      sessions: validSessions.map((s, idx) => ({
        id: generateId(),
        song_id: songId,
        name: s.name,
        allow_duplicate: s.allow_duplicate,
        sort_order: idx,
        applicant_id: null,
        applicant_name: null,
      })),
    };
    const songs = loadLocalSongs();
    saveLocalSongs([newSong, ...songs]);
    return newSong;
  }

  const { data: songRow, error: songError } = await supabase
    .from('songs')
    .insert({
      title: input.title.trim(),
      artist: input.artist.trim(),
      youtube_url: input.youtube_url.trim(),
      memo: input.memo.trim(),
      status: 'recruiting',
      created_by: user.id,
      created_by_name: user.name,
    })
    .select('*')
    .single();

  if (songError || !songRow) {
    throw new Error(`곡 등록 실패: ${songError?.message || '알 수 없는 오류'}`);
  }

  const sessionsPayload = validSessions.map((s, idx) => ({
    song_id: songRow.id,
    name: s.name,
    allow_duplicate: s.allow_duplicate,
    sort_order: idx,
  }));

  const { data: sessionRows, error: sessionError } = await supabase
    .from('song_sessions')
    .insert(sessionsPayload)
    .select('*');

  if (sessionError) {
    throw new Error(`세션 등록 실패: ${sessionError.message}`);
  }

  return {
    ...songRow,
    sessions: (sessionRows || []).sort((a, b) => a.sort_order - b.sort_order),
  };
}

export async function updateSong(songId: string, input: SongFormInput): Promise<void> {
  const validSessions = input.sessions
    .map((s) => ({
      ...s,
      name: s.name.trim(),
      allow_duplicate: isVocalSession(s.name, s.allow_duplicate),
    }))
    .filter((s) => s.name.length > 0);

  if (!input.title.trim()) throw new Error('곡 제목을 입력해주세요.');
  if (validSessions.length === 0) throw new Error('필요한 세션을 최소 1개 이상 남겨주세요.');

  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    const updated = songs.map((song) => {
      if (song.id !== songId) return song;
      return {
        ...song,
        title: input.title.trim(),
        artist: input.artist.trim(),
        youtube_url: input.youtube_url.trim(),
        memo: input.memo.trim(),
        sessions: validSessions.map((s, idx) => ({
          id: s.id || generateId(),
          song_id: songId,
          name: s.name,
          allow_duplicate: s.allow_duplicate,
          sort_order: idx,
          applicant_id: s.applicant_id ?? null,
          applicant_name: s.applicant_name ?? null,
        })),
      };
    });
    saveLocalSongs(updated);
    return;
  }

  const { error: songError } = await supabase
    .from('songs')
    .update({
      title: input.title.trim(),
      artist: input.artist.trim(),
      youtube_url: input.youtube_url.trim(),
      memo: input.memo.trim(),
    })
    .eq('id', songId);

  if (songError) throw new Error(`곡 수정 실패: ${songError.message}`);

  const { data: existingRows, error: fetchError } = await supabase
    .from('song_sessions')
    .select('id')
    .eq('song_id', songId);

  if (fetchError) throw new Error(`기존 세션 조회 실패: ${fetchError.message}`);

  const existingIds = new Set((existingRows || []).map((r) => r.id as string));
  const keptIds = new Set(validSessions.filter((s) => s.id).map((s) => s.id!));
  const toDeleteIds = Array.from(existingIds).filter((id) => !keptIds.has(id));

  if (toDeleteIds.length > 0) {
    const { error: delError } = await supabase
      .from('song_sessions')
      .delete()
      .in('id', toDeleteIds);
    if (delError) throw new Error(`세션 삭제 실패: ${delError.message}`);
  }

  for (let idx = 0; idx < validSessions.length; idx++) {
    const s = validSessions[idx];
    if (s.id && existingIds.has(s.id)) {
      const { error: updError } = await supabase
        .from('song_sessions')
        .update({
          name: s.name,
          allow_duplicate: s.allow_duplicate,
          sort_order: idx,
        })
        .eq('id', s.id);
      if (updError) throw new Error(`세션 수정 실패: ${updError.message}`);
    } else {
      const { error: insError } = await supabase.from('song_sessions').insert({
        song_id: songId,
        name: s.name,
        allow_duplicate: s.allow_duplicate,
        sort_order: idx,
      });
      if (insError) throw new Error(`세션 추가 실패: ${insError.message}`);
    }
  }
}

export async function toggleSongStatus(songId: string, nextStatus: SongStatus): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    saveLocalSongs(
      songs.map((s) => (s.id === songId ? { ...s, status: nextStatus } : s))
    );
    return;
  }

  const { error } = await supabase
    .from('songs')
    .update({ status: nextStatus })
    .eq('id', songId);

  if (error) throw new Error(`상태 변경 실패: ${error.message}`);
}

export async function deleteSong(songId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    saveLocalSongs(songs.filter((s) => s.id !== songId));
    return;
  }

  const { error } = await supabase.from('songs').delete().eq('id', songId);
  if (error) throw new Error(`곡 삭제 실패: ${error.message}`);
}

export async function applyToSession(
  song: Song,
  session: SessionSlot,
  user: Member
): Promise<void> {
  if (song.status !== 'recruiting') {
    throw new Error('이미 합주 확정(모집 마감)된 곡이라 지원할 수 없어요.');
  }
  if (session.applicant_id) {
    throw new Error('이미 다른 멤버가 지원한 세션이에요.');
  }

  const targetAllowsDuplicate = isVocalSession(session.name, session.allow_duplicate);
  if (!targetAllowsDuplicate) {
    const alreadyInInstrument = song.sessions.find(
      (s) =>
        s.applicant_id === user.id &&
        !isVocalSession(s.name, s.allow_duplicate)
    );
    if (alreadyInInstrument) {
      throw new Error(
        `이미 "${alreadyInInstrument.name}" 세션에 지원했어요. 악기 세션은 곡당 1개만 가능하며, 보컬은 중복 지원할 수 있어요!`
      );
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    const updated = songs.map((item) => {
      if (item.id !== song.id) return item;
      return {
        ...item,
        sessions: item.sessions.map((s) =>
          s.id === session.id
            ? { ...s, applicant_id: user.id, applicant_name: user.name }
            : s
        ),
      };
    });
    saveLocalSongs(updated);
    return;
  }

  // 동시성 방지를 위해 applicant_id가 null일 때만 업데이트
  const { data, error } = await supabase
    .from('song_sessions')
    .update({ applicant_id: user.id, applicant_name: user.name })
    .eq('id', session.id)
    .is('applicant_id', null)
    .select('id');

  if (error) throw new Error(`세션 지원 실패: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error('방금 다른 멤버가 먼저 지원했어요! 새로고침 후 확인해주세요.');
  }
}

export async function cancelSession(sessionId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    const updated = songs.map((song) => ({
      ...song,
      sessions: song.sessions.map((s) =>
        s.id === sessionId ? { ...s, applicant_id: null, applicant_name: null } : s
      ),
    }));
    saveLocalSongs(updated);
    return;
  }

  const { error } = await supabase
    .from('song_sessions')
    .update({ applicant_id: null, applicant_name: null })
    .eq('id', sessionId);

  if (error) throw new Error(`지원 취소 실패: ${error.message}`);
}

export async function joinWaitlist(
  song: Song,
  session: SessionSlot,
  user: Member
): Promise<void> {
  if (song.status !== 'recruiting') {
    throw new Error('이미 합주가 확정된 곡이라 줄서기가 안 돼요.');
  }
  if (session.applicant_id === user.id) {
    throw new Error('이미 본인이 맡고 있는 세션이에요!');
  }
  const existing = (session.waitlist || []).find((w) => w.member_id === user.id);
  if (existing) {
    throw new Error('이미 이 세션에 줄을 서고 있어요!');
  }

  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    const updated = songs.map((item) => {
      if (item.id !== song.id) return item;
      return {
        ...item,
        sessions: item.sessions.map((s) =>
          s.id === session.id
            ? {
                ...s,
                waitlist: [
                  ...(s.waitlist || []),
                  {
                    id: generateId(),
                    session_id: session.id,
                    member_id: user.id,
                    member_name: user.name,
                    created_at: new Date().toISOString(),
                  },
                ],
              }
            : s
        ),
      };
    });
    saveLocalSongs(updated);
    return;
  }

  const { error } = await supabase.from('session_waitlist').insert({
    session_id: session.id,
    member_id: user.id,
    member_name: user.name,
  });

  if (error) throw new Error(`줄서기 실패: ${error.message}`);
}

export async function leaveWaitlist(waitlistId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const songs = loadLocalSongs();
    const updated = songs.map((song) => ({
      ...song,
      sessions: song.sessions.map((s) => ({
        ...s,
        waitlist: (s.waitlist || []).filter((w) => w.id !== waitlistId),
      })),
    }));
    saveLocalSongs(updated);
    return;
  }

  const { error } = await supabase
    .from('session_waitlist')
    .delete()
    .eq('id', waitlistId);

  if (error) throw new Error(`줄서기 취소 실패: ${error.message}`);
}
