import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { IndianRupee, Receipt, Users, Package, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'owner') {
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`, {
        headers: getAuthHeaders(),
      });
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role === 'cashier') {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-4xl font-heading font-bold uppercase tracking-tight" data-testid="dashboard-title">
            Welcome, {user.name}!
          </h1>
          <p className="text-muted-foreground mt-2">Ready to start billing?</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-2 hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate('/pos')}>
            <CardHeader>
              <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                <Receipt className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-2xl font-heading uppercase">Create Bill</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Start a new billing session</p>
              <Button className="mt-4 w-full h-12 font-semibold uppercase" data-testid="go-to-pos-button">
                Go to POS
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate('/customers')}>
            <CardHeader>
              <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-2xl font-heading uppercase">Customers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Manage customer accounts & khata</p>
              <Button variant="secondary" className="mt-4 w-full h-12 font-semibold uppercase" data-testid="go-to-customers-button">
                View Customers
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-4xl font-heading font-bold uppercase tracking-tight" data-testid="dashboard-title">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">Overview of your business</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card data-testid="stat-card-today-sales">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Today's Sales
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="today-sales-value">
              ₹{stats?.today_sales?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.today_bills || 0} bills
            </p>
          </CardContent>
        </Card>

        <Card data-testid="stat-card-customers">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Total Customers
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="total-customers-value">
              {stats?.total_customers || 0}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-card-low-stock">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Low Stock Items
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="low-stock-value">
              {stats?.low_stock_items || 0}
            </div>
            {stats?.low_stock_items > 0 && (
              <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                <AlertCircle className="h-3 w-3" />
                Needs attention
              </p>
            )}
          </CardContent>
        </Card>

        <Card data-testid="stat-card-outstanding-khata">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Outstanding Khata
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="outstanding-khata-value">
              ₹{stats?.outstanding_khata?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading uppercase">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full h-12 font-semibold uppercase" onClick={() => navigate('/pos')} data-testid="dashboard-create-bill-button">
              <Receipt className="mr-2 h-5 w-5" />
              Create New Bill
            </Button>
            <Button variant="secondary" className="w-full h-12 font-semibold uppercase" onClick={() => navigate('/products')} data-testid="dashboard-manage-products-button">
              <Package className="mr-2 h-5 w-5" />
              Manage Products
            </Button>
            <Button variant="secondary" className="w-full h-12 font-semibold uppercase" onClick={() => navigate('/customers')} data-testid="dashboard-view-customers-button">
              <Users className="mr-2 h-5 w-5" />
              View Customers
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading uppercase">System Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Products</span>
              <span className="font-mono text-sm font-semibold">Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Inventory</span>
              <span className="font-mono text-sm font-semibold">Synced</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Billing</span>
              <span className="font-mono text-sm font-semibold">Online</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};