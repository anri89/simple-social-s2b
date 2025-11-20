require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');

const User = require('./models/User');
const Post = require('./models/Post');

const app = express();

// ----- DB -----
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('Mongo error', err));

// ----- MIDDLEWARE -----
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'secret',
    resave: false,
    saveUninitialized: false
  })
);

// simple currentUser helper
app.use(async (req, res, next) => {
  res.locals.currentUser = null;
  res.locals.isAdmin = false;

  if (req.session.userId) {
    try {
      const user = await User.findById(req.session.userId);
      if (user) {
        res.locals.currentUser = user;
        res.locals.isAdmin = user.isAdmin;
      }
    } catch (e) {
      console.error(e);
    }
  }

  next();
});

// ----- AUTH HELPERS -----
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.userId) return res.redirect('/login');
  if (!res.locals.isAdmin) return res.status(403).send('Forbidden');
  next();
}

// ----- ENSURE ADMIN USER EXISTS -----
async function createAdminIfNeeded() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = new User({
      firstname: 'Admin',
      lastname: 'User',
      email,
      isAdmin: true
    });
    await admin.setPassword(password);
    await admin.save();
    console.log('Admin user created:', email);
  } else {
    console.log('Admin user already exists');
  }
}

createAdminIfNeeded();

// ----- ROUTES -----

app.get('/', (req, res) => {
  if (req.session.userId) return res.redirect('/feed');
  res.redirect('/login');
});

// REGISTER
app.get('/register', (req, res) => {
  res.render('register', { error: null });
});

app.post('/register', async (req, res) => {
  const { firstname, lastname, email, password } = req.body;
  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return res.render('register', { error: 'Email already in use.' });
    }

    const user = new User({ firstname, lastname, email });
    await user.setPassword(password);
    await user.save();

    req.session.userId = user._id;
    res.redirect('/feed');
  } catch (err) {
    console.error(err);
    res.render('register', { error: 'Something went wrong.' });
  }
});

// LOGIN
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.render('login', { error: 'Invalid email or password.' });
    }
    const valid = await user.validatePassword(password);
    if (!valid) {
      return res.render('login', { error: 'Invalid email or password.' });
    }
    req.session.userId = user._id;
    res.redirect('/feed');
  } catch (err) {
    console.error(err);
    res.render('login', { error: 'Something went wrong.' });
  }
});

// LOGOUT
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

// FEED (view + add post)
app.get('/feed', requireLogin, async (req, res) => {
  const posts = await Post.find().populate('author').sort({ createdAt: -1 });
  res.render('feed', { posts });
});

app.post('/posts', requireLogin, async (req, res) => {
  const { content } = req.body;
  if (!content || content.trim() === '') return res.redirect('/feed');

  await Post.create({
    content: content.trim(),
    author: req.session.userId
  });

  res.redirect('/feed');
});

// PROFILE (edit firstname / lastname)
app.get('/profile', requireLogin, async (req, res) => {
  const user = await User.findById(req.session.userId);
  res.render('profile', { user, message: null });
});

app.post('/profile', requireLogin, async (req, res) => {
  const { firstname, lastname } = req.body;
  const user = await User.findById(req.session.userId);
  user.firstname = firstname;
  user.lastname = lastname;
  await user.save();
  res.render('profile', { user, message: 'Profile updated.' });
});

// ADMIN PAGE
app.get('/admin', requireAdmin, async (req, res) => {
  const users = await User.find().sort({ firstname: 1 });
  const posts = await Post.find().populate('author').sort({ createdAt: -1 });
  res.render('admin', { users, posts });
});

// Admin delete post
app.post('/admin/posts/:id/delete', requireAdmin, async (req, res) => {
  await Post.findByIdAndDelete(req.params.id);
  res.redirect('/admin');
});

// (Optional) Admin delete user (and their posts)
app.post('/admin/users/:id/delete', requireAdmin, async (req, res) => {
  const userId = req.params.id;
  await Post.deleteMany({ author: userId });
  await User.findByIdAndDelete(userId);
  res.redirect('/admin');
});

// ----- START -----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Server running on http://localhost:' + PORT);
});
