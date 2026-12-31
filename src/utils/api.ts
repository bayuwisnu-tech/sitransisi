import type {
  BidangInfo,
  BusyScheduleEntry,
  CloudStatus,
  DpaBelanjaItem,
  InstansiConfig,
  LemburBusyEntry,
  LemburHariItem,
  LemburRecord,
  MasterData,
  NotaDinasRecord,
  Pegawai,
  PejabatPenandatangan,
  SpjRecord,
  UserAccountItem,
  UserSession,
} from '../types';
import { isSppdLuarDaerah } from './tarif';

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
const LOCAL_DPA_KEY = 'sijalan_dpa_belanja_cache_v1';
const DELETED_DPA_KEY = 'sijalan_dpa_deleted_v1';
const LOCAL_PEJABAT_KEY = 'sitransisi_pejabat_cache_v1';
const LOCAL_INSTANSI_KEY = 'sitransisi_instansi_cache_v1';
const LOCAL_CLOUD_CONFIG_KEY = 'sijalan_cloud_google_config_v1';
const BOOTSTRAP_CACHE_KEY = 'sijalan_bootstrap_cache_v1';

export interface BootstrapPayload {
  master: MasterData;
  spjList: SpjRecord[];
  lemburList: LemburRecord[];
  notaDinasList: NotaDinasRecord[];
}

interface StoredCloudConfig {
  scriptUrl: string;
  secretToken: string;
}

export function getStoredCloudConfig(): StoredCloudConfig {
  return readJsonStorage<StoredCloudConfig>(LOCAL_CLOUD_CONFIG_KEY, {
    scriptUrl: '',
    secretToken: 'SIJALAN-DISHUB-LAMSEL-2026',
  });
}

export function setStoredCloudConfig(cfg: StoredCloudConfig) {
  writeJsonStorage(LOCAL_CLOUD_CONFIG_KEY, cfg);
}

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

export function getCachedUserSession(): UserSession | null {
  if (!getStoredToken()) return null;
  return getCachedUser();
}

export function getCachedBootstrap(): BootstrapPayload | null {
  if (!getStoredToken()) return null;
  const cached = readJsonStorage<BootstrapPayload | null>(BOOTSTRAP_CACHE_KEY, null);
  return cached && cached.master ? cached : null;
}

