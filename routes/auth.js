const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const jwt = require('jsonwebtoken');
const router = express.Router();

router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (
            typeof username !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Заполните все поля'
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                message: 'Введите корректный email'
            });
        }

        if (password.length < 6 || Buffer.byteLength(password) > 72) {
            return res.status(400).json({
                message: 'Пароль должен содержать минимум 6 символов и не превышать 72 байта'
            });
        }

        if (username.trim().length > 100 || email.trim().length > 150) {
            return res.status(400).json({
                message: 'Слишком длинное имя или email'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [users] = await db.execute(
            'SELECT id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (users.length > 0) {
            return res.status(409).json({
                message: 'Пользователь с такой почтой уже существует'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.execute(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [
                username.trim(),
                normalizedEmail,
                hashedPassword,
                'user'
            ]
        );

        res.status(201).json({
            message: 'Регистрация успешно завершена!'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Пользователь с такой почтой уже существует'
            });
        }

        res.status(500).json({
            message: 'Ошибка сервера при регистрации'
        });
    }
});


router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Введите email и пароль'
            });
        }

        const [users] = await db.execute(
            'SELECT * FROM users WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Неверный email или пароль'
            });
        }

        const user = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Неверный email или пароль'
            });
        }

       const token = jwt.sign(
    {
        id: user.id,
        role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
);

res.json({
    message: 'Вы успешно вошли в аккаунт!',
    token: token,
    user: {
        id: user.id,
        username: user.name,
        email: user.email,
        role: user.role
    }
});

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Ошибка сервера при входе'
        });
    }
});

module.exports = router;