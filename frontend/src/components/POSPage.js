import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Plus, Minus, Search, Receipt, X } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const POSPage = () => {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [showReceipt, setShowReceipt] = useState(false);
  const [currentBill, setCurrentBill] = useState(null);
  const [shopSettings, setShopSettings] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query) {
      const queryLower = query.toLowerCase();
      const filtered = products.filter((p) => {
        const nameMatch = p.name && p.name.toLowerCase().includes(queryLower);
        const barcodeMatch = p.barcode && p.barcode === query;
        const skuMatch = p.sku && p.sku === query;
        return nameMatch || barcodeMatch || skuMatch;
      });
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [searchQuery, products]);

  const fetchData = async () => {
    try {
      const [productsRes, customersRes, settingsRes] = await Promise.all([
        axios.get(`${API}/products`, { headers: getAuthHeaders() }),
        axios.get(`${API}/customers`, { headers: getAuthHeaders() }),
        axios.get(`${API}/settings/shop`, { headers: getAuthHeaders() }),
      ]);
      setProducts(productsRes.data);
      setCustomers(customersRes.data);
      setShopSettings(settingsRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    const existing = cart.find((item) => item.product_id === product.id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          product_id: product.id,
          product_name: product.name,
          quantity: 1,
          price: product.price,
          total: product.price,
        },
      ]);
    }
  };

  const updateQuantity = (productId, delta) => {
    setCart(
      cart
        .map((item) => {
          if (item.product_id === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            return { ...item, quantity: newQty, total: newQty * item.price };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.product_id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const tax = subtotal * 0.18;
  const grandTotal = subtotal + tax - discount;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (paymentMode === 'khata' && !selectedCustomer) {
      toast.error('Please select a customer for khata payment');
      return;
    }

    try {
      const billData = {
        items: cart,
        subtotal,
        tax,
        discount,
        grand_total: grandTotal,
        payment_mode: paymentMode,
        customer_id: selectedCustomer,
      };

      const response = await axios.post(`${API}/bills`, billData, {
        headers: getAuthHeaders(),
      });

      setCurrentBill(response.data);
      setShowReceipt(true);
      
      setCart([]);
      setDiscount(0);
      setPaymentMode('cash');
      setSelectedCustomer(null);
      
      toast.success('Bill created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create bill');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
        {/* Products Panel */}
        <div className="col-span-12 lg:col-span-7 overflow-y-auto">
          <div className="mb-4">
            <h1 className="text-3xl font-heading font-bold uppercase tracking-tight mb-4" data-testid="pos-title">
              Point of Sale
            </h1>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search products by name, barcode or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12"
                data-testid="product-search-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredProducts.map((product) => (
              <Card
                key={product.id}
                className="hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => addToCart(product)}
                data-testid={`product-card-${product.id}`}
              >
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg mb-1">{product.name}</h3>
                  <p className="text-xs text-muted-foreground mb-2">
                    {product.barcode && `Barcode: ${product.barcode}`}
                    {product.sku && ` | SKU: ${product.sku}`}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-heading font-bold font-feature-settings-tnum text-primary">
                      ₹{product.price.toFixed(2)}
                    </span>
                    <span className="text-sm text-muted-foreground">Stock: {product.stock}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Cart Panel */}
        <div className="col-span-12 lg:col-span-5 border-l bg-card/50 p-4 flex flex-col">
          <h2 className="text-2xl font-heading font-bold uppercase tracking-tight mb-4" data-testid="cart-title">
            Current Bill
          </h2>

          <div className="flex-1 overflow-y-auto space-y-2 mb-4">
            {cart.length === 0 ? (
              <div className="text-center text-muted-foreground py-20">
                <Receipt className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Cart is empty</p>
              </div>
            ) : (
              cart.map((item) => (
                <Card key={item.product_id} data-testid={`cart-item-${item.product_id}`}>
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold">{item.product_name}</h4>
                        <p className="text-sm text-muted-foreground font-mono font-feature-settings-tnum">
                          ₹{item.price.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeFromCart(item.product_id)}
                        data-testid={`remove-item-${item.product_id}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.product_id, -1)}
                          data-testid={`decrease-qty-${item.product_id}`}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="font-mono font-semibold w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.product_id, 1)}
                          data-testid={`increase-qty-${item.product_id}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <span className="text-lg font-heading font-bold font-feature-settings-tnum">
                        ₹{item.total.toFixed(2)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="space-y-4 border-t pt-4">
            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger className="h-12" data-testid="payment-mode-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="khata">Khata (Credit)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentMode === 'khata' && (
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={selectedCustomer || ''} onValueChange={setSelectedCustomer}>
                  <SelectTrigger className="h-12" data-testid="customer-select">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name} ({customer.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Discount (₹)</Label>
              <Input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                className="h-12"
                data-testid="discount-input"
              />
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono font-feature-settings-tnum" data-testid="subtotal-value">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax (18%)</span>
                <span className="font-mono font-feature-settings-tnum" data-testid="tax-value">₹{tax.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-destructive">
                  <span>Discount</span>
                  <span className="font-mono font-feature-settings-tnum">-₹{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-heading font-bold border-t pt-2">
                <span className="uppercase">Grand Total</span>
                <span className="font-feature-settings-tnum" data-testid="grand-total-value">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <Button
              className="w-full h-14 text-lg font-semibold uppercase tracking-wide"
              onClick={handleCheckout}
              disabled={cart.length === 0}
              data-testid="checkout-button"
            >
              Complete Payment
            </Button>
          </div>
        </div>
      </div>

      {/* Receipt Dialog */}
      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase">Bill Generated</DialogTitle>
          </DialogHeader>
          
          {currentBill && (
            <div id="receipt" className="space-y-4">
              <div className="text-center border-b pb-4">
                <h2 className="text-2xl font-heading font-bold uppercase">{shopSettings?.shop_name}</h2>
                <p className="text-sm text-muted-foreground">{shopSettings?.address}</p>
                <p className="text-sm text-muted-foreground">{shopSettings?.phone}</p>
                {shopSettings?.gst_number && (
                  <p className="text-xs text-muted-foreground">GST: {shopSettings.gst_number}</p>
                )}
              </div>

              <div className="space-y-1 text-sm border-b pb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bill No:</span>
                  <span className="font-mono font-semibold" data-testid="receipt-bill-number">{currentBill.bill_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-mono">{new Date(currentBill.created_at).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cashier:</span>
                  <span>{currentBill.cashier_name}</span>
                </div>
                {currentBill.customer_name && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Customer:</span>
                    <span>{currentBill.customer_name}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {currentBill.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <div className="flex-1">
                      <div className="font-semibold">{item.product_name}</div>
                      <div className="text-muted-foreground font-mono">
                        ₹{item.price.toFixed(2)} × {item.quantity}
                      </div>
                    </div>
                    <div className="font-mono font-semibold">₹{item.total.toFixed(2)}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-sm border-t pt-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono">₹{currentBill.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span className="font-mono">₹{currentBill.tax.toFixed(2)}</span>
                </div>
                {currentBill.discount > 0 && (
                  <div className="flex justify-between text-destructive">
                    <span>Discount</span>
                    <span className="font-mono">-₹{currentBill.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-heading font-bold border-t pt-2">
                  <span className="uppercase">Total</span>
                  <span className="font-mono">₹{currentBill.grand_total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="uppercase">Payment Mode</span>
                  <span className="font-semibold uppercase">{currentBill.payment_mode}</span>
                </div>
              </div>

              <div className="text-center text-xs text-muted-foreground border-t pt-4">
                <p>{shopSettings?.footer_message}</p>
              </div>
            </div>
          )}

          <div className="flex gap-2 no-print">
            <Button variant="outline" className="flex-1 h-12 font-semibold uppercase" onClick={() => setShowReceipt(false)} data-testid="close-receipt-button">
              Close
            </Button>
            <Button className="flex-1 h-12 font-semibold uppercase" onClick={handlePrint} data-testid="print-receipt-button">
              Print Receipt
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};