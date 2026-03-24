require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const cookieParser = require('cookie-parser');
const { attachCurrentUser } = require('./middlewares/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// MongoDB connect
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('❌ DB Error:', err));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(attachCurrentUser);

// Routes
app.use('/', require('./routes/index'));

// 404
app.use((req, res) => {
  res.status(404).send('<h2 style="text-align:center;margin-top:80px;">404 - Page Not Found</h2>');
});

// Server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});