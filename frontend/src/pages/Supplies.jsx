import { useState, useEffect } from 'react';
import { suppliesAPI } from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function Supplies() {
  const { showToast } = useToast();
  const [supplies, setSupplies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    stock: '',
    unit: '个',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [suppliesRes, categoriesRes] = await Promise.all([
        suppliesAPI.getAll(),
        suppliesAPI.getCategories(),
      ]);
      setSupplies(suppliesRes.data);
      setCategories(categoriesRes.data);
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
        await suppliesAPI.update(editingItem.id, formData);
        showToast('耗材信息更新成功', 'success');
      } else {
        await suppliesAPI.create(formData);
        showToast('耗材创建成功', 'success');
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
      category: item.category,
      price: item.price,
      stock: item.stock,
      unit: item.unit,
    });
    setModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({ isOpen: true, id });
  };

  const handleDelete = async () => {
    try {
      await suppliesAPI.delete(confirmModal.id);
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
    setFormData({ name: '', category: '', price: '', stock: '', unit: '个' });
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">🧰 工具耗材管理</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + 新增耗材
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>名称</th>
                <th>分类</th>
                <th>价格</th>
                <th>库存</th>
                <th>单位</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {supplies.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.name}</td>
                  <td>
                    <span className="px-2 py-1 text-xs bg-gray-100 rounded">
                      {item.category}
                    </span>
                  </td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{item.stock}</td>
                  <td>{item.unit}</td>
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
        title={editingItem ? '编辑耗材' : '新增耗材'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">名称 *</label>
              <input
                type="text"
                className="input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">分类 *</label>
              <input
                type="text"
                className="input"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="如：工具、耗材"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">价格 *</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">库存</label>
              <input
                type="number"
                className="input"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              />
            </div>
            <div>
              <label className="label">单位</label>
              <input
                type="text"
                className="input"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="个、套、瓶等"
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="text-sm text-gray-500">
              已有分类：{categories.join('、')}
            </div>
          )}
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
        message="确定要删除该工具耗材吗？"
        confirmText="删除"
        cancelText="取消"
        type="danger"
      />
    </div>
  );
}
