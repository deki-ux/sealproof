const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const fs = require('fs');

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());
app.use(helmet());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.log('MongoDB error:', err));

// Routes
const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/document');
const cryptoRoutes = require('./routes/crypto');
const pkiRoutes = require('./routes/pki');
const secureRoutes = require('./routes/secure');
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/crypto', cryptoRoutes);
app.use('/api/pki', pkiRoutes);
app.use('/api/secure', secureRoutes);

// **Serve uploaded files statically**
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/', (req, res) => res.send('API Running'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
