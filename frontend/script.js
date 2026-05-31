// Application State
const state = {
    userProfile: null,
    generatedData: null,
    chatHistory: []
};

// Intersection Observer for slide reveals
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("active");
        }
    });
}, {
    threshold: 0.1
});

document.querySelectorAll(".reveal").forEach(el => {
    revealObserver.observe(el);
});

// Toast notification helper
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    
    setTimeout(() => {
        toast.classList.remove("show");
    }, 4000);
}

// Custom interactive loader quotes
const loadingQuotes = [
    "Consulting timeline coordinates...",
    "Aligning future identity data...",
    "Analyzing struggle patterns...",
    "Drafting wisdom and strategic plans...",
    "Finalizing letter from your future self..."
];

/**
 * Main function to generate reflection from backend
 */
async function generateFutureMe() {
    const name = document.getElementById("name").value.trim();
    const age = document.getElementById("age").value.trim();
    const goal = document.getElementById("goal").value.trim();
    const struggle = document.getElementById("struggle").value.trim();
    const yearGoal = document.getElementById("yearGoal").value.trim();
    const tone = document.getElementById("tone").value;

    const errorEl = document.getElementById("error");
    const loadingEl = document.getElementById("loading");
    const resultEl = document.getElementById("result");
    const generateBtn = document.getElementById("generate-trigger-btn");

    // 1. Validation
    if (!name || !age || !goal || !struggle || !yearGoal) {
        errorEl.textContent = "Please complete all fields before generating your FutureMe.";
        showToast("⚠️ Please complete all fields.");
        return;
    }

    // 2. Clear previous states
    errorEl.textContent = "";
    resultEl.style.display = "none";
    loadingEl.style.display = "block";
    generateBtn.disabled = true;

    // Scroll smoothly to loading state
    loadingEl.scrollIntoView({ behavior: "smooth", block: "center" });

    // Interactive loader text cycling
    let quoteIndex = 0;
    const loadingTextEl = document.getElementById("loading-text");
    const textInterval = setInterval(() => {
        quoteIndex = (quoteIndex + 1) % loadingQuotes.length;
        loadingTextEl.textContent = loadingQuotes[quoteIndex];
    }, 3000);

    // Prepare profile state
    state.userProfile = {
        name,
        age,
        goal,
        struggle,
        oneYearVision: yearGoal,
        tone
    };

    try {
        // 3. Backend Call (Relative URL works automatically on single Express-hosted port!)
        const response = await fetch("/api/generate-futureme", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(state.userProfile)
        });

        const result = await response.json();
        
        clearInterval(textInterval);

        if (!response.ok || !result.success) {
            throw new Error(result.error || "Failed to generate reflection.");
        }

        // 4. Set state and display
        state.generatedData = result.data;
        renderResult(result.data);
        unlockChat(name, tone, result.data.message);

        // Hide loader & display result
        loadingEl.style.display = "none";
        resultEl.style.display = "block";
        generateBtn.disabled = false;

        // Update hero preview text dynamically for magical touch
        const heroPreview = document.getElementById("hero-preview-text");
        if (heroPreview) {
            heroPreview.textContent = `“${result.data.message.split('.')[0]}. ${result.data.message.split('.')[1] || ''}”`;
        }

        // Scroll to result
        resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
        showToast("✨ Your FutureMe is ready!");

    } catch (err) {
        console.error(err);
        clearInterval(textInterval);
        loadingEl.style.display = "none";
        generateBtn.disabled = false;
        errorEl.textContent = err.message || "FutureMe could not respond right now. Try again.";
        showToast("❌ Generation failed. Try again.");
    }
}

/**
 * Injects beautiful result elements dynamically inside the container
 */
function renderResult(data) {
    const resultContainer = document.getElementById("result");
    
    resultContainer.innerHTML = `
        <div class="result-header">
            <h2>Message from Future You</h2>
            <div class="result-message-card">
                <p>${data.message}</p>
            </div>
        </div>

        <div class="result-section">
            <h3>🔑 Your Future Identity</h3>
            <div class="result-identity-tag">
                ${data.futureIdentity}
            </div>
        </div>

        <div class="result-section">
            <h3>🎯 Your Next 3 Moves</h3>
            <ul class="result-moves-list">
                <li><span class="number">1</span><div>${data.nextMoves[0]}</div></li>
                <li><span class="number">2</span><div>${data.nextMoves[1]}</div></li>
                <li><span class="number">3</span><div>${data.nextMoves[2]}</div></li>
            </ul>
        </div>

        <div class="result-section">
            <h3>🌱 One Daily Habit to Start Today</h3>
            <div class="result-habit-card">
                <strong>${data.habit}</strong>
            </div>
        </div>

        <div class="result-section">
            <h3>⚠️ Future Warning</h3>
            <div class="result-warning-card">
                ${data.warning}
            </div>
        </div>

        <div class="result-section">
            <h3>🛡️ Daily Mantra</h3>
            <div class="result-mantra-card">
                <blockquote>"${data.mantra}"</blockquote>
            </div>
        </div>

        <div class="result-actions">
            <button class="btn secondary-btn" onclick="copyResultToClipboard()">
                📋 Copy Result
            </button>
            <button class="btn secondary-btn" onclick="scrollToReflection()">
                🔄 Regenerate
            </button>
            <button class="btn primary-btn" onclick="scrollToChat()">
                💬 Talk to FutureMe
            </button>
        </div>
    `;
}

