import '@/index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './components/LoginPage';
import { MainLayout } from './components/MainLayout';
import { DashboardPage } from './components/DashboardPage';
import { POSPage } from './components/POSPage';
import { ProductsPage } from './components/ProductsPage';
import { CustomersPage } from './components/CustomersPage';
import { ReportsPage } from './components/ReportsPage';
import { SettingsPage } from './components/SettingsPage';
import { Toaster } from './components/ui/sonner';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Routes>
                      <Route path="/" element={<DashboardPage />} />
                      <Route path="/pos" element={<POSPage />} />
                      <Route path="/products" element={
                        <ProtectedRoute requiredRole="owner">
                          <ProductsPage />
                        </ProtectedRoute>
                      } />
                      <Route path="/customers" element={<CustomersPage />} />
                      <Route path="/reports" element={
                        <ProtectedRoute requiredRole="owner">
                          <ReportsPage />
                        </ProtectedRoute>
                      } />
                      <Route path="/settings" element={
                        <ProtectedRoute requiredRole="owner">
                          <SettingsPage />
                        </ProtectedRoute>
                      } />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </MainLayout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;