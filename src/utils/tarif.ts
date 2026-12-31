export type KategoriTarif =
  | 'ibu_kota'
  | 'zona_1'
  | 'zona_2'
  | 'zona_3'
  | 'bandar_lampung'
  | 'menginap_luar_daerah'
  | 'custom';

export interface TarifTujuanItem {
  id: string;
  nama: string;
  label: string;
  tarif: number;
  kategori: KategoriTarif;
  keterangan: string;
  aliases: string[];
  isCustom?: boolean;
}

export const CUSTOM_TARIF_STORAGE_KEY = 'sijalan_custom_tarif_tujuan_v1';

export function loadCustomTarifTujuan(): TarifTujuanItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TARIF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.nama === 'string' && x.nama.trim())
      .map((x) => {
        const nama = String(x.nama).trim();
        const tarif = Math.max(0, Number(x.tarif) || 0);
        return {
          id: String(x.id || `custom-${nama.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`),
          nama,
          label: String(x.label || nama),
          tarif,
          kategori: 'custom' as const,
          keterangan:
            String(x.keterangan || '') ||
            `Tujuan Tambahan — Rp${tarif.toLocaleString('id-ID')}/hari`,
          aliases:
            Array.isArray(x.aliases) && x.aliases.length > 0
              ? x.aliases.map((a: unknown) => String(a).toLowerCase())
              : [nama.toLowerCase()],
          isCustom: true,
        };
      });
  } catch {
    return [];
  }
}

export function saveCustomTarifTujuan(items: TarifTujuanItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_TARIF_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
}

export const TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH = 130_000;
export const TARIF_UANG_HARIAN_BANDAR_LAMPUNG = 380_000;

/**
 * Daftar Standar Uang Harian Perjalanan Dinas (per Orang per Hari)
 * Kabupaten Lampung Selatan (17 Kecamatan), Kota Bandar Lampung, & Menginap Luar Daerah.
 */
