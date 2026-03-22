import auth from './auth.js';

document.addEventListener('DOMContentLoaded', async () => {
    const user = auth.checkAuth();
    const roomId = new URLSearchParams(window.location.search).get('id');
    if (!roomId) window.location.href = 'index.html';

    const socket = io();
    const messageForm = document.getElementById('chat-form');
    const messageInput = document.getElementById('chat-input');
    const messagesContainer = document.getElementById('messages-container');
    const roomNameHeader = document.getElementById('current-room-name');
    const roomTopicHeader = document.getElementById('current-room-topic');
    const summarizeBtn = document.getElementById('summarize-btn');
    const statUsers = document.getElementById('stat-users');
    const statMessages = document.getElementById('stat-messages');
    const sentimentBar = document.getElementById('sentiment-bar');
    const aiSummaryCard = document.getElementById('ai-summary-card');
    const aiSummaryText = document.getElementById('ai-summary-text');

    // Fetch room details
    try {
        const roomResponse = await fetch(`/api/rooms/${roomId}`);
        const room = await roomResponse.json();
        roomNameHeader.textContent = room.roomName;
        roomTopicHeader.textContent = `Topic: ${room.topic}`;
    } catch (err) {
        console.error('Error fetching room:', err);
    }

    // Join room
    socket.emit('joinRoom', { roomId, username: user.username });

    // Load initial messages
    try {
        const messagesResponse = await fetch(`/api/messages/${roomId}`);
        const messages = await messagesResponse.json();
        messages.forEach(msg => appendMessage(msg));
        scrollToBottom();
    } catch (err) {
        console.error('Error fetching messages:', err);
    }

    // Handle incoming messages
    socket.on('message', (msg) => {
        appendMessage(msg);
        scrollToBottom();
    });

    // Handle room stats update
    socket.on('roomStats', (stats) => {
        statUsers.textContent = stats.activeUsers;
        statMessages.textContent = stats.totalMessages;
        
        const { positive, negative, neutral } = stats.sentimentCounts;
        const total = positive + negative + neutral || 1;
        
        sentimentBar.innerHTML = `
            <div class="sentiment-pos" style="width: ${(positive/total)*100}%"></div>
            <div class="sentiment-neu" style="width: ${(neutral/total)*100}%"></div>
            <div class="sentiment-neg" style="width: ${(negative/total)*100}%"></div>
        `;
    });

    // Send message
    messageForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const message = messageInput.value.trim();
        if (!message) return;

        socket.emit('chatMessage', {
            roomId,
            userId: user._id,
            username: user.username,
            message
        });

        messageInput.value = '';
        messageInput.focus();
    });

    // Summarize debate
    summarizeBtn.addEventListener('click', async () => {
        summarizeBtn.disabled = true;
        summarizeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
        
        try {
            // We'll create a new API endpoint for summarization
            const response = await fetch(`/api/messages/${roomId}/summarize`, {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await response.json();
            
            aiSummaryCard.style.display = 'block';
            aiSummaryText.textContent = data.summary;
            scrollToBottom();
        } catch (err) {
            alert('Failed to generate summary.');
        } finally {
            summarizeBtn.disabled = false;
            summarizeBtn.innerHTML = '<i class="fas fa-robot"></i> Summarize';
        }
    });

    function appendMessage(msg) {
        const div = document.createElement('div');
        div.classList.add('message', 'fade-in');
        
        if (msg.system) {
            div.classList.add('system');
            div.textContent = msg.message;
        } else if (msg.isAI) {
            div.classList.add('ai');
            div.innerHTML = `
                <div class="msg-info">
                    <span>${msg.username}</span>
                    <span>${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div class="msg-text">${msg.message}</div>
            `;
        } else {
            div.classList.add(msg.username === user.username ? 'self' : 'other');
            div.innerHTML = `
                <div class="msg-info">
                    <span>${msg.username}</span>
                    <span>${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div class="msg-text">${msg.message}</div>
            `;
        }
        
        messagesContainer.appendChild(div);
    }

    function scrollToBottom() {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
});
