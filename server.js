require('dotenv').config();
const express = require('express');
const path = require('path');
const connectDB = require('./src/config/db');

const app = express();

connectDB();

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.json({ success: true, message: 'EMI Management API', version: '1.0.0' });
});

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/loans', require('./src/routes/loans'));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