export const DAFTAR_TARIF_TUJUAN: TarifTujuanItem[] = [
  // 1. Ibu Kota Kabupaten — Rp0
  {
    id: 'kalianda',
    nama: 'Kalianda',
    label: 'Kalianda (Ibu Kota Kabupaten)',
    tarif: 0,
    kategori: 'ibu_kota',
    keterangan: 'Ibu Kota Kabupaten — tidak diberikan uang harian',
    aliases: ['kalianda'],
  },

  // 2–8. Zona I — Rp110.000
  {
    id: 'penengahan',
    nama: 'Penengahan',
    label: 'Kec. Penengahan',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['penengahan'],
  },
  {
    id: 'rajabasa',
    nama: 'Rajabasa',
    label: 'Kec. Rajabasa',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['rajabasa'],
  },
  {
    id: 'sidomulyo',
    nama: 'Sidomulyo',
    label: 'Kec. Sidomulyo',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['sidomulyo'],
  },
  {
    id: 'candipuro',
    nama: 'Candipuro',
    label: 'Kec. Candipuro',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['candipuro', 'candi puro'],
  },
  {
    id: 'way-panji',
    nama: 'Way Panji',
    label: 'Kec. Way Panji',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['way panji', 'waypanji'],
  },
  {
    id: 'katibung',
    nama: 'Katibung',
    label: 'Kec. Katibung',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['katibung'],
  },
  {
    id: 'palas',
    nama: 'Palas',
    label: 'Kec. Palas',
    tarif: 110_000,
    kategori: 'zona_1',
    keterangan: 'Dalam Daerah — Rp110.000/hari',
    aliases: ['palas'],
  },

  // 9–12. Zona II — Rp130.000
  {
    id: 'sragi',
    nama: 'Sragi',
    label: 'Kec. Sragi',
    tarif: 130_000,
    kategori: 'zona_2',
    keterangan: 'Dalam Daerah — Rp130.000/hari',
    aliases: ['sragi'],
  },
  {
    id: 'ketapang',
    nama: 'Ketapang',
    label: 'Kec. Ketapang',
    tarif: 130_000,
    kategori: 'zona_2',
    keterangan: 'Dalam Daerah — Rp130.000/hari',
    aliases: ['ketapang'],
  },
  {
    id: 'bakauheni',
    nama: 'Bakauheni',
    label: 'Kec. Bakauheni',
    tarif: 130_000,
    kategori: 'zona_2',
    keterangan: 'Dalam Daerah — Rp130.000/hari',
    aliases: ['bakauheni', 'bakau heni'],
  },
  {
    id: 'way-sulan',
    nama: 'Way Sulan',
    label: 'Kec. Way Sulan',
    tarif: 130_000,
    kategori: 'zona_2',
    keterangan: 'Dalam Daerah — Rp130.000/hari',
    aliases: ['way sulan', 'waysulan'],
  },

  // 13–17. Zona III — Rp150.000
  {
    id: 'merbau-mataram',
    nama: 'Merbau Mataram',
    label: 'Kec. Merbau Mataram',
    tarif: 150_000,
    kategori: 'zona_3',
    keterangan: 'Dalam Daerah — Rp150.000/hari',
    aliases: ['merbau mataram', 'merbaumataram'],
  },
  {
    id: 'tanjung-sari',
    nama: 'Tanjung Sari',
    label: 'Kec. Tanjung Sari',
    tarif: 150_000,
    kategori: 'zona_3',
    keterangan: 'Dalam Daerah — Rp150.000/hari',
    aliases: ['tanjung sari', 'tanjungsari', 'tj. sari', 'tj sari'],
  },
  {
    id: 'tanjung-bintang',
    nama: 'Tanjung Bintang',
    label: 'Kec. Tanjung Bintang',
    tarif: 150_000,
    kategori: 'zona_3',
    keterangan: 'Dalam Daerah — Rp150.000/hari',
    aliases: ['tanjung bintang', 'tanjungbintang', 'tj. bintang', 'tj bintang'],
  },
  {
    id: 'jati-agung',
    nama: 'Jati Agung',
    label: 'Kec. Jati Agung',
    tarif: 150_000,
    kategori: 'zona_3',
    keterangan: 'Dalam Daerah — Rp150.000/hari',
    aliases: ['jati agung', 'jatiagung'],
  },
  {
    id: 'natar',
    nama: 'Natar',
    label: 'Kec. Natar',
    tarif: 150_000,
    kategori: 'zona_3',
    keterangan: 'Dalam Daerah — Rp150.000/hari',
    aliases: ['natar'],
  },

  // 18. Kota Bandar Lampung — Rp380.000
  {
    id: 'bandar-lampung',
    nama: 'Bandar Lampung',
    label: 'Kota Bandar Lampung',
    tarif: TARIF_UANG_HARIAN_BANDAR_LAMPUNG,
    kategori: 'bandar_lampung',
    keterangan: 'Luar Daerah (Bandar Lampung) — Rp380.000/hari',
    aliases: ['bandar lampung', 'bandarlampung', 'b. lampung', 'b.lampung', 'bdl'],
  },

  // 19. Menginap Luar Daerah — Rp130.000
  {
    id: 'menginap-luar-daerah',
    nama: 'Menginap Luar Daerah',
    label: 'Menginap Luar Daerah',
    tarif: TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH,
    kategori: 'menginap_luar_daerah',
    keterangan: 'Uang harian menginap luar daerah — Rp130.000/hari',
    aliases: ['menginap luar daerah', 'menginap', 'fullboard'],
  },
];

export interface HasilDeteksiTarif {
  matched: boolean;
  item: TarifTujuanItem | null;
  tarif: number;
  label: string;
  keterangan: string;
}

/**
 * Mendeteksi standar uang harian secara otomatis dari teks Lokasi / Tempat Tujuan
 * serta opsi apakah perjalanan menginap luar daerah.
 */
