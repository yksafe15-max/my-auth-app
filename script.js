// Wait for everything to load
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, starting app...');
    
    // Wait a tiny bit to ensure Supabase is loaded
    setTimeout(initializeApp, 100);
});

// Email validation function
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Common functions
function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.textContent = message;
        messageDiv.className = type;
        messageDiv.style.display = 'block';
        
        if (type === 'success') {
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
        }
    }
}

function initializeApp() {
    // Check if Supabase is available
    if (typeof supabase === 'undefined') {
        console.error('❌ Supabase not loaded yet. Waiting...');
        setTimeout(initializeApp, 100);
        return;
    }

    console.log('✅ Supabase is available');
    
    // ==== USE YOUR ACTUAL CREDENTIALS ====
    const supabaseUrl = 'https://rxjjbcxhyygwqycsvhmw.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4ampiY3hoeXlnd3F5Y3N2aG13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MDc1NDUsImV4cCI6MjA3NjI4MzU0NX0.0PPm4SkzsRssoHkbnZNM17jcSQgfqiFr3OveMdPu-y4';
    
    const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

    console.log('✅ Supabase client created');

    // Now run the rest of your app
    startApplication(supabaseClient);
}

// Test storage connectivity
async function testStorage(supabase) {
    try {
        console.log('Testing storage connection...');
        
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            console.log('No user logged in for storage test');
            return false;
        }

        // Test list buckets
        const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
        if (bucketsError) {
            console.error('Bucket list error:', bucketsError);
            return false;
        }
        
        console.log('Available buckets:', buckets);
        
        // Check if avatars bucket exists
        const avatarsBucket = buckets.find(bucket => bucket.name === 'avatars');
        if (!avatarsBucket) {
            console.error('Avatars bucket not found!');
            return false;
        }
        
        console.log('Avatars bucket found:', avatarsBucket);
        return true;
        
    } catch (error) {
        console.error('Storage test failed:', error);
        return false;
    }
}

