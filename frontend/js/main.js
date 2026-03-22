import auth from './auth.js';

const API_URL = 'http://localhost:5000/api/rooms';

document.addEventListener('DOMContentLoaded', () => {
    const user = auth.getUser();
    const userInfo = document.getElementById('user-info');
    const roomGrid = document.getElementById('room-grid');
    const themeToggle = document.getElementById('theme-toggle');
    const createRoomModal = document.getElementById('create-room-modal');
    const openCreateModalBtn = document.getElementById('open-create-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const createRoomForm = document.getElementById('create-room-form');

    // Theme logic
    const currentTheme = localStorage.getItem('theme') || 'light';
    document.body.setAttribute('data-theme', currentTheme);
    themeToggle.innerHTML = currentTheme === 'light' ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';

    themeToggle.addEventListener('click', () => {
        const newTheme = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        themeToggle.innerHTML = newTheme === 'light' ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
    });

    // Auth state display
    if (user) {
        userInfo.innerHTML = `
            <span style="margin-right: 1rem; font-weight: 600;">${user.username}</span>
            <button id="logout-btn" class="btn" style="width: auto; padding: 0.5rem 1rem; font-size: 0.8rem; background-color: var(--secondary-color); color: var(--text-color);">Logout</button>
        `;
        document.getElementById('logout-btn').addEventListener('click', auth.logout);
    } else {
        userInfo.innerHTML = `
            <a href="login.html" class="btn" style="text-decoration: none; width: auto; padding: 0.5rem 1rem; margin-right: 0.5rem;">Login</a>
            <a href="signup.html" class="btn" style="text-decoration: none; width: auto; padding: 0.5rem 1rem; background-color: var(--secondary-color); color: var(--text-color);">Signup</a>
        `;
    }

    // Modal logic
    openCreateModalBtn.addEventListener('click', () => {
        if (!user) {
            window.location.href = 'login.html';
            return;
        }
        createRoomModal.style.display = 'flex';
    });

    closeModalBtn.addEventListener('click', () => {
        createRoomModal.style.display = 'none';
    });

    // Create Room
    createRoomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const roomName = document.getElementById('room-name').value;
        const topic = document.getElementById('room-topic').value;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ roomName, topic })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message);
            
            window.location.href = `chat.html?id=${data._id}`;
        } catch (err) {
            alert(err.message);
        }
    });

    // Load Rooms
    const loadRooms = async () => {
        try {
            const response = await fetch(API_URL);
            const rooms = await response.json();
            
            roomGrid.innerHTML = rooms.map(room => `
                <div class="room-card fade-in" onclick="window.location.href='chat.html?id=${room._id}'">
                    <h3>${room.roomName}</h3>
                    <p>${room.topic}</p>
                    <div class="meta">
                        <span>Created by ${room.createdBy.username}</span>
                        <span>${new Date(room.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
            `).join('') || '<div style="grid-column: 1/-1; text-align: center;">No active debates found. Start one!</div>';
        } catch (err) {
            roomGrid.innerHTML = `<div style="color: red;">Error loading rooms: ${err.message}</div>`;
        }
    };

    loadRooms();
});
