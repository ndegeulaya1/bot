export const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cloudflare Assistant and Personal Info Chat</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
    
    :root {
      --bg-color: #0d1117;
      --text-color: #c9d1d9;
      --bubble-user: #238636;
      --bubble-bot: #161b22;
      --border-color: #30363d;
      --accent: #58a6ff;
    }
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      font-family: 'Inter', sans-serif;
      background-color: var(--bg-color);
      color: var(--text-color);
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }
    
    header {
      background: rgba(22, 27, 34, 0.8);
      backdrop-filter: blur(10px);
      padding: 1rem;
      text-align: center;
      border-bottom: 1px solid var(--border-color);
      font-weight: 600;
      font-size: 1.2rem;
      color: #fff;
      z-index: 10;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .logout-btn {
      background: transparent;
      border: 1px solid var(--border-color);
      color: var(--text-color);
      padding: 0.4rem 1rem;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.9rem;
      display: none;
    }
    
    #auth-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 1;
      gap: 1.5rem;
    }

    .auth-box {
      background: #161b22;
      border: 1px solid var(--border-color);
      padding: 2.5rem;
      border-radius: 12px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }

    .auth-box h2 {
      margin-bottom: 1.5rem;
      text-align: center;
      color: #fff;
    }

    .auth-box input {
      width: 100%;
      background: #010409;
      border: 1px solid var(--border-color);
      padding: 0.8rem;
      border-radius: 6px;
      color: #fff;
      margin-bottom: 1rem;
    }

    .auth-box button {
      width: 100%;
      background: linear-gradient(135deg, #2ea043, #238636);
      border: none;
      color: #fff;
      padding: 0.8rem;
      border-radius: 6px;
      font-weight: 600;
      cursor: pointer;
      margin-bottom: 1rem;
    }

    .auth-toggle {
      text-align: center;
      font-size: 0.9rem;
      color: var(--accent);
      cursor: pointer;
    }

    #app-container {
      display: none;
      flex: 1;
      flex-direction: column;
      overflow: hidden;
    }
    
    #chat-container {
      flex: 1;
      overflow-y: auto;
      padding: 1.5rem 1rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      scroll-behavior: smooth;
    }

    #chat-container::-webkit-scrollbar { width: 8px; }
    #chat-container::-webkit-scrollbar-track { background: transparent; }
    #chat-container::-webkit-scrollbar-thumb { background: #30363d; border-radius: 4px; }
    
    .message-row {
      display: flex;
      width: 100%;
      max-width: 800px;
      margin: 0 auto;
    }
    
    .message-row.user { justify-content: flex-end; }
    .message-row.bot { justify-content: flex-start; }
    .message-row.system { justify-content: center; margin: 1rem 0; width: 100%; display: flex;}
    
    .bubble {
      max-width: 80%;
      padding: 1rem 1.2rem;
      border-radius: 18px;
      line-height: 1.5;
      font-size: 1rem;
      word-wrap: break-word;
      animation: fadeIn 0.3s ease forwards;
    }
    
    .bubble.user {
      background-color: var(--bubble-user);
      color: #fff;
      border-bottom-right-radius: 4px;
      box-shadow: 0 4px 15px rgba(35, 134, 54, 0.2);
    }
    
    .bubble.bot {
      background-color: var(--bubble-bot);
      border: 1px solid var(--border-color);
      border-bottom-left-radius: 4px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
    }

    .bubble.system {
      background: transparent;
      color: #8b949e;
      font-size: 0.85rem;
      text-align: center;
    }

    .bubble img {
      max-width: 100%;
      border-radius: 8px;
      margin-top: 10px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    }

    .chart-voice-btn {
      margin-top: 0.65rem;
      background: linear-gradient(135deg, #0284c7, #1d4ed8);
      border: none;
      color: #fff;
      padding: 0.48rem 0.78rem;
      border-radius: 8px;
      font-size: 0.84rem;
      cursor: pointer;
      font-weight: 600;
    }

    .chart-voice-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .message-voice-btn {
      margin-top: 0.65rem;
      background: linear-gradient(135deg, #0891b2, #155e75);
      border: none;
      color: #fff;
      padding: 0.44rem 0.76rem;
      border-radius: 8px;
      font-size: 0.82rem;
      cursor: pointer;
      font-weight: 600;
    }

    .message-voice-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .input-area {
      background: rgba(13, 17, 23, 0.8);
      backdrop-filter: blur(12px);
      padding: 1.5rem;
      border-top: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
    }

    .mode-picker {
      width: 100%;
      max-width: 800px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.8rem;
    }

    .mode-btn {
      background: rgba(22, 27, 34, 0.9);
      border: 1px solid var(--border-color);
      color: var(--text-color);
      padding: 0.9rem 1rem;
      border-radius: 14px;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.2s ease, transform 0.2s ease, background 0.2s ease;
    }

    .mode-btn strong,
    .mode-btn span {
      display: block;
    }

    .mode-btn strong {
      color: #fff;
      margin-bottom: 0.2rem;
    }

    .mode-btn span {
      color: #8b949e;
      font-size: 0.88rem;
      line-height: 1.4;
    }

    .mode-btn.active {
      border-color: var(--accent);
      background: rgba(56, 139, 253, 0.15);
      transform: translateY(-1px);
    }

    .voice-panel {
      width: 100%;
      max-width: 800px;
      display: flex;
      gap: 0.8rem;
      align-items: center;
      background: rgba(22, 27, 34, 0.9);
      border: 1px solid var(--border-color);
      border-radius: 14px;
      padding: 0.7rem 0.8rem;
    }

    .voice-btn {
      border: 1px solid var(--border-color);
      background: #0f172a;
      color: #fff;
      padding: 0.55rem 0.9rem;
      border-radius: 10px;
      cursor: pointer;
      font-size: 0.9rem;
      white-space: nowrap;
    }

    .voice-btn.primary {
      background: linear-gradient(135deg, #0ea5e9, #2563eb);
      border-color: transparent;
      font-weight: 600;
    }

    .voice-btn:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    #voice-status {
      color: #93c5fd;
      font-size: 0.88rem;
      line-height: 1.3;
    }

    .voice-style-wrap {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 0.45rem;
      color: #93c5fd;
      font-size: 0.84rem;
    }

    #tts-speaker {
      border: 1px solid var(--border-color);
      background: #0f172a;
      color: #fff;
      padding: 0.35rem 0.45rem;
      border-radius: 8px;
      font-size: 0.84rem;
    }
    
    #chat-form {
      display: flex;
      width: 100%;
      max-width: 800px;
      gap: 0.8rem;
    }
    
    #chat-form input {
      flex: 1;
      background: rgba(22, 27, 34, 0.8);
      border: 1px solid var(--border-color);
      padding: 1rem 1.2rem;
      border-radius: 24px;
      color: #fff;
      font-size: 1rem;
      outline: none;
    }
    
    #chat-form input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(88, 166, 255, 0.15);
    }
    
    #send-btn {
      background: linear-gradient(135deg, #2ea043, #238636);
      border: none;
      color: #fff;
      padding: 0 1.5rem;
      border-radius: 24px;
      font-weight: 600;
      cursor: pointer;
    }

    #send-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      background: #30363d;
    }
    
    .thinking {
      display: flex;
      gap: 5px;
      align-items: center;
      height: 24px;
    }
    
    .dot {
      width: 6px;
      height: 6px;
      background-color: #8b949e;
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out both;
    }
    .dot:nth-child(1) { animation-delay: -0.32s; }
    .dot:nth-child(2) { animation-delay: -0.16s; }
    
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }

    /* Mobile Responsiveness */
    @media (max-width: 600px) {
      .auth-box {
        padding: 1.5rem;
        margin: 1rem;
        width: calc(100% - 2rem);
      }
      
      .input-area {
        padding: 1rem;
      }

      .mode-picker {
        grid-template-columns: 1fr;
      }

      .voice-panel {
        flex-wrap: wrap;
      }

      #chat-form input {
        padding: 0.8rem 1rem;
        font-size: 0.95rem;
      }

      #send-btn {
        padding: 0 1.2rem;
        font-size: 0.95rem;
      }

      .bubble {
        max-width: 90%;
        padding: 0.8rem 1rem;
        font-size: 0.95rem;
      }

      header {
        font-size: 1rem;
        padding: 0.8rem;
      }
    }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
