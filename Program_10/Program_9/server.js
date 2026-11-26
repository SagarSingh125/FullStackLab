const express = require('express');
const app = express();
const PORT = 3000;

// Middleware to parse incoming JSON bodies
app.use(express.json());

// Sample in-memory product database
let products = [
  { id: 1, name: 'Wireless Mouse', price: 799, description: 'Ergonomic 2.4GHz wireless mouse' },
  { id: 2, name: 'Mechanical Keyboard', price: 2499, description: 'RGB backlit mechanical keyboard' }
];
let nextId = 3;

// 1. CREATE (POST /products) - Add a new product
app.post('/products', (req, res) => {
  const { name, price, description } = req.body;

  if (!name || price === undefined || !description) {
    return res.status(400).json({ error: 'Name, price, and description are required.' });
  }

  const newProduct = {
    id: nextId++,
    name,
    price: Number(price),
    description
  };

  products.push(newProduct);
  res.status(201).json({ message: 'Product created successfully', product: newProduct });
});

// 2. READ ALL (GET /products) - Retrieve all products
app.get('/products', (req, res) => {
  res.status(200).json(products);
});

// 3. READ ONE (GET /products/:id) - Retrieve a single product by ID
app.get('/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.status(200).json(product);
});

// 4. UPDATE (PUT /products/:id) - Update an existing product
app.put('/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { name, price, description } = req.body;
  if (name !== undefined) product.name = name;
  if (price !== undefined) product.price = Number(price);
  if (description !== undefined) product.description = description;

  res.status(200).json({ message: 'Product updated successfully', product });
});

// 5. DELETE (DELETE /products/:id) - Remove a product
app.delete('/products/:id', (req, res) => {
  const index = products.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const deletedProduct = products.splice(index, 1);
  res.status(200).json({ message: 'Product deleted successfully', product: deletedProduct[0] });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Product CRUD API running at http://localhost:${PORT}`);
});
