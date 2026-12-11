const params = new URLSearchParams(window.location.search);

const oldIds = {
    programming: 1,
    web: 2,
    database: 3,
    python: 4
};

const rawId = params.get('id') || '1';
const courseId = oldIds[rawId] || rawId;
const token = localStorage.getItem('token');

let currentLesson = null;
let completedLessons = [];

const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
};

async function loadCourse() {
    try {
        const response = await fetch('/api/courses/' + courseId);

        if (!response.ok) {
            throw new Error('Курс не найден');
        }

        const course = await response.json();

        document.getElementById('courseTitle').textContent =
            course.title;

        document.getElementById('courseDescription').textContent =
            course.description;

        if (token) {
            const progressResponse = await fetch(
                '/api/progress/' + courseId,
                { headers }
            );

            if (progressResponse.ok) {
                completedLessons = await progressResponse.json();
            }
        }

        const lessonsList = document.getElementById('lessonsList');

        lessonsList.innerHTML = '';

        course.lessons.forEach(lesson => {
            const button = document.createElement('button');

            button.textContent =
                lesson.position + '. ' + lesson.title;

            button.style.display = 'block';
            button.style.margin = '10px 0';
            button.style.width = '100%';

            button.onclick = () => {
                currentLesson = lesson;

                document.getElementById('lessonContent').style.display =
                    'block';

                document.getElementById('lessonTitle').textContent =
                    lesson.title;

                document.getElementById('lessonDescription').textContent =
                    lesson.content;

                document.getElementById('lessonStatus').textContent =
                    completedLessons.includes(lesson.id)
                        ? 'Урок уже пройден!'
                        : 'Урок ещё не завершён.';
            };

            lessonsList.appendChild(button);
        });

    } catch (error) {
        document.getElementById('courseTitle').textContent =
            'Ошибка загрузки курса';

        document.getElementById('enrollButton').disabled = true;
        document.getElementById('completeLessonButton').disabled = true;
    }
}

// Запись на курс
document.getElementById('enrollButton').onclick = async () => {
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const response = await fetch(
            '/api/courses/' + courseId + '/enroll',
            {
                method: 'POST',
                headers
            }
        );

        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();

        document.getElementById('message').textContent =
            result.message;

    } catch (error) {
        document.getElementById('message').textContent =
            'Ошибка соединения с сервером';
    }
};

// Завершение урока
document.getElementById('completeLessonButton').onclick = async () => {
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    if (!currentLesson) return;

    const lessonId = currentLesson.id;

    try {
        const response = await fetch(
            '/api/lessons/' + lessonId + '/complete',
            {
                method: 'POST',
                headers
            }
        );

        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();

        if (response.ok && !completedLessons.includes(lessonId)) {
            completedLessons.push(lessonId);
        }

        if (currentLesson.id === lessonId) {
            document.getElementById('lessonStatus').textContent =
                result.message;
        }

    } catch (error) {
        document.getElementById('lessonStatus').textContent =
            'Ошибка сохранения прогресса';
    }
};

loadCourse();