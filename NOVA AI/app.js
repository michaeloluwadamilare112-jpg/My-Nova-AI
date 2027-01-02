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
const dictationBtn = document.getElementById("dictationBtn");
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

  // NOVA MESSAGE ACTIONS
  if (role !== "user") {
    const toolbar = document.createElement("div");
    toolbar.className = "message-actions";

    const icons = {
      copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      like: '<path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3z"/><path d="M7 10l5-8c2 0 3 2 2 4l-1 4h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7"/>',
      dislike: '<path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3z"/><path d="M7 14l5 8c2 0 3-2 2-4l-1-4h6a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7"/>',
      speak: '<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
      share: '<path d="M12 16V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v8h14v-8"/>',
      more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>'
    };

    function createAction(icon, name, callback) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "message-action-btn";
      button.title = "";
button.dataset.tooltip = name;
button.setAttribute("aria-label", name);

      button.innerHTML = `
        <svg viewBox="0 0 24 24"
             width="18"
             height="18"
             fill="none"
             stroke="currentColor"
             stroke-width="1.8"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
          ${icons[icon]}
        </svg>
      `;

      button.addEventListener("click", callback);
      toolbar.appendChild(button);

      return button;
    }

    // COPY
    const copyButton = createAction("copy", "Copy", async () => {
  try {
    await navigator.clipboard.writeText(content);

    copyButton.dataset.tooltip = "Copied!";
    copyButton.classList.add("copied");

    setTimeout(() => {
      copyButton.dataset.tooltip = "Copy";
      copyButton.classList.remove("copied");
    }, 1800);

  } catch (error) {
    console.error("Copy failed:", error);
  }
});

    // LIKE
     const likeButton = createAction("like", "Good response", function () {
  const isSelected = this.classList.toggle("selected");
  dislikeButton.classList.remove("selected");

  this.dataset.tooltip = isSelected
    ? "Thanks for your feedback!"
    : "Good response";
});

    // DISLIKE
    const dislikeButton = createAction("dislike", "Bad response", function () {
  const isSelected = this.classList.toggle("selected");
  likeButton.classList.remove("selected");

  this.dataset.tooltip = isSelected
    ? "Feedback recorded"
    : "Bad response";
});
    // READ ALOUD
    // READ ALOUD — PLAY / PAUSE / RESUME
const speakButton = createAction("speak", "Read aloud", () => {
  if (!("speechSynthesis" in window)) return;

  const speech = window.speechSynthesis;

  // Pause current speech
  if (speech.speaking && !speech.paused) {
    speech.pause();
    speakButton.dataset.tooltip = "Resume reading";
    return;
  }

  // Resume paused speech
  if (speech.paused) {
    speech.resume();
    speakButton.dataset.tooltip = "Pause reading";
    return;
  }

  // Start new speech
  speech.cancel();

  const utterance = new SpeechSynthesisUtterance(content);

  utterance.onstart = () => {
    speakButton.dataset.tooltip = "Pause reading";
  };

  utterance.onend = () => {
    speakButton.dataset.tooltip = "Read aloud";
  };

  utterance.onerror = () => {
    speakButton.dataset.tooltip = "Read aloud";
  };

  speech.speak(utterance);
});

    // SHARE
    // SHARE — NATIVE SHARING + COPY FALLBACK
const shareButton = createAction("share", "Share", async () => {
  try {
    if (navigator.share) {
      await navigator.share({
        title: "NOVA AI Response",
        text: content
      });

      shareButton.dataset.tooltip = "Shared!";
    } else {
      await navigator.clipboard.writeText(content);

      shareButton.dataset.tooltip = "Copied!";
      shareButton.classList.add("copied");

      setTimeout(() => {
        shareButton.dataset.tooltip = "Share";
        shareButton.classList.remove("copied");
      }, 1800);
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Sharing failed:", error);
    }
  }
});

    // MORE OPTIONS
    
