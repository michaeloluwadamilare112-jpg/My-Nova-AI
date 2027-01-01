/* =================================
   NOVA AI — APPLICATION ENGINE
   Attachments + Voice Input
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
const cameraInput = document.getElementById("cameraInput");
const attachmentMenu = document.getElementById("attachmentMenu");
const uploadFilesBtn = document.getElementById("uploadFilesBtn");
const uploadImagesBtn = document.getElementById("uploadImagesBtn");
const takePhotoBtn = document.getElementById("takePhotoBtn");
const filePreview = document.getElementById("filePreview");

const micBtn = document.getElementById("micBtn");
const voiceStatus = document.getElementById("voiceStatus");
const voiceStatusText = document.getElementById("voiceStatusText");

const chatHistory = document.getElementById("chatHistory");
const settingsBtn = document.getElementById("settingsBtn");


/* APPLICATION STATE */

let chats = [];

try {
  chats = JSON.parse(localStorage.getItem("nova_chats") || "[]");

  if (!Array.isArray(chats)) chats = [];
} catch (error) {
  chats = [];
}

let currentChatId = null;
let selectedFiles = [];
let isSending = false;
let recognition = null;
let isListening = false;


/* BACKEND CONNECTION */

const API_URL = "https://my-nova-backend-2.onrender.com/api/chat";


/* SAVE DATA */

function saveChats() {
  localStorage.setItem("nova_chats", JSON.stringify(chats));
}


/* SIDEBAR */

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

menuBtn?.addEventListener("click", openNovaSidebar);
closeSidebarBtn?.addEventListener("click", closeNovaSidebar);
sidebarOverlay?.addEventListener("click", closeNovaSidebar);


/* CREATE NEW CHAT */

function createNewChat() {
  currentChatId = Date.now().toString();

  chats.unshift({
    id: currentChatId,
    title: "New conversation",
    messages: []
  });

  saveChats();

  if (messages) messages.innerHTML = "";
  if (welcome) welcome.style.display = "block";

  clearSelectedFiles();
  renderHistory();
  closeNovaSidebar();

  messageInput?.focus();
}

newChatBtn?.addEventListener("click", createNewChat);


/* CURRENT CHAT */

function getCurrentChat() {
  return chats.find(chat => chat.id === currentChatId);
}


/* CHAT HISTORY */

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

    item.addEventListener("click", () => loadChat(chat.id));

    chatHistory.appendChild(item);
  });
}


/* LOAD CHAT */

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

  clearSelectedFiles();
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

  wrapper.append(label, body);
  messages.appendChild(wrapper);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  return wrapper;
}


/* TYPING INDICATOR */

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

function removeTyping() {
  document.getElementById("typingIndicator")?.remove();
}


/* BACKEND RESPONSE */

