document.addEventListener('DOMContentLoaded', () => {
    // --- Instant Session Check ---
    const token = localStorage.getItem('tf_token');
    if (token) {
        window.location.replace('index.html');
        return;
    }

    const authCard = document.getElementById('auth-view');
    const signupForm = document.getElementById('signup-form');
    const usernameInput = document.getElementById('signup-username');
    const emailInput = document.getElementById('signup-email');
    const passwordInput = document.getElementById('signup-password');
    const signupError = document.getElementById('signup-error');
    const usernameMsg = document.getElementById('username-msg');
    const emailMsg = document.getElementById('email-msg');
    const passwordMsg = document.getElementById('password-msg');
    const passwordStrength = document.getElementById('password-strength');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const toLoginLink = document.getElementById('to-login');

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

    // --- Validation Helpers ---
    const emailRegex = /^[\\w-.]+@([\\w-]+\\.)+(gmail|outlook|yahoo)\\.com$/i;
    const usernameBlacklist = ['admin', 'user', 'test', 'ayan123', 'guest', 'root'];
    const usernameRegex = /^[A-Za-z0-9_]+$/;
    function isValidEmail(email) {
        return emailRegex.test(email);
    }
    function isValidUsername(name) {
        const trimmed = name.trim();
        if (trimmed.length < 4) return false;
        if (!usernameRegex.test(trimmed)) return false;
        if (usernameBlacklist.includes(trimmed.toLowerCase())) return false;
        return true;
    }
    function evaluatePasswordStrength(pwd) {
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[a-z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[!@#$%^&*(),.?\":{}|<>]/.test(pwd)) score++;
        return Math.min(score, 4);
    }
    function updateStrengthMeter(score) {
        const bars = passwordStrength.querySelectorAll('.strength-bar');
        bars.forEach((bar, idx) => {
            if (idx < score) {
                bar.classList.add('active');
            } else {
                bar.classList.remove('active');
            }
        });
    }

    // Real-time validation listeners
    usernameInput.addEventListener('input', async () => {
        const name = usernameInput.value.trim();
        if (!isValidUsername(name)) {
            usernameMsg.textContent = 'Invalid username.';
            usernameMsg.className = 'validation-msg invalid';
            return;
        }
        // Check availability via backend
        try {
            const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(name)}`);
            const data = await res.json();
            if (data.available) {
                usernameMsg.textContent = data.message;
                usernameMsg.className = 'validation-msg valid';
            } else {
                usernameMsg.textContent = data.message;
                usernameMsg.className = 'validation-msg invalid';
            }
        } catch (e) {
            usernameMsg.textContent = 'Error checking username.';
            usernameMsg.className = 'validation-msg invalid';
        }
    });

    emailInput.addEventListener('input', () => {
        const email = emailInput.value.trim();
        if (isValidEmail(email)) {
            emailMsg.textContent = 'Valid email.';
            emailMsg.className = 'validation-msg valid';
        } else {
            emailMsg.textContent = 'Invalid email format.';
            emailMsg.className = 'validation-msg invalid';
        }
    });

    passwordInput.addEventListener('input', () => {
        const pwd = passwordInput.value;
        const score = evaluatePasswordStrength(pwd);
        updateStrengthMeter(score);
        if (score < 4) {
            passwordMsg.textContent = 'Weak password.';
            passwordMsg.className = 'validation-msg invalid';
        } else {
            passwordMsg.textContent = 'Strong password.';
            passwordMsg.className = 'validation-msg valid';
        }
    });

    // --- Form Submission Handling ---
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        signupError.style.display = 'none';

        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        // Front-end validation
        if (!username || !email || !password) {
            signupError.textContent = 'Please fill in all fields.';
            signupError.style.display = 'flex';
            triggerShake();
            return;
        }
        if (!isValidUsername(username)) {
            signupError.textContent = 'Invalid username.';
            signupError.style.display = 'flex';
            triggerShake();
            return;
        }
        if (!isValidEmail(email)) {
            signupError.textContent = 'Invalid email.';
            signupError.style.display = 'flex';
            triggerShake();
            return;
        }
        if (evaluatePasswordStrength(password) < 4) {
            signupError.textContent = 'Password does not meet strength requirements.';
            signupError.style.display = 'flex';
            triggerShake();
            return;
        }

        try {
            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });

            let data;
            try {
                data = await response.json();
            } catch (e) {
                data = {};
            }
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to create account.');
            }

            // Save Session State and auto-login
            localStorage.setItem('tf_token', data.token);
            localStorage.setItem('tf_user', data.username);

            // Play elegant exit transition before redirecting
            authCard.classList.remove('card-enter-right');
            authCard.classList.add('card-exit-right');
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 350);

        } catch (err) {
            triggerShake();
            signupError.textContent = err.message;
            signupError.style.display = 'flex';
        }
    });

    // --- Transition to Login ---
    toLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Remove entrance animation class, trigger beautiful slide-out exit
        authCard.classList.remove('card-enter-right');
        authCard.classList.add('card-exit-right');
        
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 350);
    });
});
