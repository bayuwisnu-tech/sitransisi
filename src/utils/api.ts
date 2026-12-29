import type {
  BidangInfo,
  BusyScheduleEntry,
  InstansiConfig,
  LemburRecord,
  MasterData,
  NotaDinasRecord,
  Pegawai,
  PejabatPenandatangan,
  SpjRecord,
  UserSession,
} from '../types';

const TOKEN_KEY = 'sitransisi_auth_token';
const USER_KEY = 'sitransisi_auth_user';
const LOCAL_SPJ_KEY = 'sitransisi_spj_cache_v2';
const DELETED_SPJ_KEY = 'sitransisi_spj_deleted_v2';
const LOCAL_LEMBUR_KEY = 'sijalan_lembur_cache_v1';
const DELETED_LEMBUR_KEY = 'sijalan_lembur_deleted_v1';
const LOCAL_NOTADINAS_KEY = 'sijalan_notadinas_cache_v1';
const DELETED_NOTADINAS_KEY = 'sijalan_notadinas_deleted_v1';
const LOCAL_DASAR_KEY = 'sitransisi_dasar_surat_v1';
const LOCAL_PEGAWAI_KEY = 'sitransisi_pegawai_cache_v1';
const LOCAL_PEJABAT_KEY = 'sitransisi_pejabat_cache_v1';
const LOCAL_INSTANSI_KEY = 'sitransisi_instansi_cache_v1';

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
    // ignore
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

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function saveLocalSpj(spj: SpjRecord) {
  const map = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
  map[spj.id] = spj;
  writeJsonStorage(LOCAL_SPJ_KEY, map);
  const deleted = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
  if (deleted.has(spj.id)) {
    deleted.delete(spj.id);
    writeJsonStorage(DELETED_SPJ_KEY, [...deleted]);
  }
}

function markLocalSpjDeleted(id: string) {
  const map = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
  delete map[id];
  writeJsonStorage(LOCAL_SPJ_KEY, map);
  const deleted = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
  deleted.add(id);
  writeJsonStorage(DELETED_SPJ_KEY, [...deleted]);
}

function saveLocalDasar(bidangId: string, items: string[]) {
  const map = readJsonStorage<Record<string, string[]>>(LOCAL_DASAR_KEY, {});
  map[bidangId] = items;
  writeJsonStorage(LOCAL_DASAR_KEY, map);
}

const BIDANG_LABEL_MAP: Record<string, string> = {
  lalulintas: 'Bidang Lalu Lintas',
  angkutan: 'Bidang Angkutan',
  tspk: 'Bidang TSPK',
  sekretariat: 'Sekretariat',
};

function normNip(nip?: string): string {
  const digits = String(nip || '').replace(/\D/g, '');
  return digits.length >= 8 ? digits : '';
}

