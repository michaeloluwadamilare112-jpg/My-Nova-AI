
/* =================================
   NOVA AI — APPLICATION ENGINE
================================= */

/* ELEMENTS */

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const messages = document.getElementById("messages");
const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");

const newChatBtn = document.getElementById("newChatBtn");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");

const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const attachBtn = document.getElementById("attachBtn");
const fileInput = document.getElementById("fileInput");
const micBtn = document.getElementById("micBtn");
const chatHistory = document.getElementById("chatHistory");
const settingsBtn = document.getElementById("settingsBtn");


/* APPLICATION STATE */

let chats = [];

try {
  chats = JSON.parse(localStorage.getItem("nova_chats") || "[]");

  if (!Array.isArray(chats)) {
    chats = [];
  }
} catch (error) {
  chats = [];
}

let currentChatId = null;
let selectedFiles = [];


/* BACKEND CONNECTION */

const API_URL = "https://my-nova-backend-1.onrender.com/api/chat";


/* SAVE DATA */

function saveChats() {
  localStorage.setItem("nova_chats", JSON.stringify(chats));
}


/* SIDEBAR CONTROLS */

function openNovaSidebar() {
  if (!sidebar || !sidebarOverlay) return;

  sidebar.classList.add("open");
  sidebarOverlay.classList.add("active");
  document.body.classList.add("sidebar-open");
}

function closeNovaSidebar() {
  if (!sidebar || !sidebarOverlay) return;

  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("active");
  document.body.classList.remove("sidebar-open");
}

if (menuBtn) {
  menuBtn.addEventListener("click", openNovaSidebar);
}

if (closeSidebarBtn) {
  closeSidebarBtn.addEventListener("click", closeNovaSidebar);
}

if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", closeNovaSidebar);
}


/* CREATE NEW CHAT */

function createNewChat() {
  currentChatId = Date.now().toString();

  const chat = {
    id: currentChatId,
    title: "New conversation",
    messages: []
  };

  chats.unshift(chat);

  saveChats();

  if (messages) messages.innerHTML = "";
  if (welcome) welcome.style.display = "block";

  renderHistory();
  closeNovaSidebar();

  if (messageInput) messageInput.focus();
}

if (newChatBtn) {
  newChatBtn.addEventListener("click", createNewChat);
}


/* GET CURRENT CHAT */

function getCurrentChat() {
  return chats.find(chat => chat.id === currentChatId);
}


/* RENDER CHAT HISTORY */

function renderHistory() {
  if (!chatHistory) return;

  chatHistory.innerHTML = "";

  if (chats.length === 0) {
    chatHistory.innerHTML =
      '<p class="empty-history">Your conversations will appear here.</p>';
    return;
  }

  chats.forEach(chat => {
    const item = document.createElement("button");

    item.className = "sidebar-option";
    item.style.width = "100%";
    item.style.textAlign = "left";
    item.style.overflow = "hidden";
    item.style.whiteSpace = "nowrap";
    item.style.textOverflow = "ellipsis";

    item.textContent = "▢ " + chat.title;

    item.addEventListener("click", () => {
      loadChat(chat.id);
    });

    chatHistory.appendChild(item);
  });
}


/* LOAD PREVIOUS CHAT */

function loadChat(id) {
  const chat = chats.find(item => item.id === id);

  if (!chat) return;

  currentChatId = id;

  if (messages) messages.innerHTML = "";

  if (welcome) {
    welcome.style.display =
      chat.messages.length === 0 ? "block" : "none";
  }

  chat.messages.forEach(message => {
    displayMessage(message.role, message.content);
  });

  renderHistory();
  closeNovaSidebar();
}


/* DISPLAY MESSAGE */

function displayMessage(role, content) {
  if (!messages) return null;

  const wrapper = document.createElement("div");
  wrapper.className = "message " + role;

  const label = document.createElement("div");
  label.className = "message-role";
  label.textContent = role === "user" ? "YOU" : "NOVA AI";

  const body = document.createElement("div");
  body.className = "message-content";
  body.textContent = content;

  wrapper.appendChild(label);
  wrapper.appendChild(body);

  messages.appendChild(wrapper);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  return wrapper;
}


/* SHOW TYPING INDICATOR */

function showTyping() {
  if (!messages) return;

  const wrapper = document.createElement("div");

  wrapper.className = "message assistant";
  wrapper.id = "typingIndicator";

  const label = document.createElement("div");
  label.className = "message-role";
  label.textContent = "NOVA AI";

  const body = document.createElement("div");
  body.className = "message-content";
  body.textContent = "NOVA is thinking...";

  wrapper.append(label, body);
  messages.appendChild(wrapper);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }
}