async function generateResponse(chat) {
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


/* =====================================
   NOVA DOCUMENT ANALYSIS
===================================== */

const FILE_API_URL =
  "https://my-nova-backend-2.onrender.com/api/analyze-file";

/* =====================================
   NOVA IMAGE ANALYSIS
===================================== */

async function analyzeUploadedImage(file, question) {
  const formData = new FormData();

  formData.append("file", file);

  formData.append(
    "question",
    question || "Describe this image in detail."
  );

  const response = await fetch(
    "https://my-nova-backend-2.onrender.com/api/analyze-image",
    {
      method: "POST",
      body: formData
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "NOVA could not analyse this image."
    );
  }

  if (!data.reply) {
    throw new Error("NOVA returned an empty response.");
  }

  return data.reply;
}


/* =====================================
   SEND MESSAGE + DOCUMENT UPLOAD
===================================== */

async function sendMessage() {
  if (!messageInput || isSending) return;

  const text = messageInput.value.trim();

  if (!text && selectedFiles.length === 0) return;

  if (!currentChatId) createNewChat();

  const chat = getCurrentChat();

  if (!chat) return;

  // DOCUMENT UPLOAD
  if (selectedFiles.length > 0) {

    // Backend currently processes one document per message.
    if (selectedFiles.length > 1) {
      alert("Please upload one document at a time.");
      return;
    }

    const file = selectedFiles[0];

    const extension = file.name
      .split(".")
      .pop()
      .toLowerCase();
const supported = ["pdf", "txt", "docx", "jpg", "jpeg", "png", "webp"];
    if (!supported.includes(extension)) {
      alert("NOVA supports PDF, TXT, DOCX, JPG, JPEG, PNG and WEBP files.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("This document exceeds the 10MB upload limit.");
      return;
    }

    const userContent =
      (text || "Please analyse this document.") +
      "\n\n📎 Attached document: " + file.name;

    chat.messages.push({
      role: "user",
      content: userContent
    });

    if (chat.messages.length === 1) {
      chat.title = text.slice(0, 30) || "Document analysis";
    }

    displayMessage("user", userContent);

    if (welcome) welcome.style.display = "none";

    messageInput.value = "";
    messageInput.style.height = "auto";

    clearSelectedFiles();

    saveChats();
    renderHistory();

    isSending = true;
    showTyping();

    if (sendBtn) sendBtn.disabled = true;

    try {
      const imageExtensions = ["jpg", "jpeg", "png", "webp"];

const reply = imageExtensions.includes(extension)
  ? await analyzeUploadedImage(file, text)
  : await analyzeUploadedFile(file, text);

      removeTyping();

      chat.messages.push({
        role: "assistant",
        content: reply
      });

      displayMessage("assistant", reply);
      speakNova(reply);
      saveChats();

    } catch (error) {
      removeTyping();

      console.error("NOVA FILE ERROR:", error);

      displayMessage(
        "assistant",
        "I couldn't process that document: " + error.message
      );

    } finally {
      isSending = false;

      if (sendBtn) sendBtn.disabled = false;

      messageInput.focus();
    }

    return;
  }

  // NORMAL CHAT MESSAGE
  chat.messages.push({
    role: "user",
    content: text
  });

  if (chat.messages.length === 1) {
    chat.title = text.slice(0, 30) || "New conversation";
  }

  displayMessage("user", text);

  if (welcome) welcome.style.display = "none";

  messageInput.value = "";
  messageInput.style.height = "auto";

  saveChats();
  renderHistory();

  isSending = true;
  showTyping();

  if (sendBtn) sendBtn.disabled = true;
try {
  const reply = await generateResponse(chat);

  removeTyping();

  chat.messages.push({
    role: "assistant",
    content: reply
  });

  displayMessage("assistant", reply);

  speakNova(reply);

  saveChats();

  } catch (error) {
    removeTyping();

    console.error("NOVA ERROR:", error);

    displayMessage(
      "assistant",
      "Sorry, something went wrong: " + error.message
    );

  } finally {
    isSending = false;

    if (sendBtn) sendBtn.disabled = false;

    messageInput.focus();
  }
}

sendBtn?.addEventListener("click", sendMessage);


/* ENTER TO SEND */

messageInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});


/* AUTO RESIZE */

messageInput?.addEventListener("input", () => {
  messageInput.style.height = "auto";

  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 160) + "px";
});


/* ATTACHMENT MENU */

function toggleAttachmentMenu(forceClose = false) {
  if (!attachmentMenu) return;

  const shouldOpen =
    !forceClose && !attachmentMenu.classList.contains("active");

  attachmentMenu.classList.toggle("active", shouldOpen);

  attachBtn?.setAttribute(
    "aria-expanded",
    String(shouldOpen)
  );
}

attachBtn?.addEventListener("click", () => {
  toggleAttachmentMenu();
});

uploadFilesBtn?.addEventListener("click", () => {
  toggleAttachmentMenu(true);
  if (fileInput) fileInput.click();
});

uploadImagesBtn?.addEventListener("click", () => {
  toggleAttachmentMenu(true);
  if (fileInput) {
    fileInput.accept = "image/*";
    fileInput.click();
  }
});

takePhotoBtn?.addEventListener("click", () => {
  toggleAttachmentMenu(true);
  if (cameraInput) cameraInput.click();
  else if (fileInput) fileInput.click();
});

document.addEventListener("click", event => {
  if (
    attachmentMenu &&
    !attachmentMenu.contains(event.target) &&
    event.target !== attachBtn
  ) {
    toggleAttachmentMenu(true);
  }
});


/* FILE SELECTION */

function addFiles(files) {
  const incoming = Array.from(files || []);

  incoming.forEach(file => {
    const alreadyAdded = selectedFiles.some(existing =>
      existing.name === file.name &&
      existing.size === file.size &&
      existing.lastModified === file.lastModified
    );

    if (!alreadyAdded) {
      selectedFiles.push(file);
    }
  });

  renderFilePreview();

  if (messageInput && selectedFiles.length > 0) {
    messageInput.placeholder =
      selectedFiles.length + " file(s) attached. Write a message...";
  }
}

fileInput?.addEventListener("change", () => {
  addFiles(fileInput.files);
  fileInput.value = "";
  fileInput.accept = "image/*,.pdf,.txt,.doc,.docx,.js,.html,.css,.json,.py";
});

cameraInput?.addEventListener("change", () => {
  addFiles(cameraInput.files);
  cameraInput.value = "";
});


/* FILE PREVIEW */

