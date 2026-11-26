const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Atlas Connection URI
// Replace 'cluster125.mongodb.net' with your exact Cluster125 host from Atlas Connect -> Drivers
const MONGO_URI =
  'mongodb+srv://akira125001_db_user:akira125001_db_userakira125001_db_user@cluster125.dft9ocd.mongodb.net/';

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB Atlas (greencart database)');
    await seedInitialProducts();
  })
  .catch((err) => {
    console.error('❌ MongoDB Atlas Connection Error:', err.message);
  });

// --- MONGOOSE SCHEMAS & MODELS ---
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, default: 10 },
    image: { type: String, default: '' },
    description: { type: String, default: '' }
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    transactionId: { type: String, required: true },
    date: { type: String, required: true },
    customerName: { type: String, required: true },
    address: { type: String, required: true },
    rawMethod: { type: String, required: true },
    paymentMethod: { type: String, required: true },
    items: [
      {
        productId: String,
        name: String,
        price: Number,
        qty: Number,
        image: String
      }
    ],
    totalAmount: { type: Number, required: true },
    status: { type: String, default: 'Paid & Confirmed' },
    isCancelled: { type: Boolean, default: false },
    cancelReason: { type: String, default: '' },
    cancelledAt: { type: String, default: '' }
  },
  { timestamps: true }
);

const Product = mongoose.model('Product', productSchema);
const Order = mongoose.model('Order', orderSchema);

// Seed initial products if collection is empty
async function seedInitialProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      {
        name: 'Wireless Noise-Cancelling Headphones',
        category: 'Electronics',
        price: 2999,
        stock: 15,
        image:
          'https://unsplash.com',
        description: 'Deep bass, 30-hour battery life, and active noise cancellation.'
      },
      {
        name: 'Smart Fitness Watch Pro',
        category: 'Wearables',
        price: 3499,
        stock: 20,
        image:
          'https://unsplash.com',
        description: 'AMOLED display, heart-rate monitor, SpO2 tracking, and waterproof.'
      },
      {
        name: 'Mechanical RGB Gaming Keyboard',
        category: 'Accessories',
        price: 2499,
        stock: 10,
        image:
          'https://unsplash.com',
        description: 'Tactile blue switches with customizable per-key RGB lighting.'
      },
      {
        name: 'Minimalist Laptop Backpack',
        category: 'Lifestyle',
        price: 1499,
        stock: 25,
        image:
          'https://unsplash.com',
        description: 'Water-resistant fabric with padded 16-inch laptop compartment.'
      }
    ]);
    console.log('🌱 Seeded default products into MongoDB Atlas');
  }
}

// --- PRODUCT ROUTES ---
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- ORDER ROUTES ---
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const order = new Order(req.body);
    await order.save();

    // Deduct stock in MongoDB
    for (const item of req.body.items) {
      if (item.productId) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: -item.qty }
        });
      }
    }

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/orders/:orderId/cancel', async (req, res) => {
  try {
    const { cancelReason } = req.body;
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.isCancelled) return res.status(400).json({ error: 'Already cancelled' });

    const isPrepaid =
      order.rawMethod === 'UPI' ||
      order.rawMethod === 'Card' ||
      order.status.includes('Paid');

    order.isCancelled = true;
    order.status = isPrepaid ? 'Cancelled • Refund Initiated' : 'Cancelled';
    order.cancelReason = cancelReason || 'Cancelled by user';
    order.cancelledAt = new Date().toLocaleString();
    await order.save();

    // Restore stock in MongoDB
    for (const item of order.items) {
      if (item.productId) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.qty }
        });
      }
    }

    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 GreenCart Backend Server running on http://localhost:${PORT}`);
});
