import { useState, useEffect } from 'react';
import { mastersAPI } from '../utils/api';
import { validatePhoneWithMessage } from '../utils/validators';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function Masters() {
  const { showToast } = useToast();
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [editingItem, setEditingItem] = useState(null);
  const [phoneError, setPhoneError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    status: 'active',
    skills: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (formData.phone) {
      const validation = validatePhoneWithMessage(formData.phone);
      setPhoneError(validation.valid ? '' : validation.message);
    } else {
      setPhoneError('');
    }
  }, [formData.phone]);

  const loadData = async () => {
    try {
      const response = await mastersAPI.getAll();
      setMasters(response.data);
    } catch (error) {
      console.error('加载失败:', error);
      showToast('加载数据失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const phoneValidation = validatePhoneWithMessage(formData.phone);
    if (!phoneValidation.valid) {
      setPhoneError(phoneValidation.message);
      return;
    }

    try {
      if (editingItem) {
        await mastersAPI.update(editingItem.id, formData);
        showToast('师傅信息更新成功', 'success');
      } else {
        await mastersAPI.create(formData);
        showToast('师傅创建成功', 'success');
      }
      loadData();
      closeModal();
    } catch (error) {
      showToast(error.response?.data?.error || '保存失败', 'error');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      phone: item.phone,
      status: item.status,
      skills: item.skills || '',
    });
    setPhoneError('');
    setModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({ isOpen: true, id });
  };

  const handleDelete = async () => {
    try {
      await mastersAPI.delete(confirmModal.id);
      showToast('删除成功', 'success');
      loadData();
    } catch (error) {
      showToast(error.response?.data?.error || '删除失败', 'error');
    }
    setConfirmModal({ isOpen: false, id: null });
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setPhoneError('');
    setFormData({ name: '', phone: '', status: 'active', skills: '' });
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">👷 师傅管理</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + 新增师傅
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>姓名</th>
                <th>电话</th>
                <th>技能</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {masters.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.name}</td>
                  <td>{item.phone}</td>
                  <td>{item.skills || '-'}</td>
                  <td>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      item.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {item.status === 'active' ? '在职' : '离职'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-sm btn-secondary mr-2" onClick={() => handleEdit(item)}>
                      编辑
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDeleteClick(item.id)}>
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingItem ? '编辑师傅' : '新增师傅'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">姓名 *</label>
              <input
                type="text"
                className="input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">电话 *</label>
              <input
                type="tel"
                className={`input ${phoneError ? 'border-red-500' : ''}`}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="请输入11位手机号"
                required
              />
              {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">状态</label>
              <select
                className="input"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="active">在职</option>
                <option value="inactive">离职</option>
              </select>
            </div>
            <div>
              <label className="label">技能</label>
              <input
                type="text"
                className="input"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                placeholder="如：配钥匙,换锁芯"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={!!phoneError}>
              保存
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, id: null })}
        onConfirm={handleDelete}
        title="确认删除"
        message="确定要删除该师傅吗？"
        confirmText="删除"
        cancelText="取消"
        type="danger"
      />
    </div>
  );
}
