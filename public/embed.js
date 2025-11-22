(() => {
  console.log("✅ PromoHubAI Embed Loaded");

  // ====== READ CHATBOT ID ======
  const chatbotId =
    document.currentScript.getAttribute("data-chatbot-id") ||
    localStorage.getItem("businessChatbotId");

  if (!chatbotId) {
    console.error("❌ PromoHubAI Error: Missing data-chatbot-id");
    return;
  }

  // ====== API BASE ======
  const apiBase =
    window.location.hostname.includes("localhost")
      ? "http://localhost:8787"
      : "https://api.promohubai.com";

  const api = (path) =>
    `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;

  // ====== SESSION MANAGEMENT ======
  let sessionId = localStorage.getItem("phai_session");
  if (!sessionId) {
    sessionId = "phai_" + crypto.randomUUID();
    localStorage.setItem("phai_session", sessionId);
  }

  // ====== CREATE WIDGET BUTTON ======
  const widgetBtn = document.createElement("div");
  widgetBtn.id = "promo-widget-btn";
  widgetBtn.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    width: 60px;
    height: 60px;
    background: #6b4bff;
    border-radius: 50%;
    cursor: pointer;
    display:flex;
    align-items:center;
    justify-content:center;
    z-index: 9999;
    color:#fff;
    font-size:28px;
  `;
  widgetBtn.innerHTML = "💬";
  document.body.appendChild(widgetBtn);

  // ====== CHAT WINDOW ======
  const chatWindow = document.createElement("div");
  chatWindow.id = "promo-chat-window";
  chatWindow.style.cssText = `
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    background: white;
    display: none;
    flex-direction: column;
    z-index: 99999;
  `;
  chatWindow.innerHTML = `
    <div style="padding:16px; background:#6b4bff; color:white; font-size:18px; display:flex; justify-content:space-between;">
      <strong>PromoHubAI Assistant</strong>
      <span id="promo-close" style="cursor:pointer; font-size:22px;">✕</span>
    </div>
    <div id="chat-messages" style="flex:1; padding:14px; overflow-y:auto;"></div>
    <div style="padding:10px; display:flex; gap:8px;">
      <input id="chat-input" type="text" placeholder="Type your message…" style="flex:1; padding:12px; border-radius:8px; border:1px solid #ccc;">
      <button id="chat-send-btn" style="padding:12px 16px; background:#6b4bff; color:white; border:none; border-radius:6px;">➤</button>
    </div>
  `;
  document.body.appendChild(chatWindow);

  // ====== UTILS ======
  const addMessage = (role, text) => {
    const messages = document.getElementById("chat-messages");
    const div = document.createElement("div");
    div.style.margin = "6px";
    div.style.whiteSpace = "pre-wrap";

    if (role === "user") {
      div.style.textAlign = "right";
      div.innerHTML = `<span style="background:#6b4bff;color:white;padding:8px 12px;border-radius:10px;display:inline-block;">${text}</span>`;
    } else {
      div.innerHTML = `<span style="background:#eee;padding:8px 12px;border-radius:10px;display:inline-block;">${text}</span>`;
    }

    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  };

  const addLoading = () => {
    addMessage("assistant", "...");
  };

  const replaceLastLoading = (text) => {
    const messages = document.getElementById("chat-messages").children;
    const last = messages[messages.length - 1];
    last.innerHTML = `<span style="background:#eee;padding:8px 12px;border-radius:10px;display:inline-block;">${text}</span>`;
  };

  // ====== LOAD WELCOME MESSAGE (once) ======
  let loadedWelcome = false;

  const loadWelcome = async () => {
    if (loadedWelcome) return;
    loadedWelcome = true;

    try {
      const res = await fetch(api(`/chatbot/chat_init?chatbotId=${chatbotId}`));
      const data = await res.json();

      if (data.success) {
        if (data.welcomeMessage) addMessage("assistant", data.welcomeMessage);

        if (data.quickMenu) {
          const menuLines = data.quickMenu.split("\n");
          addMessage(
            "assistant",
            menuLines.map((m, i) => `${i + 1}. ${m}`).join("\n")
          );
        }
      }
    } catch (e) {
      addMessage("assistant", "Hello! How can I assist you today?");
    }
  };

  // ====== BUTTON EVENT ======
  widgetBtn.onclick = () => {
    chatWindow.style.display = "flex";
    loadWelcome();
  };

  document.getElementById("promo-close").onclick = () => {
    chatWindow.style.display = "none";
  };

  // ====== SEND MESSAGE ======
  async function send() {
    const input = document.getElementById("chat-input");
    const msg = input.value.trim();
    if (!msg) return;

    addMessage("user", msg);
    input.value = "";

    // Loading bubble
    addLoading();

    try {
      const res = await fetch(api("/chatbot/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatbotId,
          sessionId,
          message: msg,
        }),
      });

      const data = await res.json();
      replaceLastLoading(data.reply || "Sorry, something went wrong.");
    } catch (e) {
      replaceLastLoading("Oops! Connection error.");
    }
  }

  document.getElementById("chat-send-btn").onclick = send;
  document.getElementById("chat-input").addEventListener("keypress", (e) => {
    if (e.key === "Enter") send();
  });
})();