/* REMOVE TYPING INDICATOR */

function removeTyping() {
  const indicator = document.getElementById("typingIndicator");

  if (indicator) {
    indicator.remove();
  }
}


/* GENERATE RESPONSE */

async function generateResponse() {
  const chat = getCurrentChat();

  if (!chat) {
    throw new Error("No active conversation.");
  }

  const latestUserMessage = [...chat.messages]
    .reverse()
    .find(message => message.role === "user");

  if (!latestUserMessage) {
    throw new Error("No message to send.");
  }

  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({
      message: latestUserMessage.content,

      history: chat.messages
        .slice(-20)
        .map(message => ({
          role: message.role,
          content: message.content
        }))
    })
  });

  let data;

  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.error || "NOVA could not generate a response."
    );
  }

  if (!data.reply) {
    throw new Error("NOVA returned an empty response.");
  }

  return data.reply;
}


/* SEND MESSAGE */

async function sendMessage() {
  if (!messageInput) return;

  const text = messageInput.value.trim();

  if (!text && selectedFiles.length === 0) return;

  if (!currentChatId) {
    createNewChat();
  }

  const chat = getCurrentChat();

  if (!chat) return;

  let content = text;

  if (selectedFiles.length > 0) {
    const fileNames = selectedFiles.map(file => file.name);

    content += "\n\nAttached files: " + fileNames.join(", ");
  }

  chat.messages.push({
    role: "user",
    content: content
  });

  if (chat.messages.length === 1) {
    chat.title = text.slice(0, 30) || "File conversation";
  }

  displayMessage("user", content);

  if (welcome) welcome.style.display = "none";

  messageInput.value = "";
  messageInput.style.height = "auto";

  selectedFiles = [];

  if (fileInput) {
    fileInput.value = "";
  }

  messageInput.placeholder = "Message NOVA AI...";

  saveChats();
  renderHistory();

  showTyping();

  if (sendBtn) sendBtn.disabled = true;

  try {
    const reply = await generateResponse();

    removeTyping();

    chat.messages.push({
      role: "assistant",
      content: reply
    });

    displayMessage("assistant", reply);

    saveChats();

  } catch (error) {
    removeTyping();

    console.error("NOVA ERROR:", error);

    displayMessage(
      "assistant",
      "Sorry, something went wrong: " + error.message
    );

  } finally {
    if (sendBtn) sendBtn.disabled = false;

    messageInput.focus();
  }
}


/* SEND BUTTON */

if (sendBtn) {
  sendBtn.addEventListener("click", sendMessage);
}


/* ENTER TO SEND */

if (messageInput) {
  messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
}


/* AUTO RESIZE TEXTAREA */

if (messageInput) {
  messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";

    messageInput.style.height =
      Math.min(messageInput.scrollHeight, 160) + "px";
  });
}


/* FILE UPLOAD */

if (attachBtn && fileInput) {
  attachBtn.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", () => {
    selectedFiles = Array.from(fileInput.files);

    if (selectedFiles.length > 0) {
      messageInput.placeholder =
        selectedFiles.length + " file(s) attached. Write a message...";
    } else {
      messageInput.placeholder = "Message NOVA AI...";
    }
  });
}


/* VOICE INPUT */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (micBtn) {
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    micBtn.addEventListener("click", () => {
      try {
        recognition.start();
        micBtn.textContent = "●";
      } catch (error) {
        console.log("Voice recognition already active.");
      }
    });

    recognition.onresult = event => {
      const transcript = event.results[0][0].transcript;

      messageInput.value += transcript;

      messageInput.dispatchEvent(
        new Event("input")
      );

      micBtn.textContent = "🎙";
    };

    recognition.onend = () => {
      micBtn.textContent = "🎙";
    };

    recognition.onerror = () => {
      micBtn.textContent = "🎙";
    };

  } else {
    micBtn.addEventListener("click", () => {
      alert("Voice input is not supported by this browser.");
    });
  }
}


/* SETTINGS */

if (settingsBtn) {
  settingsBtn.addEventListener("click", () => {
    alert("NOVA AI settings will be available soon.");
  });
}


/* INITIALIZE APPLICATION */

renderHistory();

if (chats.length > 0) {
  loadChat(chats[0].id);
} else if (welcome) {
  welcome.style.display = "block";
}
