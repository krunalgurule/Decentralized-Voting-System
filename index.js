const express = require('express');
const path = require('path');
const jwt = require('jsonwebtoken');
const { URLSearchParams } = require('url');

require('dotenv').config();

const app = express();


// Authorization middleware
const authorizeUser = (req, res, next) => {
  const token = req.query.Authorization?.split('Bearer ')[1];

  if (!token) {
    return res.status(401).send('<h1 align="center"> Login to Continue </h1>');
  }
  
  try {
    // Verify and decode the token
    const decodedToken = jwt.verify(token, process.env.SECRET_KEY, { algorithms: ['HS256'] });

    req.user = decodedToken;
    next(); // Proceed to the next middleware
  } catch (error) {
    return res.status(401).json({ message: 'Invalid authorization token' });
  }
};


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/html/login.html'));
});

app.get('/js/login.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/js/login.js'))
});

app.get('/css/login.css', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/css/login.css'))
});

app.get('/css/index.css', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/css/index.css'))
});

app.get('/css/admin.css', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/css/admin.css'))
});

app.get('/assets/eth5.jpg', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/assets/eth5.jpg'))
});

app.get('/js/app.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/js/app.js'))
});

app.get('/admin.html', authorizeUser, (req, res) => {
  res.sendFile(path.join(__dirname, 'src/html/admin.html'));
});

app.get('/index.html', authorizeUser, (req, res) => {
  res.sendFile(path.join(__dirname, 'src/html/index.html'));
});

app.get('/dist/login.bundle.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/dist/login.bundle.js'));
});

app.get('/dist/app.bundle.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/dist/app.bundle.js'));
});

// Serve the favicon.ico file
app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/favicon.ico'));
});

// Simple proxy to FastAPI so the browser only talks to port 8080
app.get('/api/login', async (req, res) => {
  try {
    const voter_id = req.query.voter_id || '';
    const password = req.query.password || '';
    const params = new URLSearchParams({ voter_id, password });
    const apiUrl = `http://127.0.0.1:8001/login?${params.toString()}`;
    const r = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        authorization: req.get('authorization') || '',
        accept: 'application/json',
      },
    });
    const text = await r.text();
    res.status(r.status);
    res.set('content-type', r.headers.get('content-type') || 'application/json');
    res.send(text);
  } catch (e) {
    console.error('Proxy /api/login failed:', e);
    res.status(502).json({ detail: 'Bad Gateway' });
  }
});

// Start the server
app.listen(8080, () => {
  console.log('Server listening on http://localhost:8080');
});
