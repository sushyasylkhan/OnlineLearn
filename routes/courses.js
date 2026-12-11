const express = require('express');
const db = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

const safe = fn => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Получение всех курсов
router.get('/courses', safe(async (req, res) => {
    const [courses] = await db.query(`
        SELECT c.*, 
        (SELECT COUNT(*) FROM lessons 
         WHERE course_id = c.id) AS totalLessons
        FROM courses c
    `);

    res.json(courses);
}));

// Получение отдельного курса и его уроков
router.get('/courses/:id', safe(async (req, res) => {
    const [courses] = await db.execute(
        'SELECT * FROM courses WHERE id = ?',
        [req.params.id]
    );

    if (!courses.length) {
        return res.status(404).json({
            message: 'Курс не найден'
        });
    }

    const [lessons] = await db.execute(
        'SELECT * FROM lessons WHERE course_id = ? ORDER BY position',
        [req.params.id]
    );

    res.json({
        ...courses[0],
        lessons
    });
}));

// Запись на курс
router.post('/courses/:id/enroll', authenticateToken, safe(async (req, res) => {
    const [courses] = await db.execute(
        'SELECT id FROM courses WHERE id = ?',
        [req.params.id]
    );

    if (!courses.length) {
        return res.status(404).json({
            message: 'Курс не найден'
        });
    }

    const [result] = await db.execute(
        `INSERT IGNORE INTO enrollments (user_id, course_id)
         VALUES (?, ?)`,
        [req.user.id, req.params.id]
    );

    res.status(result.affectedRows ? 201 : 200).json({
        message: result.affectedRows
            ? 'Вы успешно записались на курс!'
            : 'Вы уже записаны на этот курс!'
    });
}));

// Сохранение пройденного урока
router.post('/lessons/:id/complete', authenticateToken, safe(async (req, res) => {
    const [lessons] = await db.execute(
        'SELECT * FROM lessons WHERE id = ?',
        [req.params.id]
    );

    if (!lessons.length) {
        return res.status(404).json({
            message: 'Урок не найден'
        });
    }

    const [enrollments] = await db.execute(
        'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?',
        [req.user.id, lessons[0].course_id]
    );

    if (!enrollments.length) {
        return res.status(400).json({
            message: 'Сначала запишитесь на курс'
        });
    }

    await db.execute(`
        INSERT INTO progress
        (user_id, lesson_id, completed, completed_at)
        VALUES (?, ?, TRUE, NOW())
        ON DUPLICATE KEY UPDATE
        completed = TRUE,
        completed_at = NOW()
    `, [req.user.id, req.params.id]);

    res.json({
        message: 'Урок успешно пройден!'
    });
}));

// Получение пройденных уроков
router.get('/progress/:courseId', authenticateToken, safe(async (req, res) => {
    const [progress] = await db.execute(`
        SELECT p.lesson_id
        FROM progress p
        JOIN lessons l ON p.lesson_id = l.id
        WHERE p.user_id = ?
        AND l.course_id = ?
        AND p.completed = TRUE
    `, [req.user.id, req.params.courseId]);

    res.json(progress.map(item => item.lesson_id));
}));

// Личный кабинет пользователя
router.get('/my-courses', authenticateToken, safe(async (req, res) => {
    const [courses] = await db.execute(`
        SELECT c.*,
        (SELECT COUNT(*) FROM lessons l
         WHERE l.course_id = c.id) AS totalLessons,

        (SELECT COUNT(*) FROM progress p
         JOIN lessons l ON p.lesson_id = l.id
         WHERE l.course_id = c.id
         AND p.user_id = e.user_id
         AND p.completed = TRUE) AS completedLessons

        FROM enrollments e
        JOIN courses c ON e.course_id = c.id
        WHERE e.user_id = ?
    `, [req.user.id]);

    res.json(courses);
}));

// Проверка данных курса
function validCourse(body) {
    return typeof body.title === 'string'
        && body.title.trim().length > 0
        && body.title.length <= 200
        && typeof body.description === 'string'
        && typeof body.category === 'string'
        && body.category.length <= 100
        && (body.image === undefined ||
            (typeof body.image === 'string' && body.image.length <= 255));
}

// Добавление курса администратором
router.post('/courses', authenticateToken, isAdmin, safe(async (req, res) => {
    if (!validCourse(req.body)) {
        return res.status(400).json({
            message: 'Проверьте данные курса'
        });
    }

    const { title, description, category, image } = req.body;

    const [result] = await db.execute(`
        INSERT INTO courses (title, description, category, image)
        VALUES (?, ?, ?, ?)
    `, [title.trim(), description, category, image || '📚']);

    res.status(201).json({
        message: 'Курс добавлен',
        id: result.insertId
    });
}));

// Редактирование курса
router.put('/courses/:id', authenticateToken, isAdmin, safe(async (req, res) => {
    if (!validCourse(req.body)) {
        return res.status(400).json({
            message: 'Проверьте данные курса'
        });
    }

    const { title, description, category, image } = req.body;

    const [result] = await db.execute(`
        UPDATE courses
        SET title = ?, description = ?, category = ?, image = ?
        WHERE id = ?
    `, [title.trim(), description, category, image || '📚', req.params.id]);

    if (!result.affectedRows) {
        return res.status(404).json({
            message: 'Курс не найден'
        });
    }

    res.json({ message: 'Курс обновлён' });
}));

// Удаление курса
router.delete('/courses/:id', authenticateToken, isAdmin, safe(async (req, res) => {
    const [result] = await db.execute(
        'DELETE FROM courses WHERE id = ?',
        [req.params.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: 'Курс не найден'
        });
    }

    res.json({ message: 'Курс удалён' });
}));
// Валидация урока
function validLesson(body) {
    return typeof body.title === 'string'
        && body.title.trim().length > 0
        && body.title.length <= 200
        && typeof body.content === 'string'
        && body.content.trim().length > 0
        && Number.isInteger(body.position)
        && body.position > 0;
}

// Добавление урока
router.post('/courses/:id/lessons',
    authenticateToken, isAdmin, safe(async (req, res) => {

    if (!validLesson(req.body)) {
        return res.status(400).json({
            message: 'Проверьте данные урока'
        });
    }

    const [courses] = await db.execute(
        'SELECT id FROM courses WHERE id = ?',
        [req.params.id]
    );

    if (!courses.length) {
        return res.status(404).json({
            message: 'Курс не найден'
        });
    }

    const { title, content, position } = req.body;

    await db.execute(
        `INSERT INTO lessons
        (course_id, title, content, position)
        VALUES (?, ?, ?, ?)`,
        [req.params.id, title.trim(), content, position]
    );

    res.status(201).json({
        message: 'Урок добавлен'
    });
}));

// Редактирование урока
router.put('/lessons/:id',
    authenticateToken, isAdmin, safe(async (req, res) => {

    if (!validLesson(req.body)) {
        return res.status(400).json({
            message: 'Проверьте данные урока'
        });
    }

    const { title, content, position } = req.body;

    const [result] = await db.execute(
        `UPDATE lessons
        SET title = ?, content = ?, position = ?
        WHERE id = ?`,
        [title.trim(), content, position, req.params.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: 'Урок не найден'
        });
    }

    res.json({
        message: 'Урок обновлён'
    });
}));

// Удаление урока
router.delete('/lessons/:id',
    authenticateToken, isAdmin, safe(async (req, res) => {

    const [result] = await db.execute(
        'DELETE FROM lessons WHERE id = ?',
        [req.params.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: 'Урок не найден'
        });
    }

    res.json({
        message: 'Урок удалён'
    });
}));
module.exports = router;