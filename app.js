// Global variables
let currentUser = null;
let posts = [];
let currentSort = 'latest';
let searchQuery = '';
let filterImages = false;
let filterLiked = false;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const userData = localStorage.getItem('currentUser');
    if (!userData) {
        window.location.href = 'login.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    initializeApp();
});

function initializeApp() {
    // Set welcome message
    document.getElementById('welcomeMessage').textContent = `Welcome, ${currentUser.name}`;
    
    // Load posts from localStorage
    loadPosts();
    
    // Set up event listeners
    setupEventListeners();
    
    // Render posts
    renderPosts();
    
    // Initialize theme
    initializeTheme();
}

function setupEventListeners() {
    // Post form submission
    document.getElementById('postForm').addEventListener('submit', handlePostSubmit);
    
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Search input
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    // Sort buttons
    document.querySelectorAll('[data-sort]').forEach(btn => {
        btn.addEventListener('click', handleSort);
    });
    
    // Filter checkboxes
    document.getElementById('filterImages').addEventListener('change', handleFilterImages);
    document.getElementById('filterLiked').addEventListener('change', handleFilterLiked);
    
    // Image preview
    document.getElementById('postImage').addEventListener('input', handleImagePreview);
}

function handlePostSubmit(e) {
    e.preventDefault();
    
    const text = document.getElementById('postText').value.trim();
    const imageUrl = document.getElementById('postImage').value.trim();
    
    if (!text) {
        showToast('Please enter some text for your post', 'error');
        return;
    }
    
    // Create new post object
    const newPost = {
        id: Date.now(),
        user: currentUser.name,
        userId: currentUser.id,
        text: text,
        image: imageUrl || null,
        likes: 0,
        liked: false,
        createdAt: Date.now()
    };
    
    // Add to posts array at the beginning
    posts.unshift(newPost);
    
    // Save to localStorage
    savePosts();
    
    // Clear form
    document.getElementById('postForm').reset();
    document.getElementById('imagePreview').innerHTML = '';
    
    // Re-render posts
    renderPosts();
    
    showToast('Post created successfully!', 'success');
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

function toggleTheme() {
    const body = document.body;
    const themeToggle = document.getElementById('themeToggle');
    
    if (body.getAttribute('data-theme') === 'dark') {
        body.removeAttribute('data-theme');
        themeToggle.textContent = '🌙';
        localStorage.setItem('theme', 'light');
    } else {
        body.setAttribute('data-theme', 'dark');
        themeToggle.textContent = '☀️';
        localStorage.setItem('theme', 'dark');
    }
}

function initializeTheme() {
    const savedTheme = localStorage.getItem('theme');
    const themeToggle = document.getElementById('themeToggle');
    
    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.textContent = '☀️';
    }
}

function handleSearch(e) {
    searchQuery = e.target.value.toLowerCase();
    renderPosts();
}

function handleSort(e) {
    // Remove active class from all buttons
    document.querySelectorAll('[data-sort]').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active class to clicked button
    e.target.classList.add('active');
    
    currentSort = e.target.getAttribute('data-sort');
    renderPosts();
}

function handleFilterImages(e) {
    filterImages = e.target.checked;
    renderPosts();
}

function handleFilterLiked(e) {
    filterLiked = e.target.checked;
    renderPosts();
}

function handleImagePreview(e) {
    const imageUrl = e.target.value.trim();
    const previewContainer = document.getElementById('imagePreview');
    
    if (imageUrl) {
        previewContainer.innerHTML = `<img src="${imageUrl}" alt="Preview" onerror="this.style.display='none'">`;
    } else {
        previewContainer.innerHTML = '';
    }
}

function loadPosts() {
    // Clear all existing posts
    posts = [];
    localStorage.removeItem('posts');
}

function savePosts() {
    localStorage.setItem('posts', JSON.stringify(posts));
}

function renderPosts() {
    const container = document.getElementById('postsContainer');
    
    // Filter posts
    let filteredPosts = posts.filter(post => {
        // Search filter
        if (searchQuery && !post.text.toLowerCase().includes(searchQuery) && !post.user.toLowerCase().includes(searchQuery)) {
            return false;
        }
        
        // Image filter
        if (filterImages && !post.image) {
            return false;
        }
        
        // Liked filter
        if (filterLiked && !post.liked) {
            return false;
        }
        
        return true;
    });
    
    // Sort posts
    filteredPosts.sort((a, b) => {
        switch (currentSort) {
            case 'latest':
                return b.createdAt - a.createdAt;
            case 'oldest':
                return a.createdAt - b.createdAt;
            case 'most-liked':
                return b.likes - a.likes;
            default:
                return b.createdAt - a.createdAt;
        }
    });
    
    // Render posts
    if (filteredPosts.length === 0) {
        container.innerHTML = '<div class="no-posts">No posts found</div>';
        return;
    }
    
    container.innerHTML = filteredPosts.map(post => createPostHTML(post)).join('');
    
    // Add event listeners to post actions
    addPostEventListeners();
}