export function deteksiTarifTujuan(
  tempatTujuan: string,
  menginapLuarDaerah = false,
  customList: TarifTujuanItem[] = []
): HasilDeteksiTarif {
  const raw = String(tempatTujuan || '').trim();
  const text = raw.toLowerCase().replace(/\s+/g, ' ');

  const itemMenginap = DAFTAR_TARIF_TUJUAN.find((t) => t.id === 'menginap-luar-daerah')!;
  if (menginapLuarDaerah) {
    return {
      matched: true,
      item: itemMenginap,
      tarif: TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH,
      label: raw ? `${raw} (Menginap Luar Daerah)` : itemMenginap.label,
      keterangan: itemMenginap.keterangan,
    };
  }

  if (!text) {
    return {
      matched: false,
      item: null,
      tarif: 0,
      label: '',
      keterangan: '',
    };
  }

  // 0. Cek daftar tujuan tambahan (custom) terlebih dahulu (prioritas nama paling spesifik/panjang)
  if (customList.length > 0) {
    const sortedCustom = [...customList].sort((a, b) => b.nama.length - a.nama.length);
    for (const item of sortedCustom) {
      const targetLower = item.nama.toLowerCase();
      if (
        text === targetLower ||
        item.aliases.some((alias) => {
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
        })
      ) {
        return {
          matched: true,
          item,
          tarif: item.tarif,
          label: item.label,
          keterangan: item.keterangan,
        };
      }
    }
  }

  // 1. Cek indikasi menginap luar daerah di teks
  if (/\bmenginap\b|\bfullboard\b|\bluar\s+daerah\s+menginap\b/.test(text)) {
    return {
      matched: true,
      item: itemMenginap,
      tarif: itemMenginap.tarif,
      label: itemMenginap.label,
      keterangan: itemMenginap.keterangan,
    };
  }

  // 2. Cek Bandar Lampung TERLEBIH DAHULU sebelum kecamatan (agar "Terminal Rajabasa, Bandar Lampung" -> 380rb)
  const itemBdl = DAFTAR_TARIF_TUJUAN.find((t) => t.id === 'bandar-lampung')!;
  if (itemBdl.aliases.some((alias) => new RegExp(`\\b${alias.replace(/\./g, '\\.')}\\b`, 'i').test(text))) {
    return {
      matched: true,
      item: itemBdl,
      tarif: itemBdl.tarif,
      label: itemBdl.label,
      keterangan: itemBdl.keterangan,
    };
  }

  // 3. Cek 17 Kecamatan Kabupaten Lampung Selatan (prioritas nama lebih panjang dulu)
  const kecamatanItems = DAFTAR_TARIF_TUJUAN.filter(
    (t) => t.id !== 'bandar-lampung' && t.id !== 'menginap-luar-daerah'
  ).sort((a, b) => b.nama.length - a.nama.length);

  for (const item of kecamatanItems) {
    const found = item.aliases.some((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
    });
    if (found) {
      return {
        matched: true,
        item,
        tarif: item.tarif,
        label: item.label,
        keterangan: item.keterangan,
      };
    }
  }

  return {
    matched: false,
    item: null,
    tarif: 0,
    label: '',
    keterangan: '',
  };
}

/**
 * Menentukan apakah tujuan SPPD termasuk KELUAR DAERAH / DI LUAR KOTA / DI LUAR 17 KECAMATAN Kab. Lampung Selatan.
 * Jika true, pegawai yang berangkat SPPD pada tanggal tersebut TIDAK BOLEH masuk SPJ Lembur.
 */
export function isSppdLuarDaerah(tempatTujuan?: string): boolean {
  const text = String(tempatTujuan || '').trim().toLowerCase();
  if (!text) return false;

  // 1. Bandar Lampung (termasuk "Terminal Rajabasa, Bandar Lampung"), Provinsi, Luar Daerah/Kota -> LUAR DAERAH
  const itemBdl = DAFTAR_TARIF_TUJUAN.find((t) => t.id === 'bandar-lampung');
  if (
    itemBdl?.aliases.some((alias) =>
      new RegExp(`\\b${alias.replace(/\./g, '\\.')}\\b`, 'i').test(text)
    ) ||
    /\b(luar\s+daerah|luar\s+kota|luar\s+provinsi|provinsi\s+lampung|menginap)\b/i.test(text)
  ) {
    return true;
  }

  // 2. Cek apakah tujuan termasuk salah satu dari 17 Kecamatan Kab. Lampung Selatan
  const kecamatanItems = DAFTAR_TARIF_TUJUAN.filter(
    (t) => t.id !== 'bandar-lampung' && t.id !== 'menginap-luar-daerah'
  );
  const inside17Kecamatan = kecamatanItems.some((item) =>
    item.aliases.some((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
    })
  );

  // Jika di luar data 17 kecamatan Kab. Lampung Selatan -> LUAR DAERAH (blokir Lembur)
  return !inside17Kecamatan;
}
