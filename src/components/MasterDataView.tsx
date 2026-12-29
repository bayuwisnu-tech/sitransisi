import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Trash2,
  Building2,
  UserCheck,
  Save,
  CheckCircle2,
  Lock,
  BookOpen,
  Plus,
} from 'lucide-react';
import type {
  BidangId,
  InstansiConfig,
  MasterData,
  PejabatPenandatangan,
  UserSession,
} from '../types';
import { api } from '../utils/api';

interface MasterDataViewProps {
  user: UserSession;
  master: MasterData;
  onRefresh: () => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({ user, master, onRefresh }) => {
  const isAdmin = user.role === 'admin_sekretariat';
  const [subTab, setSubTab] = useState<'dasar' | 'pegawai' | 'pejabat' | 'instansi'>('dasar');
  const [toast, setToast] = useState('');

  // Dasar Surat per Bidang state
  const [dasarBidangId, setDasarBidangId] = useState<BidangId>(user.bidangId);
  const [dasarItems, setDasarItems] = useState<string[]>(
    master.dasarSuratPerBidang?.[user.bidangId] || []
  );
  const [newDasar, setNewDasar] = useState('');

  useEffect(() => {
    setDasarItems(master.dasarSuratPerBidang?.[dasarBidangId] || []);
  }, [dasarBidangId, master.dasarSuratPerBidang]);

  // Add pegawai state
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [pangkat, setPangkat] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [bidangId, setBidangId] = useState<BidangId>(user.bidangId);

  // Pejabat & Instansi editable states (Sekretariat only)
  const [pejabatForm, setPejabatForm] = useState<PejabatPenandatangan[]>(
    master.pejabatPenandatangan
  );
  const [instansiForm, setInstansiForm] = useState<InstansiConfig>(master.instansi);
  const [saving, setSaving] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSaveDasar = async (itemsToSave: string[]) => {
    const cleaned = itemsToSave.map((x) => x.trim()).filter(Boolean);
    setSaving(true);
    try {
      await api.saveDasarSurat(isAdmin ? dasarBidangId : user.bidangId, cleaned);
      setDasarItems(cleaned);
      onRefresh();
      notify('Dasar Surat bidang berhasil disimpan untuk surat berikutnya!');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    setSaving(true);
    try {
      await api.addPegawai({
        nama,
        nip,
        pangkat,
        jabatan,
        tanggalLahir,
        bidangId: isAdmin ? bidangId : user.bidangId,
      });
      setNama('');
      setNip('');
      setPangkat('');
      setJabatan('');
      setTanggalLahir('');
      onRefresh();
      notify('Pegawai berhasil ditambahkan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePegawai = async (id: string) => {
    if (!confirm('Hapus pegawai ini dari daftar master?')) return;
    await api.deletePegawai(id);
    onRefresh();
    notify('Pegawai dihapus.');
  };

  const handleSavePejabat = async () => {
    setSaving(true);
    try {
      await api.updatePejabat(pejabatForm);
      onRefresh();
      notify('Data Pejabat Penandatangan berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInstansi = async () => {
    setSaving(true);
    try {
      await api.updateInstansi(instansiForm);
      onRefresh();
      notify('Pengaturan Kop Surat & Instansi berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3.5 rounded-2xl bg-[#EEFAF4] border-2 border-[#3AB879] text-[#146B40] font-bold text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" /> {toast}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('dasar')}
          className={`tactile-card px-4 py-2 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
            subTab === 'dasar'
              ? 'bg-[#F26444] text-white border-[#B83D20]'
              : 'bg-white text-[#1B2A4A]/70 border-[#E2DFD5]'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Dasar Surat Bidang ({dasarItems.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('pegawai')}
          className={`tactile-card px-4 py-2 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
            subTab === 'pegawai'
              ? 'bg-[#FFD147] text-[#1B2A4A] border-[#D9A300]'
              : 'bg-white text-[#1B2A4A]/70 border-[#E2DFD5]'
          }`}
        >
          <UserPlus className="w-4 h-4" /> Data Pegawai ({master.pegawai.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('pejabat')}
          className={`tactile-card px-4 py-2 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
            subTab === 'pejabat'
              ? 'bg-[#7378DF] text-white border-[#4D52B8]'
              : 'bg-white text-[#1B2A4A]/70 border-[#E2DFD5]'
          }`}
        >
          <UserCheck className="w-4 h-4" /> Pejabat Penandatangan ST
        </button>
        <button
          type="button"
          onClick={() => setSubTab('instansi')}
          className={`tactile-card px-4 py-2 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
            subTab === 'instansi'
              ? 'bg-[#1E5AA8] text-white border-[#123D78]'
              : 'bg-white text-[#1B2A4A]/70 border-[#E2DFD5]'
          }`}
        >
          <Building2 className="w-4 h-4" /> Kop Surat, PPK &amp; Bendahara
        </button>
      </div>

      {/* DASAR SURAT PER BIDANG */}
      {subTab === 'dasar' && (
        <div className="p-5 sm:p-6 rounded-3xl bg-[#FFF4EE] border-2 border-[#F26444]/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-[#1B2A4A]">
                Daftar Dasar Surat Standar per Bidang
              </h3>
              <p className="text-xs text-[#1B2A4A]/70 mt-0.5">
                Cukup input satu kali — otomatis muncul pada setiap Surat Tugas berikutnya. Anda bebas menambah atau mengurangi kapan saja.
              </p>
            </div>
            {isAdmin && (
              <div className="flex flex-wrap gap-1.5">
                {master.bidangList.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDasarBidangId(b.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                      dasarBidangId === b.id
                        ? 'bg-[#F26444] text-white border-[#B83D20]'
                        : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15'
                    }`}
                  >
                    {b.singkatan}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {dasarItems.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-2.5 w-7 h-7 rounded-xl bg-[#F26444] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={item}
                  onChange={(e) =>
                    setDasarItems((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v))
                    )
                  }
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleSaveDasar(dasarItems.filter((_, i) => i !== idx))}
                  className="mt-1.5 p-2 rounded-xl bg-white border border-[#F26444]/30 text-[#F26444] hover:bg-[#FFE5DF] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newDasar}
              onChange={(e) => setNewDasar(e.target.value)}
              placeholder="Tambah poin dasar surat baru (misal: DPA / Perda / Surat Undangan)..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-white border-2 border-[#F26444]/40 text-sm font-semibold"
            />
            <button
              type="button"
              onClick={() => {
                if (!newDasar.trim()) return;
                const next = [...dasarItems, newDasar.trim()];
                setNewDasar('');
                handleSaveDasar(next);
              }}
              className="tactile-card px-4 py-2.5 rounded-xl bg-[#3AB879] text-white font-display font-bold text-sm border-b-4 border-[#228B56] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Tambah &amp; Simpan
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveDasar(dasarItems)}
              className="tactile-card px-4 py-2.5 rounded-xl bg-[#F26444] text-white font-display font-bold text-sm border-b-4 border-[#B83D20] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {/* PEGAWAI */}
      {subTab === 'pegawai' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddPegawai}
            className="p-5 rounded-3xl bg-[#FEF9EA] border-2 border-[#FFD147] space-y-3"
          >
            <div className="font-display font-bold text-base text-[#1B2A4A]">
              Tambah Pegawai {isAdmin ? '(Semua Bidang)' : `(${user.bidangNama})`}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama Lengkap & Gelar"
                className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
              />
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="NIP"
                className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
              />
              <input
                type="text"
                value={pangkat}
                onChange={(e) => setPangkat(e.target.value)}
                placeholder="Pangkat / Golongan"
                className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
              />
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Jabatan"
                className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
              />
              <input
                type="text"
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                placeholder="Tanggal Lahir (opsional)"
                className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {isAdmin ? (
                <select
                  value={bidangId}
                  onChange={(e) => setBidangId(e.target.value as BidangId)}
                  className="px-3.5 py-2 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-xs font-bold"
                >
                  {master.bidangList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nama}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-bold text-[#1B2A4A]/65">
                  Otomatis masuk ke {user.bidangNama}
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="tactile-card px-5 py-2 rounded-xl bg-[#3AB879] text-white font-display font-bold text-sm border-b-4 border-[#228B56] cursor-pointer"
              >
                + Simpan Pegawai
              </button>
            </div>
          </form>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {master.pegawai.map((p) => {
              const b = master.bidangList.find((x) => x.id === p.bidangId);
              return (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-white border-2 border-[#1B2A4A]/12 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-display font-bold text-sm text-[#1B2A4A]">{p.nama}</div>
                    <div className="text-xs text-[#1B2A4A]/70 mt-0.5">NIP. {p.nip}</div>
                    <div className="text-xs text-[#1B2A4A]/70">
                      {p.pangkat} • {p.jabatan}
                    </div>
                    {p.tanggalLahir && p.tanggalLahir !== '-' && (
                      <div className="text-[11px] text-[#1B2A4A]/55">Tgl Lahir: {p.tanggalLahir}</div>
                    )}
                    {b && (
                      <span
                        className="inline-block mt-2 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: b.color,
                          color: b.id === 'lalulintas' ? '#1B2A4A' : '#FFFFFF',
                        }}
                      >
                        {b.nama}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePegawai(p.id)}
                    className="p-2 rounded-xl text-[#F26444] hover:bg-[#FFE5DF] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PEJABAT PENANDATANGAN */}
      {subTab === 'pejabat' && (
        <div className="space-y-4">
          {!isAdmin && (
            <div className="p-3.5 rounded-2xl bg-[#EEF7FF] border-2 border-[#57B8FF] text-xs font-bold text-[#1E5AA8] flex items-center gap-2">
              <Lock className="w-4 h-4" /> Mode Lihat Saja — Pengubahan nama/NIP Pejabat Penandatangan hanya dapat dilakukan oleh akun Sekretariat.
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            {pejabatForm.map((pj, idx) => (
              <div
                key={pj.id}
                className="p-4 rounded-3xl bg-white border-2 border-[#1B2A4A]/15 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#1B2A4A]">
                    {pj.jabatanLabel}
                  </span>
                  {pj.useSrikandi && (
                    <span className="bg-[#F26444] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                      VIA SRIKANDI
                    </span>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#1B2A4A]/65">Nama Pejabat</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={pj.nama}
                    onChange={(e) =>
                      setPejabatForm((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, nama: e.target.value } : x))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-bold disabled:bg-slate-50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-[#1B2A4A]/65">Pangkat / Gol</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={pj.pangkat}
                      onChange={(e) =>
                        setPejabatForm((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, pangkat: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-semibold disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#1B2A4A]/65">NIP</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={pj.nip}
                      onChange={(e) =>
                        setPejabatForm((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, nip: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-semibold disabled:bg-slate-50"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#1B2A4A]/65">
                    Jabatan Resmi di Surat
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isAdmin}
                    value={pj.jabatanResmi}
                    onChange={(e) =>
                      setPejabatForm((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, jabatanResmi: e.target.value } : x
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-semibold disabled:bg-slate-50"
                  />
                </div>
              </div>
            ))}
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSavePejabat}
              disabled={saving}
              className="tactile-card px-5 py-2.5 rounded-2xl bg-[#7378DF] text-white font-display font-bold text-sm border-b-4 border-[#4D52B8] cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan Pejabat
            </button>
          )}
        </div>
      )}

      {/* INSTANSI & KOP SURAT */}
      {subTab === 'instansi' && (
        <div className="space-y-4">
          {!isAdmin && (
            <div className="p-3.5 rounded-2xl bg-[#EEF7FF] border-2 border-[#57B8FF] text-xs font-bold text-[#1E5AA8] flex items-center gap-2">
              <Lock className="w-4 h-4" /> Mode Lihat Saja — Pengaturan Kop Surat, PPK &amp; Bendahara dikelola oleh Sekretariat.
            </div>
          )}
          <div className="p-5 rounded-3xl bg-white border-2 border-[#1B2A4A]/15 grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Nama Pemerintah Kabupaten</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.kabupaten}
                onChange={(e) => setInstansiForm({ ...instansiForm, kabupaten: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-bold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Nama Dinas</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.dinas}
                onChange={(e) => setInstansiForm({ ...instansiForm, dinas: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-bold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Alamat Kop Dinas Perhubungan</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.alamat}
                onChange={(e) => setInstansiForm({ ...instansiForm, alamat: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Alamat Kop Sekretariat Daerah</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.alamatSetda}
                onChange={(e) => setInstansiForm({ ...instansiForm, alamatSetda: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Kota Kedudukan (Tempat TTD)</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.kotaKedudukan}
                onChange={(e) => setInstansiForm({ ...instansiForm, kotaKedudukan: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">URL Aplikasi SRIKANDI</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.srikandiUrl}
                onChange={(e) => setInstansiForm({ ...instansiForm, srikandiUrl: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">
                Pejabat Penatausahaan Keuangan (PPK)
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.ppkKeuangan?.nama || ''}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    ppkKeuangan: { ...instansiForm.ppkKeuangan, nama: e.target.value },
                  })
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">
                NIP Pejabat Penatausahaan Keuangan
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.ppkKeuangan?.nip || ''}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    ppkKeuangan: { ...instansiForm.ppkKeuangan, nip: e.target.value },
                  })
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Bendahara Pengeluaran</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.bendahara.nama}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    bendahara: { ...instansiForm.bendahara, nama: e.target.value },
                  })
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">NIP Bendahara Pengeluaran</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.bendahara.nip}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    bendahara: { ...instansiForm.bendahara, nip: e.target.value },
                  })
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSaveInstansi}
              disabled={saving}
              className="tactile-card px-5 py-2.5 rounded-2xl bg-[#1E5AA8] text-white font-display font-bold text-sm border-b-4 border-[#123D78] cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Pengaturan Instansi
            </button>
          )}
        </div>
      )}
    </div>
  );
};