/**
 * Copy reflection result compiler
 */
function copyResultToClipboard() {
    if (!state.generatedData) return;
    const { message, futureIdentity, nextMoves, habit, warning, mantra } = state.generatedData;
    
    const text = `🔮 FUTUREME REFLECTION 🔮\nNitish's Founder Labs\n\n=== A LETTER FROM YOUR FUTURE SELF ===\n${message}\n\n=== YOUR FUTURE IDENTITY ===\n${futureIdentity}\n\n=== YOUR NEXT 3 MOVES ===\n1. ${nextMoves[0]}\n2. ${nextMoves[1]}\n3. ${nextMoves[2]}\n\n=== ONE DAILY HABIT TO START TODAY ===\n${habit}\n\n=== WARNING FROM THE FUTURE ===\n${warning}\n\n=== YOUR DAILY MANTRA ===\n"${mantra}"`;
    
    navigator.clipboard.writeText(text).then(() => {
        showToast("📋 FutureMe reflection copied to clipboard!");
    }).catch(err => {
        showToast("❌ Could not copy automatically.");
    });
}

// Redirect helpers
function scrollToReflection() {
    document.getElementById("create").scrollIntoView({ behavior: "smooth" });
}

function scrollToChat() {
    document.getElementById("chat-section").scrollIntoView({ behavior: "smooth" });
}

/**
 * Handles unlocking the chat UI after successful generation
 */
function unlockChat(userName, tone, initialMessage) {
    const chatContainer = document.getElementById("chat-container");
    const chatStatus = document.getElementById("chat-profile-status");
    const chatName = document.getElementById("chat-profile-name");
    const chatTone = document.getElementById("chat-profile-tone");
    const chatInput = document.getElementById("chat-input");
    const chatSend = document.getElementById("chat-send");
    const chatMessages = document.getElementById("chat-messages");
    const chatSubHint = document.getElementById("chat-sub-hint");

    // Unlock visual
    chatContainer.classList.add("unlocked");
    chatSubHint.textContent = `Direct connection secure. Your future self is waiting in the chamber.`;

    // Update profiles
    chatName.textContent = `Future ${userName}`;
    chatStatus.textContent = "Online (Wiser, Wiser Self)";
    chatStatus.classList.add("online");
    chatTone.textContent = `Tone: ${tone}`;

    // Enable inputs
    chatInput.disabled = false;
    chatInput.placeholder = "Ask your future self anything...";
    chatSend.disabled = false;

    // Reset initial chat history state with the customized letter
    const summaryIntro = `I'm here. We already crossed the gap to our goal. Based on what you shared, I wrote a plan for you above. Let's make sure you stick to it. Ask me anything. What's on your mind?`;
    
    state.chatHistory = [
        { role: "futureme", message: summaryIntro }
    ];

    // Render initial message
    chatMessages.innerHTML = `
        <div class="chat-bubble ai">
            ${summaryIntro}
        </div>
    `;
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * Submits follow-up questions to /api/chat-futureme
 */
async function sendChatMessage() {
    const inputEl = document.getElementById("chat-input");
    const chatMessages = document.getElementById("chat-messages");
    const question = inputEl.value.trim();

    if (!question || !state.userProfile) return;

    // 1. Append user message locally
    appendMessage("user", question);
    state.chatHistory.push({ role: "user", message: question });
    
    // Clear & disable input during processing
    inputEl.value = "";
    inputEl.disabled = true;
    document.getElementById("chat-send").disabled = true;

    // 2. Append typing loader
    const typingBubble = appendTypingIndicator();
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
        // 3. Call Chat API
        const response = await fetch("/api/chat-futureme", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                userProfile: state.userProfile,
                chatHistory: state.chatHistory,
                question: question
            })
        });

        const result = await response.json();
        
        // Remove typing indicator
        typingBubble.remove();

        if (!response.ok || !result.success) {
            throw new Error(result.error || "Connection to timeline lost.");
        }

        // 4. Append AI message locally
        appendMessage("ai", result.reply);
        state.chatHistory.push({ role: "futureme", message: result.reply });

    } catch (err) {
        console.error(err);
        typingBubble.remove();
        
        const errorText = `I encountered a rift in our timeline loop ("${err.message || 'Server timeout'}"). Don't lose focus, try asking me again.`;
        appendMessage("ai", errorText);
    } finally {
        inputEl.disabled = false;
        document.getElementById("chat-send").disabled = false;
        inputEl.focus();
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Event handler for Enter key in chat input
function handleChatKey(event) {
    if (event.key === "Enter") {
        sendChatMessage();
    }
}

// Appends user/ai message bubbles to container
function appendMessage(sender, text) {
    const chatMessages = document.getElementById("chat-messages");
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${sender}`;
    bubble.textContent = text;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Appends typing indicator bubble to container
function appendTypingIndicator() {
    const chatMessages = document.getElementById("chat-messages");
    
    const indicator = document.createElement("div");
    indicator.className = "chat-bubble ai typing-bubble";
    indicator.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
    
    chatMessages.appendChild(indicator);
    return indicator;
}
