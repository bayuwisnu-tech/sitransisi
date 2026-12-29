import React, { useState } from 'react';
import { UserPlus, Trash2, Building2, UserCheck, Save, CheckCircle2, Lock } from 'lucide-react';
import type { BidangId, InstansiConfig, MasterData, PejabatPenandatangan, UserSession } from '../types';
import { api } from '../utils/api';

interface MasterDataViewProps {
  user: UserSession;
  master: MasterData;
  onRefresh: () => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({ user, master, onRefresh }) => {
  const isAdmin = user.role === 'admin_sekretariat';
  const [subTab, setSubTab] = useState<'pegawai' | 'pejabat' | 'instansi'>('pegawai');
  const [toast, setToast] = useState('');

  // Add pegawai state
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [pangkat, setPangkat] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [bidangId, setBidangId] = useState<BidangId>(user.bidangId);

  // Pejabat & Instansi editable states (Sekretariat only)
  const [pejabatForm, setPejabatForm] = useState<PejabatPenandatangan[]>(master.pejabatPenandatangan);
  const [instansiForm, setInstansiForm] = useState<InstansiConfig>(master.instansi);
  const [saving, setSaving] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleAddPegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    setSaving(true);
    try {
      await api.addPegawai({ nama, nip, pangkat, jabatan, bidangId: isAdmin ? bidangId : user.bidangId });
      setNama('');
      setNip('');
      setPangkat('');
      setJabatan('');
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
          <Building2 className="w-4 h-4" /> Kop Surat, Bendahara & PPTK
        </button>
      </div>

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
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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

          <div className="grid sm:grid-cols-2 gap-3">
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
              <div key={pj.id} className="p-4 rounded-3xl bg-white border-2 border-[#1B2A4A]/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#1B2A4A]">{pj.jabatanLabel}</span>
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
                  <label className="text-[11px] font-bold text-[#1B2A4A]/65">Jabatan Resmi di Surat</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={pj.jabatanResmi}
                    onChange={(e) =>
                      setPejabatForm((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, jabatanResmi: e.target.value } : x))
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
              <Lock className="w-4 h-4" /> Mode Lihat Saja — Pengaturan Kop Surat & Bendahara dikelola oleh Sekretariat.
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
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#1B2A4A]/70">Alamat Lengkap Kop Surat</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={instansiForm.alamat}
                onChange={(e) => setInstansiForm({ ...instansiForm, alamat: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-[#1B2A4A]/20 text-sm font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1B2A4A]/70">Kota / Ibu Kota Kabupaten (Tempat TTD)</label>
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
              <label className="text-xs font-bold text-[#1B2A4A]/70">Nama Bendahara Pengeluaran</label>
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
