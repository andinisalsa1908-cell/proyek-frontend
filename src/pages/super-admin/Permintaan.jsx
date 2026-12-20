import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, FileText, Search } from 'lucide-react';

import AppDialog from '../../components/common/AppDialog';
import Pagination from '../../components/common/Pagination';
import {
  getRequests,
  approveRequest,
  rejectRequest
} from '../../services/super-admin/superAdminService';

const API_ORIGIN = (() => {
  try {
    return new URL(process.env.REACT_APP_API_URL || '').origin;
  } catch {
    return '';
  }
})();

const Permintaan = () => {
  const [activeTab, setActiveTab] = useState('admin_gunung');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(null);
  const [modal, setModal] = useState({ open: false, type: null, id: null });
  const [reasonText, setReasonText] = useState('');
  const [feedback, setFeedback] = useState({ open: false, variant: 'success', title: '', message: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);

      const params = { request_type: activeTab, page };
      const keyword = search.trim();

      if (keyword) params.search = keyword;
      if (statusFilter) params.status = statusFilter;

      const res = await getRequests(params);
      const payload = res.data?.data;

      // response paginator: data.data = array item
      if (payload && Array.isArray(payload.data)) {
        if (payload.last_page && page > payload.last_page) {
          setPage(payload.last_page);
          return;
        }

        setRequests(payload.data);
        setMeta({
          current_page: payload.current_page,
          last_page: payload.last_page,
          total: payload.total,
          from: payload.from,
          to: payload.to,
        });
      } else {
        setRequests(Array.isArray(payload) ? payload : []);
        setMeta(null);
      }
    } catch (err) {
      console.log(err.response?.data);
      setRequests([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRequests();
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, search, statusFilter, page]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPage(1);
  };

  const openModal = (type, id) => {
    setModal({ open: true, type, id });
    setReasonText('');
  };

  const closeModal = () => {
    setModal({ open: false, type: null, id: null });
    setReasonText('');
  };

  const showFeedback = (variant, title, message = '') => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

  const handleSubmitReason = async () => {
    if (!reasonText.trim()) {
      showFeedback('danger', 'Alasan wajib diisi', 'Silakan isi alasan sebelum melanjutkan.');
      return;
    }
    try {
      setLoadingAction(modal.id);
      if (modal.type === 'approve') {
        await approveRequest(modal.id, { reason: reasonText.trim() });
        closeModal();
        showFeedback('success', 'Permintaan disetujui', 'Request admin berhasil disetujui.');
      } else {
        await rejectRequest(modal.id, { reason: reasonText.trim() });
        closeModal();
        showFeedback('success', 'Permintaan ditolak', 'Request admin berhasil ditolak.');
      }
      await fetchRequests();
    } catch (err) {
      console.log('ERROR ACTION:', err.response?.data);
      showFeedback('danger', 'Aksi gagal', err.response?.data?.message || 'Terjadi kesalahan, silakan coba lagi.');
    } finally {
      setLoadingAction(null);
    }
  };

  const isGunung = activeTab === 'admin_gunung';
  const hasFilter = Boolean(search.trim() || statusFilter);

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-[#24426d] mb-4">Permintaan</h1>

      <div className="flex gap-2">
        <button
          onClick={() => handleTabChange('admin_gunung')}
          className={`px-5 py-2.5 rounded-full font-semibold text-sm ${activeTab === 'admin_gunung' ? 'bg-[#24426d] text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Admin Gunung
        </button>
        <button
          onClick={() => handleTabChange('admin_basecamp')}
          className={`px-5 py-2.5 rounded-full font-semibold text-sm ${activeTab === 'admin_basecamp' ? 'bg-[#24426d] text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Admin Basecamp
        </button>
      </div>

      {/* FILTER */}
      <div className="bg-white rounded-[30px] border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col md:flex-row gap-3">

          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Cari nama atau email..."
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] bg-white text-sm text-gray-700 md:w-56"
          >
            <option value="">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          {hasFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-3 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-600 transition-colors"
            >
              Reset
            </button>
          ) : null}

        </div>
      </div>

      <div className="w-full">
        <div className={`grid ${isGunung ? 'grid-cols-6' : 'grid-cols-5'} bg-[#b9d1f1] p-4 rounded-full mb-6 shadow-sm`}>
          <div className="text-center font-bold text-[#24426d]">Nama</div>
          <div className="text-center font-bold text-[#24426d]">Email</div>
          {isGunung && <div className="text-center font-bold text-[#24426d]">Dokumen</div>}
          <div className="text-center font-bold text-[#24426d]">Request</div>
          <div className="text-center font-bold text-[#24426d]">Status</div>
          <div className="text-center font-bold text-[#24426d]">Aksi</div>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-10 text-gray-400 italic">Memuat...</div>
          ) : requests.length > 0 ? (
            requests.map((item) => (
              <div
                key={item.id}
                className={`grid ${isGunung ? 'grid-cols-6' : 'grid-cols-5'} border-4 border-[#b9d1f1] p-4 rounded-2xl items-center shadow-sm bg-white`}
              >
                <div className="text-center font-medium text-gray-700 text-sm">{item.user?.name || '-'}</div>
                <div className="text-center font-medium text-gray-700 text-sm break-all">{item.user?.email || item.email || '-'}</div>
                {isGunung && (
                  <div className="text-center text-sm">
                    {Array.isArray(item.documents) && item.documents.length > 0 ? (
                      <div className="flex flex-col gap-1 items-center">
                        {item.documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={`${API_ORIGIN}/storage/${doc.document_path}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs"
                          >
                            <FileText size={14} />
                            {doc.document_name || 'Dokumen'}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs italic">Tidak ada</span>
                    )}
                  </div>
                )}
                <div className="text-center font-medium text-gray-700 capitalize text-sm">{String(item.request_type || '').replace('_', ' ')}</div>
                <div className="text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${item.status === 'approved' ? 'bg-green-100 text-green-700' : item.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {item.status}
                  </span>
                </div>
                <div className="flex justify-center gap-3">
                  {item.status === 'pending' ? (
                    <>
                      <button
                        disabled={loadingAction === item.id}
                        onClick={() => openModal('approve', item.id)}
                        className="text-green-600 hover:scale-110 transition-all disabled:opacity-50"
                        title="Setujui"
                      >
                        <CheckCircle2 size={26} />
                      </button>
                      <button
                        disabled={loadingAction === item.id}
                        onClick={() => openModal('reject', item.id)}
                        className="text-red-600 hover:scale-110 transition-all disabled:opacity-50"
                        title="Tolak"
                      >
                        <XCircle size={26} />
                      </button>
                    </>
                  ) : (
                    <span className="text-gray-400 italic text-sm">Sudah diproses</span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-gray-400 italic">
              {hasFilter
                ? 'Tidak ada permintaan yang cocok dengan filter.'
                : 'Tidak ada permintaan.'}
            </div>
          )}
        </div>

        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      <AppDialog
        open={modal.open}
        title={modal.type === 'approve' ? 'Setujui Permintaan' : 'Tolak Permintaan'}
        message="Alasan wajib diisi."
        variant={modal.type === 'approve' ? 'primary' : 'danger'}
        confirmLabel="Kirim"
        onConfirm={handleSubmitReason}
        onCancel={closeModal}
        loading={loadingAction === modal.id}
      >
        <textarea
          value={reasonText}
          onChange={(e) => setReasonText(e.target.value)}
          rows={4}
          className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#24426d]"
          placeholder="Tulis alasan..."
        />
      </AppDialog>

      <AppDialog
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        confirmLabel="OK"
        showCancel={false}
        onConfirm={closeFeedback}
        onCancel={closeFeedback}
      />
    </div>
  );
};

export default Permintaan;
