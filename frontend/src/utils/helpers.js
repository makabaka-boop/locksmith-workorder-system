export const orderStatusMap = {
  pending: { label: '待确认', class: 'status-pending' },
  assigned: { label: '已派单', class: 'status-assigned' },
  in_progress: { label: '服务中', class: 'status-in_progress' },
  pending_payment: { label: '待收款', class: 'status-pending_payment' },
  completed: { label: '已完成', class: 'status-completed' },
  cancelled: { label: '已取消', class: 'status-cancelled' },
};

export const orderTypeMap = {
  key_copy: { label: '配钥匙', class: 'type-key_copy' },
  lock_change: { label: '换锁芯', class: 'type-lock_change' },
  door_unlock: { label: '上门开锁', class: 'type-door_unlock' },
  card_registration: { label: '门禁卡登记', class: 'type-card_registration' },
};

export const orderTypeList = [
  { value: 'key_copy', label: '配钥匙' },
  { value: 'lock_change', label: '换锁芯' },
  { value: 'door_unlock', label: '上门开锁' },
  { value: 'card_registration', label: '门禁卡登记' },
];

export const orderStatusList = [
  { value: 'pending', label: '待确认' },
  { value: 'assigned', label: '已派单' },
  { value: 'in_progress', label: '服务中' },
  { value: 'pending_payment', label: '待收款' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
];

export function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatCurrency(amount) {
  return `¥${Number(amount || 0).toFixed(2)}`;
}
