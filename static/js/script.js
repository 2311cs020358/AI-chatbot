// DOM Elements
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messagesContainer = document.getElementById('messages');
const welcomeScreen = document.getElementById('welcomeScreen');
const newChatBtn = document.getElementById('newChatBtn');
const chatContainer = document.getElementById('chatContainer');
const chatHistory = document.getElementById('chatHistory');

let currentConversationId = null;

// Configure marked for markdown parsing
marked.setOptions({
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
    },
    breaks: true,
    gfm: true
});

// Auto-resize textarea
messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 200) + 'px';
    sendBtn.disabled = !this.value.trim();
});

// Send message on Enter (Shift+Enter for new line)
messageInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (this.value.trim()) {
            sendMessage();
        }
    }
});

// Send button click
sendBtn.addEventListener('click', sendMessage);

// New chat button
newChatBtn.addEventListener('click', startNewChat);

// Use suggestion
function useSuggestion(text) {
    messageInput.value = text;
    messageInput.dispatchEvent(new Event('input'));
    sendMessage();
}

// Send message
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message) return;

    // Hide welcome screen and show messages
    welcomeScreen.style.display = 'none';
    messagesContainer.classList.add('active');

    // Add user message to UI
    addMessage(message, 'user');

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    sendBtn.disabled = true;

    // Add typing indicator
    const typingId = addTypingIndicator();

    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                message,
                conversation_id: currentConversationId
            })
        });

        const data = await response.json();

        // Remove typing indicator
        removeTypingIndicator(typingId);

        if (data.error) {
            addMessage('Sorry, an error occurred: ' + data.error, 'assistant');
            if (data.error.includes("Session not found") || data.error.includes("Login")) {
                 window.location.href = '/login';
            }
        } else {
            addMessage(data.response, 'assistant');
            if (currentConversationId !== data.conversation_id) {
                currentConversationId = data.conversation_id;
                loadConversations(); // Reload history to show new chat
            }
        }
    } catch (error) {
        removeTypingIndicator(typingId);
        addMessage('Sorry, failed to connect to the server. Please try again.', 'assistant');
    }

    // Scroll to bottom
    scrollToBottom();
}

// Start new chat
async function startNewChat() {
    currentConversationId = null;
    messagesContainer.innerHTML = '';
    messagesContainer.classList.remove('active');
    welcomeScreen.style.display = 'flex';
    messageInput.focus();
    loadConversations();
    
    // Update URL without reloading (optional)
    history.pushState(null, '', '/');
}

