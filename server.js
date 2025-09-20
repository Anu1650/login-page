const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, 'users.json');
const SALT_ROUNDS = 10;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public')); // serve HTML/CSS/JS

// Ensure users.json exists
if (!fs.existsSync(USERS_FILE)) {
    const defaultUsers = [
        { username: 'admin', password: bcrypt.hashSync('admin123', SALT_ROUNDS) },
        { username: 'user1', password: bcrypt.hashSync('userpass', SALT_ROUNDS) }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
    console.log('Created default users.json');
}

// Serve login page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Login route
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    fs.readFile(USERS_FILE, 'utf8', (err, data) => {
        if (err) {
            console.error('Error reading users.json:', err);
            return res.status(500).json({ success: false, message: 'Server error: Cannot read users database' });
        }

        let users = [];
        try {
            users = JSON.parse(data);
        } catch (parseErr) {
            console.error('Error parsing users.json:', parseErr);
            return res.status(500).json({ success: false, message: 'Server error: Users database corrupted' });
        }

        const user = users.find(u => u.username === username);
        if (!user) {
            return res.json({ success: false, message: 'Invalid username or password' });
        }

        // Compare hashed password
        bcrypt.compare(password, user.password, (err, match) => {
            if (err) {
                console.error('Bcrypt error:', err);
                return res.status(500).json({ success: false, message: 'Server error' });
            }

            if (match) {
                res.json({ success: true, message: `Welcome ${username}!` });
            } else {
                res.json({ success: false, message: 'Invalid username or password' });
            }
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
