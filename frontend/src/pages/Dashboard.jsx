import { useState, useEffect } from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { dashboardAPI } from '../utils/api';
import { orderTypeMap, formatCurrency, formatDateTime } from '../utils/helpers';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-10">加载中...</div>;
  }

  const typeChartData = {
    labels: stats.orderTypeStats.map(t => orderTypeMap[t.type]?.label || t.type),
    datasets: [
      {
        data: stats.orderTypeStats.map(t => t.count),
        backgroundColor: [
          '#14B8A6',
          '#6366F1',
          '#F43F5E',
          '#F59E0B',
        ],
      },
    ],
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">📊 仪表盘</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-blue-50">
          <div className="text-sm text-blue-600">今日工单</div>
          <div className="text-3xl font-bold text-blue-800">{stats.todayStats.total_today || 0}</div>
        </div>
        <div className="card bg-green-50">
          <div className="text-sm text-green-600">今日完成</div>
          <div className="text-3xl font-bold text-green-800">{stats.todayStats.completed_today || 0}</div>
        </div>
        <div className="card bg-purple-50">
          <div className="text-sm text-purple-600">今日营收</div>
          <div className="text-3xl font-bold text-purple-800">{formatCurrency(stats.todayStats.revenue_today)}</div>
        </div>
        <div className="card bg-orange-50">
          <div className="text-sm text-orange-600">库存告警</div>
          <div className="text-3xl font-bold text-orange-800">{stats.lowStockBlanks.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">📦 库存预警（钥匙胚料）</h3>
          {stats.lowStockBlanks.length === 0 ? (
            <p className="text-gray-500">暂无库存预警</p>
          ) : (
            <div className="space-y-2">
              {stats.lowStockBlanks.map(item => (
                <div key={item.id} className="flex justify-between items-center p-2 bg-orange-50 rounded">
                  <span className="font-medium">{item.model} - {item.name}</span>
                  <span className="text-orange-600 font-bold">
                    库存: {item.stock} / 最低: {item.min_stock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4">📈 工单类型占比</h3>
          {stats.orderTypeStats.length === 0 ? (
            <p className="text-gray-500">暂无工单数据</p>
          ) : (
            <div className="h-64">
              <Pie data={typeChartData} />
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">👷 师傅负载情况</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats.masterLoad.map(master => (
            <div key={master.id} className="p-4 bg-gray-50 rounded-lg">
              <div className="font-semibold text-lg">{master.name}</div>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">待处理工单:</span>
                  <span className="font-medium">{master.pending_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">今日工单:</span>
                  <span className="font-medium">{master.today_count}</span>
                </div>
              </div>
              <div className="mt-3">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${Math.min(master.pending_count * 20, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">⚠️ 超时服务列表</h3>
        {stats.timeoutOrders.length === 0 ? (
          <p className="text-gray-500">暂无超时工单</p>
        ) : (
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
                  <th>超时</th>
                </tr>
              </thead>
              <tbody>
                {stats.timeoutOrders.map(order => (
                  <tr key={order.id}>
                    <td className="font-medium">{order.order_no}</td>
                    <td>
                      <span className={`type-badge ${orderTypeMap[order.type]?.class}`}>
                        {orderTypeMap[order.type]?.label || order.type}
                      </span>
                    </td>
                    <td>{order.customer_name}</td>
                    <td className="max-w-xs truncate">{order.service_address}</td>
                    <td>{formatDateTime(order.appointment_time)}</td>
                    <td>{order.master_name || '-'}</td>
                    <td className="text-red-600 font-medium">
                      {Math.round(order.hours_overdue * 24)}小时
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
