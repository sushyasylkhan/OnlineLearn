const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || 'null');

const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
};

const form = document.getElementById('courseForm');
const message = document.getElementById('message');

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

async function loadCourses() {
    const container = document.getElementById('adminCourses');

    try {
        const courses = await api('/api/courses');

        container.innerHTML = '';

        courses.forEach(course => {
            const card = document.createElement('div');
            card.className = 'admin-course';

            const title = document.createElement('h3');
            title.textContent = course.title;

            const description = document.createElement('p');
            description.textContent = course.description;

            const category = document.createElement('p');
            category.textContent = 'Категория: ' + course.category;

            const editButton = document.createElement('button');
            editButton.textContent = 'Редактировать';
            editButton.onclick = () => editCourse(course);

            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'Удалить';
            deleteButton.className = 'delete-button';
            deleteButton.onclick = () => deleteCourse(course.id);

            card.append(
                title,
                description,
                category,
                editButton,
                deleteButton
            );
const lessonsButton = document.createElement('button');

lessonsButton.textContent = 'Управление уроками';

lessonsButton.onclick = () => {
    window.location.href = 'admin-lessons.html?id=' + course.id;
};

card.appendChild(lessonsButton);
            container.appendChild(card);
        });

    } catch (error) {
        message.textContent = error.message;
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();

    const id = document.getElementById('courseId').value;

    const course = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        category: document.getElementById('category').value,
        image: document.getElementById('image').value || '📚'
    };

    try {
        const result = await api(
            id ? '/api/courses/' + id : '/api/courses',
            {
                method: id ? 'PUT' : 'POST',
                body: JSON.stringify(course)
            }
        );

        resetForm();
        message.textContent = result.message;

        await loadCourses();

    } catch (error) {
        message.textContent = error.message;
    }
});

function editCourse(course) {
    document.getElementById('courseId').value = course.id;
    document.getElementById('title').value = course.title;
    document.getElementById('description').value = course.description;
    document.getElementById('category').value = course.category;
    document.getElementById('image').value = course.image || '';

    document.getElementById('formTitle').textContent =
        'Редактировать курс';

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteCourse(id) {
    if (!confirm('Удалить курс вместе с уроками и прогрессом?')) {
        return;
    }

    try {
        const result = await api('/api/courses/' + id, {
            method: 'DELETE'
        });

        message.textContent = result.message;

        await loadCourses();

    } catch (error) {
        message.textContent = error.message;
    }
}

function resetForm() {
    form.reset();

    document.getElementById('courseId').value = '';

    document.getElementById('formTitle').textContent =
        'Добавить курс';
}

document.getElementById('cancelButton').onclick = resetForm;

if (!token || !user || user.role !== 'admin') {
    window.location.replace('login.html');
} else {
    loadCourses();
}