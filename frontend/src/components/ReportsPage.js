import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const ReportsPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      const response = await axios.get(`${API}/bills`, {
        headers: getAuthHeaders(),
      });
      setBills(response.data);
    } catch (error) {
      toast.error('Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  const getTodayBills = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return bills.filter((bill) => new Date(bill.created_at) >= today);
  };

  const getWeekBills = () => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return bills.filter((bill) => new Date(bill.created_at) >= weekAgo);
  };

  const getMonthBills = () => {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    return bills.filter((bill) => new Date(bill.created_at) >= monthAgo);
  };

  const calculateTotal = (billsList) => {
    return billsList.reduce((sum, bill) => sum + bill.grand_total, 0);
  };

  const todayBills = getTodayBills();
  const weekBills = getWeekBills();
  const monthBills = getMonthBills();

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
        <h1 className="text-4xl font-heading font-bold uppercase tracking-tight" data-testid="reports-title">
          Reports
        </h1>
        <p className="text-muted-foreground mt-2">Sales and analytics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card data-testid="today-report-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="today-sales">
              ₹{calculateTotal(todayBills).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{todayBills.length} bills</p>
          </CardContent>
        </Card>

        <Card data-testid="week-report-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="week-sales">
              ₹{calculateTotal(weekBills).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{weekBills.length} bills</p>
          </CardContent>
        </Card>

        <Card data-testid="month-report-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold font-feature-settings-tnum" data-testid="month-sales">
              ₹{calculateTotal(monthBills).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{monthBills.length} bills</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading uppercase">Recent Bills</CardTitle>
        </CardHeader>
        <CardContent>
          {bills.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">No bills found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-heading uppercase">Bill No.</TableHead>
                  <TableHead className="font-heading uppercase">Date</TableHead>
                  <TableHead className="font-heading uppercase">Cashier</TableHead>
                  <TableHead className="font-heading uppercase">Customer</TableHead>
                  <TableHead className="font-heading uppercase">Payment</TableHead>
                  <TableHead className="font-heading uppercase text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bills.slice(0, 50).map((bill) => (
                  <TableRow key={bill.id} data-testid={`bill-row-${bill.id}`}>
                    <TableCell className="font-mono font-semibold">{bill.bill_number}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(bill.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>{bill.cashier_name}</TableCell>
                    <TableCell>{bill.customer_name || '-'}</TableCell>
                    <TableCell>
                      <span className="text-xs font-semibold uppercase px-2 py-1 rounded bg-muted">
                        {bill.payment_mode}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold font-feature-settings-tnum">
                      ₹{bill.grand_total.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};