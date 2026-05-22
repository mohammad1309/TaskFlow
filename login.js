document.addEventListener('DOMContentLoaded', () => {
    // --- Instant Session Check ---
    const token = localStorage.getItem('tf_token');
    if (token) {
        window.location.replace('index.html');
        return;
    }

    const authCard = document.getElementById('auth-view');
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const toSignupLink = document.getElementById('to-signup');

    // Auto-focus username on load
    usernameInput.focus();

    // --- Password Visibility Toggle ---
    togglePasswordBtn.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);

        const eyeOpen = togglePasswordBtn.querySelector('.eye-open');
        const eyeClosed = togglePasswordBtn.querySelector('.eye-closed');

        if (type === 'text') {
            eyeOpen.style.display = 'none';
            eyeClosed.style.display = 'block';
        } else {
            eyeOpen.style.display = 'block';
            eyeClosed.style.display = 'none';
        }
    });

    // --- Error Card Shake Animation ---
    function triggerShake() {
        authCard.classList.add('shake');
        setTimeout(() => {
            authCard.classList.remove('shake');
        }, 400);
    }

    // --- Form Submission Handling ---
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.style.display = 'none';

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        if (!username || !password) {
            loginError.textContent = 'Please fill in all fields.';
            loginError.style.display = 'flex';
            triggerShake();
            return;
        }

        try {
            // Note: Using relative path so it automatically targets correct port/domain
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            let data;
            try {
                data = await response.json();
            } catch (e) {
                data = {};
            }

            if (!response.ok) {
                throw new Error(data.error || 'Invalid username or password.');
            }

            // Save Session State
            localStorage.setItem('tf_token', data.token);
            localStorage.setItem('tf_user', data.username);

            // Play elegant exit transition before redirecting
            authCard.classList.remove('card-enter-left');
            authCard.classList.add('card-exit-left');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 350);

        } catch (err) {
            triggerShake();
            loginError.textContent = err.message;
            loginError.style.display = 'flex';
        }
    });

    // --- Transition to Signup ---
    toSignupLink.addEventListener('click', (e) => {
        e.preventDefault();

        // Remove entrance animation class, trigger beautiful slide-out exit
        authCard.classList.remove('card-enter-left');
        authCard.classList.add('card-exit-left');

        setTimeout(() => {
            window.location.href = 'signup.html';
        }, 350);
    });
});