function createPostHTML(post) {
    const timeAgo = getTimeAgo(post.createdAt);
    // Check if user can edit/delete - either by userId or by username for old posts
    const canDelete = (post.userId === currentUser.id) || (post.user === currentUser.name);
    
    return `
        <div class="post" data-post-id="${post.id}">
            <div class="post-header">
                <div class="post-avatar">👤</div>
                <div class="post-user-info">
                    <div class="post-username">${post.user}</div>
                    <div class="post-time">${timeAgo}</div>
                </div>
            </div>
            <div class="post-content">
                <div class="post-text">${post.text}</div>
                ${post.image ? `<img src="${post.image}" alt="Post image" class="post-image" onerror="this.style.display='none'">` : ''}
            </div>
            <div class="post-actions">
                <button class="like-btn ${post.liked ? 'liked' : ''}" data-post-id="${post.id}">
                    ${post.liked ? '❤️' : '🤍'} ${post.likes}
                </button>
                ${canDelete ? `
                    <button class="edit-btn" data-post-id="${post.id}">✏️ Edit</button>
                    <button class="delete-btn" data-post-id="${post.id}">🗑️ Delete</button>
                ` : ''}
            </div>
        </div>
    `;
}

function addPostEventListeners() {
    // Like buttons
    document.querySelectorAll('.like-btn').forEach(btn => {
        btn.addEventListener('click', handleLike);
    });
    
    // Edit buttons (both in actions and header)
    document.querySelectorAll('.edit-btn, .edit-btn-header').forEach(btn => {
        btn.addEventListener('click', handleEdit);
    });
    
    // Delete buttons (both in actions and header)
    document.querySelectorAll('.delete-btn, .delete-btn-header').forEach(btn => {
        btn.addEventListener('click', handleDelete);
    });
}

function handleLike(e) {
    const postId = parseInt(e.target.getAttribute('data-post-id'));
    const post = posts.find(p => p.id === postId);
    
    if (post) {
        if (post.liked) {
            post.likes--;
            post.liked = false;
        } else {
            post.likes++;
            post.liked = true;
        }
        
        savePosts();
        renderPosts();
    }
}

function handleEdit(e) {
    const postId = parseInt(e.target.getAttribute('data-post-id'));
    const post = posts.find(p => p.id === postId);
    
    if (post) {
        const postElement = e.target.closest('.post');
        const postTextElement = postElement.querySelector('.post-text');
        const postImageElement = postElement.querySelector('.post-image');
        const actionsElement = postElement.querySelector('.post-actions');
        
        // Create edit form
        const editForm = document.createElement('div');
        editForm.className = 'edit-form';
        editForm.innerHTML = `
            <textarea class="edit-textarea" rows="3">${post.text}</textarea>
            <input type="url" class="edit-image-input" placeholder="Image URL (optional)" value="${post.image || ''}">
            <div class="edit-actions">
                <button class="btn btn-primary save-edit-btn" data-post-id="${postId}">Save</button>
                <button class="btn btn-secondary cancel-edit-btn" data-post-id="${postId}">Cancel</button>
            </div>
        `;
        
        // Replace post content with edit form
        const postContent = postElement.querySelector('.post-content');
        postContent.innerHTML = '';
        postContent.appendChild(editForm);
        
        // Hide actions
        actionsElement.style.display = 'none';
        
        // Add event listeners for save and cancel
        editForm.querySelector('.save-edit-btn').addEventListener('click', () => saveEdit(postId, editForm));
        editForm.querySelector('.cancel-edit-btn').addEventListener('click', () => cancelEdit(postId));
    }
}

function saveEdit(postId, editForm) {
    const newText = editForm.querySelector('.edit-textarea').value.trim();
    const newImage = editForm.querySelector('.edit-image-input').value.trim();
    
    if (!newText) {
        showToast('Post text cannot be empty', 'error');
        return;
    }
    
    const post = posts.find(p => p.id === postId);
    if (post) {
        post.text = newText;
        post.image = newImage || null;
        
        savePosts();
        renderPosts();
        showToast('Post updated successfully', 'success');
    }
}

function cancelEdit(postId) {
    renderPosts();
}

function handleDelete(e) {
    const postId = parseInt(e.target.getAttribute('data-post-id'));
    
    if (confirm('Are you sure you want to delete this post?')) {
        posts = posts.filter(p => p.id !== postId);
        savePosts();
        renderPosts();
        showToast('Post deleted successfully', 'success');
    }
}

function getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
        return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (minutes > 0) {
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else {
        return 'Just now';
    }
}

function showToast(message, type) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}