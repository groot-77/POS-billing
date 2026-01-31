import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Plus, IndianRupee, Users } from 'lucide-react';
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

export const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showTransactionsDialog, setShowTransactionsDialog] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  });
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(`${API}/customers`, {
        headers: getAuthHeaders(),
      });
      setCustomers(response.data);
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API}/customers`, formData, {
        headers: getAuthHeaders(),
      });
      toast.success('Customer added successfully');
      setShowAddDialog(false);
      setFormData({ name: '', phone: '' });
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add customer');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    try {
      await axios.post(
        `${API}/khata/payment`,
        {
          customer_id: selectedCustomer.id,
          amount: parseFloat(paymentAmount),
        },
        { headers: getAuthHeaders() }
      );
      toast.success('Payment recorded successfully');
      setShowPaymentDialog(false);
      setPaymentAmount('');
      setSelectedCustomer(null);
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to record payment');
    }
  };

  const viewTransactions = async (customer) => {
    try {
      const response = await axios.get(`${API}/khata/transactions/${customer.id}`, {
        headers: getAuthHeaders(),
      });
      setTransactions(response.data);
      setSelectedCustomer(customer);
      setShowTransactionsDialog(true);
    } catch (error) {
      toast.error('Failed to load transactions');
    }
  };

  const openPaymentDialog = (customer) => {
    setSelectedCustomer(customer);
    setShowPaymentDialog(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-4xl font-heading font-bold uppercase tracking-tight" data-testid="customers-title">
            Customers
          </h1>
          <p className="text-muted-foreground mt-2">Manage customer accounts and khata</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="h-12 font-semibold uppercase" data-testid="add-customer-button">
              <Plus className="mr-2 h-5 w-5" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-heading uppercase">Add New Customer</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Customer Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="customer-name-input"
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  data-testid="customer-phone-input"
                  className="h-12"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-12 font-semibold uppercase"
                  onClick={() => setShowAddDialog(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 h-12 font-semibold uppercase" data-testid="save-customer-button">
                  Add Customer
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading uppercase">Customer List</CardTitle>
        </CardHeader>
        <CardContent>
          {customers.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No customers found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-heading uppercase">Name</TableHead>
                  <TableHead className="font-heading uppercase">Phone</TableHead>
                  <TableHead className="font-heading uppercase">Outstanding Balance</TableHead>
                  <TableHead className="font-heading uppercase text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id} data-testid={`customer-row-${customer.id}`}>
                    <TableCell className="font-semibold">{customer.name}</TableCell>
                    <TableCell className="text-muted-foreground">{customer.phone}</TableCell>
                    <TableCell>
                      <span
                        className={`font-mono font-semibold font-feature-settings-tnum ${
                          customer.outstanding_balance > 0 ? 'text-destructive' : 'text-muted-foreground'
                        }`}
                      >
                        ₹{customer.outstanding_balance.toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => viewTransactions(customer)}
                          data-testid={`view-transactions-${customer.id}`}
                          className="h-10 font-semibold uppercase text-xs"
                        >
                          View Ledger
                        </Button>
                        {customer.outstanding_balance > 0 && (
                          <Button
                            size="sm"
                            onClick={() => openPaymentDialog(customer)}
                            data-testid={`record-payment-${customer.id}`}
                            className="h-10 font-semibold uppercase text-xs"
                          >
                            Record Payment
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading uppercase">Record Payment</DialogTitle>
          </DialogHeader>
          {selectedCustomer && (
            <form onSubmit={handlePayment} className="space-y-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <div className="p-3 bg-muted rounded-md">
                  <p className="font-semibold">{selectedCustomer.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                  <p className="text-sm font-mono font-semibold text-destructive mt-1">
                    Outstanding: ₹{selectedCustomer.outstanding_balance.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Payment Amount (₹) *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  max={selectedCustomer.outstanding_balance}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  required
                  data-testid="payment-amount-input"
                  className="h-12"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-12 font-semibold uppercase"
                  onClick={() => {
                    setShowPaymentDialog(false);
                    setPaymentAmount('');
                    setSelectedCustomer(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 h-12 font-semibold uppercase" data-testid="submit-payment-button">
                  Record Payment
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Transactions Dialog */}
      <Dialog open={showTransactionsDialog} onOpenChange={setShowTransactionsDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase">Khata Ledger</DialogTitle>
          </DialogHeader>
          {selectedCustomer && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-lg">{selectedCustomer.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase text-muted-foreground">Outstanding Balance</p>
                    <p className="text-2xl font-heading font-bold text-destructive font-feature-settings-tnum">
                      ₹{selectedCustomer.outstanding_balance.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No transactions found</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-heading uppercase">Date</TableHead>
                      <TableHead className="font-heading uppercase">Type</TableHead>
                      <TableHead className="font-heading uppercase text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((txn) => (
                      <TableRow key={txn.id}>
                        <TableCell className="text-sm">
                          {new Date(txn.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`text-xs font-semibold uppercase px-2 py-1 rounded ${
                              txn.type === 'credit'
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-primary/10 text-primary'
                            }`}
                          >
                            {txn.type}
                          </span>
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono font-semibold font-feature-settings-tnum ${
                            txn.type === 'credit' ? 'text-destructive' : 'text-primary'
                          }`}
                        >
                          {txn.type === 'credit' ? '+' : '-'}₹{txn.amount.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};