function renderFilePreview() {
  if (!filePreview) return;

  filePreview.innerHTML = "";

  selectedFiles.forEach((file, index) => {
    const card = document.createElement("div");
    card.className = "file-card";

    const icon = document.createElement("span");
    icon.className = "file-icon";
    icon.textContent = file.type.startsWith("image/")
      ? "🖼️"
      : "📄";

    const info = document.createElement("div");
    info.className = "file-info";

    const name = document.createElement("strong");
    name.textContent = file.name;

    const size = document.createElement("small");
    size.textContent = formatFileSize(file.size);

    info.append(name, size);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-file";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + file.name);

    remove.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      renderFilePreview();

      if (selectedFiles.length === 0 && messageInput) {
        messageInput.placeholder = "Message NOVA AI...";
      }
    });

    card.append(icon, info, remove);
    filePreview.appendChild(card);
  });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(1) + " KB";
  }

  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function clearSelectedFiles() {
  selectedFiles = [];

  if (fileInput) fileInput.value = "";
  if (cameraInput) cameraInput.value = "";

  if (filePreview) filePreview.innerHTML = "";

  if (messageInput) {
    messageInput.placeholder = "Message NOVA AI...";
  }
}

/* =====================================
   NOVA AI — TEXT TO SPEECH
===================================== */

let novaSpeechEnabled = true;
let novaIsSpeaking = false;

function speakNova(text) {
  if (!novaSpeechEnabled || !("speechSynthesis" in window)) {
    return;
  }

  // Stop any previous speech
  window.speechSynthesis.cancel();

  const cleanText = String(text)
    .replace(/```[\s\S]*?```/g, " Code block omitted. ")
    .replace(/https?:\/\/\S+/g, " link ")
    .replace(/[#*_`~]/g, "")
    .trim();

  if (!cleanText) return;

  const speech = new SpeechSynthesisUtterance(cleanText);

  speech.lang = "en-US";
  speech.rate = 1;
  speech.pitch = 1;
  speech.volume = 1;

  speech.onstart = () => {
    novaIsSpeaking = true;
  };

  speech.onend = () => {
    novaIsSpeaking = false;
  };

  speech.onerror = () => {
    novaIsSpeaking = false;
  };

  window.speechSynthesis.speak(speech);
}

function stopNovaSpeech() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  novaIsSpeaking = false;
}


/* VOICE INPUT */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

function updateVoiceStatus(active, message = "") {
  if (voiceStatus) {
    voiceStatus.classList.toggle("active", active);
  }

  if (voiceStatusText && message) {
    voiceStatusText.textContent = message;
  }

  if (micBtn) {
    micBtn.classList.toggle("recording", active);
    micBtn.setAttribute(
      "aria-label",
      active ? "Stop voice input" : "Start voice input"
    );
  }
}

function stopVoiceInput() {
  if (recognition && isListening) {
    recognition.stop();
  }

  isListening = false;
  updateVoiceStatus(false);
}

if (SpeechRecognition && micBtn) {
  recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  let finalTranscript = "";

  micBtn.addEventListener("click", () => {
    if (isListening) {
      stopVoiceInput();
      return;
    }

    finalTranscript = "";
    isListening = true;

    updateVoiceStatus(true, "Listening... Speak now");

    try {
      recognition.start();
    } catch (error) {
      isListening = false;
      updateVoiceStatus(false);
      console.error("Voice error:", error);
    }
  });

  recognition.onresult = event => {
    let interimTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += transcript + " ";
      } else {
        interimTranscript += transcript;
      }
    }

    if (messageInput) {
      messageInput.value =
        finalTranscript + interimTranscript;

      messageInput.dispatchEvent(new Event("input"));
    }

    updateVoiceStatus(
      true,
      interimTranscript ? "Recognising speech..." : "Listening..."
    );
  };

  recognition.onerror = event => {
    isListening = false;
    updateVoiceStatus(false);

    if (event.error !== "no-speech" && event.error !== "aborted") {
      console.error("Speech recognition error:", event.error);
      alert("Voice input error: " + event.error);
    }
  };

  recognition.onend = () => {
    isListening = false;
    updateVoiceStatus(false);
  };

} else if (micBtn) {
  micBtn.addEventListener("click", () => {
    alert(
      "Voice recognition is not supported in this browser. Try Chrome on Android."
    );
  });
}


/* SETTINGS */

settingsBtn?.addEventListener("click", () => {
  alert("NOVA AI settings will be available soon.");
});


/* INITIALIZE */

renderHistory();

if (chats.length > 0) {
  loadChat(chats[0].id);
} else if (welcome) {
  welcome.style.display = "block";
}
