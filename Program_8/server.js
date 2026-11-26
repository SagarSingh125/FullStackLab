const express = require('express');
const app = express();
const PORT = 3000;

// 1. Set EJS as the template engine
app.set('view engine', 'ejs');

// 2. Middleware to parse form data from POST requests
app.use(express.urlencoded({ extended: true }));

// Sample in-memory data
let messages = ['Welcome to the guestbook!'];

// --- ROUTES (Minimum 5: 3 GET + 2 POST) ---

// Route 1 (GET): Home Page
app.get('/', (req, res) => {
  res.render('index', { title: 'Home Page', messages: messages });
});

// Route 2 (GET): About Page
app.get('/about', (req, res) => {
  res.render('about', { title: 'About Us', developer: 'Your Name' });
});

// Route 3 (GET): Contact Form Page
app.get('/contact', (req, res) => {
  res.render('contact', { title: 'Contact Us' });
});

// Route 4 (POST): Handle Contact Form Submission
app.post('/contact', (req, res) => {
  const { username, email } = req.body;
  res.render('result', { 
    title: 'Form Submitted', 
    username: username, 
    email: email 
  });
});

// Route 5 (POST): Add a Message to the Home Page Guestbook
app.post('/add-message', (req, res) => {
  const newMessage = req.body.message;
  if (newMessage) {
    messages.push(newMessage);
  }
  res.redirect('/');
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
