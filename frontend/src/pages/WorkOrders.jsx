import { useState, useEffect } from 'react';
import { workOrdersAPI, mastersAPI, customersAPI, keyBlanksAPI, lockBrandsAPI } from '../utils/api';
import { 
  orderStatusMap, 
  orderTypeMap, 
  orderTypeList, 
  orderStatusList,
  formatDateTime, 
  formatCurrency 
} from '../utils/helpers';
import { validatePhoneWithMessage } from '../utils/validators';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

export default function WorkOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [masters, setMasters] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [keyBlanks, setKeyBlanks] = useState([]);
  const [lockBrands, setLockBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', type: '', search: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, type: '', id: '', status: '', title: '', message: '' });
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [conflictError, setConflictError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [formData, setFormData] = useState({
    type: 'key_copy',
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    service_address: '',
    appointment_time: '',
    master_id: '',
    lock_brand_id: '',
    key_blank_id: '',
    materials: '',
    labor_fee: '',
    material_fee: '',
    total_fee: '',
    security_notes: '',
    service_notes: '',
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (formData.master_id && formData.appointment_time) {
      checkConflictOnChange();
    } else {
      setConflictError('');
    }
  }, [formData.master_id, formData.appointment_time]);

  useEffect(() => {
    if (formData.customer_phone) {
      const validation = validatePhoneWithMessage(formData.customer_phone);
      setPhoneError(validation.valid ? '' : validation.message);
    } else {
      setPhoneError('');
    }
  }, [formData.customer_phone]);

  const loadData = async () => {
    try {
      const [ordersRes, mastersRes, customersRes, blanksRes, brandsRes] = await Promise.all([
        workOrdersAPI.getAll(filters),
        mastersAPI.getAll(),
        customersAPI.getAll(),
        keyBlanksAPI.getAll(),
        lockBrandsAPI.getAll(),
      ]);
      setOrders(ordersRes.data);
      setMasters(mastersRes.data);
      setCustomers(customersRes.data);
      setKeyBlanks(blanksRes.data);
      setLockBrands(brandsRes.data);
    } catch (error) {
      console.error('加载失败:', error);
      showToast('加载数据失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const checkConflictOnChange = async () => {
    if (!formData.master_id || !formData.appointment_time) return;
    try {
      const response = await workOrdersAPI.checkConflict({
        master_id: formData.master_id,
        appointment_time: formData.appointment_time,
        order_id: editingItem?.id,
      });
      if (response.data.hasConflict) {
        setConflictError('该师傅在此时间段已有预约，请选择其他时间或师傅');
      } else {
        setConflictError('');
      }
    } catch (error) {
      console.error('冲突检测失败:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setConflictError('');

    if (formData.customer_phone) {
      const validation = validatePhoneWithMessage(formData.customer_phone);
      if (!validation.valid) {
        setPhoneError(validation.message);
        return;
      }
    }

    if (formData.master_id && formData.appointment_time) {
      try {
        const response = await workOrdersAPI.checkConflict({
          master_id: formData.master_id,
          appointment_time: formData.appointment_time,
          order_id: editingItem?.id,
        });
        if (response.data.hasConflict) {
          setConflictError('该师傅在此时间段已有预约，请选择其他时间或师傅');
          return;
        }
      } catch (error) {
        console.error('冲突检测失败:', error);
      }
    }

    try {
      if (editingItem) {
        await workOrdersAPI.update(editingItem.id, formData);
        showToast('工单更新成功', 'success');
      } else {
        await workOrdersAPI.create(formData);
        showToast('工单创建成功', 'success');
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
      type: item.type,
      customer_id: item.customer_id || '',
      customer_name: item.customer_name || '',
      customer_phone: item.customer_phone || '',
      service_address: item.service_address,
      appointment_time: item.appointment_time?.slice(0, 16),
      master_id: item.master_id || '',
      lock_brand_id: item.lock_brand_id || '',
      key_blank_id: item.key_blank_id || '',
      materials: item.materials || '',
      labor_fee: item.labor_fee || '',
      material_fee: item.material_fee || '',
      total_fee: item.total_fee || '',
      security_notes: item.security_notes || '',
      service_notes: item.service_notes || '',
    });
    setConflictError('');
    setPhoneError('');
    setModalOpen(true);
  };

  const handleView = (item) => {
    setViewingItem(item);
    setViewModalOpen(true);
  };

  const handleStatusChange = (id, status) => {
    const order = orders.find(o => o.id === id);
    if (!order) return;

    if ((status === 'assigned' || status === 'in_progress') && !order.master_id) {
      showToast('请先为工单指派师傅', 'warning');
      return;
    }

    setConfirmModal({
      isOpen: true,
      type: 'status',
      id,
      status,
      title: '确认状态变更',
      message: `确定要将工单状态改为"${orderStatusMap[status]?.label}"吗？`
    });
  };

  const confirmStatusChange = async () => {
    try {
      await workOrdersAPI.updateStatus(confirmModal.id, confirmModal.status);
      showToast('状态更新成功', 'success');
      loadData();
    } catch (error) {
      showToast(error.response?.data?.error || '状态更新失败', 'error');
    }
    setConfirmModal({ ...confirmModal, isOpen: false });
  };

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c.id == customerId);
    if (customer) {
      setFormData({
        ...formData,
        customer_id: customerId,
        customer_name: customer.name,
        customer_phone: customer.phone,
        service_address: customer.address || '',
      });
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setConflictError('');
    setPhoneError('');
    setFormData({
      type: 'key_copy',
      customer_id: '',
      customer_name: '',
      customer_phone: '',
      service_address: '',
      appointment_time: '',
      master_id: '',
      lock_brand_id: '',
      key_blank_id: '',
      materials: '',
      labor_fee: '',
      material_fee: '',
      total_fee: '',
      security_notes: '',
      service_notes: '',
    });
  };

  const getNextStatus = (currentStatus, hasMaster) => {
    const flow = ['pending', 'assigned', 'in_progress', 'pending_payment', 'completed'];
    const currentIndex = flow.indexOf(currentStatus);
    if (currentIndex < flow.length - 1) {
      const nextStatus = flow[currentIndex + 1];
      if ((nextStatus === 'assigned' || nextStatus === 'in_progress') && !hasMaster) {
        return null;
      }
      return nextStatus;
    }
    return null;
  };

  if (loading) return <div>加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">📋 工单管理</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + 新增工单
        </button>
      </div>

      <div className="card">
        <div className="flex flex-wrap gap-4 mb-4">
          <select
            className="input w-40"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">全部状态</option>
            {orderStatusList.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <select
            className="input w-40"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">全部类型</option>
            {orderTypeList.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <input
            type="text"
            className="input w-64"
            placeholder="搜索工单号、客户..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>工单号</th>
                <th>类型</th>
                <th>客户</th>
                <th>地址</th>
                <th>预约时间</th>
                <th>师傅</th>
                <th>金额</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="font-medium">{order.order_no}</td>
                  <td>
                    <span className={`type-badge ${orderTypeMap[order.type]?.class}`}>
                      {orderTypeMap[order.type]?.label || order.type}
                    </span>
                  </td>
                  <td>
                    <div>{order.customer_name}</div>
                    <div className="text-xs text-gray-500">{order.customer_phone}</div>
                  </td>
                  <td className="max-w-xs truncate">{order.service_address}</td>
                  <td>{formatDateTime(order.appointment_time)}</td>
                  <td>{order.master_name || (!order.master_id ? <span className="text-orange-500">未指派</span> : '-')}</td>
                  <td>{formatCurrency(order.total_fee)}</td>
                  <td>
                    <span className={`status-badge ${orderStatusMap[order.status]?.class}`}>
                      {orderStatusMap[order.status]?.label || order.status}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-sm btn-secondary mr-1" onClick={() => handleView(order)}>
                      详情
                    </button>
                    <button className="btn btn-sm btn-secondary mr-1" onClick={() => handleEdit(order)}>
                      编辑
                    </button>
                    {getNextStatus(order.status, !!order.master_id) && (
                      <button 
                        className="btn btn-sm btn-success mr-1" 
                        onClick={() => handleStatusChange(order.id, getNextStatus(order.status, !!order.master_id))}
                      >
                        {orderStatusMap[getNextStatus(order.status, !!order.master_id)]?.label}
                      </button>
                    )}
                    {!order.master_id && order.status === 'pending' && (
                      <span className="text-xs text-orange-500 mr-1">(请先指派师傅)</span>
                    )}
                    {order.status !== 'completed' && order.status !== 'cancelled' && (
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => handleStatusChange(order.id, 'cancelled')}
                      >
                        取消
                      </button>
                    )}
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
        title={editingItem ? '编辑工单' : '新增工单'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">工单类型 *</label>
              <select
                className="input"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                required
              >
                {orderTypeList.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">选择客户</label>
              <select
                className="input"
                value={formData.customer_id}
                onChange={(e) => handleCustomerChange(e.target.value)}
              >
                <option value="">-- 新客户 --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">客户姓名</label>
              <input
                type="text"
                className="input"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">客户电话</label>
              <input
                type="tel"
                className={`input ${phoneError ? 'border-red-500' : ''}`}
                value={formData.customer_phone}
                onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                placeholder="请输入11位手机号"
              />
              {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">服务地址 *</label>
              <input
                type="text"
                className="input"
                value={formData.service_address}
                onChange={(e) => setFormData({ ...formData, service_address: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">预约时间 *</label>
              <input
                type="datetime-local"
                className="input"
                value={formData.appointment_time}
                onChange={(e) => setFormData({ ...formData, appointment_time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">指派师傅</label>
              <select
                className={`input ${conflictError ? 'border-red-500' : ''}`}
                value={formData.master_id}
                onChange={(e) => setFormData({ ...formData, master_id: e.target.value })}
              >
                <option value="">-- 暂不指派 --</option>
                {masters.filter(m => m.status === 'active').map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">锁芯品牌</label>
              <select
                className="input"
                value={formData.lock_brand_id}
                onChange={(e) => setFormData({ ...formData, lock_brand_id: e.target.value })}
              >
                <option value="">-- 选择品牌 --</option>
                {lockBrands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">钥匙胚料</label>
            <select
              className="input"
              value={formData.key_blank_id}
              onChange={(e) => setFormData({ ...formData, key_blank_id: e.target.value })}
            >
              <option value="">-- 选择胚料 --</option>
              {keyBlanks.map(b => (
                <option key={b.id} value={b.id}>{b.model} - {b.name} ({formatCurrency(b.price)})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">用料说明</label>
            <textarea
              className="input"
              rows="2"
              value={formData.materials}
              onChange={(e) => setFormData({ ...formData, materials: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">人工费</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.labor_fee}
                onChange={(e) => setFormData({ ...formData, labor_fee: e.target.value })}
              />
            </div>
            <div>
              <label className="label">材料费</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.material_fee}
                onChange={(e) => setFormData({ ...formData, material_fee: e.target.value })}
              />
            </div>
            <div>
              <label className="label">总费用</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.total_fee}
                onChange={(e) => setFormData({ ...formData, total_fee: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">安全核验备注</label>
            <textarea
              className="input"
              rows="2"
              value={formData.security_notes}
              onChange={(e) => setFormData({ ...formData, security_notes: e.target.value })}
              placeholder="记录身份核验、房产证等安全信息..."
            />
          </div>

          <div>
            <label className="label">服务备注</label>
            <textarea
              className="input"
              rows="2"
              value={formData.service_notes}
              onChange={(e) => setFormData({ ...formData, service_notes: e.target.value })}
            />
          </div>

          {conflictError && (
            <div className="text-red-600 text-sm bg-red-50 p-3 rounded border border-red-200">
              ⚠️ {conflictError}
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={!!conflictError || !!phoneError}>
              保存
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        title="工单详情"
      >
        {viewingItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-500">工单号</div>
                <div className="font-medium">{viewingItem.order_no}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">类型</div>
                <div>
                  <span className={`type-badge ${orderTypeMap[viewingItem.type]?.class}`}>
                    {orderTypeMap[viewingItem.type]?.label}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">状态</div>
                <div>
                  <span className={`status-badge ${orderStatusMap[viewingItem.status]?.class}`}>
                    {orderStatusMap[viewingItem.status]?.label}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">预约时间</div>
                <div>{formatDateTime(viewingItem.appointment_time)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">客户</div>
                <div>{viewingItem.customer_name} ({viewingItem.customer_phone})</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">服务师傅</div>
                <div>{viewingItem.master_name || '-'}</div>
              </div>
            </div>
            
            <div>
              <div className="text-sm text-gray-500">服务地址</div>
              <div>{viewingItem.service_address}</div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-sm text-gray-500">人工费</div>
                <div>{formatCurrency(viewingItem.labor_fee)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">材料费</div>
                <div>{formatCurrency(viewingItem.material_fee)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">总费用</div>
                <div className="font-bold text-lg">{formatCurrency(viewingItem.total_fee)}</div>
              </div>
            </div>

            {viewingItem.materials && (
              <div>
                <div className="text-sm text-gray-500">用料说明</div>
                <div>{viewingItem.materials}</div>
              </div>
            )}

            {viewingItem.security_notes && (
              <div>
                <div className="text-sm text-gray-500">安全核验备注</div>
                <div className="bg-yellow-50 p-2 rounded">{viewingItem.security_notes}</div>
              </div>
            )}

            {viewingItem.service_notes && (
              <div>
                <div className="text-sm text-gray-500">服务备注</div>
                <div>{viewingItem.service_notes}</div>
              </div>
            )}

            <div className="flex justify-end">
              <button type="button" className="btn btn-secondary" onClick={() => setViewModalOpen(false)}>
                关闭
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmStatusChange}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText="确定"
        cancelText="取消"
        type="warning"
      />
    </div>
  );
}
