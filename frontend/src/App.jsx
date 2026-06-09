import { Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WorkOrders from './pages/WorkOrders';
import KeyBlanks from './pages/KeyBlanks';
import LockBrands from './pages/LockBrands';
import Supplies from './pages/Supplies';
import Customers from './pages/Customers';
import Masters from './pages/Masters';

export default function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">加载中...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/work-orders"
        element={
          <ProtectedRoute>
            <Layout>
              <WorkOrders />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/key-blanks"
        element={
          <ProtectedRoute>
            <Layout>
              <KeyBlanks />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/lock-brands"
        element={
          <ProtectedRoute>
            <Layout>
              <LockBrands />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/supplies"
        element={
          <ProtectedRoute>
            <Layout>
              <Supplies />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/customers"
        element={
          <ProtectedRoute>
            <Layout>
              <Customers />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/masters"
        element={
          <ProtectedRoute>
            <Layout>
              <Masters />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