function saveCachedBootstrap(data: BootstrapPayload | null) {
  try {
    if (data) localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
    else localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
  } catch {
    // ignore quota errors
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
  const cloudCfg = getStoredCloudConfig();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (cloudCfg.scriptUrl) {
    headers['X-Cloud-Script-Url'] = cloudCfg.scriptUrl;
    if (cloudCfg.secretToken) {
      headers['X-Cloud-Script-Token'] = cloudCfg.secretToken;
    }
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Terjadi kesalahan (${res.status})`, res.status);
  }
  return data as T;
}

function isWeekendISOClient(iso: string): boolean {
  const parts = String(iso || '').slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return false;
  const dow = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  return dow === 0 || dow === 6;
}

function expandLemburScheduleLocal(item: Partial<LemburRecord>): {
  tanggal: string;
  jumlahJam: number;
  isLibur: boolean;
}[] {
  if (Array.isArray(item.jadwalHarian) && item.jadwalHarian.length > 0) {
    return item.jadwalHarian.map((h) => ({
      tanggal: String(h.tanggal).slice(0, 10),
      jumlahJam: Math.max(0, Number(h.jumlahJam) || 0),
      isLibur: Boolean(h.isLibur) || isWeekendISOClient(h.tanggal),
    }));
  }
  const startStr = String(item.tanggalMulai || item.tanggalSurat || '').slice(0, 10);
  const endStr = String(item.tanggalSelesai || startStr).slice(0, 10);
  if (!startStr) return [];
  const sp = startStr.split('-').map(Number);
  const ep = (endStr < startStr ? startStr : endStr).split('-').map(Number);
  if (sp.length !== 3 || ep.length !== 3) return [];
  const cur = new Date(sp[0], sp[1] - 1, sp[2]);
  const end = new Date(ep[0], ep[1] - 1, ep[2]);
  const out: { tanggal: string; jumlahJam: number; isLibur: boolean }[] = [];
  let guard = 0;
  while (cur <= end && guard < 31) {
    const tanggal = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    const isLibur = Boolean(item.tanggalMerah) || cur.getDay() === 0 || cur.getDay() === 6;
    out.push({
      tanggal,
      jumlahJam: Math.max(0, Number(item.jamPerHari) || (isLibur ? 4 : 3)),
      isLibur,
    });
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return out;
}

function getLocalLemburBusyEntries(dates: string[], excludeId?: string): LemburBusyEntry[] {
  const dateSet = new Set(dates.map((d) => String(d).slice(0, 10)).filter(Boolean));
  if (dateSet.size === 0) return [];
  const localMap = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
  const deletedSet = new Set(readJsonStorage<string[]>(DELETED_LEMBUR_KEY, []));
  const out: LemburBusyEntry[] = [];
  for (const l of Object.values(localMap)) {
    if (deletedSet.has(l.id)) continue;
    if (excludeId && l.id === excludeId) continue;
    const bidangNama = BIDANG_LABEL_MAP[l.bidangId] || l.bidangId;
    const jadwal = expandLemburScheduleLocal(l);
    for (const h of jadwal) {
      if (!dateSet.has(h.tanggal)) continue;
      for (const p of l.pegawai || []) {
        const j =
          p.jamPerTanggal && p.jamPerTanggal[h.tanggal] !== undefined
            ? Math.max(0, Number(p.jamPerTanggal[h.tanggal]) || 0)
            : h.jumlahJam;
        out.push({
          pegawaiNama: p.nama,
          pegawaiNip: p.nip || '-',
          lemburId: l.id,
          bidangId: l.bidangId,
          bidangNama,
          tanggal: h.tanggal,
          jumlahJam: j,
          isLibur: h.isLibur,
          peruntukan: l.peruntukan,
        });
      }
    }
  }

  // Sertakan SPPD Luar Daerah / di luar 17 Kecamatan Kab. Lampung Selatan dari cache lokal lintas bidang
  const spjMap = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
  const deletedSpj = new Set(readJsonStorage<string[]>(DELETED_SPJ_KEY, []));
  for (const s of Object.values(spjMap)) {
    if (deletedSpj.has(s.id)) continue;
    if (!isSppdLuarDaerah(s.tempatTujuan)) continue;
    const start = String(s.tanggalBerangkat || s.tanggalSurat || '').slice(0, 10);
    const end = String(s.tanggalKembali || start).slice(0, 10);
    if (!start) continue;
    const minD = start <= end ? start : end;
    const maxD = start <= end ? end : start;
    const bidangNama = BIDANG_LABEL_MAP[s.bidangId] || s.bidangId;
    for (const tgl of dateSet) {
      if (tgl < minD || tgl > maxD) continue;
      for (const p of s.pegawai || []) {
        out.push({
          pegawaiNama: p.nama,
          pegawaiNip: p.nip || '-',
          lemburId: `sppd-${s.id}`,
          bidangId: s.bidangId,
          bidangNama,
          tanggal: tgl,
          jumlahJam: 8,
          isLibur: false,
          peruntukan: s.peruntukan,
          blockedBySppdLuarDaerah: true,
          sppdTujuan: s.tempatTujuan,
        });
      }
    }
  }
  return out;
}

export interface LemburPegawaiScheduleStatus {
  blocked: boolean;
  reason: string;
  holidayInfo: string;
}

/**
 * Mengevaluasi aturan lembur untuk 1 pegawai pada jadwalHarian yang dipilih:
 * - Hari Dinas: maksimal 1x per hari (jika sudah dipakai, blocked = true)
 * - Hari Libur / Weekend: boleh > 1x per hari selama total jam <= 8 jam/hari
 */
export function evaluateLemburPegawaiSchedule(
  peg: Pick<Pegawai, 'nama' | 'nip'>,
  jadwalHarian: LemburHariItem[],
  busyEntries: LemburBusyEntry[],
  jamPerTanggal?: Record<string, number>
): LemburPegawaiScheduleStatus {
  const blockReasons: string[] = [];
  const holidayNotes: string[] = [];

  for (const h of jadwalHarian) {
    const tgl = String(h.tanggal).slice(0, 10);
    const matching = busyEntries.filter(
      (b) =>
        b.tanggal === tgl &&
        isSameEmployee(peg, { nama: b.pegawaiNama, nip: b.pegawaiNip })
    );
    if (matching.length === 0) continue;

    const tglShort = tgl.split('-').reverse().join('/');
    // Prioritas 1: Cek apakah pegawai sedang SPPD Keluar Daerah / di luar 17 Kecamatan Kab. Lampung Selatan
    const sppdLuar = matching.filter((b) => b.blockedBySppdLuarDaerah);
    if (sppdLuar.length > 0) {
      const tujuanStr = [...new Set(sppdLuar.map((b) => b.sppdTujuan || 'Luar Daerah'))].join(', ');
      const sppdBidangs = [...new Set(sppdLuar.map((b) => b.bidangNama))].join(', ');
      blockReasons.push(
        `Sedang SPPD Luar Daerah (${tujuanStr}) tgl ${tglShort} di ${sppdBidangs} — tidak bisa masuk SPJ Lembur`
      );
      continue;
    }

    const usedHours = matching.reduce((s, b) => s + (Number(b.jumlahJam) || 0), 0);
    const anyWorkday = matching.some((b) => !b.isLibur);
    const bidangs = [...new Set(matching.map((b) => b.bidangNama))].join(', ');
    const candJam =
      jamPerTanggal && jamPerTanggal[tgl] !== undefined
        ? Math.max(0, Number(jamPerTanggal[tgl]) || 0)
        : Math.max(0, Number(h.jumlahJam) || 0);
    const isLiburEffective = (Boolean(h.isLibur) || isWeekendISOClient(tgl)) && !anyWorkday;

    if (!isLiburEffective) {
      blockReasons.push(`Hari dinas ${tglShort} sudah dipakai di ${bidangs} (maks. 1×/hari)`);
    } else if (usedHours + candJam > 8) {
      const sisa = Math.max(0, Math.round((8 - usedHours) * 10) / 10);
      blockReasons.push(
        `Libur ${tglShort}: sudah ${usedHours}j di ${bidangs} + ${candJam}j = ${usedHours + candJam}j (maks. 8j, sisa ${sisa}j)`
      );
    } else {
      const sisaSetelah = Math.max(0, Math.round((8 - usedHours - candJam) * 10) / 10);
      holidayNotes.push(
        `Libur ${tglShort}: terpakai ${usedHours}j + ${candJam}j = ${usedHours + candJam}/8j (sisa ${sisaSetelah}j)`
      );
    }
  }

  return {
    blocked: blockReasons.length > 0,
    reason: blockReasons.join(' • '),
    holidayInfo: holidayNotes.join(' • '),
  };
}

function assertNoLocalLemburConflict(payload: Partial<LemburRecord>, excludeId?: string) {
  if (!payload.pegawai?.length) return;
  const jadwal = expandLemburScheduleLocal(payload);
  if (jadwal.length === 0) return;
  const busy = getLocalLemburBusyEntries(
    jadwal.map((h) => h.tanggal),
    excludeId
  );
  const jadwalItems: LemburHariItem[] = jadwal.map((h) => ({
    tanggal: h.tanggal,
    jamMulai: '08.00',
    jamSelesai: '12.00',
    jumlahJam: h.jumlahJam,
    isLibur: h.isLibur,
  }));
  const conflicts: string[] = [];
  for (const p of payload.pegawai) {
    const status = evaluateLemburPegawaiSchedule(p, jadwalItems, busy, p.jamPerTanggal);
    if (status.blocked) {
      conflicts.push(`${p.nama}: ${status.reason}`);
    }
  }
  if (conflicts.length > 0) {
    throw new Error(`Jadwal lembur bentrok / melebihi batas: ${conflicts.join('; ')}.`);
  }
}

function dpaCompositeKey(item: Pick<DpaBelanjaItem, 'bidangId' | 'kodeRekening' | 'kodeSubKegiatan' | 'subKegiatan'>): string {
  const b = (item.bidangId || 'all').toLowerCase();
  const sub = String(item.kodeSubKegiatan || item.subKegiatan || '')
    .toLowerCase()
    .replace(/\s+/g, '');
  const kode = String(item.kodeRekening || '')
    .toLowerCase()
    .replace(/\s+/g, '');
  return `${b}::${sub}::${kode}`;
}

function mergeDpaLists(
  baseList: DpaBelanjaItem[],
  incomingList: DpaBelanjaItem[],
  deletedIds: Set<string>
): DpaBelanjaItem[] {
  const out: DpaBelanjaItem[] = [];
  const keyToIdx = new Map<string, number>();
  const idToIdx = new Map<string, number>();

  const upsert = (item: DpaBelanjaItem) => {
    if (!item || !item.id || deletedIds.has(item.id)) return;
    const key = dpaCompositeKey(item);
    const byId = idToIdx.get(item.id);
    const byKey = keyToIdx.get(key);
    const idx = byId !== undefined ? byId : byKey;
    if (idx !== undefined) {
      out[idx] = { ...out[idx], ...item };
      idToIdx.set(item.id, idx);
      keyToIdx.set(key, idx);
    } else {
      const nextIdx = out.length;
      out.push(item);
      idToIdx.set(item.id, nextIdx);
      keyToIdx.set(key, nextIdx);
    }
  };

  for (const b of baseList) upsert(b);
  for (const inc of incomingList) upsert(inc);
  return out;
}

function mergeMasterPayload(res: MasterData): MasterData {
  const localDasar = readJsonStorage<Record<string, string[]>>(LOCAL_DASAR_KEY, {});
  const mergedDasar = { ...(res.dasarSuratPerBidang || {}) } as Record<string, string[]>;
  for (const [bidangId, items] of Object.entries(localDasar)) {
    if (Array.isArray(items) && items.length > 0) mergedDasar[bidangId] = items;
  }

  const cachedPegawai = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
  const cachedDpa = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null);
  const cachedPejabat = readJsonStorage<PejabatPenandatangan[] | null>(LOCAL_PEJABAT_KEY, null);
  const cachedInstansi = readJsonStorage<InstansiConfig | null>(LOCAL_INSTANSI_KEY, null);

  let pegawai = res.pegawai;
  if (cachedPegawai && cachedPegawai.length > 0) {
    pegawai = cachedPegawai;
  }
  const activeUser = getCachedUser();
  const deletedDpaIds = new Set(readJsonStorage<string[]>(DELETED_DPA_KEY, []));
  const mergedAllDpa = mergeDpaLists(res.dpaBelanja || [], cachedDpa || [], deletedDpaIds);
  const dpaBelanja =
    activeUser && activeUser.role !== 'super_admin'
      ? mergedAllDpa.filter(
          (d) => d.bidangId === activeUser.bidangId || !d.bidangId || d.bidangId === 'all'
        )
      : mergedAllDpa;

  const mergedInstansi: InstansiConfig = cachedInstansi
    ? { ...res.instansi, ...cachedInstansi }
    : res.instansi;
  if (mergedInstansi?.pptk?.sekretariat?.jabatan === 'Kasubag Perencanaan dan Keuangan') {
    mergedInstansi.pptk = {
      ...mergedInstansi.pptk,
      sekretariat: {
        ...mergedInstansi.pptk.sekretariat,
        jabatan: 'Sekretaris',
        ...(mergedInstansi.pptk.sekretariat.nama === 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M'
          ? { nama: 'Sekretaris Dinas Perhubungan', nip: '-' }
          : {}),
      },
    };
  }

  return {
    ...res,
    pegawai,
    dpaBelanja,
    allPegawaiCount: pegawai.length,
    pejabatPenandatangan: cachedPejabat || res.pejabatPenandatangan,
    instansi: mergedInstansi,
    dasarSuratPerBidang: mergedDasar as MasterData['dasarSuratPerBidang'],
  };
}

function mergeScopedRecords<T extends { id: string; bidangId: string; createdAt: string; updatedAt: string }>(
  serverList: T[],
  localKey: string,
  deletedKey: string,
  bidangId?: string
): T[] {
  const user = getCachedUser();
  const localMap = readJsonStorage<Record<string, T>>(localKey, {});
  const deletedSet = new Set(readJsonStorage<string[]>(deletedKey, []));
  const merged = new Map<string, T>();
  const isElevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';

  for (const item of serverList || []) {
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
  return [...merged.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function mergeBootstrapPayload(raw: BootstrapPayload): BootstrapPayload {
  const merged: BootstrapPayload = {
    master: mergeMasterPayload(raw.master),
    spjList: mergeScopedRecords(raw.spjList || [], LOCAL_SPJ_KEY, DELETED_SPJ_KEY),
    lemburList: mergeScopedRecords(raw.lemburList || [], LOCAL_LEMBUR_KEY, DELETED_LEMBUR_KEY),
    notaDinasList: mergeScopedRecords(
      raw.notaDinasList || [],
      LOCAL_NOTADINAS_KEY,
      DELETED_NOTADINAS_KEY
    ),
  };
  saveCachedBootstrap(merged);
  return merged;
}

export const api = {
  getBidangInfo: () => request<{ bidangList: BidangInfo[] }>('/api/auth/bidang-info'),

  login: async (username: string, password: string) => {
    const res = await request<{ user: UserSession; token: string; bootstrap?: BootstrapPayload }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
    setStoredToken(res.token);
    setCachedUser(res.user);
    if (res.bootstrap && res.bootstrap.master) {
      mergeBootstrapPayload(res.bootstrap);
    }
    return res.user;
  },

  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
      setCachedUser(null);
      saveCachedBootstrap(null);
    }
  },

  me: async () => {
    const res = await request<{ user: UserSession }>('/api/auth/me');
    setCachedUser(res.user);
    return res;
  },

  getBootstrap: async (): Promise<BootstrapPayload> => {
    const res = await request<BootstrapPayload>('/api/bootstrap');
    return mergeBootstrapPayload(res);
  },

  getMaster: async (): Promise<MasterData> => {
    const res = await request<MasterData>('/api/master');
    return mergeMasterPayload(res);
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

  bulkAddDpaBelanja: async (
    items: Omit<DpaBelanjaItem, 'id'>[],
    options?: { defaultBidangId?: string; replaceExisting?: boolean }
  ) => {
    const res = await request<{
      addedCount: number;
      updatedCount: number;
      dpaBelanja: DpaBelanjaItem[];
    }>('/api/master/dpa/bulk', {
      method: 'POST',
      body: JSON.stringify({
        items,
        defaultBidangId: options?.defaultBidangId || 'all',
        replaceExisting: Boolean(options?.replaceExisting),
      }),
    });
    const activeUser = getCachedUser();
    const deletedDpaIds = new Set(readJsonStorage<string[]>(DELETED_DPA_KEY, []));
    let existingCache = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null) || [];

    if (options?.replaceExisting) {
      if (activeUser && activeUser.role !== 'super_admin') {
        existingCache = existingCache.filter((d) => d.bidangId !== activeUser.bidangId);
      } else if (options.defaultBidangId && options.defaultBidangId !== 'all') {
        existingCache = existingCache.filter((d) => d.bidangId !== options.defaultBidangId);
      } else {
        existingCache = [];
      }
    }

    // Merge newly generated items (e.g. Kegiatan B) ON TOP OF existing cache (e.g. Kegiatan A)
    // so Vercel serverless cold starts NEVER erase previously generated activities!
    const merged = mergeDpaLists(existingCache, res.dpaBelanja || [], deletedDpaIds);
    writeJsonStorage(LOCAL_DPA_KEY, merged);
    return {
      ...res,
      dpaBelanja:
        activeUser && activeUser.role !== 'super_admin'
          ? merged.filter(
              (d) => d.bidangId === activeUser.bidangId || !d.bidangId || d.bidangId === 'all'
            )
          : merged,
    };
  },

  addDpaBelanja: async (payload: Omit<DpaBelanjaItem, 'id'>) => {
    const res = await request<{ item: DpaBelanjaItem; dpaBelanja: DpaBelanjaItem[] }>(
      '/api/master/dpa',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    const deletedDpaIds = new Set(readJsonStorage<string[]>(DELETED_DPA_KEY, []));
    const existingCache = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null) || [];
    const merged = mergeDpaLists(existingCache, [res.item, ...(res.dpaBelanja || [])], deletedDpaIds);
    writeJsonStorage(LOCAL_DPA_KEY, merged);
    return { ...res, dpaBelanja: merged };
  },

  updateDpaBelanja: async (id: string, payload: Partial<DpaBelanjaItem>) => {
    const deletedDpaIds = new Set(readJsonStorage<string[]>(DELETED_DPA_KEY, []));
    const existingCache = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null) || [];
    try {
      const res = await request<{ item: DpaBelanjaItem; dpaBelanja: DpaBelanjaItem[] }>(
        `/api/master/dpa/${id}`,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      const merged = mergeDpaLists(existingCache, [res.item], deletedDpaIds);
      writeJsonStorage(LOCAL_DPA_KEY, merged);
      return { ...res, dpaBelanja: merged };
    } catch (err) {
      if (err instanceof ApiError && err.status !== 404) throw err;
      const next = existingCache.map((x) => (x.id === id ? { ...x, ...payload, id } : x));
      writeJsonStorage(LOCAL_DPA_KEY, next);
      const updated = next.find((x) => x.id === id);
      if (updated) return { item: updated, dpaBelanja: next };
      throw err;
    }
  },

  deleteDpaBelanja: async (id: string) => {
    try {
      await request<{ ok: boolean; dpaBelanja: DpaBelanjaItem[] }>(`/api/master/dpa/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) throw err;
    }
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_DPA_KEY, []));
    deletedSet.add(id);
    writeJsonStorage(DELETED_DPA_KEY, Array.from(deletedSet));
    const current = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null) || [];
    const next = current.filter((x) => x.id !== id);
    writeJsonStorage(LOCAL_DPA_KEY, next);
    return { ok: true, dpaBelanja: next };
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

  uploadPhoto: (
    dataUrl: string,
    meta?: { fileName?: string; year?: string | number; bidangNama?: string; kategori?: 'SPPD' | 'Lembur' }
  ) =>
    request<{
      ok: boolean;
      url: string;
      provider?: 'google_drive' | 'local' | 'local_fallback';
      driveViewUrl?: string;
      folderPath?: string;
      warning?: string;
    }>('/api/media/upload', {
      method: 'POST',
      body: JSON.stringify({
        dataUrl,
        fileName: meta?.fileName,
        year: meta?.year,
        bidangNama: meta?.bidangNama,
        kategori: meta?.kategori || 'SPPD',
      }),
    }),

  // ==================== AKUN LOGIN (USERNAME & PASSWORD PER BAGIAN) ====================
  getUsers: () => request<{ users: UserAccountItem[] }>('/api/master/users'),

  updateUsers: (users: UserAccountItem[]) =>
    request<{ ok: boolean; users: UserAccountItem[] }>('/api/master/users', {
      method: 'PUT',
      body: JSON.stringify({ users }),
    }),

  // ==================== CLOUD BACKUP (GOOGLE SHEETS & DRIVE) ====================
  getCloudStatus: () => request<CloudStatus>('/api/cloud/status'),

  saveCloudConfig: async (scriptUrl: string, secretToken: string) => {
    const cleanUrl = scriptUrl.trim();
    const cleanToken = secretToken.trim() || 'SIJALAN-DISHUB-LAMSEL-2026';
    const res = await request<{
      ok: boolean;
      connected: boolean;
      ping?: {
        spreadsheetName?: string;
        spreadsheetUrl?: string;
        folderName?: string;
        folderUrl?: string;
      };
    }>('/api/cloud/config', {
      method: 'PUT',
      body: JSON.stringify({ scriptUrl: cleanUrl, secretToken: cleanToken }),
    });
    setStoredCloudConfig({ scriptUrl: cleanUrl, secretToken: cleanToken });
    return res;
  },

  syncCloud: async (direction: 'push' | 'pull' | 'test') => {
    let clientDb: Record<string, unknown> | undefined;
    if (direction === 'push') {
      const spjMap = readJsonStorage<Record<string, SpjRecord>>(LOCAL_SPJ_KEY, {});
      const lemburMap = readJsonStorage<Record<string, LemburRecord>>(LOCAL_LEMBUR_KEY, {});
      const notaMap = readJsonStorage<Record<string, NotaDinasRecord>>(LOCAL_NOTADINAS_KEY, {});
      const pegawai = readJsonStorage<Pegawai[] | null>(LOCAL_PEGAWAI_KEY, null);
      const dpaBelanja = readJsonStorage<DpaBelanjaItem[] | null>(LOCAL_DPA_KEY, null);
      const pejabat = readJsonStorage<PejabatPenandatangan[] | null>(LOCAL_PEJABAT_KEY, null);
      const instansi = readJsonStorage<InstansiConfig | null>(LOCAL_INSTANSI_KEY, null);
      const dasar = readJsonStorage<Record<string, string[]>>(LOCAL_DASAR_KEY, {});
      clientDb = {
        spjList: Object.values(spjMap),
        lemburList: Object.values(lemburMap),
        notaDinasList: Object.values(notaMap),
        ...(pegawai && pegawai.length > 0 ? { pegawai } : {}),
        ...(dpaBelanja && dpaBelanja.length > 0 ? { dpaBelanja } : {}),
        ...(pejabat && pejabat.length > 0 ? { pejabatPenandatangan: pejabat } : {}),
        ...(instansi ? { instansi } : {}),
        ...(Object.keys(dasar).length > 0 ? { dasarSuratPerBidang: dasar } : {}),
      };
    }

    const res = await request<{
      ok: boolean;
      direction?: string;
      syncedAt?: string;
      counts?: { spj: number; lembur: number; notaDinas: number; pegawai: number; dpaBelanja: number };
      ping?: {
        spreadsheetName?: string;
        spreadsheetUrl?: string;
        folderName?: string;
        folderUrl?: string;
      };
      db?: {
        spjList: SpjRecord[];
        lemburList: LemburRecord[];
        notaDinasList: NotaDinasRecord[];
        pegawai: Pegawai[];
        dpaBelanja: DpaBelanjaItem[];
        instansi?: InstansiConfig;
        pejabatPenandatangan?: PejabatPenandatangan[];
        dasarSuratPerBidang?: Record<string, string[]>;
      };
    }>('/api/cloud/sync', {
      method: 'POST',
      body: JSON.stringify({ direction, clientDb }),
    });

    if (direction === 'pull' && res.db) {
      if (Array.isArray(res.db.spjList)) {
        const m: Record<string, SpjRecord> = {};
        for (const s of res.db.spjList) m[s.id] = s;
        writeJsonStorage(LOCAL_SPJ_KEY, m);
        writeJsonStorage(DELETED_SPJ_KEY, []);
      }
      if (Array.isArray(res.db.lemburList)) {
        const m: Record<string, LemburRecord> = {};
        for (const l of res.db.lemburList) m[l.id] = l;
        writeJsonStorage(LOCAL_LEMBUR_KEY, m);
        writeJsonStorage(DELETED_LEMBUR_KEY, []);
      }
      if (Array.isArray(res.db.notaDinasList)) {
        const m: Record<string, NotaDinasRecord> = {};
        for (const n of res.db.notaDinasList) m[n.id] = n;
        writeJsonStorage(LOCAL_NOTADINAS_KEY, m);
        writeJsonStorage(DELETED_NOTADINAS_KEY, []);
      }
      if (Array.isArray(res.db.pegawai) && res.db.pegawai.length > 0) {
        writeJsonStorage(LOCAL_PEGAWAI_KEY, res.db.pegawai);
      }
      if (Array.isArray(res.db.dpaBelanja) && res.db.dpaBelanja.length > 0) {
        writeJsonStorage(LOCAL_DPA_KEY, res.db.dpaBelanja);
        writeJsonStorage(DELETED_DPA_KEY, []);
      }
      if (res.db.pejabatPenandatangan && res.db.pejabatPenandatangan.length > 0) {
        writeJsonStorage(LOCAL_PEJABAT_KEY, res.db.pejabatPenandatangan);
      }
      if (res.db.instansi) {
        writeJsonStorage(LOCAL_INSTANSI_KEY, res.db.instansi);
      }
      if (res.db.dasarSuratPerBidang) {
        writeJsonStorage(LOCAL_DASAR_KEY, res.db.dasarSuratPerBidang);
      }
    }

    return res;
  },

  // ==================== LEMBUR API ====================
  getLemburBusySchedule: async (dates: string[], excludeId?: string) => {
    const cleanDates = [...new Set(dates.map((d) => String(d).slice(0, 10)).filter(Boolean))];
    if (cleanDates.length === 0) return { busy: [] as LemburBusyEntry[] };
    const deletedSet = new Set(readJsonStorage<string[]>(DELETED_LEMBUR_KEY, []));
    const merged = new Map<string, LemburBusyEntry>();

    try {
      const qs = new URLSearchParams({
        dates: cleanDates.join(','),
        ...(excludeId ? { excludeId } : {}),
      });
      const res = await request<{ busy: LemburBusyEntry[] }>(
        `/api/lembur/schedule-busy?${qs.toString()}`
      );
      for (const b of res.busy || []) {
        if (deletedSet.has(b.lemburId)) continue;
        const key = `${b.lemburId}::${b.tanggal}::${normNip(b.pegawaiNip) || normNama(b.pegawaiNama)}`;
        merged.set(key, b);
      }
    } catch {
      // fallback to local cache
    }

    for (const b of getLocalLemburBusyEntries(cleanDates, excludeId)) {
      const key = `${b.lemburId}::${b.tanggal}::${normNip(b.pegawaiNip) || normNama(b.pegawaiNama)}`;
      merged.set(key, b);
    }

    return { busy: [...merged.values()] };
  },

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
    assertNoLocalLemburConflict(payload);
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
    assertNoLocalLemburConflict(payload, id);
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
