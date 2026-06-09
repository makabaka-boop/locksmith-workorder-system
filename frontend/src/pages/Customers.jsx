import { useState, useEffect } from 'react';
import { customersAPI } from '../utils/api';
import { validatePhoneWithMessage } from '../utils/validators';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function Customers() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [editingItem, setEditingItem] = useState(null);
  const [phoneError, setPhoneError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    id_card: '',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, [search]);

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
      const response = await customersAPI.getAll({ search });
      setCustomers(response.data);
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
        await customersAPI.update(editingItem.id, formData);
        showToast('客户信息更新成功', 'success');
      } else {
        await customersAPI.create(formData);
        showToast('客户创建成功', 'success');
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
      address: item.address || '',
      id_card: item.id_card || '',
      notes: item.notes || '',
    });
    setPhoneError('');
    setModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({ isOpen: true, id });
  };

  const handleDelete = async () => {
    try {
      await customersAPI.delete(confirmModal.id);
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
    setFormData({ name: '', phone: '', address: '', id_card: '', notes: '' });
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">👥 客户管理</h1>
        <div className="flex space-x-2">
          <input
            type="text"
            className="input w-64"
            placeholder="搜索姓名或电话..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            + 新增客户
          </button>
        </div>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>姓名</th>
                <th>电话</th>
                <th>地址</th>
                <th>身份证号</th>
                <th>备注</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.name}</td>
                  <td>{item.phone}</td>
                  <td className="max-w-xs truncate">{item.address || '-'}</td>
                  <td>{item.id_card || '-'}</td>
                  <td className="max-w-xs truncate">{item.notes || '-'}</td>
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
        title={editingItem ? '编辑客户' : '新增客户'}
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
          <div>
            <label className="label">地址</label>
            <input
              type="text"
              className="input"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">身份证号</label>
              <input
                type="text"
                className="input"
                value={formData.id_card}
                onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">备注</label>
            <textarea
              className="input"
              rows="3"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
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
        message="确定要删除该客户吗？"
        confirmText="删除"
        cancelText="取消"
        type="danger"
      />
    </div>
  );
}