</head>
<body>
  <header>
    <div></div>
    <div id="app-title">Cloudflare AI Assistant</div>
    <button id="logout-btn" class="logout-btn">Log Out</button>
  </header>
  
  <div id="auth-container">
    <div class="auth-box">
      <h2 id="auth-title">Log In</h2>
      <form id="auth-form">
        <input type="email" id="email" placeholder="Email Address" required>
        <input type="password" id="password" placeholder="Password" required>
        <button type="submit" id="auth-submit">Continue</button>
      </form>
      <div id="auth-error" style="color: #f85149; margin-bottom: 1rem; text-align: center; display: none;"></div>
      <div class="auth-toggle" id="auth-toggle">Need an account? Sign up</div>
    </div>
  </div>

    <div id="app-container">
    <div id="chat-container"></div>
    
    <div class="input-area">
      <div class="mode-picker">
        <button type="button" class="mode-btn active" data-mode="cloudflare">
          <strong>Cloudflare AI Assistant</strong>
          <span>Answers Cloudflare product, API, docs, and platform questions.</span>
        </button>
        <button type="button" class="mode-btn" data-mode="personal">
          <strong>Personal Info</strong>
          <span>Answers from your AI Search knowledge base only.</span>
        </button>
      </div>
      <div class="voice-panel">
        <button type="button" id="voice-toggle-btn" class="voice-btn primary">Start Voice</button>
        <button type="button" id="voice-mute-btn" class="voice-btn" disabled>Mute</button>
        <div id="voice-status">Voice: idle</div>
        <label class="voice-style-wrap">
          <span>Voice style</span>
          <select id="tts-speaker">
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      </div>
      <form id="chat-form">
        <input type="text" id="user-input" placeholder="Ask about Cloudflare... or say 'generate a chart'" autocomplete="off" required>
        <button type="submit" id="send-btn">Send</button>
      </form>
    </div>
  </div>

  <script>
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    const logoutBtn = document.getElementById('logout-btn');
    const chatContainer = document.getElementById('chat-container');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const appTitle = document.getElementById('app-title');
    const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
    const voiceToggleBtn = document.getElementById('voice-toggle-btn');
    const voiceMuteBtn = document.getElementById('voice-mute-btn');
    const voiceStatus = document.getElementById('voice-status');
    const ttsSpeaker = document.getElementById('tts-speaker');
    
    let isLogin = true;
    let activeMode = 'cloudflare';
    let voiceClient = null;
    let voiceMuted = false;
    let voiceConnected = false;
    let voiceInCall = false;
    let voiceConnecting = false;
    let voiceRenderedMessages = 0;
    let selectedSpeaker = localStorage.getItem('cf-tts-speaker') || 'female';

    if (ttsSpeaker) {
      ttsSpeaker.value = selectedSpeaker;
      ttsSpeaker.addEventListener('change', () => {
        selectedSpeaker = ttsSpeaker.value === 'male' ? 'male' : 'female';
        localStorage.setItem('cf-tts-speaker', selectedSpeaker);
      });
    }

    const modeConfig = {
      cloudflare: {
        title: 'Cloudflare AI Assistant',
        placeholder: "Ask about Cloudflare... or say 'generate a chart'",
        empty: 'Hello. Ask a Cloudflare question or request a chart.',
        loading: 'Loading Cloudflare assistant history...'
      },
      personal: {
        title: 'Personal Info',
        placeholder: 'Ask something from your personal knowledge base...',
        empty: 'Hello. Ask something from your personal info index.',
        loading: 'Loading personal info history...'
      }
    };

    // Check auth state on load
    const token = localStorage.getItem('cf-jwt-token');
    if (token) {
      showApp();
    }

    document.getElementById('auth-toggle').addEventListener('click', () => {
      isLogin = !isLogin;
      document.getElementById('auth-title').innerText = isLogin ? 'Log In' : 'Sign Up';
      document.getElementById('auth-toggle').innerText = isLogin ? 'Need an account? Sign up' : 'Already have an account? Log in';
      document.getElementById('auth-error').style.display = 'none';
    });

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        if (!res.ok) throw new Error(await res.text());

        const data = await res.json();
        localStorage.setItem('cf-jwt-token', data.token);
        
        document.getElementById('auth-error').style.display = 'none';
        showApp();
      } catch (err) {
        const errEl = document.getElementById('auth-error');
        errEl.innerText = err.message;
        errEl.style.display = 'block';
      }
    });

    logoutBtn.addEventListener('click', () => {
      if (voiceClient) {
        try {
          voiceClient.endCall();
          voiceClient.disconnect();
        } catch (e) {}
      }
      voiceClient = null;
      voiceMuted = false;
      voiceConnected = false;
      voiceRenderedMessages = 0;
      localStorage.removeItem('cf-jwt-token');
      authContainer.style.display = 'flex';
      appContainer.style.display = 'none';
      logoutBtn.style.display = 'none';
      chatContainer.innerHTML = ''; // Clear chat
    });

    modeButtons.forEach((button) => {
      button.addEventListener('click', async () => {
        const nextMode = button.dataset.mode;
        if (!nextMode || nextMode === activeMode) return;
        activeMode = nextMode;
        syncModeUI();
        await loadHistory();
      });
    });

    function syncModeUI() {
      const config = modeConfig[activeMode];
      appTitle.innerText = config.title;
      chatInput.placeholder = config.placeholder;
      modeButtons.forEach((button) => {
        button.classList.toggle('active', button.dataset.mode === activeMode);
      });

      const voiceEnabled = activeMode === 'cloudflare';
      voiceToggleBtn.disabled = !voiceEnabled;
      voiceMuteBtn.disabled = !voiceEnabled || !voiceConnected;
      if (!voiceEnabled) {
        if (voiceClient) {
          try {
            voiceClient.endCall();
            voiceClient.disconnect();
          } catch (e) {}
        }
        voiceClient = null;
        voiceMuted = false;
        voiceConnected = false;
        voiceInCall = false;
        voiceRenderedMessages = 0;
        voiceToggleBtn.innerText = 'Start Voice';
        voiceMuteBtn.innerText = 'Mute';
        voiceStatus.innerText = 'Voice: available in Cloudflare mode';
      } else if (!voiceClient) {
        voiceStatus.innerText = 'Voice: idle';
      }
    }

    async function loadHistory() {
      chatContainer.innerHTML = '';
      addMessageRow('system', modeConfig[activeMode].loading);

      try {
        const token = localStorage.getItem('cf-jwt-token');
        const res = await fetch('/api/history?mode=' + encodeURIComponent(activeMode), {
          headers: { 'Authorization': \`Bearer \${token}\` }
        });
        
        if (res.status === 401) {
          logoutBtn.click();
          return;
        }

        const data = await res.json();
        chatContainer.innerHTML = ''; 

        if (data.messages.length === 0) {
          addMessageRow('bot', modeConfig[activeMode].empty);
        } else {
          data.messages.forEach(msg => {
            const role = msg.role === 'user' ? 'user' : 'bot';
            addMessageRow(role, marked.parse(msg.content), false);
          });
        }
      } catch (e) {
        chatContainer.innerHTML = '';
        addMessageRow('system', 'Failed to load history.');
      }
    }

    async function showApp() {
      authContainer.style.display = 'none';
      appContainer.style.display = 'flex';
      logoutBtn.style.display = 'block';
      syncModeUI();
      await loadHistory();
    }

    function scrollToBottom() {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function addMessageRow(type, contentHTML, animate = true) {
      const row = document.createElement('div');
      row.className = \`message-row \${type}\`;
      
      const bubble = document.createElement('div');
      bubble.className = \`bubble \${type}\`;
      bubble.innerHTML = contentHTML;
      
      if (!animate) {
        bubble.style.animation = 'none';
      }

      row.appendChild(bubble);
      chatContainer.appendChild(row);
      attachMessageVoiceButton(type, bubble);
      attachChartVoiceButtons(bubble);
      scrollToBottom();
      return bubble;
    }

    function extractPlainTextForSpeech(root) {
      const clone = root.cloneNode(true);
      clone.querySelectorAll('.chart-voice-btn,.message-voice-btn').forEach((node) => node.remove());
      const text = (clone.textContent || '').trim();
      return text.replace(/\s+/g, ' ');
    }

    function attachMessageVoiceButton(type, bubble) {
      if (type !== 'bot' || bubble.dataset.messageVoiceAttached === '1') return;
      bubble.dataset.messageVoiceAttached = '1';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'message-voice-btn';
      button.innerText = 'Speak';

      button.addEventListener('click', async () => {
        const token = localStorage.getItem('cf-jwt-token');
        if (!token) return;

        const text = extractPlainTextForSpeech(bubble);
        if (!text) return;

        const originalText = button.innerText;
        button.disabled = true;
        button.innerText = 'Loading...';
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': \`Bearer \${token}\`,
            },
            body: JSON.stringify({ text, speaker: selectedSpeaker }),
          });

          if (res.status === 401) {
            logoutBtn.click();
            return;
          }

          if (!res.ok) {
            throw new Error(await res.text());
          }

          const audioBlob = await res.blob();
          const audioUrl = URL.createObjectURL(audioBlob);
          const audio = new Audio(audioUrl);
          audio.onended = () => URL.revokeObjectURL(audioUrl);
          await audio.play();
        } catch (err) {
          addMessageRow('system', 'Failed to play message voice: ' + (err?.message || 'unknown'));
        } finally {
          button.disabled = false;
          button.innerText = originalText;
        }
      });

      bubble.appendChild(button);
    }

    function attachChartVoiceButtons(bubble) {
      const images = Array.from(bubble.querySelectorAll('img'));
      for (const image of images) {
        const src = image.getAttribute('src') || '';
        const isChartImage =
          src.startsWith('/api/charts/') ||
          src.includes('/api/charts/');
        if (!isChartImage || image.dataset.voiceAttached === '1') continue;
        image.dataset.voiceAttached = '1';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chart-voice-btn';
        button.innerText = 'Speak chart';

        button.addEventListener('click', async () => {
          const token = localStorage.getItem('cf-jwt-token');
          if (!token) return;

          const voiceUrlBase = src.endsWith('/voice') ? src : (src + '/voice');
          const voiceUrl =
            voiceUrlBase +
            (voiceUrlBase.includes('?') ? '&' : '?') +
            'speaker=' +
            encodeURIComponent(selectedSpeaker);
          button.disabled = true;
          const originalText = button.innerText;
          button.innerText = 'Loading...';

          try {
            const res = await fetch(voiceUrl, {
              headers: { 'Authorization': \`Bearer \${token}\` }
            });

            if (res.status === 401) {
              logoutBtn.click();
              return;
            }

            if (!res.ok) {
              throw new Error(await res.text());
            }

            const audioBlob = await res.blob();
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);
            audio.onended = () => URL.revokeObjectURL(audioUrl);
            await audio.play();
          } catch (err) {
            addMessageRow('system', 'Failed to play chart voice: ' + (err?.message || 'unknown'));
          } finally {
            button.disabled = false;
            button.innerText = originalText;
          }
        });

        image.insertAdjacentElement('afterend', button);
      }
    }

    async function typeText(element, text, speed = 15) {
      element.innerHTML = '';
      const htmlText = marked.parse(text); // Convert Markdown to HTML early
      
      // For simplicity with HTML tags (like images), we just inject the html directly rather than 
      // character-by-character, OR we can just reveal it instantly for markdown.
      // Let's reveal instantly because mixed Markdown/HTML breaks if we cut it in half.
      element.innerHTML = htmlText;
      const parentRow = element.closest('.message-row');
      const messageType = parentRow?.classList.contains('bot') ? 'bot' : '';
      if (messageType) {
        attachMessageVoiceButton(messageType, element);
      }
      attachChartVoiceButtons(element);
      scrollToBottom();
    }

    function setVoiceStatus(nextStatus) {
      voiceStatus.innerText = 'Voice: ' + nextStatus;
    }

    function normalizeStatusEvent(statusEvent) {
      if (typeof statusEvent === 'string') return statusEvent;
      if (statusEvent && typeof statusEvent.detail === 'string') return statusEvent.detail;
      if (statusEvent && typeof statusEvent.status === 'string') return statusEvent.status;
      return 'unknown';
    }

    function normalizeErrorEvent(errEvent) {
      if (errEvent === null || errEvent === undefined) return null;
      if (typeof errEvent === 'string') return errEvent;
      if (errEvent.message) return errEvent.message;
      if (errEvent.error && errEvent.error.message) return errEvent.error.message;
      if (errEvent.detail && errEvent.detail.message) return errEvent.detail.message;
      if (errEvent.detail && typeof errEvent.detail === 'string') return errEvent.detail;
      return 'unknown';
    }

    async function waitForVoiceConnected(timeoutMs = 8000) {
      const started = Date.now();
      while (!voiceConnected && (!voiceClient || !voiceClient.connected)) {
        if (Date.now() - started > timeoutMs) {
          throw new Error('Voice connection timed out.');
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    async function ensureVoiceClient() {
      if (voiceClient) return voiceClient;

      const token = localStorage.getItem('cf-jwt-token');
      if (!token) throw new Error('Please log in again to use voice.');

      const voiceModule = await import('https://esm.sh/@cloudflare/voice/client');
      voiceClient = new voiceModule.VoiceClient({
        agent: 'CloudflareVoiceAgent',
        query: { token }
      });

      voiceClient.addEventListener('statuschange', (statusEvent) => {
        const status = normalizeStatusEvent(statusEvent);
        voiceInCall = status !== 'idle';
        voiceConnected = voiceClient.connected;
        voiceToggleBtn.innerText = voiceInCall ? 'End Voice' : 'Start Voice';
        voiceMuteBtn.disabled = !voiceInCall || activeMode !== 'cloudflare' || voiceConnecting;
        setVoiceStatus(status);
      });

      voiceClient.addEventListener('connectionchange', (connected) => {
        voiceConnected = !!connected;
        if (!voiceConnected) {
          voiceInCall = false;
        }
        voiceToggleBtn.innerText = voiceInCall ? 'End Voice' : 'Start Voice';
        voiceMuteBtn.disabled = !voiceInCall || activeMode !== 'cloudflare' || voiceConnecting;
        if (voiceConnected && voiceStatus.innerText.endsWith('idle')) {
          setVoiceStatus('connected');
        }
      });

      voiceClient.addEventListener('error', (errEvent) => {
        const message = normalizeErrorEvent(errEvent);
        if (!message) return;
        setVoiceStatus('error');
        addMessageRow('system', 'Voice error: ' + message);
      });

      voiceClient.addEventListener('transcriptchange', (messages) => {
        for (let i = voiceRenderedMessages; i < messages.length; i++) {
          const item = messages[i];
          if (!item?.text) continue;
          const role = item.role === 'user' ? 'user' : 'bot';
          addMessageRow(role, marked.parse(item.text), false);
        }
        voiceRenderedMessages = messages.length;
      });

      voiceClient.connect();
      return voiceClient;
    }

    voiceToggleBtn.addEventListener('click', async () => {
      if (activeMode !== 'cloudflare') return;
      if (voiceConnecting) return;

      try {
        voiceConnecting = true;
        voiceToggleBtn.disabled = true;
        const client = await ensureVoiceClient();
        if (!client.connected) {
          client.connect();
        }
        await waitForVoiceConnected();

        if (voiceInCall) {
          await client.endCall();
          voiceInCall = false;
          voiceRenderedMessages = 0;
          voiceToggleBtn.innerText = 'Start Voice';
          voiceMuteBtn.disabled = true;
          setVoiceStatus('idle');
          return;
        }

        voiceRenderedMessages = 0;
        await client.startCall();
        voiceToggleBtn.innerText = 'End Voice';
        voiceMuteBtn.disabled = false;
        setVoiceStatus('listening');
      } catch (err) {
        setVoiceStatus('error');
        addMessageRow('system', 'Failed to start voice session: ' + (err?.message || 'unknown'));
      } finally {
        voiceConnecting = false;
        voiceToggleBtn.disabled = activeMode !== 'cloudflare';
      }
    });

    voiceMuteBtn.addEventListener('click', async () => {
      if (!voiceClient || !voiceConnected) return;
      try {
        voiceMuted = !voiceMuted;
        await voiceClient.toggleMute();
        voiceMuteBtn.innerText = voiceMuted ? 'Unmute' : 'Mute';
      } catch (err) {
        addMessageRow('system', 'Failed to toggle mute: ' + (err?.message || 'unknown'));
      }
    });

    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;

      addMessageRow('user', text);
      chatInput.value = '';
      sendBtn.disabled = true;
      chatInput.disabled = true;

      const botBubble = addMessageRow('bot', \`<div class="thinking"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>\`);

      try {
        const token = localStorage.getItem('cf-jwt-token');
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': \`Bearer \${token}\` 
          },
          body: JSON.stringify({ question: text, mode: activeMode })
        });
        
        if (res.status === 401) {
          logoutBtn.click();
          return;
        }

        if (!res.ok) {
          throw new Error(await res.text());
        }

        const data = await res.json();
        await typeText(botBubble, data.response);

      } catch (err) {
        const message = err && err.message ? err.message : 'Error connecting to the AI.';
        botBubble.innerHTML = \`<span style="color: #f85149;">\${message}</span>\`;
      } finally {
        sendBtn.disabled = false;
        chatInput.disabled = false;
        chatInput.focus();
        scrollToBottom();
      }
    });
  </script>
</body>
</html>
`;
