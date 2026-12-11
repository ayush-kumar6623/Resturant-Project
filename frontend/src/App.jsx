import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import GuestMenuPage from './pages/GuestMenuPage';
import KitchenDisplayPage from './pages/KitchenDisplayPage';
import WaiterScreenPage from './pages/WaiterScreenPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/menu/:tableNumber" element={<GuestMenuPage />} />
          <Route path="/kitchen" element={<KitchenDisplayPage />} />
          <Route path="/waiter" element={<WaiterScreenPage />} />
          <Route path="/owner" element={<OwnerDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
