const token = localStorage.getItem('token');
const userData = localStorage.getItem('user');

if (!token || !userData) {
    window.location.href = 'login.html';
} else {
    const user = JSON.parse(userData);

    document.getElementById('username').textContent =
        user.username;

    document.getElementById('email').textContent =
        user.email;

    loadMyCourses();
}

async function loadMyCourses() {
    const myCourses = document.getElementById('myCourses');

    try {
        const response = await fetch('/api/my-courses', {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Ошибка загрузки');
        }

        const courses = await response.json();

        myCourses.innerHTML = '';

        if (courses.length === 0) {
            myCourses.innerHTML = `
                <div class="course-card">
                    <h3>Вы пока не записаны на курсы</h3>
                    <p>Выберите интересующий вас курс.</p>
                    <a href="courses.html">Посмотреть курсы</a>
                </div>
            `;
            return;
        }

        courses.forEach(course => {
            const total = Number(course.totalLessons);
            const completed = Number(course.completedLessons);

            const progress = total > 0
                ? Math.round(completed / total * 100)
                : 0;

            const card = document.createElement('div');
            card.className = 'course-card';

            card.innerHTML = `
                <h3></h3>
                <p class="description"></p>

                <p>Прогресс обучения: ${progress}%</p>

                <div style="
                    width:100%;
                    height:12px;
                    background:#ddd;
                    border-radius:10px;
                    overflow:hidden;
                    margin:10px 0;
                ">
                    <div style="
                        width:${progress}%;
                        height:100%;
                        background:#28a745;
                        border-radius:10px;
                    "></div>
                </div>

                <p>Пройдено ${completed} из ${total} уроков</p>

                <a class="course-link">Перейти к курсу</a>
            `;

            card.querySelector('h3').textContent =
                course.title;

            card.querySelector('.description').textContent =
                course.description;

            card.querySelector('.course-link').href =
                'course.html?id=' + course.id;

            myCourses.appendChild(card);
        });

    } catch (error) {
        myCourses.textContent = 'Ошибка загрузки курсов';
    }
}

document.getElementById('logout').onclick = (event) => {
    event.preventDefault();

    localStorage.removeItem('user');
    localStorage.removeItem('token');

    window.location.href = 'login.html';
};
if (token && userData) {
    const currentUser = JSON.parse(userData);

    if (currentUser.role === 'admin') {
        const adminLink = document.createElement('a');

        adminLink.href = 'admin.html';
        adminLink.textContent = 'Панель администратора';

        document.querySelector('.navigation')
            .prepend(adminLink);
    }
}