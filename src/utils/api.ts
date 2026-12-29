import type {
  BidangInfo,
  InstansiConfig,
  MasterData,
  Pegawai,
  PejabatPenandatangan,
  SpjRecord,
  UserSession,
} from '../types';

const TOKEN_KEY = 'sitransisi_auth_token';
const USER_KEY = 'sitransisi_auth_user';
const LOCAL_SPJ_KEY = 'sitransisi_spj_cache_v2';
const DELETED_SPJ_KEY = 'sitransisi_spj_deleted_v2';
const LOCAL_DASAR_KEY = 'sitransisi_dasar_surat_v1';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage restrictions
  }
}

function getCachedUser(): UserSession | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserSession) : null;
  } catch {
    return null;
  }
}

function setCachedUser(user: UserSession | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

function getLocalSpjMap(): Record<string, SpjRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_SPJ_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SpjRecord>) : {};
  } catch {
    return {};
  }
}

function saveLocalSpj(spj: SpjRecord) {
  try {
    const map = getLocalSpjMap();
    map[spj.id] = spj;
    localStorage.setItem(LOCAL_SPJ_KEY, JSON.stringify(map));
    const deleted = getDeletedSpjSet();
    if (deleted.has(spj.id)) {
      deleted.delete(spj.id);
      localStorage.setItem(DELETED_SPJ_KEY, JSON.stringify([...deleted]));
    }
  } catch {
    // ignore quota errors
  }
}

function getDeletedSpjSet(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_SPJ_KEY);
    return new Set<string>(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function markLocalSpjDeleted(id: string) {
  try {
    const map = getLocalSpjMap();
    delete map[id];
    localStorage.setItem(LOCAL_SPJ_KEY, JSON.stringify(map));
    const deleted = getDeletedSpjSet();
    deleted.add(id);
    localStorage.setItem(DELETED_SPJ_KEY, JSON.stringify([...deleted]));
  } catch {
    // ignore
  }
}

function getLocalDasarMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(LOCAL_DASAR_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

function saveLocalDasar(bidangId: string, items: string[]) {
  try {
    const map = getLocalDasarMap();
    map[bidangId] = items;
    localStorage.setItem(LOCAL_DASAR_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Terjadi kesalahan (${res.status})`);
  }
  return data as T;
}

export const api = {
  getBidangInfo: () => request<{ bidangList: BidangInfo[] }>('/api/auth/bidang-info'),

  login: async (username: string, password: string) => {
    const res = await request<{ user: UserSession; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setStoredToken(res.token);
    setCachedUser(res.user);
    return res.user;
  },

  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
      setCachedUser(null);
    }
  },

  me: async () => {
    const res = await request<{ user: UserSession }>('/api/auth/me');
    setCachedUser(res.user);
    return res;
  },

  getMaster: async () => {
    const res = await request<MasterData>('/api/master');
    const localDasar = getLocalDasarMap();
    const mergedDasar = { ...(res.dasarSuratPerBidang || {}) } as Record<string, string[]>;
    for (const [bidangId, items] of Object.entries(localDasar)) {
      if (Array.isArray(items) && items.length > 0) {
        mergedDasar[bidangId] = items;
      }
    }
    return {
      ...res,
      dasarSuratPerBidang: mergedDasar as MasterData['dasarSuratPerBidang'],
    };
  },

  saveDasarSurat: async (bidangId: string, items: string[]) => {
    saveLocalDasar(bidangId, items);
    try {
      return await request<{ bidangId: string; items: string[]; dasarSuratPerBidang: MasterData['dasarSuratPerBidang'] }>(
        '/api/master/dasar-surat',
        {
          method: 'PUT',
          body: JSON.stringify({ bidangId, items }),
        }
      );
    } catch {
      return { bidangId, items, dasarSuratPerBidang: getLocalDasarMap() as MasterData['dasarSuratPerBidang'] };
    }
  },

  addPegawai: (payload: Omit<Pegawai, 'id'>) =>
    request<{ pegawai: Pegawai }>('/api/master/pegawai', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deletePegawai: (id: string) =>
    request<{ ok: boolean }>(`/api/master/pegawai/${id}`, { method: 'DELETE' }),

  updateInstansi: (payload: Partial<InstansiConfig>) =>
    request<{ instansi: InstansiConfig }>('/api/master/instansi', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updatePejabat: (pejabatPenandatangan: PejabatPenandatangan[]) =>
    request<{ pejabatPenandatangan: PejabatPenandatangan[] }>('/api/master/pejabat', {
      method: 'PUT',
      body: JSON.stringify({ pejabatPenandatangan }),
    }),

  getSpjList: async (bidangId?: string) => {
    const qs = bidangId && bidangId !== 'all' ? `?bidangId=${encodeURIComponent(bidangId)}` : '';
    const res = await request<{ spjList: SpjRecord[] }>(`/api/spj${qs}`);
    // Merge with browser persistence cache (handles Vercel serverless cold-start gracefully)
    const user = getCachedUser();
    const localMap = getLocalSpjMap();
    const deletedSet = getDeletedSpjSet();
    const merged = new Map<string, SpjRecord>();

    for (const s of res.spjList) {
      if (!deletedSet.has(s.id)) merged.set(s.id, s);
    }
    for (const local of Object.values(localMap)) {
      if (deletedSet.has(local.id)) continue;
      // Enforce strict bidang RBAC
      if (user) {
        if (user.role !== 'admin_sekretariat' && local.bidangId !== user.bidangId) continue;
        if (user.role === 'admin_sekretariat' && bidangId && bidangId !== 'all' && local.bidangId !== bidangId) {
          continue;
        }
      }
      const existing = merged.get(local.id);
      if (!existing || new Date(local.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        merged.set(local.id, local);
      }
    }
    const sorted = [...merged.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { spjList: sorted };
  },

  createSpj: async (payload: Partial<SpjRecord> & { saveDasarAsDefault?: boolean }) => {
    const res = await request<{ spj: SpjRecord }>('/api/spj', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveLocalSpj(res.spj);
    if (payload.saveDasarAsDefault !== false && res.spj.dasarSuratList?.length) {
      saveLocalDasar(res.spj.bidangId, res.spj.dasarSuratList);
    }
    return res;
  },

  updateSpj: async (id: string, payload: Partial<SpjRecord> & { saveDasarAsDefault?: boolean }) => {
    try {
      const res = await request<{ spj: SpjRecord }>(`/api/spj/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      saveLocalSpj(res.spj);
      if (payload.saveDasarAsDefault !== false && res.spj.dasarSuratList?.length) {
        saveLocalDasar(res.spj.bidangId, res.spj.dasarSuratList);
      }
      return res;
    } catch (err) {
      // Fallback if serverless container cold-started and doesn't have the ephemeral record
      const localMap = getLocalSpjMap();
      if (localMap[id]) {
        const updated: SpjRecord = {
          ...localMap[id],
          ...payload,
          id,
          updatedAt: new Date().toISOString(),
        };
        saveLocalSpj(updated);
        return { spj: updated };
      }
      throw err;
    }
  },

  deleteSpj: async (id: string) => {
    try {
      await request<{ ok: boolean }>(`/api/spj/${id}`, { method: 'DELETE' });
    } catch {
      // Still remove locally if serverless container cold-started
    }
    markLocalSpjDeleted(id);
    return { ok: true };
  },

  uploadPhoto: (dataUrl: string) =>
    request<{ url: string; filename: string }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),
};
