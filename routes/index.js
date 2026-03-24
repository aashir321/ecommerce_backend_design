const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Product = require('../models/product');
const User = require('../models/user');
const { requireAuth, requireAdmin } = require('../middlewares/auth');

function signAuthToken(user) {
  const jwtSecret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
  return jwt.sign(
    {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    jwtSecret,
    { expiresIn: '7d' }
  );
}

function setAuthCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// HOME
router.get('/', async (req, res) => {
  const products = await Product.find();
  const dealDiscounts = [25, 15, 40, 25, 25];
  const deals = products.slice(0, 5).map((product, index) => ({
    ...product.toObject(),
    discount: dealDiscounts[index] || 10
  }));

  res.render('index', {
    title: 'Brand - Ecommerce',
    deals,
    featuredProducts: products.slice(0, 10),
    homeProducts: products.filter(p => p.category === 'home').slice(0, 8),
    electronicsProducts: products.filter(p => p.category === 'electronics').slice(0, 8),
  });
});

// AUTH PAGES
router.get('/signup', (req, res) => {
  if (req.user) {
    return res.redirect('/');
  }

  return res.render('auth/signup', {
    title: 'Sign Up - Brand',
    authError: '',
    formData: { name: '', email: '' },
  });
});

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const trimmedName = String(name || '').trim();

  if (!trimmedName || !normalizedEmail || !password) {
    return res.status(400).render('auth/signup', {
      title: 'Sign Up - Brand',
      authError: 'Name, email, and password are required.',
      formData: { name: trimmedName, email: normalizedEmail },
    });
  }

  if (password.length < 6) {
    return res.status(400).render('auth/signup', {
      title: 'Sign Up - Brand',
      authError: 'Password must be at least 6 characters.',
      formData: { name: trimmedName, email: normalizedEmail },
    });
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(400).render('auth/signup', {
      title: 'Sign Up - Brand',
      authError: 'An account already exists for this email.',
      formData: { name: trimmedName, email: normalizedEmail },
    });
  }

  const userCount = await User.countDocuments();
  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = await User.create({
    name: trimmedName,
    email: normalizedEmail,
    password: passwordHash,
    role: userCount === 0 ? 'admin' : 'user',
  });

  const token = signAuthToken(newUser);
  setAuthCookie(res, token);

  return res.redirect('/');
});

router.get('/login', (req, res) => {
  if (req.user) {
    return res.redirect('/');
  }

  return res.render('auth/login', {
    title: 'Login - Brand',
    authError: '',
    formData: { email: '' },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return res.status(400).render('auth/login', {
      title: 'Login - Brand',
      authError: 'Email and password are required.',
      formData: { email: normalizedEmail },
    });
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return res.status(401).render('auth/login', {
      title: 'Login - Brand',
      authError: 'Invalid credentials.',
      formData: { email: normalizedEmail },
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).render('auth/login', {
      title: 'Login - Brand',
      authError: 'Invalid credentials.',
      formData: { email: normalizedEmail },
    });
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  return res.redirect('/');
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  return res.redirect('/');
});

// PRODUCT LISTING
router.get('/products', async (req, res) => {
  const { search, category } = req.query;
  const parsedPage = parseInt(req.query.page, 10);
  const parsedLimit = parseInt(req.query.limit, 10);
  const page = Number.isNaN(parsedPage) ? 1 : Math.max(parsedPage, 1);
  const allowedLimits = [8, 12, 20];
  const limit = allowedLimits.includes(parsedLimit) ? parsedLimit : 8;

  let query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } }
    ];
  }

  if (category && category !== '') {
    query.category = category;
  }

  const totalProducts = await Product.countDocuments(query);
  const totalPages = Math.max(Math.ceil(totalProducts / limit), 1);
  const currentPage = Math.min(page, totalPages);
  const skip = (currentPage - 1) * limit;
  const products = await Product.find(query).skip(skip).limit(limit);

  const queryBase = {};
  if (search) {
    queryBase.search = search;
  }
  if (category) {
    queryBase.category = category;
  }
  queryBase.limit = String(limit);

  const buildPageUrl = (targetPage) => {
    const params = new URLSearchParams({ ...queryBase, page: String(targetPage) });
    return `/products?${params.toString()}`;
  };

  const pageWindowStart = Math.max(1, currentPage - 2);
  const pageWindowEnd = Math.min(totalPages, currentPage + 2);
  const pages = [];
  for (let i = pageWindowStart; i <= pageWindowEnd; i += 1) {
    pages.push({
      number: i,
      url: buildPageUrl(i),
      isCurrent: i === currentPage,
    });
  }

  res.render('products', {
    title: 'Products - Brand',
    products,
    totalProducts,
    search: search || '',
    category: category || '',
    pagination: {
      page: currentPage,
      totalPages,
      limit,
      hasPrev: currentPage > 1,
      hasNext: currentPage < totalPages,
      prevUrl: buildPageUrl(Math.max(1, currentPage - 1)),
      nextUrl: buildPageUrl(Math.min(totalPages, currentPage + 1)),
      pages,
      limitOptions: allowedLimits,
    },
  });
});

// ADMIN PRODUCT CREATION
router.get('/admin/products/new', requireAuth, requireAdmin, (req, res) => {
  res.render('products-new', {
    title: 'Add Product - Brand',
    formError: '',
    formData: {
      name: '',
      price: '',
      category: '',
      image: '',
      description: '',
      stock: '',
    },
  });
});

router.post('/admin/products', requireAuth, requireAdmin, async (req, res) => {
  const { name, price, category, image, description, stock } = req.body;
  const productInput = {
    name: String(name || '').trim(),
    price: Number(price),
    category: String(category || '').trim().toLowerCase(),
    image: String(image || '').trim(),
    description: String(description || '').trim(),
    stock: Number(stock),
  };

  if (!productInput.name || !productInput.category || !productInput.image || !productInput.description) {
    return res.status(400).render('products-new', {
      title: 'Add Product - Brand',
      formError: 'All fields are required.',
      formData: { ...req.body },
    });
  }

  if (Number.isNaN(productInput.price) || productInput.price <= 0) {
    return res.status(400).render('products-new', {
      title: 'Add Product - Brand',
      formError: 'Price must be a positive number.',
      formData: { ...req.body },
    });
  }

  if (Number.isNaN(productInput.stock) || productInput.stock < 0) {
    return res.status(400).render('products-new', {
      title: 'Add Product - Brand',
      formError: 'Stock must be zero or more.',
      formData: { ...req.body },
    });
  }

  await Product.create(productInput);
  return res.redirect('/products');
});

// PRODUCT DETAIL
router.get('/products/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).send('Product not found');
  }

  const relatedProducts = await Product.find({
    category: product.category,
    _id: { $ne: product._id }
  }).limit(6);

  res.render('product-detail', {
    title: product.name + ' - Brand',
    product,
    relatedProducts
  });
});

// CART PAGE
router.get('/cart', (req, res) => {
  res.render('cart', { title: 'My Cart - Brand' });
});

module.exports = router;