function startApplication(supabase) {
    console.log('🚀 Starting application...');

    // SIGNUP FORM - With email verification
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            console.log('Signing up:', email);

            // Basic email validation
            if (!isValidEmail(email)) {
                showMessage('Please enter a valid email address (e.g., user@example.com)', 'error');
                return;
            }

            if (password.length < 6) {
                showMessage('Password must be at least 6 characters', 'error');
                return;
            }

            try {
                const { data, error } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        emailRedirectTo: `${window.location.origin}/login.html`
                    }
                });

                if (error) {
                    console.error('Signup error:', error);
                    showMessage(error.message, 'error');
                } else {
                    console.log('Signup success:', data);
                    
                    if (data.user && data.user.identities && data.user.identities.length === 0) {
                        // User already exists
                        showMessage('An account with this email already exists', 'error');
                    } else {
                        // Success - show verification message
                        showMessage('✅ Signup successful! Please check your email for verification link. After verifying, you can login.', 'success');
                        signupForm.reset();
                        
                        // Optional: Redirect to a "check your email" page
                        setTimeout(() => {
                            window.location.href = 'check-email.html';
                        }, 3000);
                    }
                }
            } catch (err) {
                console.error('Unexpected error:', err);
                showMessage('An unexpected error occurred. Please try again.', 'error');
            }
        });
    }
    
    // LOGIN FORM - With email verification handling
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            console.log('Logging in:', email);

            const { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) {
                console.error('Login error:', error);
                
                // Handle specific email verification error
                if (error.message.includes('Email not confirmed')) {
                    showMessage('Please verify your email address before logging in. Check your inbox for the verification link.', 'error');
                } else {
                    showMessage(error.message, 'error');
                }
            } else {
                console.log('Login success:', data);
                showMessage('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            }
        });
    }

    // FORGOT PASSWORD FORM
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;

            if (!isValidEmail(email)) {
                showMessage('Please enter a valid email address', 'error');
                return;
            }

            try {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/reset-password.html`,
                });

                if (error) {
                    showMessage(error.message, 'error');
                } else {
                    showMessage('Password reset link sent! Check your email.', 'success');
                    forgotPasswordForm.reset();
                }
            } catch (err) {
                showMessage('An error occurred. Please try again.', 'error');
            }
        });
    }

    // RESET PASSWORD FORM
    const resetPasswordForm = document.getElementById('reset-password-form');
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;

            if (newPassword.length < 6) {
                showMessage('Password must be at least 6 characters', 'error');
                return;
            }

            if (newPassword !== confirmPassword) {
                showMessage('Passwords do not match', 'error');
                return;
            }

            try {
                const { error } = await supabase.auth.updateUser({
                    password: newPassword
                });

                if (error) {
                    showMessage(error.message, 'error');
                } else {
                    showMessage('Password updated successfully! Redirecting to login...', 'success');
                    
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 3000);
                }
            } catch (err) {
                showMessage('An error occurred. Please try again.', 'error');
            }
        });

        // Check session for reset password page
        async function checkResetSession() {
            const { data, error } = await supabase.auth.getSession();
            if (error || !data.session) {
                showMessage('Invalid or expired reset link. Please request a new password reset.', 'error');
                resetPasswordForm.style.display = 'none';
            }
        }
        
        checkResetSession();
    }

    // RESEND VERIFICATION FORM
    const resendVerificationForm = document.getElementById('resend-verification-form');
    if (resendVerificationForm) {
        resendVerificationForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;

            const { error } = await supabase.auth.resend({
                type: 'signup',
                email: email,
                options: {
                    emailRedirectTo: `${window.location.origin}/login.html`
                }
            });

            if (error) {
                showMessage(error.message, 'error');
            } else {
                showMessage('Verification email sent! Please check your inbox.', 'success');
            }
        });
    }

    // Check authentication and setup dashboard
    setupAuthCheck(supabase);
}

async function setupAuthCheck(supabase) {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        console.log('Current user:', user);
        
        // Redirect logic
        if (user && (window.location.pathname.includes('index.html') || 
                     window.location.pathname.includes('login.html'))) {
            window.location.href = 'dashboard.html';
            return;
        }
        
        if (!user && window.location.pathname.includes('dashboard.html')) {
            window.location.href = 'login.html';
            return;
        }

        // If we're on dashboard and user exists, load profile
        if (user && window.location.pathname.includes('dashboard.html')) {
            loadUserProfile(supabase);
        }

        // LOGOUT BUTTON
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                const { error } = await supabase.auth.signOut();
                if (!error) {
                    window.location.href = 'login.html';
                }
            });
        }
    } catch (error) {
        console.error('Auth check error:', error);
    }
}

async function loadUserProfile(supabase) {
    try {
        // Test storage connectivity first
        console.log('Testing storage connection before loading profile...');
        await testStorage(supabase);

        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
            const { data: profile, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();
                
            if (error) {
                console.error('Error fetching profile:', error);
                return;
            }

            console.log('User profile:', profile);
            
            // Update dashboard with profile info
            if (document.getElementById('profile-email')) {
                document.getElementById('profile-email').textContent = profile.email || 'Not set';
                document.getElementById('profile-username').textContent = profile.username || 'Not set';
                document.getElementById('profile-fullname').textContent = profile.full_name || 'Not set';
                document.getElementById('profile-bio').textContent = profile.bio || 'Not set';
                document.getElementById('profile-website').textContent = profile.website || 'Not set';
                document.getElementById('profile-location').textContent = profile.location || 'Not set';
                document.getElementById('profile-created').textContent = 
                    new Date(profile.created_at).toLocaleDateString();
                
                // Load avatar
                const avatarImage = document.getElementById('avatar-image');
                const avatarPlaceholder = document.getElementById('avatar-placeholder');
                const avatarRemoveBtn = document.getElementById('avatar-remove-btn');
                loadAvatar(profile, avatarImage, avatarPlaceholder, avatarRemoveBtn);
                
                // Pre-fill form
                if (document.getElementById('username')) {
                    document.getElementById('username').value = profile.username || '';
                    document.getElementById('full_name').value = profile.full_name || '';
                    document.getElementById('bio').value = profile.bio || '';
                    document.getElementById('website').value = profile.website || '';
                    document.getElementById('location').value = profile.location || '';
                }
            }

            // Setup avatar upload functionality
            setupAvatarUpload(supabase);

            // PROFILE UPDATE FORM
            const profileForm = document.getElementById('profile-form');
            if (profileForm) {
                profileForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    
                    const updates = {
                        username: document.getElementById('username').value,
                        full_name: document.getElementById('full_name').value,
                        bio: document.getElementById('bio').value,
                        website: document.getElementById('website').value,
                        location: document.getElementById('location').value,
                        updated_at: new Date().toISOString()
                    };
                    
                    const { error } = await supabase
                        .from('profiles')
                        .update(updates)
                        .eq('id', user.id);
                    
                    if (error) {
                        showMessage('Error updating profile: ' + error.message, 'error');
                    } else {
                        showMessage('Profile updated successfully!', 'success');
                        // Reload profile to show updated data
                        setTimeout(() => {
                            loadUserProfile(supabase);
                        }, 500);
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

// Avatar upload functionality
function setupAvatarUpload(supabase) {
    const avatarUpload = document.getElementById('avatar-upload');
    const avatarUploadBtn = document.getElementById('avatar-upload-btn');
    const avatarRemoveBtn = document.getElementById('avatar-remove-btn');
    const avatarImage = document.getElementById('avatar-image');
    const avatarPlaceholder = document.getElementById('avatar-placeholder');
    const avatarMessage = document.getElementById('avatar-message');

    // Trigger file input when upload button is clicked
    avatarUploadBtn.addEventListener('click', () => {
        avatarUpload.click();
    });

    // Handle file selection
    avatarUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            await uploadAvatar(supabase, file, avatarImage, avatarPlaceholder, avatarMessage, avatarRemoveBtn);
        }
    });

    // Handle avatar removal
    avatarRemoveBtn.addEventListener('click', async () => {
        await removeAvatar(supabase, avatarImage, avatarPlaceholder, avatarMessage, avatarRemoveBtn);
    });
}

// Upload avatar to Supabase Storage - FIXED VERSION
async function uploadAvatar(supabase, file, avatarImage, avatarPlaceholder, avatarMessage, avatarRemoveBtn) {
    try {
        avatarMessage.textContent = 'Uploading...';
        avatarMessage.style.color = '#6c757d';

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            avatarMessage.textContent = 'You must be logged in to upload images';
            avatarMessage.style.color = '#dc3545';
            return;
        }

        // Check file size (max 2MB for better compatibility)
        if (file.size > 2 * 1024 * 1024) {
            avatarMessage.textContent = 'Image must be less than 2MB';
            avatarMessage.style.color = '#dc3545';
            return;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
            avatarMessage.textContent = 'Please select an image file (JPEG, PNG, etc.)';
            avatarMessage.style.color = '#dc3545';
            return;
        }

        // Create unique file name with user folder
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        console.log('Uploading file to path:', filePath);

        // Upload to Supabase Storage with proper options
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: true
            });

        if (uploadError) {
            console.error('Upload error details:', uploadError);
            
            // More specific error messages
            if (uploadError.message.includes('bucket')) {
                avatarMessage.textContent = 'Storage bucket not configured. Please check Supabase storage settings.';
            } else if (uploadError.message.includes('JWT')) {
                avatarMessage.textContent = 'Authentication error. Please try logging out and back in.';
            } else {
                avatarMessage.textContent = 'Upload failed: ' + uploadError.message;
            }
            avatarMessage.style.color = '#dc3545';
            return;
        }

        console.log('Upload successful:', uploadData);

        // Get public URL - FIXED: Don't duplicate 'avatars' in path
        const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);

        console.log('Public URL:', publicUrl);

        // Update profile with avatar URL
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: publicUrl })
            .eq('id', user.id);

        if (updateError) {
            console.error('Update error:', updateError);
            avatarMessage.textContent = 'Failed to update profile: ' + updateError.message;
            avatarMessage.style.color = '#dc3545';
            
            // Try to delete the uploaded file since profile update failed
            await supabase.storage.from('avatars').remove([filePath]);
            return;
        }

        // Update UI - Add cache busting to force image reload
        const cacheBustUrl = publicUrl + '?t=' + new Date().getTime();
        avatarImage.src = cacheBustUrl;
        avatarImage.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
        avatarRemoveBtn.style.display = 'inline-block';
        avatarMessage.textContent = 'Avatar updated successfully!';
        avatarMessage.style.color = '#28a745';

        console.log('Avatar upload completed successfully');

    } catch (error) {
        console.error('Avatar upload unexpected error:', error);
        avatarMessage.textContent = 'An unexpected error occurred: ' + error.message;
        avatarMessage.style.color = '#dc3545';
    }
}

// Remove avatar - FIXED VERSION
async function removeAvatar(supabase, avatarImage, avatarPlaceholder, avatarMessage, avatarRemoveBtn) {
    try {
        avatarMessage.textContent = 'Removing...';
        avatarMessage.style.color = '#6c757d';

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // First get the current avatar URL to delete from storage
        const { data: profile } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', user.id)
            .single();

        // If there's an avatar URL, extract the path and delete from storage
        if (profile && profile.avatar_url) {
            try {
                // Extract file path from URL
                const urlParts = profile.avatar_url.split('/');
                const filePath = urlParts.slice(urlParts.indexOf('avatars') + 1).join('/');
                
                if (filePath) {
                    await supabase.storage.from('avatars').remove([filePath]);
                    console.log('Deleted file from storage:', filePath);
                }
            } catch (storageError) {
                console.warn('Could not delete from storage, but continuing:', storageError);
            }
        }

        // Update profile to remove avatar URL
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: null })
            .eq('id', user.id);

        if (updateError) {
            console.error('Remove error:', updateError);
            avatarMessage.textContent = 'Failed to remove avatar: ' + updateError.message;
            avatarMessage.style.color = '#dc3545';
            return;
        }

        // Update UI
        avatarImage.style.display = 'none';
        avatarPlaceholder.style.display = 'flex';
        avatarRemoveBtn.style.display = 'none';
        avatarMessage.textContent = 'Avatar removed successfully';
        avatarMessage.style.color = '#28a745';

    } catch (error) {
        console.error('Avatar remove error:', error);
        avatarMessage.textContent = 'An unexpected error occurred: ' + error.message;
        avatarMessage.style.color = '#dc3545';
    }
}

// Load avatar when profile loads - FIXED VERSION
function loadAvatar(profile, avatarImage, avatarPlaceholder, avatarRemoveBtn) {
    if (profile.avatar_url) {
        // Add cache busting to prevent cached image issues
        const cacheBustUrl = profile.avatar_url + '?t=' + new Date().getTime();
        avatarImage.src = cacheBustUrl;
        avatarImage.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
        avatarRemoveBtn.style.display = 'inline-block';
        
        // Handle image loading errors
        avatarImage.onerror = function() {
            console.error('Failed to load avatar image:', profile.avatar_url);
            avatarImage.style.display = 'none';
            avatarPlaceholder.style.display = 'flex';
        };
        
        // Handle successful image load
        avatarImage.onload = function() {
            console.log('Avatar image loaded successfully');
        };
    } else {
        avatarImage.style.display = 'none';
        avatarPlaceholder.style.display = 'flex';
        avatarRemoveBtn.style.display = 'none';
    }
}