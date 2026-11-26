import React, { useState, useEffect } from 'react';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

const EMPTY_PAYMENT = {
  customerName: '',
  address: '',
  method: 'UPI',
  upiId: '',
  cardNumber: '',
  cardName: '',
  cardExpiry: '',
  cardCvv: ''
};

const EMPTY_SELLER_FORM = {
  name: '',
  category: '',
  price: '',
  stock: '',
  image: '',
  description: ''
};

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600';

function App() {
  const [isSellerPortal, setIsSellerPortal] = useState(
    () => window.location.pathname.toLowerCase() === '/seller'
  );
  const [isSellerAuthenticated, setIsSellerAuthenticated] = useState(
    () => sessionStorage.getItem('greencart_seller_auth') === 'true'
  );
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });

  const [activeTab, setActiveTab] = useState('shop');

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(true);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('greencart_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [showPayment, setShowPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState('details');
  const [gatewayPinOrOtp, setGatewayPinOrOtp] = useState('');
  const [paymentInfo, setPaymentInfo] = useState(EMPTY_PAYMENT);

  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');

  const [editingId, setEditingId] = useState(null);
  const [sellerForm, setSellerForm] = useState(EMPTY_SELLER_FORM);

  const [toast, setToast] = useState('');
  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchStoreData = async () => {
    try {
      const [prodRes, ordRes] = await Promise.all([
        fetch(`${API_BASE}/products`),
        fetch(`${API_BASE}/orders`)
      ]);
      if (!prodRes.ok || !ordRes.ok) throw new Error('API error');
      const prodData = await prodRes.json();
      const ordData = await ordRes.json();
      setProducts(prodData);
      setOrders(ordData);
      setDbConnected(true);
    } catch (err) {
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStoreData();
  }, []);

  useEffect(() => {
    localStorage.setItem('greencart_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const handlePopState = () => {
      setIsSellerPortal(window.location.pathname.toLowerCase() === '/seller');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const switchPortal = (toSeller) => {
    const targetPath = toSeller ? '/seller' : '/';
    window.history.pushState({}, '', targetPath);
    setIsSellerPortal(toSeller);
    fetchStoreData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- SELLER AUTH ---
  const handleSellerLogin = (e) => {
    e.preventDefault();
    if (loginForm.username === 'admin' && loginForm.password === 'seller123') {
      setIsSellerAuthenticated(true);
      sessionStorage.setItem('greencart_seller_auth', 'true');
      setLoginForm({ username: '', password: '' });
      triggerToast('Welcome to Seller Central!');
    } else {
      triggerToast('Invalid Seller ID or Password!');
    }
  };

  const handleSellerLogout = () => {
    setIsSellerAuthenticated(false);
    sessionStorage.removeItem('greencart_seller_auth');
    triggerToast('Logged out of Seller Portal.');
  };

  // --- CART ---
  const addToCart = (product) => {
    const prodId = product._id;
    const existing = cart.find((item) => item._id === prodId);
    if (existing) {
      if (existing.qty >= product.stock) {
        triggerToast('Maximum stock limit reached!');
        return;
      }
      setCart(
        cart.map((item) =>
          item._id === prodId ? { ...item, qty: item.qty + 1 } : item
        )
      );
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
    triggerToast(`Added "${product.name}" to cart!`);
  };

  const updateQty = (id, delta) => {
    setCart(
      cart
        .map((item) => {
          if (item._id === id) {
            const newQty = item.qty + delta;
            if (newQty > item.stock) {
              triggerToast('Cannot exceed available stock!');
              return item;
            }
            return { ...item, qty: newQty };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item._id !== id));
    triggerToast('Item removed from cart.');
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // --- PAYMENT & ORDER PLACEMENT ---
  const openCheckoutModal = () => {
    setPaymentStep('details');
    setGatewayPinOrOtp('');
    setShowPayment(true);
  };

  const closeCheckoutModal = () => {
    setShowPayment(false);
    setPaymentStep('details');
    setGatewayPinOrOtp('');
  };

  const finalizeOrder = async () => {
    const transactionId =
      paymentInfo.method === 'COD'
        ? 'COD-' + Math.floor(100000 + Math.random() * 900000)
        : 'TXN' + Date.now().toString().slice(-8);

    const newOrderPayload = {
      orderId: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      transactionId,
      date: new Date().toLocaleString(),
      customerName: paymentInfo.customerName,
      address: paymentInfo.address,
      rawMethod: paymentInfo.method,
      paymentMethod:
        paymentInfo.method === 'UPI'
          ? `UPI (${paymentInfo.upiId})`
          : paymentInfo.method === 'Card'
          ? `Card (•••• ${paymentInfo.cardNumber.slice(-4)})`
          : 'Cash on Delivery',
      items: cart.map((c) => ({
        productId: c._id,
        name: c.name,
        price: c.price,
        qty: c.qty,
        image: c.image
      })),
      totalAmount: cartTotal,
      status: paymentInfo.method === 'COD' ? 'Confirmed (COD)' : 'Paid & Confirmed',
      isCancelled: false
    };

    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrderPayload)
      });
      if (!res.ok) throw new Error('Failed to save order in MongoDB');

      await fetchStoreData();
      setCart([]);
      closeCheckoutModal();
      setPaymentInfo(EMPTY_PAYMENT);
      setActiveTab('orders');
      triggerToast('Order saved to MongoDB Atlas!');
    } catch (err) {
      triggerToast('Error saving order: Make sure node server.js is running!');
      setPaymentStep('details');
    }
  };

  const handleCheckoutStepOne = (e) => {
    e.preventDefault();
    if (!paymentInfo.customerName || !paymentInfo.address) {
      triggerToast('Please fill in your name and delivery address.');
      return;
    }

    if (paymentInfo.method === 'COD') {
      finalizeOrder();
      return;
    }

    if (paymentInfo.method === 'UPI') {
      if (!paymentInfo.upiId.includes('@')) {
        triggerToast('Please enter a valid UPI ID (e.g., name@upi).');
        return;
      }
      setGatewayPinOrOtp('');
      setPaymentStep('gateway');
      return;
    }

    if (paymentInfo.method === 'Card') {
      const cleanCard = paymentInfo.cardNumber.replace(/\s+/g, '');
      if (cleanCard.length < 16 || !paymentInfo.cardExpiry || paymentInfo.cardCvv.length < 3) {
        triggerToast('Please enter complete 16-digit card number, expiry, and CVV.');
        return;
      }
      setGatewayPinOrOtp('');
      setPaymentStep('gateway');
    }
  };

  const handleGatewayVerify = (e) => {
    e.preventDefault();
    if (paymentInfo.method === 'UPI' && gatewayPinOrOtp.length < 4) {
      triggerToast('Enter your 4 or 6-digit UPI PIN.');
      return;
    }
    if (paymentInfo.method === 'Card' && gatewayPinOrOtp.length < 6) {
      triggerToast('Enter the 6-digit Bank OTP (e.g., 123456).');
      return;
    }

    setPaymentStep('processing');
    setTimeout(() => {
      finalizeOrder();
    }, 1200);
  };

  // --- CANCEL ORDER ---
  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancellingOrder) return;

    try {
      const res = await fetch(`${API_BASE}/orders/${cancellingOrder.orderId}/cancel`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cancelReason })
      });
      if (!res.ok) throw new Error('Failed to cancel order');

      await fetchStoreData();
      triggerToast(`Order ${cancellingOrder.orderId} cancelled & stock restored in MongoDB.`);
      setCancellingOrder(null);
      setCancelReason('Ordered by mistake');
    } catch (err) {
      triggerToast('Error cancelling order on server.');
    }
  };

  // --- SELLER CRUD ---
  const handleSellerSubmit = async (e) => {
    e.preventDefault();
    if (!sellerForm.name || !sellerForm.price || !sellerForm.category) {
      triggerToast('Name, Category, and Price are required!');
      return;
    }

    const formattedProduct = {
      name: sellerForm.name,
      category: sellerForm.category,
      price: Number(sellerForm.price),
      stock: Number(sellerForm.stock) || 10,
      image: sellerForm.image || DEFAULT_IMAGE,
      description: sellerForm.description || 'High quality product.'
    };

    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/products/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formattedProduct)
        });
        if (!res.ok) throw new Error('Update failed');
        setEditingId(null);
        triggerToast('Product updated in MongoDB Atlas!');
      } else {
        const res = await fetch(`${API_BASE}/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formattedProduct)
        });
        if (!res.ok) throw new Error('Create failed');
        triggerToast('New product saved to MongoDB Atlas!');
      }
      await fetchStoreData();
      setSellerForm(EMPTY_SELLER_FORM);
    } catch (err) {
      triggerToast('Server error: Check if backend is running on port 5000.');
    }
  };

  const startEditProduct = (product) => {
    setEditingId(product._id);
    setSellerForm({
      name: product.name,
      category: product.category,
      price: product.price,
      stock: product.stock,
      image: product.image,
      description: product.description
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/products/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Delete failed');
      await fetchStoreData();
      triggerToast('Product deleted from MongoDB Atlas.');
    } catch (err) {
      triggerToast('Error deleting product.');
    }
  };

  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) => {
    const matchesCat =
      selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const dbWarning = (
    <div
      className="db-warning"
      style={{
        background: '#7f1d1d',
        padding: '12px',
        borderRadius: '8px',
        marginBottom: '16px',
        color: '#fecaca'
      }}
    >
      ⚠️ Backend server not detected on port 5000. Run <code>node server.js</code> in
      your backend folder to connect to MongoDB Atlas.
    </div>
  );

  // =========================================================================
  // VIEW A: DEDICATED SELLER PORTAL (/seller)
  // =========================================================================
  if (isSellerPortal) {
    return (
      <div className="app">
        {toast && <div className="toast">{toast}</div>}

        <header className="navbar seller-navbar">
          <div className="brand" onClick={() => switchPortal(true)}>
            Green<span>Cart</span> <span className="seller-badge">Seller Central</span>
          </div>
          <div className="nav-tabs">
            <button onClick={() => switchPortal(false)}>
              ← View Customer Storefront
            </button>
            {isSellerAuthenticated && (
              <button className="btn-danger" onClick={handleSellerLogout}>
                Logout
              </button>
            )}
          </div>
        </header>

        <main className="container">
          {!dbConnected && dbWarning}

          {!isSellerAuthenticated ? (
            <div className="login-wrapper">
              <div className="login-card">
                <h2>Seller Partner Login</h2>
                <p className="subtitle">
                  Authorized sellers only. Sign in to manage store catalog &amp; inventory.
                </p>
                <div className="demo-credentials">
                  <strong>Demo Seller Credentials:</strong>
                  <div>
                    Seller ID: <code>admin</code>
                  </div>
                  <div>
                    Password: <code>seller123</code>
                  </div>
                </div>
                <form onSubmit={handleSellerLogin} className="login-form">
                  <label>Seller ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter Seller ID"
                    value={loginForm.username}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, username: e.target.value })
                    }
                  />
                  <label>Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter Password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                  />
                  <button type="submit" className="btn-primary full-width">
                    Access Seller Master Panel →
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="seller-panel">
              <div className="seller-header-row">
                <div>
                  <h2>Seller Master Panel (MongoDB Atlas Synced)</h2>
                  <p className="subtitle">
                    Add new products or edit existing store inventory directly in MongoDB
                  </p>
                </div>
                <div className="seller-stats">
                  <div className="stat-box">
                    <span>Total Products</span>
                    <strong>{products.length}</strong>
                  </div>
                  <div className="stat-box">
                    <span>Active Orders</span>
                    <strong>{orders.filter((o) => !o.isCancelled).length}</strong>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSellerSubmit} className="seller-form">
                <h3>{editingId ? '✏️ Edit Product Details' : '➕ Add New Product'}</h3>
                <div className="form-grid">
                  <input
                    type="text"
                    placeholder="Product Name *"
                    required
                    value={sellerForm.name}
                    onChange={(e) => setSellerForm({ ...sellerForm, name: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Category (e.g., Electronics) *"
                    required
                    value={sellerForm.category}
                    onChange={(e) =>
                      setSellerForm({ ...sellerForm, category: e.target.value })
                    }
                  />
                  <input
                    type="number"
                    placeholder="Price in ₹ *"
                    required
                    value={sellerForm.price}
                    onChange={(e) => setSellerForm({ ...sellerForm, price: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder="Available Stock"
                    value={sellerForm.stock}
                    onChange={(e) => setSellerForm({ ...sellerForm, stock: e.target.value })}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Image URL (optional - uses default image if left blank)"
                  value={sellerForm.image}
                  onChange={(e) => setSellerForm({ ...sellerForm, image: e.target.value })}
                />
                <textarea
                  placeholder="Product Description"
                  rows="3"
                  value={sellerForm.description}
                  onChange={(e) =>
                    setSellerForm({ ...sellerForm, description: e.target.value })
                  }
                />
                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    {editingId ? 'Save Product Changes' : 'Publish Product to MongoDB'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setEditingId(null);
                        setSellerForm(EMPTY_SELLER_FORM);
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <div className="table-wrapper">
                <table className="seller-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((prod) => (
                      <tr key={prod._id}>
                        <td>{prod.name}</td>
                        <td>{prod.category}</td>
                        <td>₹{prod.price.toLocaleString()}</td>
                        <td>{prod.stock}</td>
                        <td>
                          <div className="action-btns">
                            <button
                              className="btn-edit"
                              onClick={() => startEditProduct(prod)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn-danger"
                              onClick={() => deleteProduct(prod._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>

        <footer className="store-footer">
          © {new Date().getFullYear()} GreenCart Storefront • Connected to MongoDB Atlas
        </footer>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: PUBLIC CUSTOMER STOREFRONT (/)
  // =========================================================================
  return (
    <div className="app">
      {toast && <div className="toast">{toast}</div>}

      <header className="navbar">
        <div className="brand" onClick={() => setActiveTab('shop')}>
          Green<span>Cart</span>
        </div>
        <nav className="nav-tabs">
          <button
            className={activeTab === 'shop' ? 'active' : ''}
            onClick={() => setActiveTab('shop')}
          >
            🛍️ Storefront
          </button>
          <button
            className={activeTab === 'cart' ? 'active' : ''}
            onClick={() => setActiveTab('cart')}
          >
            🛒 Cart ({cartCount})
          </button>
          <button
            className={activeTab === 'orders' ? 'active' : ''}
            onClick={() => setActiveTab('orders')}
          >
            📦 My Orders ({orders.length})
          </button>
          <button className="seller-nav-btn" onClick={() => switchPortal(true)}>
            🏪 Sell on Store
          </button>
        </nav>
      </header>

      <main className="container">
        {!dbConnected && dbWarning}

        {/* ================= 1. STOREFRONT VIEW ================= */}
        {activeTab === 'shop' && (
          <section className="shop-section">
            <div className="store-controls">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              <div className="category-pills">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={selectedCategory === cat ? 'pill active' : 'pill'}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p>Loading products from MongoDB Atlas...</p>
            ) : (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <div className="product-card" key={product._id}>
                    <img
                      src={product.image || DEFAULT_IMAGE}
                      alt={product.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = DEFAULT_IMAGE;
                      }}
                    />
                    <div className="product-body">
                      <span className="badge">{product.category}</span>
                      <h3>{product.name}</h3>
                      <p className="desc">{product.description}</p>
                      <div className="price-row">
                        <span className="price">₹{product.price.toLocaleString()}</span>
                        <span className="stock">
                          {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
                        </span>
                      </div>
                      <button
                        className="btn-primary full-width"
                        disabled={product.stock === 0}
                        onClick={() => addToCart(product)}
                      >
                        {product.stock > 0 ? '+ Add to Cart' : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= 2. SHOPPING CART & 2-STEP PAYMENT ================= */}
        {activeTab === 'cart' && (
          <section className="cart-section">
            <h2>Your Shopping Cart</h2>
            {cart.length === 0 ? (
              <div className="empty-state">
                <p>Your cart is currently empty.</p>
                <button className="btn-primary" onClick={() => setActiveTab('shop')}>
                  Browse Products
                </button>
              </div>
            ) : (
              <div className="cart-layout">
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item._id}>
                      <img
                        src={item.image || DEFAULT_IMAGE}
                        alt={item.name}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = DEFAULT_IMAGE;
                        }}
                      />
                      <div className="cart-item-info">
                        <h4>{item.name}</h4>
                        <span>₹{item.price.toLocaleString()} each</span>
                      </div>
                      <div className="qty-controls">
                        <button onClick={() => updateQty(item._id, -1)}>-</button>
                        <span>{item.qty}</span>
                        <button onClick={() => updateQty(item._id, 1)}>+</button>
                      </div>
                      <div>
                        <strong>₹{(item.price * item.qty).toLocaleString()}</strong>
                      </div>
                      <button
                        className="btn-danger"
                        onClick={() => removeFromCart(item._id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <h3>Order Summary</h3>
                  <div className="summary-row">
                    <span>Items ({cartCount}):</span>
                    <span>₹{cartTotal.toLocaleString()}</span>
                  </div>
                  <div className="summary-row">
                    <span>Delivery:</span>
                    <span className="free-text">FREE</span>
                  </div>
                  <hr style={{ borderColor: 'var(--border)', margin: '0.8rem 0' }} />
                  <div className="summary-row total">
                    <span>Total Payable:</span>
                    <span>₹{cartTotal.toLocaleString()}</span>
                  </div>
                  <button
                    className="btn-primary full-width"
                    style={{ marginTop: '1rem' }}
                    onClick={openCheckoutModal}
                  >
                    Proceed to Payment →
                  </button>
                </div>
              </div>
            )}

            {/* 2-Step Secure Payment Gateway Modal */}
            {showPayment && (
              <div className="modal-backdrop">
                <div className="modal">
                  {paymentStep === 'details' && (
                    <form onSubmit={handleCheckoutStepOne}>
                      <h3>Step 1: Checkout &amp; Payment Method</h3>
                      <p className="modal-amount">
                        Amount to Pay: <strong>₹{cartTotal.toLocaleString()}</strong>
                      </p>

                      <label>Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Dr.Doom"
                        value={paymentInfo.customerName}
                        onChange={(e) =>
                          setPaymentInfo({ ...paymentInfo, customerName: e.target.value })
                        }
                      />

                      <label>Delivery Address *</label>
                      <textarea
                        required
                        placeholder="Enter complete shipping address"
                        value={paymentInfo.address}
                        onChange={(e) =>
                          setPaymentInfo({ ...paymentInfo, address: e.target.value })
                        }
                      />

                      <label>Select Payment Method</label>
                      <select
                        value={paymentInfo.method}
                        onChange={(e) =>
                          setPaymentInfo({ ...paymentInfo, method: e.target.value })
                        }
                      >
                        <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                        <option value="Card">Credit / Debit Card</option>
                        <option value="COD">Cash on Delivery</option>
                      </select>

                      {paymentInfo.method === 'UPI' && (
                        <>
                          <label>Enter Your UPI ID *</label>
                          <input
                            type="text"
                            required
                            placeholder="username@okaxis / username@ybl"
                            value={paymentInfo.upiId}
                            onChange={(e) =>
                              setPaymentInfo({ ...paymentInfo, upiId: e.target.value })
                            }
                          />
                        </>
                      )}

                      {paymentInfo.method === 'Card' && (
                        <>
                          <label>Cardholder Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="Name on Card"
                            value={paymentInfo.cardName}
                            onChange={(e) =>
                              setPaymentInfo({ ...paymentInfo, cardName: e.target.value })
                            }
                          />

                          <label>16-Digit Card Number *</label>
                          <input
                            type="text"
                            required
                            maxLength="16"
                            placeholder="4532015112830366"
                            value={paymentInfo.cardNumber}
                            onChange={(e) =>
                              setPaymentInfo({
                                ...paymentInfo,
                                cardNumber: e.target.value.replace(/\D/g, '')
                              })
                            }
                          />

                          <div className="card-extra-row">
                            <div>
                              <label>Expiry (MM/YY) *</label>
                              <input
                                type="text"
                                required
                                maxLength="5"
                                placeholder="08/28"
                                value={paymentInfo.cardExpiry}
                                onChange={(e) =>
                                  setPaymentInfo({
                                    ...paymentInfo,
                                    cardExpiry: e.target.value
                                  })
                                }
                              />
                            </div>
                            <div>
                              <label>CVV *</label>
                              <input
                                type="password"
                                required
                                maxLength="3"
                                placeholder="123"
                                value={paymentInfo.cardCvv}
                                onChange={(e) =>
                                  setPaymentInfo({
                                    ...paymentInfo,
                                    cardCvv: e.target.value.replace(/\D/g, '')
                                  })
                                }
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={closeCheckoutModal}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                          {paymentInfo.method === 'COD'
                            ? 'Place COD Order'
                            : 'Continue to Payment Gateway →'}
                        </button>
                      </div>
                    </form>
                  )}

                  {paymentStep === 'gateway' && (
                    <form onSubmit={handleGatewayVerify}>
                      <div className="gateway-header">
                        <span className="gateway-badge">🔒 GreenPay Secure Gateway</span>
                        <span className="gateway-amount">₹{cartTotal.toLocaleString()}</span>
                      </div>

                      {paymentInfo.method === 'UPI' ? (
                        <div className="gateway-body">
                          <h4>Scan QR or Authorize UPI Request</h4>
                          <div className="upi-qr-box">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                                `upi://pay?pa=greencart@upi&pn=GreenCart&am=${cartTotal}&cu=INR`
                              )}`}
                              alt="UPI QR Code"
                            />
                            <div className="qr-caption">Merchant: greencart@upi</div>
                            <div className="qr-sub">
                              Collect request sent to <strong>{paymentInfo.upiId}</strong>
                            </div>
                          </div>
                          <label>Enter 4 or 6-Digit UPI PIN to Approve *</label>
                          <input
                            type="password"
                            required
                            maxLength="6"
                            placeholder="••••"
                            className="pin-input"
                            value={gatewayPinOrOtp}
                            onChange={(e) =>
                              setGatewayPinOrOtp(e.target.value.replace(/\D/g, ''))
                            }
                          />
                          <div className="modal-actions">
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setPaymentStep('details')}
                            >
                              ← Back
                            </button>
                            <button type="submit" className="btn-primary">
                              Verify PIN &amp; Pay ₹{cartTotal.toLocaleString()}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="gateway-body">
                          <h4>3D-Secure Bank OTP Verification</h4>
                          <div className="bank-info-box">
                            <div>
                              <strong>Card:</strong> •••• •••• ••••{' '}
                              {paymentInfo.cardNumber.slice(-4)}
                            </div>
                            <div>
                              <strong>Merchant:</strong> GreenCart Online Store
                            </div>
                            <div className="otp-hint">
                              Demo OTP sent to your registered mobile: <code>123456</code>
                            </div>
                          </div>
                          <label>Enter 6-Digit Bank OTP *</label>
                          <input
                            type="text"
                            required
                            maxLength="6"
                            placeholder="Enter 123456"
                            className="pin-input"
                            value={gatewayPinOrOtp}
                            onChange={(e) =>
                              setGatewayPinOrOtp(e.target.value.replace(/\D/g, ''))
                            }
                          />
                          <div className="modal-actions">
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setPaymentStep('details')}
                            >
                              ← Back
                            </button>
                            <button type="submit" className="btn-primary">
                              Submit OTP &amp; Pay ₹{cartTotal.toLocaleString()}
                            </button>
                          </div>
                        </div>
                      )}
                    </form>
                  )}

                  {paymentStep === 'processing' && (
                    <div className="processing-box">
                      <div className="spinner" />
                      <h3>Saving Order to MongoDB Atlas...</h3>
                      <p>Please do not close or refresh this window.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= 3. SUCCESSFUL & CANCELLED ORDERS SECTION ================= */}
        {activeTab === 'orders' && (
          <section className="orders-section">
            <h2>My Orders (MongoDB Atlas Synced)</h2>
            {orders.length === 0 ? (
              <div className="empty-state">
                <p>No orders placed yet. Complete a purchase to view orders here!</p>
                <button className="btn-primary" onClick={() => setActiveTab('shop')}>
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <div
                    key={order.orderId}
                    className={order.isCancelled ? 'order-card cancelled-card' : 'order-card'}
                  >
                    <div className="order-header">
                      <div>
                        <strong>Order ID: {order.orderId}</strong>
                        {order.transactionId && (
                          <span className="txn-tag"> | {order.transactionId}</span>
                        )}
                        <div className="order-date">Placed on: {order.date}</div>
                      </div>
                      <span
                        className={
                          order.isCancelled ? 'status-badge cancelled-badge' : 'status-badge'
                        }
                      >
                        {order.isCancelled ? `✕ ${order.status}` : `✓ ${order.status}`}
                      </span>
                    </div>

                    <div className="order-meta">
                      <div>Customer: {order.customerName}</div>
                      <div>Payment: {order.paymentMethod}</div>
                      <div>Address: {order.address}</div>
                    </div>

                    <div className="order-items">
                      {order.items.map((item, idx) => (
                        <div className="order-item-row" key={idx}>
                          <span>
                            {item.name} × {item.qty}
                          </span>
                          <span>₹{(item.price * item.qty).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    {order.isCancelled && (
                      <div className="cancel-info-banner">
                        <div>Reason: {order.cancelReason}</div>
                        <div>Cancelled on: {order.cancelledAt}</div>
                      </div>
                    )}

                    <div className="order-footer">
                      <div className="order-total-group">
                        <span>{order.isCancelled ? 'Order Amount:' : 'Total Paid:'}</span>
                        <strong>₹{order.totalAmount.toLocaleString()}</strong>
                      </div>
                      {!order.isCancelled && (
                        <button
                          className="btn-outline-danger"
                          onClick={() => {
                            setCancellingOrder(order);
                            setCancelReason('Ordered by mistake');
                          }}
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Cancel Order Confirmation Modal */}
            {cancellingOrder && (
              <div className="modal-backdrop">
                <div className="modal">
                  <form onSubmit={handleConfirmCancelOrder}>
                    <h3>Cancel Order ({cancellingOrder.orderId})</h3>
                    <p className="cancel-modal-desc">
                      Are you sure you want to cancel this order for{' '}
                      <strong>₹{cancellingOrder.totalAmount.toLocaleString()}</strong>? Item
                      stock will be restored in MongoDB automatically.
                    </p>
                    <label>Select Reason for Cancellation *</label>
                    <select
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                    >
                      <option value="Ordered by mistake">Ordered by mistake</option>
                      <option value="Delivery address incorrect">
                        Delivery address incorrect
                      </option>
                      <option value="Found a better price elsewhere">
                        Found a better price elsewhere
                      </option>
                      <option value="Changed my mind">Changed my mind</option>
                    </select>
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setCancellingOrder(null)}
                      >
                        Keep Order
                      </button>
                      <button type="submit" className="btn-danger">
                        Confirm Cancellation
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="store-footer">
        © {new Date().getFullYear()} GreenCart Storefront • Connected to MongoDB Atlas
      </footer>
    </div>
  );
}

export default App;
