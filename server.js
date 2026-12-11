const express = require('express');

const app = express();
const PORT = 3000;

const authRoutes = require('./routes/auth');
const coursesRoutes = require('./routes/courses');

app.use(express.json());
app.use(express.static('public'));

app.use('/api', authRoutes);
app.use('/api', coursesRoutes);

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: 'Внутренняя ошибка сервера'
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});