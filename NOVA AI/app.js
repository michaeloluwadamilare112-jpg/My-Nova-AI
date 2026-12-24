
/* =================================
   NOVA AI — APPLICATION ENGINE
================================= */

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const messages = document.getElementById("messages");
const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");

const newChatBtn = document.getElementById("newChatBtn");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");

const attachBtn = document.getElementById("attachBtn");
const fileInput = document.getElementById("fileInput");
const micBtn = document.getElementById("micBtn");
const chatHistory = document.getElementById("chatHistory");

/* APPLICATION STATE */

let chats = JSON.parse(
  localStorage.getItem("nova_chats") || "[]"
);

let currentChatId = null;
let selectedFiles = [];

/* SAVE DATA */

function saveChats() {
  localStorage.setItem(
    "nova_chats",
    JSON.stringify(chats)
  );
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

  messages.innerHTML = "";
  welcome.style.display = "block";

  renderHistory();

  messageInput.focus();

  sidebar.classList.remove("open");
}

/* GET CURRENT CHAT */

function getCurrentChat() {
  return chats.find(chat => chat.id === currentChatId);
}

/* RENDER CHAT HISTORY */

function renderHistory() {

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

  messages.innerHTML = "";

  welcome.style.display =
    chat.messages.length === 0 ? "block" : "none";

  chat.messages.forEach(message => {
    displayMessage(message.role, message.content);
  });

  renderHistory();

  sidebar.classList.remove("open");

}

/* DISPLAY MESSAGE */

function displayMessage(role, content) {

  const wrapper = document.createElement("div");

  wrapper.className = "message " + role;

  const label = document.createElement("div");

  label.className = "message-role";

  label.textContent =
    role === "user" ? "YOU" : "NOVA AI";

  const body = document.createElement("div");

  body.className = "message-content";
  body.textContent = content;

  wrapper.appendChild(label);
  wrapper.appendChild(body);

  messages.appendChild(wrapper);

  chatArea.scrollTop = chatArea.scrollHeight;

  return wrapper;
}

/* SHOW TYPING INDICATOR */

function showTyping() {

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

  chatArea.scrollTop = chatArea.scrollHeight;
}

/* REMOVE TYPING INDICATOR */

function removeTyping() {

  const indicator =
    document.getElementById("typingIndicator");

  if (indicator) indicator.remove();

}
/* NOVA AI BACKEND CONNECTION */

const API_URL =
  "https://my-nova-backend-2.onrender.com/api/chat";


async function generateResponse() {
  const chat = getCurrentChat();

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: chat.messages
        .filter(m => m.role === "user")
        .at(-1)?.content,

      history: chat.messages
        .slice(-20)
        .map(m => ({
          role: m.role,
          content: m.content
        }))
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "NOVA could not generate a response."
    );
  }

  return data.reply;
}


  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data.reply;

}

/* SEND MESSAGE */

async function sendMessage() {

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
    content
  });

  if (chat.messages.length === 1) {
    chat.title = text.slice(0, 30) || "File conversation";
  }

  displayMessage("user", content);

  welcome.style.display = "none";

  messageInput.value = "";
  messageInput.style.height = "auto";

  selectedFiles = [];
  fileInput.value = "";

  saveChats();
  renderHistory();

  showTyping();

  try {

    const response = await generateResponse();

    removeTyping();

    chat.messages.push({
      role: "assistant",
      content: response
    });

    displayMessage("assistant", response);

    saveChats();

  } catch (error) {

    removeTyping();

    displayMessage(
      "assistant",
      "Something went wrong. Please try again."
    );

  }

}

/* SEND BUTTON */

sendBtn.addEventListener("click", sendMessage);

/* ENTER TO SEND */

messageInput.addEventListener("keydown", event => {

  if (event.key === "Enter" && !event.shiftKey) {

    event.preventDefault();

    sendMessage();

  }

});

/* AUTO RESIZE TEXTAREA */

messageInput.addEventListener("input", () => {

  messageInput.style.height = "auto";

  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 160) + "px";

});

/* NEW CHAT */

newChatBtn.addEventListener("click", createNewChat);

/* SIDEBAR */

menuBtn.addEventListener("click", () => {

  sidebar.classList.toggle("open");

});

/* FILE UPLOAD */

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

/* VOICE INPUT */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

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

    const transcript =
      event.results[0][0].transcript;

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

/* SETTINGS PLACEHOLDER */

document.getElementById("settingsBtn")
  .addEventListener("click", () => {

    alert("NOVA AI settings will be available soon.");

  });

/* INITIALIZE */

renderHistory();

if (chats.length > 0) {

  loadChat(chats[0].id);

}
/* =====================================
   NOVA SIDEBAR CONTROLS
===================================== */

const novaSidebar = document.getElementById("sidebar");
const novaMenuBtn = document.getElementById("menuBtn");
const novaCloseBtn = document.getElementById("closeSidebarBtn");
const novaOverlay = document.getElementById("sidebarOverlay");

function openNovaSidebar() {
  novaSidebar.classList.add("open");
  novaOverlay.classList.add("active");
  document.body.classList.add("sidebar-open");
}

function closeNovaSidebar() {
  novaSidebar.classList.remove("open");
  novaOverlay.classList.remove("active");
  document.body.classList.remove("sidebar-open");
}

if (novaMenuBtn) {
  novaMenuBtn.addEventListener("click", openNovaSidebar);
}

if (novaCloseBtn) {
  novaCloseBtn.addEventListener("click", closeNovaSidebar);
}

if (novaOverlay) {
  novaOverlay.addEventListener("click", closeNovaSidebar);
}