// Load conversation history
async function loadConversations() {
    try {
        const response = await fetch('/get-history');
        const data = await response.json();
        
        chatHistory.innerHTML = '';
        
        if (data.conversations && data.conversations.length > 0) {
            data.conversations.forEach(conv => {
                const item = document.createElement('div');
                item.className = 'history-item';
                if (currentConversationId === conv.id) {
                    item.classList.add('active');
                }
                item.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    <span>${escapeHtml(conv.title)}</span>
                `;
                item.onclick = () => loadConversation(conv.id);
                chatHistory.appendChild(item);
            });
        } else {
             chatHistory.innerHTML = '<div style="padding: 10px; color: #8e8ea0; font-size: 0.8rem;">No history yet</div>';
        }
    } catch (error) {
        console.error('Failed to load history:', error);
    }
}

// Load specific conversation
async function loadConversation(id) {
    if (id === currentConversationId) return;
    
    currentConversationId = id;
    
    // Update active state in sidebar
    document.querySelectorAll('.history-item').forEach(item => {
        item.classList.remove('active');
        if (item.querySelector('span').textContent === id) { // This check is weak, better ID check
             // Actually, recreating list is safer or adding data-id attributes
        }
    });

    // Better way: Re-render list or just find by index if order matches
    // For now, let's just reload conversations to set active class
    // Optimization: Add data-id to history items
    
    try {
        messagesContainer.innerHTML = ''; // Clear current messages
        welcomeScreen.style.display = 'none';
        messagesContainer.classList.add('active');
        
        const response = await fetch(`/get-conversation/${id}`);
        const data = await response.json();
        
        if (data.error) {
             console.error(data.error);
             return;
        }
        
        if (data.messages) {
            data.messages.forEach(msg => {
                addMessage(msg.content, msg.role);
            });
        }
        
    } catch (error) {
        console.error('Failed to load conversation:', error);
    }
}

// Focus input on load
document.addEventListener('DOMContentLoaded', () => {
    messageInput.focus();
    loadConversations();
});

// Add message to UI
function addMessage(content, role) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    const avatarSvg = role === 'user' 
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
           </svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a10 10 0 1 0 10 10H12V2z"></path>
            <path d="M12 2a10 10 0 0 1 10 10"></path>
            <circle cx="12" cy="12" r="3"></circle>
           </svg>`;

    // Parse markdown for assistant messages
    let parsedContent = content;
    if (role === 'assistant') {
        parsedContent = parseMarkdown(content);
    } else {
        parsedContent = escapeHtml(content);
    }

    messageDiv.innerHTML = `
        <div class="message-avatar">
            ${avatarSvg}
        </div>
        <div class="message-content">
            ${parsedContent}
        </div>
    `;

    messagesContainer.appendChild(messageDiv);

    // Apply syntax highlighting to code blocks
    messageDiv.querySelectorAll('pre code').forEach((block) => {
        hljs.highlightElement(block);
    });

    // Add copy buttons to code blocks
    addCopyButtons(messageDiv);

    scrollToBottom();
}

// Parse markdown content
function parseMarkdown(content) {
    // Use marked to parse markdown
    let html = marked.parse(content);
    
    // Wrap code blocks with headers
    html = html.replace(/<pre><code class="language-(\w+)">/g, (match, lang) => {
        return `<div class="code-header">
            <span class="code-language">${lang}</span>
            <button class="copy-btn" onclick="copyCode(this)">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy
            </button>
        </div><pre><code class="language-${lang}">`;
    });

    return html;
}

// Escape HTML for user messages
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/\n/g, '<br>');
}

// Add copy buttons to code blocks
function addCopyButtons(messageDiv) {
    messageDiv.querySelectorAll('pre').forEach((pre) => {
        if (!pre.previousElementSibling || !pre.previousElementSibling.classList.contains('code-header')) {
            const header = document.createElement('div');
            header.className = 'code-header';
            header.innerHTML = `
                <span class="code-language">code</span>
                <button class="copy-btn" onclick="copyCode(this)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                    Copy
                </button>
            `;
            pre.parentNode.insertBefore(header, pre);
        }
    });
}

// Copy code to clipboard
function copyCode(button) {
    const codeBlock = button.closest('.code-header').nextElementSibling;
    const code = codeBlock.querySelector('code').textContent;
    
    navigator.clipboard.writeText(code).then(() => {
        const originalText = button.innerHTML;
        button.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            Copied!
        `;
        setTimeout(() => {
            button.innerHTML = originalText;
        }, 2000);
    });
}

// Add typing indicator
function addTypingIndicator() {
    const id = 'typing-' + Date.now();
    const typingDiv = document.createElement('div');
    typingDiv.id = id;
    typingDiv.className = 'message assistant';
    typingDiv.innerHTML = `
        <div class="message-avatar">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2a10 10 0 1 0 10 10H12V2z"></path>
                <path d="M12 2a10 10 0 0 1 10 10"></path>
                <circle cx="12" cy="12" r="3"></circle>
            </svg>
        </div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(typingDiv);
    scrollToBottom();
    return id;
}

// Remove typing indicator
function removeTypingIndicator(id) {
    const typingDiv = document.getElementById(id);
    if (typingDiv) {
        typingDiv.remove();
    }
}

// Start new chat
async function startNewChat() {
    currentConversationId = null;
    messagesContainer.innerHTML = '';
    messagesContainer.classList.remove('active');
    welcomeScreen.style.display = 'flex';
    messageInput.focus();
    loadConversations();
}

// Scroll to bottom of messages
function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Focus input on load
document.addEventListener('DOMContentLoaded', () => {
    messageInput.focus();
    loadConversations();
});
