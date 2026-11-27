import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, FileText } from 'lucide-react';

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

  const handleSubmitReason = async () => {
    if (!reasonText.trim()) {
      alert('Alasan wajib diisi.');
      return;
    }
    try {
      setLoadingAction(modal.id);
      if (modal.type === 'approve') {
        await approveRequest(modal.id, { reason: reasonText.trim() });
        alert('Request berhasil disetujui.');
      } else {
        await rejectRequest(modal.id, { reason: reasonText.trim() });
        alert('Request berhasil ditolak.');
      }
      closeModal();
      await fetchRequests(activeTab);
    } catch (err) {
      console.log('ERROR ACTION:', err.response?.data);
      alert(err.response?.data?.message || 'Aksi gagal!');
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

      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-[#24426d] mb-2">
              {modal.type === 'approve' ? 'Setujui Permintaan' : 'Tolak Permintaan'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">Alasan wajib diisi.</p>
            <textarea
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#24426d]"
              placeholder="Tulis alasan..."
            />
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={closeModal} className="px-4 py-2 rounded-xl bg-gray-200 hover:bg-gray-300 text-sm font-semibold">
                Batal
              </button>
              <button
                onClick={handleSubmitReason}
                disabled={loadingAction === modal.id}
                className="px-4 py-2 rounded-xl bg-[#24426d] text-white hover:bg-[#1a3152] text-sm font-semibold disabled:opacity-50"
              >
                {loadingAction === modal.id ? 'Memproses...' : 'Kirim'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Permintaan;
