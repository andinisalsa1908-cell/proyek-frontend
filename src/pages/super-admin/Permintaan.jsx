import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, FileText } from 'lucide-react';

import AppDialog from '../../components/common/AppDialog';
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

  const fetchRequests = async (type = activeTab) => {
    try {
      setLoading(true);
      const res = await getRequests({ request_type: type });
      setRequests(res.data?.data?.data || res.data?.data || []);
    } catch (err) {
      console.log(err.response?.data);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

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
      await fetchRequests(activeTab);
    } catch (err) {
      console.log('ERROR ACTION:', err.response?.data);
      showFeedback('danger', 'Aksi gagal', err.response?.data?.message || 'Terjadi kesalahan, silakan coba lagi.');
    } finally {
      setLoadingAction(null);
    }
  };

  const isGunung = activeTab === 'admin_gunung';

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-[#24426d] mb-4">Permintaan</h1>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('admin_gunung')}
          className={`px-5 py-2.5 rounded-full font-semibold text-sm ${activeTab === 'admin_gunung' ? 'bg-[#24426d] text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Admin Gunung
        </button>
        <button
          onClick={() => setActiveTab('admin_basecamp')}
          className={`px-5 py-2.5 rounded-full font-semibold text-sm ${activeTab === 'admin_basecamp' ? 'bg-[#24426d] text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Admin Basecamp
        </button>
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
            <div className="text-center py-10 text-gray-400 italic">Tidak ada permintaan.</div>
          )}
        </div>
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
