import { useState, useEffect } from 'react';
import { keyBlanksAPI } from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function KeyBlanks() {
  const { showToast } = useToast();
  const [blanks, setBlanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    model: '',
    name: '',
    brand: '',
    price: '',
    stock: '',
    min_stock: '5',
    description: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await keyBlanksAPI.getAll();
      setBlanks(response.data);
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
        await keyBlanksAPI.update(editingItem.id, formData);
        showToast('胚料信息更新成功', 'success');
      } else {
        await keyBlanksAPI.create(formData);
        showToast('胚料创建成功', 'success');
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
      model: item.model,
      name: item.name,
      brand: item.brand || '',
      price: item.price,
      stock: item.stock,
      min_stock: item.min_stock,
      description: item.description || '',
    });
    setModalOpen(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({ isOpen: true, id });
  };

  const handleDelete = async () => {
    try {
      await keyBlanksAPI.delete(confirmModal.id);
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
    setFormData({
      model: '',
      name: '',
      brand: '',
      price: '',
      stock: '',
      min_stock: '5',
      description: '',
    });
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">🔑 钥匙胚料管理</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + 新增胚料
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>型号</th>
                <th>名称</th>
                <th>品牌</th>
                <th>价格</th>
                <th>库存</th>
                <th>最低库存</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {blanks.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.model}</td>
                  <td>{item.name}</td>
                  <td>{item.brand || '-'}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td className={item.stock <= item.min_stock ? 'text-red-600 font-bold' : ''}>
                    {item.stock}
                  </td>
                  <td>{item.min_stock}</td>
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
        title={editingItem ? '编辑胚料' : '新增胚料'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">型号 *</label>
              <input
                type="text"
                className="input"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                required
              />
            </div>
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
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">品牌</label>
              <input
                type="text"
                className="input"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              />
            </div>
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
          </div>
          <div className="grid grid-cols-2 gap-4">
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
              <label className="label">最低库存预警</label>
              <input
                type="number"
                className="input"
                value={formData.min_stock}
                onChange={(e) => setFormData({ ...formData, min_stock: e.target.value })}
              />
            </div>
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
        message="确定要删除该钥匙胚料吗？"
        confirmText="删除"
        cancelText="取消"
        type="danger"
      />
    </div>
  );
}
