const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware to parse JSON requests and serve static frontend files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initial product data with id, name, price, and rating
let products = [
  { id: 1, name: 'Smartphone', price: 18999, rating: 4.5 },
  { id: 2, name: 'Bluetooth Headphones', price: 2499, rating: 4.2 },
  { id: 3, name: 'Smart Watch', price: 3999, rating: 4.7 }
];
let nextId = 4;

// API Route 1: GET all products
app.get('/api/products', (req, res) => {
  res.status(200).json(products);
});

// API Route 2: POST a new product
app.post('/api/products', (req, res) => {
  const { name, price, rating } = req.body;

  if (!name || price === undefined || rating === undefined) {
    return res.status(400).json({ error: 'Name, price, and rating are required.' });
  }

  const newProduct = {
    id: nextId++,
    name,
    price: Number(price),
    rating: Number(rating)
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