// MORE OPTIONS
createAction("more", "More", () => {
  const existingMenu = toolbar.querySelector(".message-more-menu");

  if (existingMenu) {
    existingMenu.remove();
    return;
  }

  const menu = document.createElement("div");
  menu.className = "message-more-menu";

  // COPY RESPONSE
  const copyOption = document.createElement("button");
  copyOption.textContent = "Copy response";
  copyOption.onclick = async () => {
    try {
      await navigator.clipboard.writeText(content);
      copyOption.textContent = "Copied!";
      setTimeout(() => menu.remove(), 1000);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  // SELECT TEXT
  const selectOption = document.createElement("button");
  selectOption.textContent = "Select text";
  selectOption.onclick = () => {
    const selection = window.getSelection();
    const range = document.createRange();

    range.selectNodeContents(body);
    selection.removeAllRanges();
    selection.addRange(range);

    menu.remove();
  };

  menu.append(copyOption, selectOption);
  toolbar.appendChild(menu);
});
    wrapper.appendChild(toolbar);
  }

  messages.appendChild(wrapper);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  return wrapper;
}


/* NOVA — IMAGE MESSAGE DISPLAY */

function renderAttachmentInMessage(wrapper, file) {
  if (!wrapper || !file) return;

  const body = wrapper.querySelector(".message-content");
  if (!body) return;

  if (file.type.startsWith("image/")) {
    wrapper.classList.add("has-image-attachment");

    const image = document.createElement("img");

    image.className = "message-attachment-image";
    image.src = URL.createObjectURL(file);
    image.alt = file.name;
    image.loading = "lazy";

    image.addEventListener("click", () => {
      window.open(image.src, "_blank");
    });

    body.insertBefore(image, body.firstChild);

  } else {
    const attachment = document.createElement("div");

    attachment.className = "message-document";
    attachment.textContent = "📄 " + file.name;

    body.insertBefore(attachment, body.firstChild);
  }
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

async function analyzeUploadedFile(file, question) {
  const formData = new FormData();

  formData.append("file", file);
  formData.append(
    "question",
    question || "Analyse this document and explain its contents."
  );

  const response = await fetch(FILE_API_URL, {
    method: "POST",
    body: formData
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "NOVA could not analyse this file."
    );
  }

  if (!data.reply) {
    throw new Error("NOVA returned an empty response.");
  }

  return data.reply;
}


/* =====================================
   NOVA IMAGE ANALYSIS
===================================== */

const IMAGE_API_URL =
  "https://my-nova-backend-2.onrender.com/api/analyze-image";

async function analyzeUploadedImage(file, question) {
  const formData = new FormData();

  formData.append("image", file);
  formData.append(
    "question",
    question || "Examine this image and explain what is visible."
  );

  const response = await fetch(IMAGE_API_URL, {
    method: "POST",
    body: formData
  });

  let data;

  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The image server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.error || "NOVA could not analyse this image."
    );
  }

  if (!data.reply) {
    throw new Error("NOVA returned an empty image analysis.");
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
const userContent = file.type.startsWith("image/")
  ? text
  : text
    ? text + "\n\n📎 Attached file: " + file.name
    : "📎 Attached file: " + file.name;

chat.messages.push({
  role: "user",
  content: userContent
});

    if (chat.messages.length === 1) {
      chat.title = text.slice(0, 30) || "Document analysis";
    }

    const userBubble = displayMessage("user", userContent);

if (userBubble) {
  renderAttachmentInMessage(userBubble, file);
}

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
  updateNovaComposer();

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


/* =====================================
   NOVA — PREMIUM ATTACHMENT PREVIEWS
===================================== */

function renderFilePreview() {
  if (!filePreview) return;

  filePreview.innerHTML = "";

  selectedFiles.forEach((file, index) => {
    const card = document.createElement("div");
    card.className = "file-card";

    // IMAGE PREVIEW
    if (file.type.startsWith("image/")) {
      const image = document.createElement("img");

      image.className = "file-thumbnail";
      image.src = URL.createObjectURL(file);
      image.alt = file.name;

      image.onload = () => URL.revokeObjectURL(image.src);

      card.appendChild(image);

    } else {
      // DOCUMENT ICON
      const icon = document.createElement("span");

      icon.className = "file-icon";
      icon.textContent = file.name.toLowerCase().endsWith(".pdf")
        ? "📕"
        : "📄";

      card.appendChild(icon);
    }

    // FILE INFORMATION
    const info = document.createElement("div");
    info.className = "file-info";

    const name = document.createElement("strong");
    name.textContent = file.name;

    const size = document.createElement("small");
    size.textContent = formatFileSize(file.size);

    info.append(name, size);

    // REMOVE BUTTON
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

    card.append(info, remove);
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



/* =====================================
   NOVA AI — REAL-TIME VOICE MODE
===================================== */

const voiceModal = document.getElementById("voiceModal");
const voiceOrb = document.getElementById("voiceOrb");
const voiceTitle = document.getElementById("voiceTitle");
const voiceSubtitle = document.getElementById("voiceSubtitle");
const voiceConnectionStatus =
  document.getElementById("voiceConnectionStatus");

const voiceMuteBtn = document.getElementById("voiceMuteBtn");
const voiceEndBtn = document.getElementById("voiceEndBtn");
const closeVoiceBtn = document.getElementById("closeVoiceBtn");

const VOICE_SESSION_URL =
  "https://my-nova-backend-2.onrender.com/api/voice/session";

let voiceConnection = null;
let voiceStream = null;
let voiceDataChannel = null;
let voiceAudio = null;
let voiceMuted = false;

function updateVoiceInterface(title, subtitle, status) {
  if (voiceTitle) voiceTitle.textContent = title;
  if (voiceSubtitle) voiceSubtitle.textContent = subtitle;

  if (voiceConnectionStatus) {
    voiceConnectionStatus.textContent = status;
  }
}

async function startNovaVoice() {
  if (!voiceModal || !navigator.mediaDevices?.getUserMedia) {
    alert("NOVA voice requires microphone access in a supported browser.");
    return;
  }

  voiceModal.classList.add("active");

  updateVoiceInterface(
    "NOVA",
    "Connecting...",
    "Starting voice session"
  );

  try {
    // Request microphone access
    voiceStream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    // Request temporary voice credentials from our backend
    const sessionResponse = await fetch(VOICE_SESSION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({})
    });

    const sessionData = await sessionResponse.json();

    if (!sessionResponse.ok || !sessionData.client_secret) {
      throw new Error(
        sessionData.error || "Could not create voice session."
      );
    }

    // Create WebRTC connection
    voiceConnection = new RTCPeerConnection();

    // Receive NOVA's audio
    voiceAudio = document.createElement("audio");
    voiceAudio.autoplay = true;
    voiceAudio.playsInline = true;

    voiceConnection.ontrack = async event => {
      voiceAudio.srcObject = event.streams[0];

      try {
        await voiceAudio.play();
      } catch (error) {
        console.warn("Audio playback needs user interaction:", error);
      }
    };

    // Send microphone audio
    voiceStream.getTracks().forEach(track => {
      voiceConnection.addTrack(track, voiceStream);
    });

    // Receive real-time conversation events
    voiceDataChannel = voiceConnection.createDataChannel("oai-events");

    voiceDataChannel.onopen = () => {
      updateVoiceInterface(
        "NOVA",
        "Ready to talk?",
        "Connected"
      );
    };

    voiceDataChannel.onmessage = event => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "input_audio_buffer.speech_started") {
          updateVoiceInterface(
            "NOVA",
            "Listening to you...",
            "Listening"
          );
        }

        if (data.type === "response.created") {
          updateVoiceInterface(
            "NOVA",
            "Preparing your response...",
            "NOVA is responding"
          );
        }

        if (data.type === "response.done") {
          updateVoiceInterface(
            "NOVA",
            "Your turn. I'm listening.",
            "Connected"
          );
        }

        if (data.type === "error") {
          console.error("NOVA voice event error:", data);
        }

      } catch (error) {
        console.error("Voice event error:", error);
      }
    };

    // Create WebRTC offer
    const offer = await voiceConnection.createOffer();

    await voiceConnection.setLocalDescription(offer);

    // Send offer to OpenAI using temporary credentials
    const sdpResponse = await fetch(
      "https://api.openai.com/v1/realtime/calls",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${sessionData.client_secret}`,
          "Content-Type": "application/sdp"
        },
        body: offer.sdp
      }
    );

    if (!sdpResponse.ok) {
      throw new Error("Could not establish the voice connection.");
    }

    const answer = {
      type: "answer",
      sdp: await sdpResponse.text()
    };

    await voiceConnection.setRemoteDescription(answer);

    updateVoiceInterface(
      "NOVA",
      "Ready to talk?",
      "Connected"
    );

  } catch (error) {
    console.error("NOVA voice startup error:", error);

    updateVoiceInterface(
      "NOVA",
      "Unable to start voice mode.",
      error.message
    );

    stopNovaVoice();
  }
}

function stopNovaVoice() {
  if (voiceDataChannel) {
    voiceDataChannel.close();
    voiceDataChannel = null;
  }

  if (voiceConnection) {
    voiceConnection.close();
    voiceConnection = null;
  }

  if (voiceStream) {
    voiceStream.getTracks().forEach(track => track.stop());
    voiceStream = null;
  }

  if (voiceAudio) {
    voiceAudio.pause();
    voiceAudio.srcObject = null;
    voiceAudio = null;
  }

  voiceMuted = false;

  if (voiceMuteBtn) {
    voiceMuteBtn.textContent = "🎙";
  }

  if (voiceModal) {
    voiceModal.classList.remove("active");
  }

  updateVoiceInterface(
    "NOVA",
    "Ready to talk?",
    "Not connected"
  );
}

// Open voice mode
micBtn?.addEventListener("click", startNovaVoice);

// Mute and unmute microphone
voiceMuteBtn?.addEventListener("click", () => {
  if (!voiceStream) return;

  voiceMuted = !voiceMuted;

  voiceStream.getAudioTracks().forEach(track => {
    track.enabled = !voiceMuted;
  });

  voiceMuteBtn.textContent = voiceMuted ? "🔇" : "🎙";

  updateVoiceInterface(
    "NOVA",
    voiceMuted ? "Microphone muted" : "I'm listening.",
    voiceMuted ? "Muted" : "Connected"
  );
});

// End voice conversation
voiceEndBtn?.addEventListener("click", stopNovaVoice);
closeVoiceBtn?.addEventListener("click", stopNovaVoice);

// Stop voice when the page is closed
window.addEventListener("beforeunload", stopNovaVoice);


/* =====================================
   NOVA SCAN — LIVE CAMERA ENGINE
===================================== */

const novaScanBtn = document.getElementById("novaScanBtn");
const novaScanModal = document.getElementById("novaScanModal");
const closeScanBtn = document.getElementById("closeScanBtn");

const novaCamera = document.getElementById("novaCamera");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const cameraStatus = document.getElementById("cameraStatus");

const startCameraBtn = document.getElementById("startCameraBtn");
const captureScanBtn = document.getElementById("captureScanBtn");
const switchCameraBtn = document.getElementById("switchCameraBtn");

const scanCategory = document.getElementById("scanCategory");
const scanQuestion = document.getElementById("scanQuestion");
const scanResult = document.getElementById("scanResult");
const novaCaptureCanvas = document.getElementById("novaCaptureCanvas");

let novaCameraStream = null;
let novaFacingMode = "environment";
let novaScanBusy = false;


/* START LIVE CAMERA */

async function startNovaCamera() {
  if (!novaCamera || !navigator.mediaDevices?.getUserMedia) {
    if (cameraStatus) {
      cameraStatus.textContent =
        "Camera unavailable. Use a supported HTTPS browser.";
    }
    return;
  }

  stopNovaCamera();

  if (cameraStatus) {
    cameraStatus.textContent = "Requesting camera permission...";
  }

  if (startCameraBtn) {
    startCameraBtn.disabled = true;
  }

  try {
    novaCameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: novaFacingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    novaCamera.srcObject = novaCameraStream;
    await novaCamera.play();

    if (cameraPlaceholder) {
      cameraPlaceholder.style.display = "none";
    }

    novaCamera.style.display = "block";

    if (captureScanBtn) {
      captureScanBtn.disabled = false;
    }

    if (cameraStatus) {
      cameraStatus.textContent = "Camera connected. Ready to scan.";
    }

  } catch (error) {
    console.error("NOVA camera error:", error);

    stopNovaCamera();

    if (cameraStatus) {
      cameraStatus.textContent =
        error.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in browser settings."
          : "Could not start camera. Check camera availability.";
    }

  } finally {
    if (startCameraBtn) {
      startCameraBtn.disabled = false;
    }
  }
}


/* STOP CAMERA AND RELEASE PERMISSION */

function stopNovaCamera() {
  if (novaCameraStream) {
    novaCameraStream.getTracks().forEach(track => track.stop());
    novaCameraStream = null;
  }

  if (novaCamera) {
    novaCamera.pause();
    novaCamera.srcObject = null;
    novaCamera.style.display = "none";
  }

  if (cameraPlaceholder) {
    cameraPlaceholder.style.display = "flex";
  }

  if (captureScanBtn) {
    captureScanBtn.disabled = true;
  }
}


/* OPEN SCANNER */

novaScanBtn?.addEventListener("click", () => {
  novaScanModal?.classList.add("active");

  if (scanResult) {
    scanResult.textContent = "";
  }

  startNovaCamera();
});


/* CLOSE SCANNER */

function closeNovaScan() {
  stopNovaCamera();

  novaScanModal?.classList.remove("active");

  novaScanBusy = false;

  if (cameraStatus) {
    cameraStatus.textContent = "Camera not started";
  }

  if (captureScanBtn) {
    captureScanBtn.disabled = true;
    captureScanBtn.textContent = "◎ CAPTURE & ANALYSE";
  }
}

closeScanBtn?.addEventListener("click", closeNovaScan);


/* MANUAL CAMERA START */

startCameraBtn?.addEventListener("click", startNovaCamera);


/* SWITCH FRONT / BACK CAMERA */

switchCameraBtn?.addEventListener("click", async () => {
  novaFacingMode =
    novaFacingMode === "environment" ? "user" : "environment";

  await startNovaCamera();
});


/* CAPTURE AND ANALYSE */

captureScanBtn?.addEventListener("click", async () => {
  if (!novaCameraStream || !novaCamera || novaScanBusy) {
    return;
  }

  const width = novaCamera.videoWidth;
  const height = novaCamera.videoHeight;

  if (!width || !height) {
    if (cameraStatus) {
      cameraStatus.textContent = "Camera is not ready yet.";
    }
    return;
  }

  novaScanBusy = true;
  captureScanBtn.disabled = true;
  captureScanBtn.textContent = "ANALYSING...";

  if (cameraStatus) {
    cameraStatus.textContent = "Capturing image...";
  }

  if (scanResult) {
    scanResult.textContent = "NOVA is examining the image...";
  }

  try {
    novaCaptureCanvas.width = width;
    novaCaptureCanvas.height = height;

    const context = novaCaptureCanvas.getContext("2d");

    context.drawImage(novaCamera, 0, 0, width, height);

    const imageBlob = await new Promise((resolve, reject) => {
      novaCaptureCanvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error("Could not capture camera image."));
      }, "image/jpeg", 0.88);
    });

    const imageFile = new File(
      [imageBlob],
      "nova-scan.jpg",
      { type: "image/jpeg" }
    );

    const category = scanCategory?.value || "general";
    const userQuestion = scanQuestion?.value.trim() || "";

    const categoryInstructions = {
      general: "Identify the visible object or subject. Explain the visual evidence and uncertainty.",
      product: "Examine the visible product and readable ingredients or labels. Explain relevant general information and potential safety considerations.",
      plant: "Suggest a possible plant identification based on visible features. Explain uncertainty and general safety precautions. Do not recommend eating it.",
      health: "Provide general health information only. Do not diagnose, prescribe medication, or recommend treatment from an image. Explain when professional medical assessment may be appropriate.",
      safety: "Identify visible potential hazards. Explain general risks and safe precautions. Do not provide instructions for handling dangerous substances or equipment."
    };


const question = `
You are NOVA AI, an intelligent visual analysis assistant.

Analyse the attached image and answer the user's question.

CATEGORY: ${category}

TASK:
${categoryInstructions[category] || categoryInstructions.general}

USER QUESTION:
${userQuestion || "Identify and explain what is visible."}

RESPONSE STYLE:
Respond naturally, like ChatGPT. Be clear, professional and moderately detailed.

FORMAT:

**What I can identify**
Briefly describe the visible subject.

**Explanation**
Explain the most relevant information in a few sentences.

**Effects and risks**
Mention relevant effects or risks when applicable.

**What to do next**
Provide practical and safe next steps when necessary.

RULES:
- Keep answers concise but informative.
- Use short paragraphs and useful bullet points.
- Avoid unnecessary headings.
- Do not repeat information.
- Do not invent details that cannot be seen.
- Clearly mention uncertainty.
- For health-related images, provide general information only, never a diagnosis or prescription.
- Recommend qualified professional help when appropriate.
- Simple questions should receive simple answers.
`;
    if (cameraStatus) {
      cameraStatus.textContent = "Sending image to NOVA AI...";
    }

    const reply = await analyzeUploadedImage(imageFile, question);

    if (scanResult) {
      scanResult.textContent = reply;
    }

    if (cameraStatus) {
      cameraStatus.textContent = "Analysis complete.";
    }

  } catch (error) {
    console.error("NOVA SCAN ERROR:", error);

    if (scanResult) {
      scanResult.textContent =
        "NOVA couldn't complete the scan: " + error.message;
    }

    if (cameraStatus) {
      cameraStatus.textContent = "Scan failed. Please try again.";
    }

  } finally {
    novaScanBusy = false;

    if (captureScanBtn) {
      captureScanBtn.disabled = !novaCameraStream;
      captureScanBtn.textContent = "◎ CAPTURE & ANALYSE";
    }
  }
});


/* RELEASE CAMERA WHEN PAGE CLOSES */

window.addEventListener("beforeunload", stopNovaCamera);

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
/* NOVA — SMART SEND / VOICE SWITCH */

const novaComposer = document.querySelector(".composer");
const novaMessageInput = document.getElementById("messageInput");
const novaSendButton = document.getElementById("sendBtn");

function updateNovaComposer() {
  const hasText = novaMessageInput?.value.trim().length > 0;
  const hasFiles = selectedFiles.length > 0;

  const hasContent = hasText || hasFiles;

  novaComposer?.classList.toggle("has-message", hasContent);

  novaSendButton?.classList.toggle("has-message", hasContent);
  novaSendButton?.classList.toggle("active", hasContent);
}

novaMessageInput?.addEventListener("input", updateNovaComposer);

novaSendButton?.addEventListener("click", () => {
  setTimeout(updateNovaComposer, 100);
});

novaMessageInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    setTimeout(updateNovaComposer, 150);
  }
});

updateNovaComposer();

/* =====================================
   NOVA AI — SPEECH TO TEXT DICTATION
===================================== */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

let dictationRecognition = null;
let isDictating = false;

function updateDictationUI(active) {
  if (!dictationBtn) return;

  dictationBtn.classList.toggle("recording", active);

  dictationBtn.setAttribute(
    "aria-label",
    active ? "Stop dictation" : "Speak a message"
  );

  dictationBtn.title = active
    ? "Stop dictation"
    : "Speak a message";
}

function startDictation() {
  if (!SpeechRecognition) {
    alert("Speech recognition is not supported in this browser.");
    return;
  }

  if (isDictating && dictationRecognition) {
    dictationRecognition.stop();
    return;
  }

  dictationRecognition = new SpeechRecognition();

  dictationRecognition.lang = "en-US";
  dictationRecognition.continuous = false;
  dictationRecognition.interimResults = false;

  dictationRecognition.onstart = () => {
    isDictating = true;
    updateDictationUI(true);
  };

  dictationRecognition.onresult = (event) => {
    const transcript =
      event.results?.[0]?.[0]?.transcript?.trim();

    if (!transcript || !messageInput) return;

    const existingText = messageInput.value.trim();

    messageInput.value = existingText
      ? existingText + " " + transcript
      : transcript;

    messageInput.dispatchEvent(
      new Event("input", { bubbles: true })
    );

    messageInput.focus();
  };

  dictationRecognition.onerror = (event) => {
    console.warn("NOVA dictation error:", event.error);
  };

  dictationRecognition.onend = () => {
    isDictating = false;
    updateDictationUI(false);
  };

  try {
    dictationRecognition.start();
  } catch (error) {
    console.error("Dictation failed:", error);
    isDictating = false;
    updateDictationUI(false);
  }
}

dictationBtn?.addEventListener("click", startDictation);
