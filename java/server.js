const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const port = 3000;
const saltRounds = 10;

// --- Database Connection ---
// Use createPool for better performance and connection management
const pool = mysql.createPool({
    host: 'localhost', // or your db host
    user: 'root',      // your db user
    password: 'password', // your db password
    database: 'student_portal',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
}).promise();

// --- Middleware ---
// To parse URL-encoded bodies (as sent by HTML forms)
app.use(express.urlencoded({ extended: true }));
// To parse JSON bodies
app.use(express.json());
// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));


// --- Routes ---

// Serve admin page
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Handle adding a new student
app.post('/add-student', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).send('All fields are required.');
    }

    try {
        // Hash the password before storing it
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const sql = 'INSERT INTO students (name, email, password) VALUES (?, ?, ?)';
        await pool.query(sql, [name, email, hashedPassword]);

        console.log('Student added:', name);
        res.send('Student added successfully! <a href="/admin">Go back</a>');
    } catch (error) {
        console.error('Error adding student:', error);
        // Handle potential duplicate email error
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).send('Error: Email already exists. <a href="/admin">Go back</a>');
        }
        res.status(500).send('Error adding student to the database. <a href="/admin">Go back</a>');
    }
});

// Handle adding a new course
app.post('/add-course', async (req, res) => {
    const { name, description } = req.body;

    if (!name || !description) {
        return res.status(400).send('Course name and description are required.');
    }

    try {
        const sql = 'INSERT INTO courses (name, description) VALUES (?, ?)';
        await pool.query(sql, [name, description]);

        console.log('Course added:', name);
        res.send('Course added successfully! <a href="/admin">Go back</a>');
    } catch (error) {
        console.error('Error adding course:', error);
        res.status(500).send('Error adding course to the database. <a href="/admin">Go back</a>');
    }
});

// A simple login route example (from your login.html)
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    // This is a placeholder. You would query the DB for the user,
    // get the hashed password, and use bcrypt.compare()
    console.log(`Login attempt with username: ${username}`);
    // For demo purposes, redirect to dashboard on any login attempt
    res.redirect('/dashboard.html');
});

// A simple register route example (to fix your register.html)
app.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const sql = 'INSERT INTO students (name, email, password) VALUES (?, ?, ?)';
        await pool.query(sql, [name, email, hashedPassword]);
        res.redirect('/login.html');
    } catch (error) {
        console.error(error);
        res.status(500).send('Registration failed.');
    }
});


// --- Start Server ---
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Admin panel available at http://localhost:${port}/admin`);
});