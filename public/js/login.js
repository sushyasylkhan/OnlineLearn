const loginForm = document.getElementById('loginForm');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const result = await response.json();

        document.getElementById('message').textContent =
            result.message;

        if (response.ok) {
            localStorage.setItem('user', JSON.stringify(result.user));
            localStorage.setItem('token', result.token);

            window.location.href = 'dashboard.html';
        }

    } catch (error) {
        document.getElementById('message').textContent =
            'Ошибка соединения с сервером';
    }
});