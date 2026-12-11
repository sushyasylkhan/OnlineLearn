document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('catalogGrid');
    const search = document.getElementById('courseSearch');
    const noMessage = document.getElementById('noCoursesMessage');

    if (!grid) return;

    try {
        const response = await fetch('/api/courses');

        if (!response.ok) {
            throw new Error('Ошибка загрузки');
        }

        const courses = await response.json();

        function renderCourses(items) {
            grid.innerHTML = '';

            items.forEach(course => {
                const card = document.createElement('div');
                card.className = 'course-card catalog-card';

                card.innerHTML = `
                    <div class="catalog-icon"></div>
                    <span class="course-category"></span>
                    <h3></h3>
                    <p></p>
                    <div class="catalog-card-bottom">
                        <span></span>
                        <button>Подробнее →</button>
                    </div>
                `;

                card.querySelector('.catalog-icon').textContent =
                    course.image || '📚';

                card.querySelector('.course-category').textContent =
                    course.category;

                card.querySelector('h3').textContent =
                    course.title;

                card.querySelector('p').textContent =
                    course.description;

                card.querySelector('.catalog-card-bottom span').textContent =
                    course.totalLessons + ' уроков';

                card.querySelector('button').onclick = () => {
                    window.location.href = 'course.html?id=' + course.id;
                };

                grid.appendChild(card);
            });

            const count = document.querySelector('.catalog-count');

            if (count) {
                count.textContent = 'Курсов: ' + items.length;
            }

            if (noMessage) {
                noMessage.style.display =
                    items.length === 0 ? 'block' : 'none';
            }
        }

        renderCourses(courses);

        if (search) {
            search.addEventListener('input', () => {
                const text = search.value.toLowerCase().trim();

                renderCourses(courses.filter(course =>
                    course.title.toLowerCase().includes(text)
                ));
            });
        }

    } catch (error) {
        grid.textContent = 'Ошибка загрузки курсов';
    }
});