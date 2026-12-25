export type SongStatus = 'recruiting' | 'confirmed';

export interface Member {
  id: string;
  name: string;
  created_at?: string;
}

export interface WaitlistEntry {
  id: string;
  session_id: string;
  member_id: string | null;
  member_name: string;
  created_at: string;
}

export interface SessionSlot {
  id: string;
  song_id: string;
  name: string;
  allow_duplicate: boolean;
  sort_order: number;
  applicant_id: string | null;
  applicant_name: string | null;
  waitlist?: WaitlistEntry[];
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  youtube_url: string;
  memo: string;
  status: SongStatus;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
  sessions: SessionSlot[];
}

export interface SessionDraft {
  id?: string;
  name: string;
  allow_duplicate: boolean;
  applicant_id?: string | null;
  applicant_name?: string | null;
}

export interface SongFormInput {
  title: string;
  artist: string;
  youtube_url: string;
  memo: string;
  sessions: SessionDraft[];
}

export const DEFAULT_SESSION_PRESETS: SessionDraft[] = [
  { name: '보컬', allow_duplicate: true },
  { name: '기타1', allow_duplicate: false },
  { name: '기타2', allow_duplicate: false },
  { name: '베이스', allow_duplicate: false },
  { name: '키보드', allow_duplicate: false },
  { name: '드럼', allow_duplicate: false },
];

export function isVocalSession(name: string, allowDuplicate?: boolean): boolean {
  if (allowDuplicate) return true;
  const lower = name.trim().toLowerCase();
  return lower.includes('보컬') || lower.includes('vocal') || lower.includes('코러스');
}
