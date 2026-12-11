const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || 'null');

const courseId = new URLSearchParams(
    window.location.search
).get('id');

const form = document.getElementById('lessonForm');
const message = document.getElementById('message');

const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
};

async function api(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Ошибка сервера');
    }

    return data;
}

async function loadLessons() {
    try {
        const course = await api('/api/courses/' + courseId);

        document.getElementById('courseTitle').textContent =
            course.title;

        const list = document.getElementById('lessonsList');

        list.innerHTML = '';

        course.lessons.forEach(lesson => {
            const card = document.createElement('div');
            card.className = 'lesson-card';

            const title = document.createElement('h3');
            title.textContent =
                lesson.position + '. ' + lesson.title;

            const content = document.createElement('p');
            content.textContent = lesson.content;

            const edit = document.createElement('button');
            edit.textContent = 'Редактировать';
            edit.onclick = () => editLesson(lesson);

            const remove = document.createElement('button');
            remove.textContent = 'Удалить';
            remove.className = 'delete-button';
            remove.onclick = () => deleteLesson(lesson.id);

            card.append(title, content, edit, remove);

            list.appendChild(card);
        });

    } catch (error) {
        message.textContent = error.message;
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();

    const id = document.getElementById('lessonId').value;

    const lesson = {
        title: document.getElementById('title').value,
        content: document.getElementById('content').value,
        position: Number(
            document.getElementById('position').value
        )
    };

    try {
        const result = await api(
            id
                ? '/api/lessons/' + id
                : '/api/courses/' + courseId + '/lessons',
            {
                method: id ? 'PUT' : 'POST',
                body: JSON.stringify(lesson)
            }
        );

        resetForm();

        message.textContent = result.message;

        await loadLessons();

    } catch (error) {
        message.textContent = error.message;
    }
});

function editLesson(lesson) {
    document.getElementById('lessonId').value = lesson.id;
    document.getElementById('title').value = lesson.title;
    document.getElementById('content').value = lesson.content;
    document.getElementById('position').value = lesson.position;

    document.getElementById('formTitle').textContent =
        'Редактировать урок';

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteLesson(id) {
    if (!confirm('Удалить урок и связанный с ним прогресс?')) return;

    try {
        const result = await api('/api/lessons/' + id, {
            method: 'DELETE'
        });

        message.textContent = result.message;

        await loadLessons();

    } catch (error) {
        message.textContent = error.message;
    }
}

function resetForm() {
    form.reset();

    document.getElementById('lessonId').value = '';

    document.getElementById('formTitle').textContent =
        'Добавить урок';
}

document.getElementById('cancelButton').onclick = resetForm;

if (!token || !user || user.role !== 'admin') {
    window.location.replace('login.html');
} else if (!courseId) {
    window.location.replace('admin.html');
} else {
    loadLessons();
}