const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// --- In-Memory Fallback Storage ---
let useInMemory = false;
let inMemoryTransactions = [];
let inMemoryIdCounter = 1;

function generateId() {
    return String(inMemoryIdCounter++);
}

// --- MongoDB Connection ---
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/expense-tracker';

mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('Connected to MongoDB successfully');
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        console.log('Falling back to in-memory storage. Data will be lost on server restart.');
        useInMemory = true;
    });

const db = mongoose.connection;
db.on('error', (err) => {
    console.error('MongoDB error:', err.message);
    if (!useInMemory) {
        console.log('Switching to in-memory storage.');
        useInMemory = true;
    }
});

// Transaction Schema (used when MongoDB is available)
const transactionSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['Income', 'Expense']
    },
    amount: {
        type: Number,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

const Transaction = mongoose.model('Transaction', transactionSchema);

// --- Routes ---

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/transactions', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'transactions.html'));
});

// --- API Routes ---

// Get all transactions
app.get('/api/transactions', async (req, res) => {
    try {
        if (useInMemory) {
            const sorted = [...inMemoryTransactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            return res.json(sorted);
        }
        const transactions = await Transaction.find().sort({ createdAt: -1 });
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add new transaction
app.post('/api/transactions', async (req, res) => {
    try {
        if (useInMemory) {
            const now = new Date();
            const newTransaction = {
                _id: generateId(),
                date: req.body.date,
                type: req.body.type,
                amount: req.body.amount,
                category: req.body.category,
                description: req.body.description || '',
                createdAt: now.toISOString(),
                updatedAt: now.toISOString()
            };
            inMemoryTransactions.push(newTransaction);
            return res.status(201).json(newTransaction);
        }
        const transaction = new Transaction(req.body);
        await transaction.save();
        res.status(201).json(transaction);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Update transaction
app.put('/api/transactions/:id', async (req, res) => {
    try {
        if (useInMemory) {
            const index = inMemoryTransactions.findIndex(t => t._id === req.params.id);
            if (index === -1) {
                return res.status(404).json({ error: 'Transaction not found' });
            }
            inMemoryTransactions[index] = {
                ...inMemoryTransactions[index],
                ...req.body,
                updatedAt: new Date().toISOString()
            };
            return res.json(inMemoryTransactions[index]);
        }
        const transaction = await Transaction.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        res.json(transaction);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Delete transaction
app.delete('/api/transactions/:id', async (req, res) => {
    try {
        if (useInMemory) {
            const index = inMemoryTransactions.findIndex(t => t._id === req.params.id);
            if (index === -1) {
                return res.status(404).json({ error: 'Transaction not found' });
            }
            inMemoryTransactions.splice(index, 1);
            return res.json({ message: 'Transaction deleted successfully' });
        }
        const transaction = await Transaction.findByIdAndDelete(req.params.id);
        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        res.json({ message: 'Transaction deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Dashboard data endpoint
app.get('/api/dashboard', async (req, res) => {
    try {
        let transactions;
        if (useInMemory) {
            transactions = inMemoryTransactions;
        } else {
            transactions = await Transaction.find();
        }
        
        // Calculate totals
        const totalIncome = transactions
            .filter(t => t.type === 'Income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const totalExpense = transactions
            .filter(t => t.type === 'Expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const balance = totalIncome - totalExpense;
        
        // Category-wise expenses for pie chart
        const categoryData = {};
        transactions
            .filter(t => t.type === 'Expense')
            .forEach(t => {
                categoryData[t.category] = (categoryData[t.category] || 0) + t.amount;
            });
        
        // Monthly data for line chart
        const monthlyData = {};
        transactions.forEach(t => {
            const dateObj = new Date(t.date);
            const month = `${String(dateObj.getMonth() + 1).padStart(2, '0')}-${dateObj.getFullYear()}`;
            if (!monthlyData[month]) {
                monthlyData[month] = { income: 0, expense: 0 };
            }
            if (t.type === 'Income') {
                monthlyData[month].income += t.amount;
            } else {
                monthlyData[month].expense += t.amount;
            }
        });
        
        res.json({
            totalIncome,
            totalExpense,
            balance,
            categoryData,
            monthlyData,
            recentTransactions: transactions.slice(0, 5)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Status endpoint to check server/db health
app.get('/api/status', (req, res) => {
    res.json({
        server: 'running',
        database: useInMemory ? 'in-memory (MongoDB not available)' : 'MongoDB',
        mongoState: mongoose.connection.readyState // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});