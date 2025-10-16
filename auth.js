// Authentication JavaScript Handler

// Check if Supabase is configured
function isSupabaseConfigured() {
    return supabaseClient && 
           SUPABASE_URL !== 'https://your-project-id.supabase.co' && 
           SUPABASE_ANON_KEY !== 'your-anon-key-here';
}

// Show configuration error
function showConfigurationError() {
    showError('errorMessage', '⚠️ Supabase credentials not configured. Please update config.js with your Supabase Project URL and Anon Key. See README.md for instructions.');
}

// Show error message
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
        setTimeout(() => {
            errorElement.classList.remove('show');
        }, 5000);
    }
}

// Show success message
function showSuccess(elementId, message) {
    const successElement = document.getElementById(elementId);
    if (successElement) {
        successElement.textContent = message;
        successElement.classList.add('show');
        setTimeout(() => {
            successElement.classList.remove('show');
        }, 5000);
    }
}

// Clear messages
function clearMessages() {
    const errorElement = document.getElementById('errorMessage');
    const successElement = document.getElementById('successMessage');
    if (errorElement) {
        errorElement.classList.remove('show');
        errorElement.textContent = '';
    }
    if (successElement) {
        successElement.classList.remove('show');
        successElement.textContent = '';
    }
}

// Handle sign up
async function handleSignUp(e) {
    e.preventDefault();
    clearMessages();

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
        showConfigurationError();
        return;
    }

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const signupBtn = document.getElementById('signupBtn');

    // Validate passwords match
    if (password !== confirmPassword) {
        showError('errorMessage', 'Passwords do not match');
        return;
    }

    // Validate password length
    if (password.length < 6) {
        showError('errorMessage', 'Password must be at least 6 characters long');
        return;
    }

    // Disable button
    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating Account...';

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
        });

        if (error) {
            throw error;
        }

        // Store email for potential resend
        localStorage.setItem('pendingConfirmationEmail', email);

        // Show success message
        showSuccess('successMessage', 'Account created! Please check your email to confirm your account.');
        
        // Redirect to email confirmation page after 2 seconds
        setTimeout(() => {
            window.location.href = 'email-confirmation.html';
        }, 2000);

    } catch (error) {
        showError('errorMessage', error.message || 'Failed to create account');
        signupBtn.disabled = false;
        signupBtn.textContent = 'Create Account';
    }
}

// Handle sign in
async function handleSignIn(e) {
    e.preventDefault();
    clearMessages();

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
        showConfigurationError();
        return;
    }

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const signinBtn = document.getElementById('signinBtn');

    // Disable button
    signinBtn.disabled = true;
    signinBtn.textContent = 'Signing In...';

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            throw error;
        }

        // Redirect to dashboard
        window.location.href = 'dashboard.html';

    } catch (error) {
        showError('errorMessage', error.message || 'Failed to sign in');
        signinBtn.disabled = false;
        signinBtn.textContent = 'Sign In';
    }
}

// Handle password reset request
async function handleResetPassword(e) {
    e.preventDefault();
    clearMessages();

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
        showConfigurationError();
        return;
    }

    const email = document.getElementById('email').value;
    const resetBtn = document.getElementById('resetBtn');

    // Disable button
    resetBtn.disabled = true;
    resetBtn.textContent = 'Sending...';

    try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/reset-password.html',
        });

        if (error) {
            throw error;
        }

        showSuccess('successMessage', 'Password reset email sent! Please check your inbox.');
        document.getElementById('email').value = '';

    } catch (error) {
        showError('errorMessage', error.message || 'Failed to send reset email');
    } finally {
        resetBtn.disabled = false;
        resetBtn.textContent = 'Send Reset Link';
    }
}

// Handle sign out
async function handleSignOut() {
    try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
        
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Error signing out:', error);
        alert('Failed to sign out. Please try again.');
    }
}

// Check authentication status
async function checkAuth() {
    try {
        const { data: { session } } = await supabaseClient.auth.getSession();
        return session;
    } catch (error) {
        console.error('Error checking auth:', error);
        return null;
    }
}

// Protect dashboard page (redirect to signin if not authenticated)
async function protectPage() {
    const session = await checkAuth();
    if (!session) {
        window.location.href = 'signin.html';
    }
    return session;
}

// Redirect to dashboard if already authenticated (for auth pages)
async function redirectIfAuthenticated() {
    const session = await checkAuth();
    if (session) {
        window.location.href = 'dashboard.html';
    }
}

// Handle email confirmation from URL
async function handleEmailConfirmation() {
    // Check if there's a token hash in the URL
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get('access_token');
    const type = hashParams.get('type');

    if (accessToken && type === 'signup') {
        clearMessages();
        showSuccess('successMessage', 'Email confirmed successfully! You can now sign in.');
        
        // Clear the hash from URL
        history.replaceState(null, '', window.location.pathname);
        
        // Redirect to signin after 2 seconds
        setTimeout(() => {
            window.location.href = 'signin.html';
        }, 2000);
    }
}

// Resend confirmation email
async function resendConfirmationEmail(email) {
    clearMessages();
    
    const resendBtn = document.getElementById('resendBtn');
    if (resendBtn) {
        resendBtn.disabled = true;
        resendBtn.textContent = 'Sending...';
    }

    try {
        // Resend by attempting to sign up again
        const { error } = await supabaseClient.auth.signUp({
            email: email,
        });

        if (error && !error.message.includes('already registered')) {
            throw error;
        }

        showSuccess('successMessage', 'Confirmation email sent! Please check your inbox.');

    } catch (error) {
        showError('errorMessage', error.message || 'Failed to resend confirmation email');
    } finally {
        if (resendBtn) {
            resendBtn.disabled = false;
            resendBtn.textContent = 'Resend Confirmation Email';
        }
    }
}

// Initialize auth state listener
supabaseClient.auth.onAuthStateChange((event, session) => {
    console.log('Auth state changed:', event, session);
    
    // Handle different auth events
    if (event === 'SIGNED_IN') {
        console.log('User signed in');
    } else if (event === 'SIGNED_OUT') {
        console.log('User signed out');
    } else if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed');
    }
});