function normNama(nama?: string): string {
  return String(nama || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isSameEmployee(
  a: Pick<Pegawai, 'nama' | 'nip'>,
  b: Pick<Pegawai, 'nama' | 'nip'>
): boolean {
  const nipA = normNip(a.nip);
  const nipB = normNip(b.nip);
  if (nipA && nipB) return nipA === nipB;
  const nA = normNama(a.nama);
  const nB = normNama(b.nama);
  return Boolean(nA && nB && nA === nB);
}

function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const sA = String(startA || '').slice(0, 10);
  const eA = String(endA || startA || '').slice(0, 10);
  const sB = String(startB || '').slice(0, 10);
  const eB = String(endB || startB || '').slice(0, 10);
  if (!sA || !sB) return false;
  return sA <= (eB < sB ? sB : eB) && sB <= (eA < sA ? sA : eA);
}

function getLocalBusyEntries(
  start: string,
  end: string,
  excludeId?: string
): BusyScheduleEntry[] {
  const localMap = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
  const deletedSet = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
  const out: BusyScheduleEntry[] = [];
  for (const s of Object.values(localMap)) {
    if (deletedSet.has(s.id)) continue;
    if (excludeId && s.id === excludeId) continue;
    if (!datesOverlap(start, end, s.tanggalBerangkat, s.tanggalKembali)) continue;
    const bidangNama = BIDANG_LABEL_MAP[s.bidangId] || s.bidangId;
    for (const p of s.pegawai || []) {
      out.push({
        pegawaiNama: p.nama,
        pegawaiNip: p.nip || '-',
        spjId: s.id,
        bidangId: s.bidangId,
        bidangNama,
        tanggalBerangkat: s.tanggalBerangkat,
        tanggalKembali: s.tanggalKembali || s.tanggalBerangkat,
        peruntukan: s.peruntukan,
        tempatTujuan: s.tempatTujuan || '-',
      });
    }
  }
  return out;
}

function assertNoLocalConflict(
  pegawai: Pegawai[] | undefined,
  tanggalBerangkat: string | undefined,
  tanggalKembali: string | undefined,
  excludeId?: string
) {
  if (!pegawai?.length || !tanggalBerangkat) return;
  const busy = getLocalBusyEntries(
    tanggalBerangkat,
    tanggalKembali || tanggalBerangkat,
    excludeId
  );
  const conflicts: string[] = [];
  for (const cand of pegawai) {
    const hit = busy.find((b) =>
      isSameEmployee(cand, { nama: b.pegawaiNama, nip: b.pegawaiNip })
    );
    if (hit) {
      conflicts.push(
        `${cand.nama} (sudah terjadwal di ${hit.bidangNama} pada ${hit.tanggalBerangkat}${
          hit.tanggalKembali > hit.tanggalBerangkat ? ` s/d ${hit.tanggalKembali}` : ''
        })`
      );
    }
  }
  if (conflicts.length > 0) {
    throw new Error(
      `Jadwal pegawai bertabrakan! 1 pegawai hanya boleh ditugaskan maksimal 1 kali per hari (lintas semua akun): ${conflicts.join('; ')}.`
    );
  }
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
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
    throw new ApiError(data.error || `Terjadi kesalahan (${res.status})`, res.status);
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

  getMaster: async (): Promise<MasterData> => {
    const res = await request<MasterData>('/api/master');
    const localDasar = readJsonStorage<Record<string, string[]>>(LOCAL_DASAR_KEY, {});
    const mergedDasar = { ...(res.dasarSuratPerBidang || {}) } as Record<string, string[]>;
    for (const [bidangId, items] of Object.entries(localDasar)) {
      if (Array.isArray(items) && items.length > 0) mergedDasar[bidangId] = items;
    }

    const cachedPegawai = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
    const cachedPejabat = readJsonStorage<PejabatPenandatangan[] | null>(LOCAL_PEJABAT_KEY, null);
    const cachedInstansi = readJsonStorage<InstansiConfig | null>(LOCAL_INSTANSI_KEY, null);

    // Merge server & locally persisted Admin Utama updates seamlessly
    let pegawai = res.pegawai;
    if (cachedPegawai && cachedPegawai.length > 0) {
      pegawai = cachedPegawai;
    }

    return {
      ...res,
      pegawai,
      allPegawaiCount: pegawai.length,
      pejabatPenandatangan: cachedPejabat || res.pejabatPenandatangan,
      instansi: cachedInstansi ? { ...res.instansi, ...cachedInstansi } : res.instansi,
      dasarSuratPerBidang: mergedDasar as MasterData['dasarSuratPerBidang'],
    };
  },

  saveDasarSurat: async (bidangId: string, items: string[]) => {
    saveLocalDasar(bidangId, items);
    try {
      return await request<{
        bidangId: string;
        items: string[];
        dasarSuratPerBidang: MasterData['dasarSuratPerBidang'];
      }>('/api/master/dasar-surat', {
        method: 'PUT',
        body: JSON.stringify({ bidangId, items }),
      });
    } catch {
      return {
        bidangId,
        items,
        dasarSuratPerBidang: readJsonStorage<Record<string, string[]>>(LOCAL_DASAR_KEY, {}) as MasterData['dasarSuratPerBidang'],
      };
    }
  },

  addPegawai: async (payload: Omit<Pegawai, 'id'>) => {
    const res = await request<{ pegawai: Pegawai }>('/api/master/pegawai', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const current = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
    if (current) {
      writeJsonStorage(LOCAL_PEGAWAI_KEY, [...current, res.pegawai]);
    }
    return res;
  },

  bulkAddPegawai: async (pegawaiList: Omit<Pegawai, 'id'>[], defaultBidangId?: string) => {
    const res = await request<{ addedCount: number; updatedCount: number; pegawai: Pegawai[] }>(
      '/api/master/pegawai/bulk',
      {
        method: 'POST',
        body: JSON.stringify({ pegawai: pegawaiList, defaultBidangId }),
      }
    );
    writeJsonStorage(LOCAL_PEGAWAI_KEY, res.pegawai);
    return res;
  },

  updatePegawai: async (id: string, payload: Partial<Pegawai>) => {
    try {
      const res = await request<{ pegawai: Pegawai }>(`/api/master/pegawai/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const current = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
      if (current) {
        writeJsonStorage(
          LOCAL_PEGAWAI_KEY,
          current.map((p) => (p.id === id ? res.pegawai : p))
        );
      }
      return res;
    } catch (err) {
      const current = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
      if (current) {
        const target = current.find((p) => p.id === id);
        if (target) {
          const updated = { ...target, ...payload, id };
          writeJsonStorage(
            LOCAL_PEGAWAI_KEY,
            current.map((p) => (p.id === id ? updated : p))
          );
          return { pegawai: updated };
        }
      }
      throw err;
    }
  },

  deletePegawai: async (id: string) => {
    try {
      await request<{ ok: boolean }>(`/api/master/pegawai/${id}`, { method: 'DELETE' });
    } catch {
      // ignore if serverless container cold-started
    }
    const current = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
    if (current) {
      writeJsonStorage(
        LOCAL_PEGAWAI_KEY,
        current.filter((p) => p.id !== id)
      );
    }
    return { ok: true };
  },

  updateInstansi: async (payload: Partial<InstansiConfig>) => {
    const res = await request<{ instansi: InstansiConfig }>('/api/master/instansi', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    writeJsonStorage(LOCAL_INSTANSI_KEY, res.instansi);
    return res;
  },

  updatePejabat: async (pejabatPenandatangan: PejabatPenandatangan[]) => {
    const res = await request<{ pejabatPenandatangan: PejabatPenandatangan[] }>(
      '/api/master/pejabat',
      {
        method: 'PUT',
        body: JSON.stringify({ pejabatPenandatangan }),
      }
    );
    writeJsonStorage(LOCAL_PEJABAT_KEY, res.pejabatPenandatangan);
    return res;
  },

  getSpjList: async (bidangId?: string) => {
    const qs = bidangId && bidangId !== 'all' ? `?bidangId=${encodeURIComponent(bidangId)}` : '';
    const res = await request<{ spjList: SpjRecord[] }>(`/api/spj${qs}`);
    const user = getCachedUser();
    const localMap = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
    const merged = new Map<string, SpjRecord>();
    const isElevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';

    for (const s of res.spjList) {
      if (!deletedSet.has(s.id)) merged.set(s.id, s);
    }
    for (const local of Object.values(localMap)) {
      if (deletedSet.has(local.id)) continue;
      if (user) {
        if (!isElevated && local.bidangId !== user.bidangId) continue;
        if (isElevated && bidangId && bidangId !== 'all' && local.bidangId !== bidangId) continue;
      }
      const existing = merged.get(local.id);
      if (
        !existing ||
        new Date(local.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()
      ) {
        merged.set(local.id, local);
      }
    }
    const sorted = [...merged.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { spjList: sorted };
  },

  getBusySchedule: async (start: string, end: string, excludeId?: string) => {
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
    const merged = new Map<string, BusyScheduleEntry>();
    try {
      const qs = new URLSearchParams({
        start,
        end: end || start,
        ...(excludeId ? { excludeId } : {}),
      });
      const res = await request<{ busy: BusyScheduleEntry[] }>(
        `/api/spj/schedule-busy?${qs.toString()}`
      );
      for (const b of res.busy || []) {
        if (deletedSet.has(b.spjId)) continue;
        const key = `${b.spjId}::${normNip(b.pegawaiNip) || normNama(b.pegawaiNama)}`;
        merged.set(key, b);
      }
    } catch {
      // fallback to local cache if offline
    }
    for (const b of getLocalBusyEntries(start, end || start, excludeId)) {
      const key = `${b.spjId}::${normNip(b.pegawaiNip) || normNama(b.pegawaiNama)}`;
      merged.set(key, b);
    }
    return { busy: [...merged.values()] };
  },

  createSpj: async (payload: Partial<SpjRecord> & { saveDasarAsDefault?: boolean }) => {
    assertNoLocalConflict(
      payload.pegawai,
      payload.tanggalBerangkat || payload.tanggalSurat,
      payload.tanggalKembali || payload.tanggalBerangkat || payload.tanggalSurat
    );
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
    assertNoLocalConflict(
      payload.pegawai,
      payload.tanggalBerangkat,
      payload.tanggalKembali || payload.tanggalBerangkat,
      id
    );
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
      // Never swallow 409 conflict or 400/403 validation errors
      if (err instanceof ApiError && err.status !== 404) {
        throw err;
      }
      const localMap = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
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
      // ignore if cold-started
    }
    markLocalSpjDeleted(id);
    return { ok: true };
  },

  uploadPhoto: (dataUrl: string) =>
    request<{ url: string; filename: string }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),

  // ==================== LEMBUR API ====================
  getLemburList: async (bidangId?: string) => {
    const qs = bidangId && bidangId !== 'all' ? `?bidangId=${encodeURIComponent(bidangId)}` : '';
    const res = await request<{ lemburList: LemburRecord[] }>(`/api/lembur${qs}`);
    const user = getCachedUser();
    const localMap = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_LEMBUR_KEY, []));
    const merged = new Map<string, LemburRecord>();
    const isElevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';

    for (const item of res.lemburList || []) {
      if (!deletedSet.has(item.id)) merged.set(item.id, item);
    }
    for (const local of Object.values(localMap)) {
      if (deletedSet.has(local.id)) continue;
      if (user) {
        if (!isElevated && local.bidangId !== user.bidangId) continue;
        if (isElevated && bidangId && bidangId !== 'all' && local.bidangId !== bidangId) continue;
      }
      const existing = merged.get(local.id);
      if (!existing || new Date(local.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        merged.set(local.id, local);
      }
    }
    const sorted = [...merged.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { lemburList: sorted };
  },

  createLembur: async (payload: Partial<LemburRecord>) => {
    const res = await request<{ lembur: LemburRecord }>('/api/lembur', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const map = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
    map[res.lembur.id] = res.lembur;
    writeJsonStorage(LOCAL_LEMBUR_KEY, map);
    return res;
  },

  updateLembur: async (id: string, payload: Partial<LemburRecord>) => {
    try {
      const res = await request<{ lembur: LemburRecord }>(`/api/lembur/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const map = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
      map[res.lembur.id] = res.lembur;
      writeJsonStorage(LOCAL_LEMBUR_KEY, map);
      return res;
    } catch (err) {
      if (err instanceof ApiError && err.status !== 404) throw err;
      const map = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
      if (map[id]) {
        const updated: LemburRecord = { ...map[id], ...payload, id, updatedAt: new Date().toISOString() };
        map[id] = updated;
        writeJsonStorage(LOCAL_LEMBUR_KEY, map);
        return { lembur: updated };
      }
      throw err;
    }
  },

  deleteLembur: async (id: string) => {
    try {
      await request<{ ok: boolean }>(`/api/lembur/${id}`, { method: 'DELETE' });
    } catch {
      // ignore if cold-started
    }
    const map = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
    delete map[id];
    writeJsonStorage(LOCAL_LEMBUR_KEY, map);
    const deleted = new Set(readJsonStorage<string[]>(DELETED_LEMBUR_KEY, []));
    deleted.add(id);
    writeJsonStorage(DELETED_LEMBUR_KEY, [...deleted]);
    return { ok: true };
  },

  // ==================== NOTA DINAS API ====================
  getNotaDinasList: async (bidangId?: string) => {
    const qs = bidangId && bidangId !== 'all' ? `?bidangId=${encodeURIComponent(bidangId)}` : '';
    const res = await request<{ notaDinasList: NotaDinasRecord[] }>(`/api/nota-dinas${qs}`);
    const user = getCachedUser();
    const localMap = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_NOTADINAS_KEY, []));
    const merged = new Map<string, NotaDinasRecord>();
    const isElevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';

    for (const item of res.notaDinasList || []) {
      if (!deletedSet.has(item.id)) merged.set(item.id, item);
    }
    for (const local of Object.values(localMap)) {
      if (deletedSet.has(local.id)) continue;
      if (user) {
        if (!isElevated && local.bidangId !== user.bidangId) continue;
        if (isElevated && bidangId && bidangId !== 'all' && local.bidangId !== bidangId) continue;
      }
      const existing = merged.get(local.id);
      if (!existing || new Date(local.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        merged.set(local.id, local);
      }
    }
    const sorted = [...merged.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { notaDinasList: sorted };
  },

  createNotaDinas: async (payload: Partial<NotaDinasRecord>) => {
    const res = await request<{ notaDinas: NotaDinasRecord }>('/api/nota-dinas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const map = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
    map[res.notaDinas.id] = res.notaDinas;
    writeJsonStorage(LOCAL_NOTADINAS_KEY, map);
    return res;
  },

  updateNotaDinas: async (id: string, payload: Partial<NotaDinasRecord>) => {
    try {
      const res = await request<{ notaDinas: NotaDinasRecord }>(`/api/nota-dinas/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const map = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
      map[res.notaDinas.id] = res.notaDinas;
      writeJsonStorage(LOCAL_NOTADINAS_KEY, map);
      return res;
    } catch (err) {
      if (err instanceof ApiError && err.status !== 404) throw err;
      const map = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
      if (map[id]) {
        const updated: NotaDinasRecord = { ...map[id], ...payload, id, updatedAt: new Date().toISOString() };
        map[id] = updated;
        writeJsonStorage(LOCAL_NOTADINAS_KEY, map);
        return { notaDinas: updated };
      }
      throw err;
    }
  },

  deleteNotaDinas: async (id: string) => {
    try {
      await request<{ ok: boolean }>(`/api/nota-dinas/${id}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
    const map = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
    delete map[id];
    writeJsonStorage(LOCAL_NOTADINAS_KEY, map);
    const deleted = new Set(readJsonStorage<string[]>(DELETED_NOTADINAS_KEY, []));
    deleted.add(id);
    writeJsonStorage(DELETED_NOTADINAS_KEY, [...deleted]);
    return { ok: true };
  },
};
