import { useState, useEffect } from 'react';
import { lockBrandsAPI } from '../utils/api';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function LockBrands() {
  const { showToast } = useToast();
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await lockBrandsAPI.getAll();
      setBrands(response.data);
    } catch (error) {
      console.error('加载失败:', error);
      showToast('加载数据失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await lockBrandsAPI.update(editingItem.id, formData);
        showToast('品牌信息更新成功', 'success');
      } else {
        await lockBrandsAPI.create(formData);
        showToast('品牌创建成功', 'success');
      }
      loadData();
      closeModal();
    } catch (error) {
      showToast(error.response?.data?.error || '保存失败', 'error');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({ name: item.name, description: item.description || '' });
    setModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({ isOpen: true, id });
  };

  const handleDelete = async () => {
    try {
      await lockBrandsAPI.delete(confirmModal.id);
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
    setFormData({ name: '', description: '' });
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">🏷️ 锁芯品牌管理</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + 新增品牌
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>品牌名称</th>
                <th>描述</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.name}</td>
                  <td>{item.description || '-'}</td>
                  <td>{item.created_at?.split(' ')[0]}</td>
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
        title={editingItem ? '编辑品牌' : '新增品牌'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">品牌名称 *</label>
            <input
              type="text"
              className="input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">描述</label>
            <textarea
              className="input"
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end space-x-2">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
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
        message="确定要删除该锁芯品牌吗？"
        confirmText="删除"
        cancelText="取消"
        type="danger"
      />
    </div>
  );
}
