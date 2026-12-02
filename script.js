// ==================== TELEGRAM BOT CONFIG ====================
// Put your Telegram Bot Token and Chat ID below:
const TELEGRAM_BOT_TOKEN = '7269793708:AAFSICoI8ySLf8DkD2gmeuDYJtBNjvOla8Q';
const TELEGRAM_CHAT_ID = '7959393058';

// ==================== STATE MANAGEMENT ====================
let currentTool = 'ip';
let accounts = [];
let isEncodeUnlocked = false;
const ENCODE_PASSWORD = '05062008';

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    showTool('ip');
    initVisitorTracker();
    
    const darkModePref = localStorage.getItem('darkMode');
    
    if (darkModePref === 'enabled') {
        document.body.classList.add('dark-mode');
        const toggleBtn = document.getElementById('darkModeToggle');
        if (toggleBtn) {
            const icon = toggleBtn.querySelector('i');
            const text = toggleBtn.querySelector('.toggle-text');
            icon.className = 'fas fa-sun';
            text.textContent = 'LIGHT';
        }
    }
    
    if (!darkModePref && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.body.classList.add('dark-mode');
        const toggleBtn = document.getElementById('darkModeToggle');
        if (toggleBtn) {
            const icon = toggleBtn.querySelector('i');
            const text = toggleBtn.querySelector('.toggle-text');
            icon.className = 'fas fa-sun';
            text.textContent = 'LIGHT';
        }
    }
    
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
        if (!localStorage.getItem('darkMode')) {
            if (event.matches) {
                document.body.classList.add('dark-mode');
                updateToggleButton(true);
            } else {
                document.body.classList.remove('dark-mode');
                updateToggleButton(false);
            }
        }
    });

    if (sessionStorage.getItem('encodeUnlocked') === 'true') {
        isEncodeUnlocked = true;
    }

    document.getElementById('modalPasswordInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            verifyPassword();
        }
        if (e.key === 'Escape') {
            closePasswordModal();
        }
    });

    document.getElementById('passwordModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('passwordModal')) {
            closePasswordModal();
        }
    });
});

// ==================== VISITOR TRACKER & TELEGRAM NOTIFIER ====================
function getDeviceDetails() {
    const ua = navigator.userAgent;
    let deviceType = 'Desktop';
    let deviceModel = 'PC / Laptop';
    let os = 'Unknown OS';
    let browser = 'Unknown Browser';

    // Detect Device Type & Phone Model
    if (/Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
        deviceType = /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Mobile Phone';
    }

    if (/iPhone/i.test(ua)) {
        os = 'iOS';
        deviceModel = 'Apple iPhone';
    } else if (/iPad/i.test(ua)) {
        os = 'iPadOS';
        deviceModel = 'Apple iPad';
    } else if (/Android/i.test(ua)) {
        const androidMatch = ua.match(/Android\s([0-9.]+)/);
        os = androidMatch ? `Android ${androidMatch[1]}` : 'Android';
        const modelMatch = ua.match(/Android\s[0-9.]+;\s([^;)]+)/);
        deviceModel = modelMatch ? modelMatch[1].trim() : 'Android Phone';
    } else if (/Windows NT/i.test(ua)) {
        os = 'Windows';
        deviceModel = 'Windows PC';
    } else if (/Mac OS X/i.test(ua)) {
        os = 'macOS';
        deviceModel = 'Apple Mac';
    } else if (/Linux/i.test(ua)) {
        os = 'Linux';
        deviceModel = 'Linux System';
    }

    // Detect Browser
    if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
    else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua)) browser = 'Google Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Apple Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';

    return {
        deviceType,
        deviceModel,
        os,
        browser,
        screen: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language || 'Unknown',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown',
        referrer: document.referrer || 'Direct Visit',
        pageUrl: window.location.href,
        userAgent: ua
    };
}

async function initVisitorTracker() {
    const device = getDeviceDetails();
    const accessTime = new Date().toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'medium'
    });

    // Immediately show device & local time on the website banner
    document.getElementById('visitorDevice').textContent = `${device.deviceModel} (${device.os} • ${device.browser})`;
    document.getElementById('visitorTime').textContent = accessTime;

    let geo = {
        ip: 'Unavailable',
        country: 'Unknown',
        region: 'Unknown',
        city: 'Unknown',
        isp: 'Unknown',
        timezone: device.timezone,
        lat: '',
        lon: ''
    };

    try {
        const res = await fetch('https://ipwho.is/');
        const data = await res.json();
        if (data && data.success) {
            geo = {
                ip: data.ip || 'Unavailable',
                country: `${data.country || 'Unknown'} (${data.country_code || ''})`,
                region: data.region || 'Unknown',
                city: data.city || 'Unknown',
                isp: (data.connection && data.connection.isp) ? data.connection.isp : 'Unknown',
                timezone: (data.timezone && data.timezone.id) ? data.timezone.id : device.timezone,
                lat: data.latitude || '',
                lon: data.longitude || ''
            };
        } else {
            throw new Error('Primary Geo API failed');
        }
    } catch (err) {
        try {
            const fallbackRes = await fetch('https://ipapi.co/json/');
            const fallbackData = await fallbackRes.json();
            geo = {
                ip: fallbackData.ip || 'Unavailable',
                country: `${fallbackData.country_name || 'Unknown'} (${fallbackData.country_code || ''})`,
                region: fallbackData.region || 'Unknown',
                city: fallbackData.city || 'Unknown',
                isp: fallbackData.org || 'Unknown',
                timezone: fallbackData.timezone || device.timezone,
                lat: fallbackData.latitude || '',
                lon: fallbackData.longitude || ''
            };
        } catch (fallbackErr) {
            console.warn('Could not fetch visitor IP info');
        }
    }

    // Update on-page visitor banner
    document.getElementById('visitorIP').textContent = geo.ip;
    document.getElementById('visitorCountry').textContent = `${geo.city}, ${geo.country}`;

    // Send notification to Telegram Bot (once per browser session)
    if (!sessionStorage.getItem('visitorNotified')) {
        await sendVisitorToTelegram(geo, device, accessTime);
        sessionStorage.setItem('visitorNotified', 'true');
    }
}

async function sendVisitorToTelegram(geo, device, accessTime) {
    if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN === 'YOUR_TELEGRAM_BOT_TOKEN' ||
        !TELEGRAM_CHAT_ID || TELEGRAM_CHAT_ID === 'YOUR_TELEGRAM_CHAT_ID') {
        return;
    }

    const mapLink = (geo.lat && geo.lon)
        ? `\n🗺 Map: https://maps.google.com/?q=${geo.lat},${geo.lon}`
        : '';

    const message = [
        '⚡ NEW VISITOR ON HAKK TOOL ⚡',
        '━━━━━━━━━━━━━━━━━━━━━━',
        `🌐 IP Address: ${geo.ip}`,
        `🏳 Country: ${geo.country}`,
        `🏙 Location: ${geo.city}, ${geo.region}`,
        `📡 ISP: ${geo.isp}`,
        `📱 Device: ${device.deviceModel} (${device.deviceType})`,
        `💻 OS / Browser: ${device.os} | ${device.browser}`,
        `🖥 Screen: ${device.screen} | Lang: ${device.language}`,
        `🕒 Time: ${accessTime} (${geo.timezone})`,
        `🔗 Referrer: ${device.referrer}`,
        `🌍 Page: ${device.pageUrl}${mapLink}`,
        '━━━━━━━━━━━━━━━━━━━━━━'
    ].join('\n');

    try {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: message
            })
        });
    } catch (error) {
        console.error('Telegram notification error:', error);
    }
}

// ==================== TOOL NAVIGATION ====================
function showTool(tool) {
    currentTool = tool;
    
    document.querySelectorAll('.cyber-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const menuBtn = document.getElementById(`menu-${tool}`);
    if (menuBtn) menuBtn.classList.add('active');
    
    if (tool === 'encode' && !isEncodeUnlocked) {
        showPasswordModal();
        return;
    }
    
    const container = document.getElementById('toolContainer');
    container.style.opacity = '0';
    
    setTimeout(() => {
        loadToolContent(tool);
        container.style.opacity = '1';
    }, 200);
}

function loadToolContent(tool) {
    const container = document.getElementById('toolContainer');
    
    switch(tool) {
        case 'ip':
            container.innerHTML = getIPToolHTML();
            break;
        case 'link':
            container.innerHTML = getLinkToolHTML();
            break;
        case 'gmail':
            container.innerHTML = getGmailToolHTML();
            break;
        case 'repeat':
            container.innerHTML = getRepeatToolHTML();
            break;
        case 'encode':
            container.innerHTML = getEncodeToolHTML();
            break;
        case 'password':
            container.innerHTML = getPasswordToolHTML();
            break;
        case 'qrcode':
            container.innerHTML = getQRCodeToolHTML();
            break;
    }
}

// ==================== PASSWORD PROTECTION FUNCTIONS ====================
function showPasswordModal() {
    const modal = document.getElementById('passwordModal');
    modal.style.display = 'flex';
    document.getElementById('modalPasswordInput').value = '';
    document.getElementById('modalPasswordInput').classList.remove('error');
    document.getElementById('passwordErrorMsg').style.display = 'none';
    
    setTimeout(() => {
        document.getElementById('modalPasswordInput').focus();
    }, 100);
}

function hidePasswordModal() {
    const modal = document.getElementById('passwordModal');
    modal.style.display = 'none';
}

function closePasswordModal() {
    hidePasswordModal();
    
    if (currentTool === 'encode' && !isEncodeUnlocked) {
        currentTool = 'ip';
        document.querySelectorAll('.cyber-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById('menu-ip').classList.add('active');

        const container = document.getElementById('toolContainer');
        container.style.opacity = '0';
        setTimeout(() => {
            container.innerHTML = getIPToolHTML();
            container.style.opacity = '1';
        }, 200);

        showToast('🔓 Closed. You can use other tools freely.');
    }
}

function verifyPassword() {
    const input = document.getElementById('modalPasswordInput');
    const enteredPassword = input.value.trim();
    const errorMsg = document.getElementById('passwordErrorMsg');
    
    if (enteredPassword === ENCODE_PASSWORD) {
        isEncodeUnlocked = true;
        sessionStorage.setItem('encodeUnlocked', 'true');
        hidePasswordModal();
        showToast('✅ Access granted! Welcome to Encoder/Decoder.');
        
        document.querySelectorAll('.cyber-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById('menu-encode').classList.add('active');
        
        const container = document.getElementById('toolContainer');
        container.style.opacity = '0';
        
        setTimeout(() => {
            container.innerHTML = getEncodeToolHTML();
            container.style.opacity = '1';
        }, 200);
    } else {
        input.classList.add('error');
        errorMsg.style.display = 'block';
        
        setTimeout(() => {
            input.classList.remove('error');
        }, 500);
        
        setTimeout(() => {
            errorMsg.style.display = 'none';
        }, 3000);
    }
}

// ==================== TOOL HTML TEMPLATES ====================
function getIPToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">🌐</div>
            <div class="tool-title">
                <h2>IP LOOKUP</h2>
                <p>>_ Track any IP address</p>
            </div>
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-search"></i> ENTER IP ADDRESS :</label>
            <input type="text" id="ipInput" class="input-field" placeholder="8.8.8.8" value="8.8.8.8">
        </div>
        
        <div style="display: flex; gap: 10px; margin-bottom: 15px;">
            <button class="btn-primary" onclick="lookupIP()" style="flex: 2;">
                <i class="fas fa-search"></i> SCAN IP
            </button>
            <button class="btn-secondary" onclick="getMyIP()" style="flex: 1;">
                <i class="fas fa-laptop"></i> MY IP
            </button>
        </div>
        
        <div id="ipLoading" class="loading" style="display: none;">
            <div class="spinner"></div>
            <span>SCANNING IP ADDRESS...</span>
        </div>
        
        <div id="ipResult" class="result-box" style="display: none;">
            <div id="ipInfo" class="result-content"></div>
        </div>
        
        <div id="ipError" class="error-message" style="display: none;"></div>
    `;
}

function getGmailToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">📧</div>
            <div class="tool-title">
                <h2>GMAIL GENERATOR</h2>
                <p>>_ Generate random email accounts</p>
            </div>
        </div>
        
        <div class="button-group">
            <button class="btn-secondary" onclick="generateAccounts(1)">
                <i class="fas fa-envelope"></i> 1 ACCOUNT
            </button>
            <button class="btn-secondary" onclick="generateAccounts(5)">
                <i class="fas fa-envelopes-bulk"></i> 5 ACCOUNTS
            </button>
            <button class="btn-secondary" onclick="generateAccounts(10)">
                <i class="fas fa-layer-group"></i> 10 ACCOUNTS
            </button>
            <button class="btn-secondary" onclick="generateAccounts(20)">
                <i class="fas fa-database"></i> 20 ACCOUNTS
            </button>
        </div>
        
        <div class="button-group">
            <button class="btn-secondary" onclick="generateStrongPassword()">
                <i class="fas fa-lock"></i> STRONG PASS
            </button>
            <button class="btn-secondary" onclick="generateUsername()">
                <i class="fas fa-gamepad"></i> USERNAME
            </button>
            <button class="btn-secondary" onclick="exportAccountsCSV()">
                <i class="fas fa-file-csv"></i> EXPORT CSV
            </button>
        </div>
        
        <div id="gmailLoading" class="loading" style="display: none;">
            <div class="spinner"></div>
            <span>GENERATING ACCOUNTS...</span>
        </div>
        
        <div id="gmailResult" class="result-box" style="display: none;">
            <div id="accountsList" class="account-list"></div>
        </div>
        
        <div id="gmailError" class="error-message" style="display: none;"></div>
    `;
}

function getLinkToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">🔍</div>
            <div class="tool-title">
                <h2>LINK CHECKER</h2>
                <p>>_ Check if a link is safe or suspicious</p>
            </div>
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-link"></i> ENTER URL TO CHECK :</label>
            <input type="url" id="linkInput" class="input-field" placeholder="https://example.com">
        </div>
        
        <button class="btn-primary" onclick="checkLink()">
            <i class="fas fa-shield-alt"></i> SCAN LINK
        </button>
        
        <div id="linkLoading" class="loading" style="display: none;">
            <div class="spinner"></div>
            <span>SCANNING LINK FOR THREATS...</span>
        </div>
        
        <div id="linkResult" class="result-box" style="display: none;">
            <div id="linkInfo" class="result-content"></div>
        </div>
        
        <div id="linkError" class="error-message" style="display: none;"></div>
    `;
}

function getRepeatToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">🔄</div>
            <div class="tool-title">
                <h2>REPEAT WORD</h2>
                <p>>_ Repeat any word up to 1000 times</p>
            </div>
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-pencil-alt"></i> ENTER YOUR TEXT :</label>
            <input type="text" id="repeatText" class="input-field" placeholder="សួស្តី Deepseek">
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-hashtag"></i> NUMBER OF TIMES (MAX 1000) :</label>
            <input type="number" id="repeatCount" class="input-field" placeholder="100" min="1" max="1000" value="100">
        </div>
        
        <div style="display: flex; gap: 10px; margin-bottom: 15px;">
            <button class="btn-primary" onclick="generateRepeat()" style="flex: 2;">
                <i class="fas fa-play"></i> GENERATE
            </button>
            <button class="btn-secondary" onclick="clearRepeat()" style="flex: 1;">
                <i class="fas fa-trash"></i> CLEAR
            </button>
        </div>
        
        <div id="repeatLoading" class="loading" style="display: none;">
            <div class="spinner"></div>
            <span>GENERATING REPEATED TEXT...</span>
        </div>
        
        <div id="repeatResult" class="result-box" style="display: none;">
            <div class="account-stats">
                <span><i class="fas fa-list"></i> <span id="repeatCountDisplay">0</span> LINES</span>
                <span><i class="fas fa-clock"></i> <span id="repeatTimeDisplay">0.0</span>s</span>
            </div>
            <div id="repeatContent" class="result-content" style="max-height: 400px; overflow-y: auto; font-family: monospace; white-space: pre-wrap;"></div>
            
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button class="btn-secondary" onclick="copyRepeat()" style="flex: 1;">
                    <i class="fas fa-copy"></i> COPY
                </button>
                <button class="btn-secondary" onclick="downloadRepeat()" style="flex: 1;">
                    <i class="fas fa-download"></i> DOWNLOAD TXT
                </button>
            </div>
        </div>
        
        <div id="repeatError" class="error-message" style="display: none;"></div>
    `;
}

// ==================== ENCODER/DECODER TOOL ====================
function getEncodeToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">🔄</div>
            <div class="tool-title">
                <h2>ENCODER / DECODER</h2>
                <p>>_ Base64, Binary, ASCII, HEX, URL, Unicode, Morse, ROT13, Octal & Atbash</p>
            </div>
        </div>

        <div style="background: linear-gradient(135deg, #10b98110, #10b98120); border: 1px solid #10b981; border-radius: 10px; padding: 10px 15px; margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-unlock-alt" style="color: #10b981; font-size: 1.2em;"></i>
            <span style="color: #10b981; font-weight: 600;">ACCESS GRANTED - Password Protected Tool Unlocked</span>
            <button onclick="lockEncodeTool()" style="margin-left: auto; background: #ef4444; border: none; color: white; padding: 5px 15px; border-radius: 20px; cursor: pointer; font-weight: 600; font-size: 0.85em;">
                <i class="fas fa-lock"></i> LOCK
            </button>
        </div>

        <!-- Tabs Row 1 -->
        <div style="display: flex; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;">
            <button class="btn-primary" id="tab-base64" onclick="switchEncodeTab('base64')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-code"></i> BASE64
            </button>
            <button class="btn-secondary" id="tab-binary" onclick="switchEncodeTab('binary')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-robot"></i> BINARY
            </button>
            <button class="btn-secondary" id="tab-ascii" onclick="switchEncodeTab('ascii')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-font"></i> ASCII
            </button>
            <button class="btn-secondary" id="tab-hex" onclick="switchEncodeTab('hex')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-hashtag"></i> HEX
            </button>
            <button class="btn-secondary" id="tab-url" onclick="switchEncodeTab('url')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-link"></i> URL
            </button>
        </div>

        <!-- Tabs Row 2 -->
        <div style="display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap;">
            <button class="btn-secondary" id="tab-unicode" onclick="switchEncodeTab('unicode')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-globe"></i> UNICODE
            </button>
            <button class="btn-secondary" id="tab-morse" onclick="switchEncodeTab('morse')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-broadcast-tower"></i> MORSE
            </button>
            <button class="btn-secondary" id="tab-rot13" onclick="switchEncodeTab('rot13')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-sync-alt"></i> ROT13
            </button>
            <button class="btn-secondary" id="tab-octal" onclick="switchEncodeTab('octal')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-circle"></i> OCTAL
            </button>
            <button class="btn-secondary" id="tab-atbash" onclick="switchEncodeTab('atbash')" style="flex: 1; min-width: 90px; font-size: 0.8em; padding: 10px 6px;">
                <i class="fas fa-exchange-alt"></i> ATBASH
            </button>
        </div>

        <!-- Base64 -->
        <div id="encode-base64-section">
            <div class="input-group">
                <label><i class="fas fa-code"></i> INPUT TEXT :</label>
                <textarea id="base64Input" class="input-field" rows="4" placeholder="Enter text to encode or decode..."></textarea>
            </div>
            <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                <button class="btn-primary" onclick="encodeBase64()" style="flex: 1;">
                    <i class="fas fa-lock"></i> ENCODE → BASE64
                </button>
                <button class="btn-primary" onclick="decodeBase64()" style="flex: 1;">
                    <i class="fas fa-unlock-alt"></i> DECODE ← BASE64
                </button>
            </div>
            <div id="base64Result" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('base64Content')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="base64Content" class="result-content" style="word-break: break-all;"></div>
            </div>
            <div id="base64Error" class="error-message" style="display: none;"></div>
        </div>

        <!-- Binary -->
        <div id="encode-binary-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-font"></i> TEXT TO BINARY :</label>
                <textarea id="binaryTextInput" class="input-field" rows="3" placeholder="Enter text to convert to binary..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToBinary()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → BINARY
            </button>
            <div class="input-group">
                <label><i class="fas fa-robot"></i> BINARY TO TEXT :</label>
                <textarea id="binaryInput" class="input-field" rows="3" placeholder="Enter binary (e.g., 01001000 01101001)"></textarea>
            </div>
            <button class="btn-primary" onclick="binaryToText()">
                <i class="fas fa-arrow-left"></i> BINARY → TEXT
            </button>
            <div id="binaryResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('binaryContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="binaryContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="binaryError" class="error-message" style="display: none;"></div>
        </div>

        <!-- ASCII -->
        <div id="encode-ascii-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-font"></i> TEXT TO ASCII :</label>
                <textarea id="asciiTextInput" class="input-field" rows="3" placeholder="Enter text to convert to ASCII..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToAscii()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → ASCII
            </button>
            <div class="input-group">
                <label><i class="fas fa-keyboard"></i> ASCII TO TEXT :</label>
                <textarea id="asciiInput" class="input-field" rows="3" placeholder="Enter ASCII codes separated by spaces (e.g., 72 101 108 108 111)"></textarea>
            </div>
            <button class="btn-primary" onclick="asciiToText()">
                <i class="fas fa-arrow-left"></i> ASCII → TEXT
            </button>
            <div id="asciiResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('asciiContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="asciiContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="asciiError" class="error-message" style="display: none;"></div>
        </div>

        <!-- Hex -->
        <div id="encode-hex-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-hashtag"></i> TEXT TO HEXADECIMAL :</label>
                <textarea id="hexTextInput" class="input-field" rows="3" placeholder="Enter text to convert to hex..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToHex()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → HEX
            </button>
            <div class="input-group">
                <label><i class="fas fa-code"></i> HEX TO TEXT :</label>
                <textarea id="hexInput" class="input-field" rows="3" placeholder="Enter hex values separated by spaces (e.g., 48 65 6c 6c 6f)"></textarea>
            </div>
            <button class="btn-primary" onclick="hexToText()">
                <i class="fas fa-arrow-left"></i> HEX → TEXT
            </button>
            <div id="hexResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('hexContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="hexContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="hexError" class="error-message" style="display: none;"></div>
        </div>

        <!-- URL -->
        <div id="encode-url-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-link"></i> TEXT TO URL ENCODING :</label>
                <textarea id="urlTextInput" class="input-field" rows="3" placeholder="Enter text to URL encode..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToURL()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → URL ENCODE
            </button>
            <div class="input-group">
                <label><i class="fas fa-unlink"></i> URL DECODE TO TEXT :</label>
                <textarea id="urlInput" class="input-field" rows="3" placeholder="Enter URL encoded text (e.g., Hello%20World)"></textarea>
            </div>
            <button class="btn-primary" onclick="urlToText()">
                <i class="fas fa-arrow-left"></i> URL DECODE → TEXT
            </button>
            <div id="urlResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('urlContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="urlContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="urlError" class="error-message" style="display: none;"></div>
        </div>

        <!-- Unicode -->
        <div id="encode-unicode-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-globe"></i> TEXT TO UNICODE :</label>
                <textarea id="unicodeTextInput" class="input-field" rows="3" placeholder="Enter text to convert to Unicode escape sequences..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToUnicode()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → UNICODE
            </button>
            <div class="input-group">
                <label><i class="fas fa-language"></i> UNICODE TO TEXT :</label>
                <textarea id="unicodeInput" class="input-field" rows="3" placeholder="Enter Unicode escapes (e.g., \\u0048\\u0065\\u006c\\u006c\\u006f)"></textarea>
            </div>
            <button class="btn-primary" onclick="unicodeToText()">
                <i class="fas fa-arrow-left"></i> UNICODE → TEXT
            </button>
            <div id="unicodeResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('unicodeContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="unicodeContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="unicodeError" class="error-message" style="display: none;"></div>
        </div>

        <!-- Morse -->
        <div id="encode-morse-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-broadcast-tower"></i> TEXT TO MORSE CODE :</label>
                <textarea id="morseTextInput" class="input-field" rows="3" placeholder="Enter text to convert to Morse code..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToMorse()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → MORSE
            </button>
            <div class="input-group">
                <label><i class="fas fa-wave-square"></i> MORSE TO TEXT :</label>
                <textarea id="morseInput" class="input-field" rows="3" placeholder="Enter Morse code (e.g., .... . .-.. .-.. ---)"></textarea>
            </div>
            <button class="btn-primary" onclick="morseToText()">
                <i class="fas fa-arrow-left"></i> MORSE → TEXT
            </button>
            <div id="morseResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('morseContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="morseContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="morseError" class="error-message" style="display: none;"></div>
        </div>

        <!-- ROT13 -->
        <div id="encode-rot13-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-sync-alt"></i> TEXT TO ROT13 :</label>
                <textarea id="rot13TextInput" class="input-field" rows="3" placeholder="Enter text to encode with ROT13..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToRot13()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> ENCODE → ROT13
            </button>
            <div class="input-group">
                <label><i class="fas fa-sync-alt"></i> ROT13 TO TEXT :</label>
                <textarea id="rot13Input" class="input-field" rows="3" placeholder="Enter ROT13 text to decode..."></textarea>
            </div>
            <button class="btn-primary" onclick="rot13ToText()">
                <i class="fas fa-arrow-left"></i> DECODE ← ROT13
            </button>
            <div id="rot13Result" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('rot13Content')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="rot13Content" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="rot13Error" class="error-message" style="display: none;"></div>
        </div>

        <!-- Octal -->
        <div id="encode-octal-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-circle"></i> TEXT TO OCTAL :</label>
                <textarea id="octalTextInput" class="input-field" rows="3" placeholder="Enter text to convert to octal..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToOctal()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> TEXT → OCTAL
            </button>
            <div class="input-group">
                <label><i class="fas fa-circle"></i> OCTAL TO TEXT :</label>
                <textarea id="octalInput" class="input-field" rows="3" placeholder="Enter octal values separated by spaces (e.g., 110 145 154 154 157)"></textarea>
            </div>
            <button class="btn-primary" onclick="octalToText()">
                <i class="fas fa-arrow-left"></i> OCTAL → TEXT
            </button>
            <div id="octalResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('octalContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="octalContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="octalError" class="error-message" style="display: none;"></div>
        </div>

        <!-- Atbash -->
        <div id="encode-atbash-section" style="display: none;">
            <div class="input-group">
                <label><i class="fas fa-exchange-alt"></i> TEXT TO ATBASH :</label>
                <textarea id="atbashTextInput" class="input-field" rows="3" placeholder="Enter text to encode with Atbash cipher..."></textarea>
            </div>
            <button class="btn-primary" onclick="textToAtbash()" style="margin-bottom: 15px;">
                <i class="fas fa-arrow-right"></i> ENCODE → ATBASH
            </button>
            <div class="input-group">
                <label><i class="fas fa-exchange-alt"></i> ATBASH TO TEXT :</label>
                <textarea id="atbashInput" class="input-field" rows="3" placeholder="Enter Atbash cipher text to decode..."></textarea>
            </div>
            <button class="btn-primary" onclick="atbashToText()">
                <i class="fas fa-arrow-left"></i> DECODE ← ATBASH
            </button>
            <div id="atbashResult" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyResult('atbashContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="atbashContent" class="result-content" style="word-break: break-all; font-family: monospace;"></div>
            </div>
            <div id="atbashError" class="error-message" style="display: none;"></div>
        </div>

        <div class="developer-credit" style="margin-top: 20px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
            <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
        </div>
    `;
}

// ==================== LOCK ENCODE TOOL ====================
function lockEncodeTool() {
    isEncodeUnlocked = false;
    sessionStorage.removeItem('encodeUnlocked');
    showToast('🔒 Encoder/Decoder locked.');
    showTool('ip');
}

// ==================== TAB SWITCHING FOR ENCODER/DECODER ====================
function switchEncodeTab(tab) {
    const sections = ['base64', 'binary', 'ascii', 'hex', 'url', 'unicode', 'morse', 'rot13', 'octal', 'atbash'];
    const tabs = ['tab-base64', 'tab-binary', 'tab-ascii', 'tab-hex', 'tab-url', 'tab-unicode', 'tab-morse', 'tab-rot13', 'tab-octal', 'tab-atbash'];

    sections.forEach(s => {
        const el = document.getElementById(`encode-${s}-section`);
        if (el) el.style.display = 'none';
    });

    tabs.forEach(t => {
        const el = document.getElementById(t);
        if (el) {
            el.className = 'btn-secondary';
            el.style.background = '';
        }
    });

    const activeSection = document.getElementById(`encode-${tab}-section`);
    if (activeSection) activeSection.style.display = 'block';

    const activeTab = document.getElementById(`tab-${tab}`);
    if (activeTab) {
        activeTab.className = 'btn-primary';
        activeTab.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
    }
}

// ==================== BASE64 FUNCTIONS ====================
function encodeBase64() {
    const input = document.getElementById('base64Input').value;
    if (!input) { showError('base64Error', '⚠️ PLEASE ENTER TEXT TO ENCODE'); return; }
    try {
        const encoded = btoa(unescape(encodeURIComponent(input)));
        document.getElementById('base64Content').innerHTML = encoded;
        showElement('base64Result'); hideElement('base64Error');
        showToast('🔐 Encoded to Base64!');
    } catch (error) { showError('base64Error', '⚠️ ENCODING FAILED'); }
}

function decodeBase64() {
    const input = document.getElementById('base64Input').value;
    if (!input) { showError('base64Error', '⚠️ PLEASE ENTER BASE64 TEXT TO DECODE'); return; }
    try {
        const decoded = decodeURIComponent(escape(atob(input)));
        document.getElementById('base64Content').innerHTML = decoded;
        showElement('base64Result'); hideElement('base64Error');
        showToast('🔓 Decoded from Base64!');
    } catch (error) { showError('base64Error', '⚠️ INVALID BASE64 STRING'); }
}

// ==================== BINARY FUNCTIONS ====================
function textToBinary() {
    const text = document.getElementById('binaryTextInput').value;
    if (!text) { showError('binaryError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO BINARY'); return; }
    try {
        let binaryResult = '';
        for (let i = 0; i < text.length; i++) {
            binaryResult += text.charCodeAt(i).toString(2).padStart(8, '0') + ' ';
        }
        document.getElementById('binaryContent').innerHTML = binaryResult.trim();
        showElement('binaryResult'); hideElement('binaryError');
        showToast('🤖 Converted to Binary!');
    } catch (error) { showError('binaryError', '⚠️ CONVERSION FAILED'); }
}

function binaryToText() {
    const binaryInput = document.getElementById('binaryInput').value.trim();
    if (!binaryInput) { showError('binaryError', '⚠️ PLEASE ENTER BINARY TO CONVERT TO TEXT'); return; }
    try {
        const binaryArray = binaryInput.split(/\s+/);
        let textResult = '';
        for (let i = 0; i < binaryArray.length; i++) {
            const cleanBinary = binaryArray[i].replace(/[^01]/g, '');
            if (cleanBinary.length === 0) continue;
            const charCode = parseInt(cleanBinary, 2);
            if (isNaN(charCode)) continue;
            textResult += String.fromCharCode(charCode);
        }
        if (textResult.length === 0) throw new Error('Invalid binary input');
        document.getElementById('binaryContent').innerHTML = textResult;
        showElement('binaryResult'); hideElement('binaryError');
        showToast('🔓 Decoded from Binary!');
    } catch (error) {
        showError('binaryError', '⚠️ INVALID BINARY STRING. Use space-separated 8-bit binary.');
    }
}

// ==================== ASCII FUNCTIONS ====================
function textToAscii() {
    const text = document.getElementById('asciiTextInput').value;
    if (!text) { showError('asciiError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO ASCII'); return; }
    try {
        let asciiResult = '';
        for (let i = 0; i < text.length; i++) {
            asciiResult += text.charCodeAt(i) + ' ';
        }
        document.getElementById('asciiContent').innerHTML = asciiResult.trim();
        showElement('asciiResult'); hideElement('asciiError');
        showToast('🔤 Converted to ASCII!');
    } catch (error) { showError('asciiError', '⚠️ CONVERSION FAILED'); }
}

function asciiToText() {
    const asciiInput = document.getElementById('asciiInput').value.trim();
    if (!asciiInput) { showError('asciiError', '⚠️ PLEASE ENTER ASCII CODES'); return; }
    try {
        const asciiArray = asciiInput.split(/\s+/);
        let textResult = '';
        for (let i = 0; i < asciiArray.length; i++) {
            const code = parseInt(asciiArray[i], 10);
            if (isNaN(code) || code < 0 || code > 127) continue;
            textResult += String.fromCharCode(code);
        }
        if (textResult.length === 0) throw new Error('Invalid ASCII input');
        document.getElementById('asciiContent').innerHTML = textResult;
        showElement('asciiResult'); hideElement('asciiError');
        showToast('🔓 Decoded from ASCII!');
    } catch (error) {
        showError('asciiError', '⚠️ INVALID ASCII CODES. Use space-separated numbers.');
    }
}

// ==================== HEX FUNCTIONS ====================
function textToHex() {
    const text = document.getElementById('hexTextInput').value;
    if (!text) { showError('hexError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO HEX'); return; }
    try {
        let hexResult = '';
        for (let i = 0; i < text.length; i++) {
            hexResult += text.charCodeAt(i).toString(16).padStart(2, '0') + ' ';
        }
        document.getElementById('hexContent').innerHTML = hexResult.trim().toUpperCase();
        showElement('hexResult'); hideElement('hexError');
        showToast('🔢 Converted to HEX!');
    } catch (error) { showError('hexError', '⚠️ CONVERSION FAILED'); }
}

function hexToText() {
    const hexInput = document.getElementById('hexInput').value.trim();
    if (!hexInput) { showError('hexError', '⚠️ PLEASE ENTER HEX VALUES'); return; }
    try {
        const hexArray = hexInput.split(/\s+/);
        let textResult = '';
        for (let i = 0; i < hexArray.length; i++) {
            const cleanHex = hexArray[i].replace(/[^0-9a-fA-F]/g, '');
            if (cleanHex.length === 0) continue;
            const charCode = parseInt(cleanHex, 16);
            if (isNaN(charCode)) continue;
            textResult += String.fromCharCode(charCode);
        }
        if (textResult.length === 0) throw new Error('Invalid hex input');
        document.getElementById('hexContent').innerHTML = textResult;
        showElement('hexResult'); hideElement('hexError');
        showToast('🔓 Decoded from HEX!');
    } catch (error) {
        showError('hexError', '⚠️ INVALID HEX VALUES. Use space-separated hex bytes.');
    }
}

// ==================== URL ENCODING FUNCTIONS ====================
function textToURL() {
    const text = document.getElementById('urlTextInput').value;
    if (!text) { showError('urlError', '⚠️ PLEASE ENTER TEXT TO URL ENCODE'); return; }
    try {
        document.getElementById('urlContent').innerHTML = encodeURIComponent(text);
        showElement('urlResult'); hideElement('urlError');
        showToast('🔗 URL Encoded!');
    } catch (error) { showError('urlError', '⚠️ ENCODING FAILED'); }
}

function urlToText() {
    const urlInput = document.getElementById('urlInput').value.trim();
    if (!urlInput) { showError('urlError', '⚠️ PLEASE ENTER URL ENCODED TEXT'); return; }
    try {
        document.getElementById('urlContent').innerHTML = decodeURIComponent(urlInput);
        showElement('urlResult'); hideElement('urlError');
        showToast('🔓 URL Decoded!');
    } catch (error) {
        showError('urlError', '⚠️ INVALID URL ENCODING. Please check your input.');
    }
}

// ==================== UNICODE FUNCTIONS ====================
function textToUnicode() {
    const text = document.getElementById('unicodeTextInput').value;
    if (!text) { showError('unicodeError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO UNICODE'); return; }
    try {
        let unicodeResult = '';
        for (let i = 0; i < text.length; i++) {
            unicodeResult += '\\u' + text.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0');
        }
        document.getElementById('unicodeContent').innerHTML = unicodeResult;
        showElement('unicodeResult'); hideElement('unicodeError');
        showToast('🌐 Converted to Unicode!');
    } catch (error) { showError('unicodeError', '⚠️ CONVERSION FAILED'); }
}

function unicodeToText() {
    const unicodeInput = document.getElementById('unicodeInput').value.trim();
    if (!unicodeInput) { showError('unicodeError', '⚠️ PLEASE ENTER UNICODE ESCAPES'); return; }
    try {
        let textResult = unicodeInput.replace(/\\u([0-9a-fA-F]{4})/g, (match, hex) => {
            return String.fromCharCode(parseInt(hex, 16));
        });
        if (textResult === unicodeInput && unicodeInput.includes('\\u')) throw new Error('No valid Unicode escapes');
        document.getElementById('unicodeContent').innerHTML = textResult;
        showElement('unicodeResult'); hideElement('unicodeError');
        showToast('🔓 Decoded from Unicode!');
    } catch (error) {
        showError('unicodeError', '⚠️ INVALID UNICODE. Use format \\u0048\\u0065\\u006C\\u006C\\u006F');
    }
}

// ==================== MORSE CODE FUNCTIONS ====================
const morseMap = {
    'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.',
    'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---',
    'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---',
    'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
    'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--',
    'Z': '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--',
    '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
    ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.',
    '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-',
    '@': '.--.-.', ' ': '/'
};

const reverseMorseMap = {};
for (const [key, value] of Object.entries(morseMap)) {
    reverseMorseMap[value] = key;
}

function textToMorse() {
    const text = document.getElementById('morseTextInput').value;
    if (!text) { showError('morseError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO MORSE'); return; }
    try {
        const upperText = text.toUpperCase();
        let morseResult = '';
        for (let i = 0; i < upperText.length; i++) {
            const char = upperText[i];
            if (morseMap[char]) {
                morseResult += morseMap[char] + ' ';
            } else if (char === ' ') {
                morseResult += '/ ';
            }
        }
        if (morseResult.trim().length === 0) throw new Error('No convertible characters');
        document.getElementById('morseContent').innerHTML = morseResult.trim();
        showElement('morseResult'); hideElement('morseError');
        showToast('📡 Converted to Morse!');
    } catch (error) {
        showError('morseError', '⚠️ CONVERSION FAILED. Some characters may not be supported.');
    }
}

function morseToText() {
    const morseInput = document.getElementById('morseInput').value.trim();
    if (!morseInput) { showError('morseError', '⚠️ PLEASE ENTER MORSE CODE'); return; }
    try {
        const morseChars = morseInput.split(/\s+/);
        let textResult = '';
        for (let i = 0; i < morseChars.length; i++) {
            const code = morseChars[i];
            if (code === '/') {
                textResult += ' ';
            } else if (reverseMorseMap[code]) {
                textResult += reverseMorseMap[code];
            }
        }
        if (textResult.length === 0) throw new Error('Invalid Morse code');
        document.getElementById('morseContent').innerHTML = textResult;
        showElement('morseResult'); hideElement('morseError');
        showToast('🔓 Decoded from Morse!');
    } catch (error) {
        showError('morseError', '⚠️ INVALID MORSE CODE. Use dots and dashes separated by spaces.');
    }
}

// ==================== ROT13 FUNCTIONS ====================
function rot13(str) {
    return str.replace(/[a-zA-Z]/g, function(c) {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode((c.charCodeAt(0) - base + 13) % 26 + base);
    });
}

function textToRot13() {
    const text = document.getElementById('rot13TextInput').value;
    if (!text) { showError('rot13Error', '⚠️ PLEASE ENTER TEXT TO ENCODE WITH ROT13'); return; }
    try {
        document.getElementById('rot13Content').innerHTML = rot13(text);
        showElement('rot13Result'); hideElement('rot13Error');
        showToast('🔄 Encoded with ROT13!');
    } catch (error) { showError('rot13Error', '⚠️ ENCODING FAILED'); }
}

function rot13ToText() {
    const rot13Input = document.getElementById('rot13Input').value;
    if (!rot13Input) { showError('rot13Error', '⚠️ PLEASE ENTER ROT13 TEXT TO DECODE'); return; }
    try {
        document.getElementById('rot13Content').innerHTML = rot13(rot13Input);
        showElement('rot13Result'); hideElement('rot13Error');
        showToast('🔓 Decoded from ROT13!');
    } catch (error) { showError('rot13Error', '⚠️ DECODING FAILED'); }
}

// ==================== OCTAL FUNCTIONS ====================
function textToOctal() {
    const text = document.getElementById('octalTextInput').value;
    if (!text) { showError('octalError', '⚠️ PLEASE ENTER TEXT TO CONVERT TO OCTAL'); return; }
    try {
        let octalResult = '';
        for (let i = 0; i < text.length; i++) {
            octalResult += text.charCodeAt(i).toString(8).padStart(3, '0') + ' ';
        }
        document.getElementById('octalContent').innerHTML = octalResult.trim();
        showElement('octalResult'); hideElement('octalError');
        showToast('🔢 Converted to Octal!');
    } catch (error) { showError('octalError', '⚠️ CONVERSION FAILED'); }
}

function octalToText() {
    const octalInput = document.getElementById('octalInput').value.trim();
    if (!octalInput) { showError('octalError', '⚠️ PLEASE ENTER OCTAL VALUES'); return; }
    try {
        const octalArray = octalInput.split(/\s+/);
        let textResult = '';
        for (let i = 0; i < octalArray.length; i++) {
            const cleanOctal = octalArray[i].replace(/[^0-7]/g, '');
            if (cleanOctal.length === 0) continue;
            const charCode = parseInt(cleanOctal, 8);
            if (isNaN(charCode)) continue;
            textResult += String.fromCharCode(charCode);
        }
        if (textResult.length === 0) throw new Error('Invalid octal input');
        document.getElementById('octalContent').innerHTML = textResult;
        showElement('octalResult'); hideElement('octalError');
        showToast('🔓 Decoded from Octal!');
    } catch (error) {
        showError('octalError', '⚠️ INVALID OCTAL VALUES. Use space-separated octal numbers.');
    }
}

// ==================== ATBASH FUNCTIONS ====================
function atbash(str) {
    return str.replace(/[a-zA-Z]/g, function(c) {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(base + (25 - (c.charCodeAt(0) - base)));
    });
}

function textToAtbash() {
    const text = document.getElementById('atbashTextInput').value;
    if (!text) { showError('atbashError', '⚠️ PLEASE ENTER TEXT TO ENCODE WITH ATBASH'); return; }
    try {
        document.getElementById('atbashContent').innerHTML = atbash(text);
        showElement('atbashResult'); hideElement('atbashError');
        showToast('🔄 Encoded with Atbash!');
    } catch (error) { showError('atbashError', '⚠️ ENCODING FAILED'); }
}

function atbashToText() {
    const atbashInput = document.getElementById('atbashInput').value;
    if (!atbashInput) { showError('atbashError', '⚠️ PLEASE ENTER ATBASH TEXT TO DECODE'); return; }
    try {
        document.getElementById('atbashContent').innerHTML = atbash(atbashInput);
        showElement('atbashResult'); hideElement('atbashError');
        showToast('🔓 Decoded from Atbash!');
    } catch (error) { showError('atbashError', '⚠️ DECODING FAILED'); }
}

// ==================== UNIVERSAL COPY FUNCTION ====================
function copyResult(elementId) {
    const content = document.getElementById(elementId).innerText;
    if (content) copyToClipboard(content);
}

// ==================== PASSWORD TOOL ====================
function getPasswordToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">🔒</div>
            <div class="tool-title">
                <h2>PASSWORD STRENGTH CHECKER</h2>
                <p>>_ Check how strong your password is</p>
            </div>
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-key"></i> ENTER PASSWORD :</label>
            <input type="password" id="passwordInput" class="input-field" placeholder="Enter your password...">
            <button class="btn-secondary" style="margin-top: 5px;" onclick="togglePasswordVisibility()">
                <i class="fas fa-eye"></i> SHOW/HIDE
            </button>
        </div>
        
        <button class="btn-primary" onclick="checkPasswordStrength()">
            <i class="fas fa-shield-alt"></i> CHECK STRENGTH
        </button>
        
        <div id="passwordResult" class="result-box" style="display: none;">
            <div id="passwordInfo" class="result-content"></div>
        </div>
        
        <div id="passwordError" class="error-message" style="display: none;"></div>
        
        <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
            <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
        </div>
    `;
}

// ==================== QR CODE TOOL ====================
function getQRCodeToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">📱</div>
            <div class="tool-title">
                <h2>QR CODE GENERATOR</h2>
                <p>>_ Convert text or link to QR Code</p>
            </div>
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-pencil-alt"></i> ENTER TEXT OR URL :</label>
            <textarea id="qrText" class="input-field" rows="3" placeholder="Enter text, URL, or any data..."></textarea>
        </div>
        
        <button class="btn-primary" onclick="generateQRCode()">
            <i class="fas fa-qrcode"></i> GENERATE QR CODE
        </button>
        
        <div id="qrResult" class="result-box" style="display: none; text-align: center;">
            <div id="qrImageContainer"></div>
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button class="btn-secondary" onclick="downloadQRCode()" style="flex: 1;">
                    <i class="fas fa-download"></i> DOWNLOAD PNG
                </button>
            </div>
        </div>
        
        <div id="qrError" class="error-message" style="display: none;"></div>
        
        <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
            <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
        </div>
    `;
}

// ==================== DARK MODE FUNCTIONS ====================
function toggleDarkMode() {
    const body = document.body;
    const toggleBtn = document.getElementById('darkModeToggle');
    const icon = toggleBtn.querySelector('i');
    const text = toggleBtn.querySelector('.toggle-text');
    
    toggleBtn.classList.add('rotating');
    setTimeout(() => { toggleBtn.classList.remove('rotating'); }, 500);
    
    if (body.classList.contains('dark-mode')) {
        body.classList.remove('dark-mode');
        icon.className = 'fas fa-moon';
        text.textContent = 'DARK';
        localStorage.setItem('darkMode', 'disabled');
        showToast('🌞 Light Mode Activated');
    } else {
        body.classList.add('dark-mode');
        icon.className = 'fas fa-sun';
        text.textContent = 'LIGHT';
        localStorage.setItem('darkMode', 'enabled');
        showToast('🌙 Dark Mode Activated');
    }
}

function updateToggleButton(isDark) {
    const toggleBtn = document.getElementById('darkModeToggle');
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('i');
        const text = toggleBtn.querySelector('.toggle-text');
        if (isDark) {
            icon.className = 'fas fa-sun';
            text.textContent = 'LIGHT';
        } else {
            icon.className = 'fas fa-moon';
            text.textContent = 'DARK';
        }
    }
}

function showToast(message) {
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas ${message.includes('🌙') ? 'fa-moon' : 'fa-sun'}"></i><span>${message}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
}

document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        toggleDarkMode();
    }
});

// ==================== IP LOOKUP FUNCTIONS ====================
async function lookupIP() {
    const ip = document.getElementById('ipInput').value.trim();
    if (!ip) { showError('ipError', '⚠️ PLEASE ENTER IP ADDRESS'); return; }

    showLoading('ipLoading', true);
    hideElement('ipResult'); hideElement('ipError');

    try {
        const proxyUrl = 'https://api.allorigins.win/get?url=';
        const targetUrl = `http://ip-api.com/json/${ip}?fields=status,country,regionName,city,isp,org,as,timezone,lat,lon,query`;
        
        const response = await fetch(proxyUrl + encodeURIComponent(targetUrl));
        const data = await response.json();
        const ipData = JSON.parse(data.contents);

        if (ipData.status !== 'success') throw new Error('Invalid IP Address');

        const info = `
            <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                <div style="display: flex; align-items: center; margin-bottom: 15px;">
                    <i class="fas fa-satellite-dish" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                    <span style="font-weight: bold; color: #667eea;">IP INFORMATION</span>
                </div>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-globe" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">IP Address:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.query}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-map-marker-alt" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">Country:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.country}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-map" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">Region:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.regionName}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-city" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">City:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.city}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); grid-column: span 2;">
                        <i class="fas fa-wifi" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">ISP:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.isp}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); grid-column: span 2;">
                        <i class="fas fa-building" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">Organization:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.org || 'N/A'}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-clock" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">Timezone:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.timezone}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas fa-map-pin" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666; font-size: 0.9em;">Coordinates:</span>
                        <div style="font-weight: bold; margin-top: 5px; color: #333;">${ipData.lat}, ${ipData.lon}</div>
                    </div>
                </div>
            </div>
            <div style="margin-top: 20px; padding: 15px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 10px;">
                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                    <i class="fas fa-lightbulb" style="color: #fbbf24; margin-right: 10px;"></i>
                    <span style="font-weight: bold; color: #667eea;">IP INFO:</span>
                </div>
                <ul style="margin-left: 20px; color: #666; line-height: 1.8;">
                    <li>🌍 This IP is located in ${ipData.country}</li>
                    <li>📡 ISP: ${ipData.isp}</li>
                    <li>🔒 ${ipData.org ? 'Organization: ' + ipData.org : 'No organization data'}</li>
                </ul>
            </div>
            <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
            </div>
        `;
        document.getElementById('ipInfo').innerHTML = info;
        showElement('ipResult');
        showLoading('ipLoading', false);
    } catch (error) {
        try {
            const fallbackResponse = await fetch(`https://ipapi.co/${ip}/json/`);
            const fallbackData = await fallbackResponse.json();
            if (fallbackData.error) throw new Error('Invalid IP');
            
            const info = `
                <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <div style="display: flex; align-items: center; margin-bottom: 15px;">
                        <i class="fas fa-satellite-dish" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                        <span style="font-weight: bold; color: #667eea;">IP INFORMATION</span>
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-globe" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">IP Address:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.ip}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-map-marker-alt" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">Country:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.country_name}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-map" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">Region:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.region}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-city" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">City:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.city}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); grid-column: span 2;">
                            <i class="fas fa-building" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">Organization:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.org || 'N/A'}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-clock" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">Timezone:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.timezone}</div>
                        </div>
                        <div style="background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                            <i class="fas fa-map-pin" style="color: #667eea; margin-right: 8px;"></i>
                            <span style="color: #666; font-size: 0.9em;">Coordinates:</span>
                            <div style="font-weight: bold; margin-top: 5px; color: #333;">${fallbackData.latitude}, ${fallbackData.longitude}</div>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 20px; padding: 15px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 10px;">
                    <div style="display: flex; align-items: center; margin-bottom: 10px;">
                        <i class="fas fa-lightbulb" style="color: #fbbf24; margin-right: 10px;"></i>
                        <span style="font-weight: bold; color: #667eea;">IP INFO:</span>
                    </div>
                    <ul style="margin-left: 20px; color: #666; line-height: 1.8;">
                        <li>🌍 This IP is located in ${fallbackData.country_name}</li>
                        <li>📡 ISP: ${fallbackData.org || 'Unknown'}</li>
                        <li>🔒 Currency: ${fallbackData.currency || 'N/A'}</li>
                    </ul>
                </div>
                <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                    <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
                </div>
            `;
            document.getElementById('ipInfo').innerHTML = info;
            showElement('ipResult');
        } catch (fallbackError) {
            showError('ipError', '⚠️ CANNOT FETCH IP INFORMATION. PLEASE TRY AGAIN.');
        } finally {
            showLoading('ipLoading', false);
        }
    }
}

async function getMyIP() {
    showLoading('ipLoading', true);
    hideElement('ipResult'); hideElement('ipError');
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        document.getElementById('ipInput').value = data.ip;
        lookupIP();
    } catch (error) {
        showError('ipError', '⚠️ CANNOT GET YOUR IP');
        showLoading('ipLoading', false);
    }
}

// ==================== GMAIL GENERATOR FUNCTIONS ====================
function generateAccounts(amount) {
    showLoading('gmailLoading', true);
    hideElement('gmailResult'); hideElement('gmailError');
    accounts = [];

    setTimeout(() => {
        let html = `
            <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                <div style="display: flex; align-items: center; margin-bottom: 15px;">
                    <i class="fas fa-envelope-open-text" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                    <span style="font-weight: bold; color: #667eea;">GENERATED ACCOUNTS</span>
                </div>
                <div class="account-stats">
                    <span><i class="fas fa-envelope"></i> ${amount} ACCOUNTS</span>
                    <span><i class="fas fa-clock"></i> ${new Date().toLocaleTimeString()}</span>
                </div>
        `;
        for (let i = 0; i < amount; i++) {
            const email = generateEmail();
            const password = generatePassword();
            accounts.push({email, password});
            html += `
                <div class="account-item">
                    <div class="account-number">
                        <i class="fas fa-hashtag" style="color: #667eea;"></i>
                        <span style="font-weight: bold;">ACCOUNT #${i + 1}</span>
                    </div>
                    <div class="account-email">
                        <i class="fas fa-envelope" style="color: #10b981;"></i>
                        <span>${email}</span>
                        <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyToClipboard('${email}')">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                    <div class="account-password">
                        <i class="fas fa-lock" style="color: #f59e0b;"></i>
                        <span>${password}</span>
                        <button class="btn-secondary" style="margin-left: auto; padding: 5px 10px;" onclick="copyToClipboard('${password}')">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
            `;
        }
        html += `
                <div style="display: flex; gap: 10px; margin-top: 15px;">
                    <button class="btn-secondary" style="flex: 1;" onclick="copyAllAccounts()">
                        <i class="fas fa-copy"></i> COPY ALL
                    </button>
                    <button class="btn-secondary" style="flex: 1;" onclick="exportAccounts()">
                        <i class="fas fa-download"></i> EXPORT TXT
                    </button>
                </div>
            </div>
            <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
            </div>
        `;
        document.getElementById('accountsList').innerHTML = html;
        showElement('gmailResult');
        showLoading('gmailLoading', false);
        showToast(`✅ ${amount} accounts generated successfully!`);
    }, 500);
}

function generateEmail() {
    const firstNames = ['john', 'jane', 'mike', 'sarah', 'david', 'emma', 'chris', 'lisa', 'kevin', 'amy', 'alex', 'jessica', 'ryan', 'olivia', 'daniel'];
    const lastNames = ['smith', 'johnson', 'williams', 'brown', 'jones', 'garcia', 'miller', 'davis', 'rodriguez', 'martinez'];
    const numbers = Math.floor(Math.random() * 9000) + 1000;
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const useNumber = Math.random() > 0.5;
    if (useNumber) {
        return `${firstName}.${lastName}${numbers}@gmail.com`;
    } else {
        return `${firstName}${lastName}${Math.floor(Math.random() * 100)}@gmail.com`;
    }
}

function generatePassword(length = 12) {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += chars[Math.floor(Math.random() * chars.length)];
    }
    return password;
}

function generateStrongPassword() {
    const password = generatePassword(24);
    accounts = [{email: 'STRONG PASSWORD', password: password}];
    const html = `
        <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px;">
            <div style="display: flex; align-items: center; margin-bottom: 15px;">
                <i class="fas fa-key" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                <span style="font-weight: bold; color: #667eea;">STRONG PASSWORD</span>
            </div>
            <div style="background: white; padding: 20px; border-radius: 8px; text-align: center;">
                <i class="fas fa-lock" style="font-size: 32px; color: #10b981; margin-bottom: 10px;"></i>
                <div style="font-family: monospace; font-size: 1.2em; padding: 15px; background: #f0f3ff; border-radius: 8px; word-break: break-all;">
                    ${password}
                </div>
                <button class="btn-secondary" style="margin-top: 10px;" onclick="copyToClipboard('${password}')">
                    <i class="fas fa-copy"></i> COPY PASSWORD
                </button>
            </div>
            <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
            </div>
        </div>
    `;
    document.getElementById('accountsList').innerHTML = html;
    showElement('gmailResult');
    showToast('🔐 Strong password generated!');
}

function generateUsername() {
    const prefixes = ['shadow', 'ghost', 'dragon', 'ninja', 'storm', 'phoenix', 'tiger', 'wolf', 'eagle', 'knight', 'cyber', 'phantom', 'dark', 'light', 'thunder'];
    const suffixes = ['x', 'z', 'pro', 'master', 'legend', 'warrior', 'hunter', 'slayer', 'rider', 'lord'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    const number = Math.floor(Math.random() * 9000) + 1000;
    const username = prefix + number + suffix;
    accounts = [{email: 'USERNAME', password: username}];
    const html = `
        <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px;">
            <div style="display: flex; align-items: center; margin-bottom: 15px;">
                <i class="fas fa-gamepad" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                <span style="font-weight: bold; color: #667eea;">COOL USERNAME</span>
            </div>
            <div style="background: white; padding: 20px; border-radius: 8px; text-align: center;">
                <i class="fas fa-user" style="font-size: 32px; color: #764ba2; margin-bottom: 10px;"></i>
                <div style="font-size: 1.5em; font-weight: bold; color: #333;">
                    ${username}
                </div>
                <button class="btn-secondary" style="margin-top: 10px;" onclick="copyToClipboard('${username}')">
                    <i class="fas fa-copy"></i> COPY USERNAME
                </button>
            </div>
            <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
            </div>
        </div>
    `;
    document.getElementById('accountsList').innerHTML = html;
    showElement('gmailResult');
    showToast('🎮 Cool username generated!');
}

function exportAccounts() {
    if (accounts.length === 0) { showError('gmailError', '⚠️ NO ACCOUNTS GENERATED YET'); return; }
    let text = 'GENERATED ACCOUNTS\n===================\nDEVELOPED BY @TH3Cen_cee\n\n';
    accounts.forEach((acc, index) => {
        text += `[${index + 1}] EMAIL: ${acc.email}\n    PASS: ${acc.password}\n-------------------\n`;
    });
    text += '\n⚡ HAKK TOOL ⚡ - DEVELOPED BY @TH3Cen_cee';
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accounts_${Date.now()}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast('📁 Accounts exported to TXT!');
}

function exportAccountsCSV() {
    if (accounts.length === 0) { showError('gmailError', '⚠️ NO ACCOUNTS GENERATED YET'); return; }
    let csv = 'Email,Password\n';
    accounts.forEach(acc => { csv += `"${acc.email}","${acc.password}"\n`; });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accounts_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast('📊 Accounts exported to CSV!');
}

function copyAllAccounts() {
    if (accounts.length === 0) { showError('gmailError', '⚠️ NO ACCOUNTS GENERATED YET'); return; }
    let text = '';
    accounts.forEach((acc) => { text += `${acc.email}:${acc.password}\n`; });
    copyToClipboard(text);
    showToast(`📋 Copied ${accounts.length} accounts to clipboard!`);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('✅ Copied to clipboard!');
    }).catch(() => {
        showError('gmailError', '⚠️ Copy failed');
    });
}

// ==================== LINK CHECKER FUNCTIONS ====================
function checkLink() {
    const link = document.getElementById('linkInput').value.trim();
    if (!link) { showError('linkError', '⚠️ PLEASE ENTER A URL'); return; }
    if (!link.startsWith('http')) { showError('linkError', '⚠️ URL MUST START WITH http:// OR https://'); return; }

    showLoading('linkLoading', true);
    hideElement('linkResult'); hideElement('linkError');

    setTimeout(() => {
        try {
            const analysis = analyzeLink(link);
            let resultHTML = `
                <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <div style="display: flex; align-items: center; margin-bottom: 15px;">
                        <i class="fas fa-link" style="font-size: 24px; color: #667eea; margin-right: 10px;"></i>
                        <span style="font-weight: bold; color: #667eea;">URL SCANNED</span>
                    </div>
                    <div style="background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); word-break: break-all; margin-bottom: 15px;">
                        <i class="fas fa-globe" style="color: #667eea; margin-right: 8px;"></i>
                        <span style="color: #666;">${link}</span>
                    </div>
                </div>
            `;
            if (analysis.safe) {
                resultHTML += `
                    <div style="background: linear-gradient(135deg, #10b98110, #10b98120); padding: 20px; border-radius: 10px; margin-bottom: 15px; text-align: center;">
                        <i class="fas fa-check-circle" style="font-size: 48px; color: #10b981;"></i>
                        <h3 style="margin: 10px 0; color: #10b981;">✅ LINK LOOKS SAFE</h3>
                        <p style="color: #666;">No suspicious patterns detected</p>
                    </div>
                `;
            } else {
                resultHTML += `
                    <div style="background: linear-gradient(135deg, #ef444410, #ef444420); padding: 20px; border-radius: 10px; margin-bottom: 15px; text-align: center;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444;"></i>
                        <h3 style="margin: 10px 0; color: #ef4444;">⚠️ SUSPICIOUS LINK DETECTED</h3>
                    </div>
                `;
            }
            resultHTML += `
                <div style="background: linear-gradient(135deg, #667eea10, #764ba210); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <div style="display: flex; align-items: center; margin-bottom: 15px;">
                        <i class="fas fa-exclamation-circle" style="color: #fbbf24; margin-right: 10px;"></i>
                        <span style="font-weight: bold; color: #667eea;">SCAN RESULTS:</span>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
            `;
            analysis.warnings.forEach(warning => {
                const isWarning = warning.includes('⚠️');
                resultHTML += `
                    <div style="background: white; padding: 12px; border-radius: 8px; border-left: 4px solid ${isWarning ? '#ef4444' : '#10b981'}; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <i class="fas ${isWarning ? 'fa-exclamation-circle' : 'fa-check-circle'}" style="color: ${isWarning ? '#ef4444' : '#10b981'}; margin-right: 8px;"></i>
                        <span style="color: #666;">${warning}</span>
                    </div>
                `;
            });
            resultHTML += `
                    </div>
                </div>
                <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                    <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
                </div>
            `;
            document.getElementById('linkInfo').innerHTML = resultHTML;
            showElement('linkResult');
        } catch (error) {
            showError('linkError', '⚠️ ERROR ANALYZING LINK');
        } finally {
            showLoading('linkLoading', false);
        }
    }, 800);
}

function analyzeLink(link) {
    const result = { safe: true, warnings: [] };
    const linkLower = link.toLowerCase();
    const phishingKeywords = ["login", "signin", "verify", "secure", "update", "confirm", "banking", "paypal", "amazon", "facebook", "google", "free", "bonus", "gift", "prize", "winner", "claim", "password", "account", "wallet", "bitcoin", "crypto", "urgent", "suspended", "limited", "unlock"];
    phishingKeywords.forEach(keyword => {
        if (linkLower.includes(keyword)) {
            result.warnings.push(`⚠️ Suspicious keyword detected: "${keyword}"`);
            result.safe = false;
        }
    });
    const suspiciousTLDs = [".xyz", ".top", ".club", ".online", ".site", ".live", ".tk", ".ml", ".ga", ".cf", ".gq", ".work", ".download", ".review", ".date", ".men"];
    try {
        const url = new URL(link);
        const domain = url.hostname;
        suspiciousTLDs.forEach(tld => {
            if (domain.endsWith(tld)) {
                result.warnings.push(`⚠️ Suspicious domain extension: ${tld}`);
                result.safe = false;
            }
        });
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (ipRegex.test(domain)) {
            result.warnings.push(`⚠️ Link uses IP address instead of domain name`);
            result.safe = false;
        }
        const shorteners = ["bit.ly", "tinyurl", "tiny.cc", "goo.gl", "ow.ly", "is.gd", "buff.ly", "adf.ly", "shorte.st", "cutt.ly"];
        shorteners.forEach(shortener => {
            if (domain.includes(shortener)) {
                result.warnings.push(`⚠️ Shortened URL detected (${shortener})`);
                result.safe = false;
            }
        });
        if (!link.startsWith("https://")) {
            result.warnings.push(`⚠️ Website does not use HTTPS (not secure)`);
            result.safe = false;
        }
        const suspiciousPaths = ["/login.php", "/signin", "/verify", "/secure", "/update-info", "/confirm", "/wallet", "/payment"];
        suspiciousPaths.forEach(path => {
            if (linkLower.includes(path)) {
                result.warnings.push(`⚠️ Suspicious path detected: ${path}`);
                result.safe = false;
            }
        });
        const subdomainCount = domain.split('.').length - 2;
        if (subdomainCount > 2) {
            result.warnings.push(`⚠️ Unusual number of subdomains (${subdomainCount})`);
            result.safe = false;
        }
        const numbersInDomain = (domain.match(/\d/g) || []).length;
        if (numbersInDomain > 5) {
            result.warnings.push(`⚠️ Unusual amount of numbers in domain (${numbersInDomain})`);
            result.safe = false;
        }
    } catch (e) {
        result.warnings.push(`⚠️ Invalid URL format`);
        result.safe = false;
    }
    if (link.length > 200) {
        result.warnings.push(`⚠️ Very long URL (${link.length} characters)`);
        result.safe = false;
    }
    const specialChars = (link.match(/[%@!*$]/g) || []).length;
    if (specialChars > 5) {
        result.warnings.push(`⚠️ Unusual number of special characters (${specialChars})`);
        result.safe = false;
    }
    if (result.warnings.length === 0) {
        result.warnings.push("✅ No suspicious patterns detected");
    }
    return result;
}

// ==================== REPEAT WORD FUNCTIONS ====================
function generateRepeat() {
    const text = document.getElementById('repeatText').value.trim();
    let count = parseInt(document.getElementById('repeatCount').value);
    if (!text) { showError('repeatError', '⚠️ PLEASE ENTER SOME TEXT'); return; }
    if (isNaN(count) || count < 1) count = 1;
    if (count > 1000) {
        showError('repeatError', '⚠️ MAXIMUM LIMIT IS 1000 TIMES ONLY!');
        document.getElementById('repeatCount').value = 1000;
        count = 1000;
        return;
    }
    showLoading('repeatLoading', true);
    hideElement('repeatResult'); hideElement('repeatError');
    setTimeout(() => {
        try {
            const startTime = performance.now();
            let result = '';
            for (let i = 1; i <= count; i++) { result += `${i}. ${text}\n`; }
            const endTime = performance.now();
            const timeTaken = ((endTime - startTime) / 1000).toFixed(2);
            document.getElementById('repeatContent').innerHTML = result.replace(/\n/g, '<br>');
            document.getElementById('repeatCountDisplay').innerText = count;
            document.getElementById('repeatTimeDisplay').innerText = timeTaken;
            showElement('repeatResult');
        } catch (error) {
            showError('repeatError', '⚠️ ERROR GENERATING TEXT');
        } finally {
            showLoading('repeatLoading', false);
        }
    }, 100);
}

function clearRepeat() {
    document.getElementById('repeatText').value = '';
    document.getElementById('repeatCount').value = '100';
    hideElement('repeatResult');
    hideElement('repeatError');
}

function copyRepeat() {
    const content = document.getElementById('repeatContent').innerText;
    if (!content) { showError('repeatError', '⚠️ NO CONTENT TO COPY'); return; }
    copyToClipboard(content);
}

function downloadRepeat() {
    const content = document.getElementById('repeatContent').innerText;
    const text = document.getElementById('repeatText').value.trim();
    const count = document.getElementById('repeatCount').value;
    if (!content) { showError('repeatError', '⚠️ NO CONTENT TO DOWNLOAD'); return; }
    let header = `REPEATED TEXT\n================\nTEXT: "${text}"\nCOUNT: ${count} TIMES\nGENERATED: ${new Date().toLocaleString()}\nDEVELOPED BY @TH3Cen_cee\n================\n\n`;
    const blob = new Blob([header + content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repeat_${Date.now()}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast('📁 Downloaded as TXT!');
}

// ==================== PASSWORD STRENGTH CHECKER ====================
function checkPasswordStrength() {
    const password = document.getElementById('passwordInput').value;
    if (!password) { showError('passwordError', '⚠️ PLEASE ENTER A PASSWORD'); return; }
    let strength = 0;
    let feedback = [];
    if (password.length >= 8) strength += 20; else if (password.length >= 6) strength += 10; else feedback.push('⚠️ Password is too short (min 8 characters)');
    if (/[A-Z]/.test(password)) strength += 20; else feedback.push('⚠️ Add uppercase letters');
    if (/[a-z]/.test(password)) strength += 20; else feedback.push('⚠️ Add lowercase letters');
    if (/\d/.test(password)) strength += 20; else feedback.push('⚠️ Add numbers');
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 20; else feedback.push('⚠️ Add special characters (!@#$%^&*)');
    let strengthText = '', strengthColor = '', strengthIcon = '';
    if (strength >= 80) { strengthText = 'VERY STRONG'; strengthColor = '#10b981'; strengthIcon = '💪'; }
    else if (strength >= 60) { strengthText = 'STRONG'; strengthColor = '#3b82f6'; strengthIcon = '🔒'; }
    else if (strength >= 40) { strengthText = 'MEDIUM'; strengthColor = '#f59e0b'; strengthIcon = '⚠️'; }
    else if (strength >= 20) { strengthText = 'WEAK'; strengthColor = '#ef4444'; strengthIcon = '🔓'; }
    else { strengthText = 'VERY WEAK'; strengthColor = '#ef4444'; strengthIcon = '❌'; }
    let html = `
        <div style="text-align: center;">
            <div style="font-size: 48px; margin-bottom: 10px;">${strengthIcon}</div>
            <h3 style="color: ${strengthColor}; margin-bottom: 15px;">${strengthText}</h3>
            <div style="background: #e0e0e0; border-radius: 10px; height: 20px; margin-bottom: 20px; overflow: hidden;">
                <div style="background: ${strengthColor}; width: ${strength}%; height: 100%; transition: width 0.5s ease;"></div>
            </div>
            <p style="color: #666; margin-bottom: 10px;"><strong>Strength Score:</strong> ${strength}/100</p>
            <p style="color: #666; margin-bottom: 10px;"><strong>Length:</strong> ${password.length} characters</p>
    `;
    if (feedback.length > 0 && strength < 80) {
        html += `
            <div style="margin-top: 15px; padding: 10px; background: #fef3c7; border-radius: 8px;">
                <strong style="color: #92400e;">Tips to improve:</strong>
                <ul style="margin-top: 10px; margin-left: 20px; color: #666;">
                    ${feedback.map(f => `<li>${f}</li>`).join('')}
                </ul>
            </div>
        `;
    } else if (strength >= 80) {
        html += `
            <div style="margin-top: 15px; padding: 10px; background: #d1fae5; border-radius: 8px;">
                <strong style="color: #065f46;">✅ Excellent password!</strong>
                <p style="margin-top: 5px;">Your password is very secure.</p>
            </div>
        `;
    }
    html += `
            <div class="developer-credit" style="margin-top: 15px; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea10, #764ba210); border-radius: 8px;">
                <i class="fas fa-crown" style="color: #fbbf24;"></i> DEVELOPED BY <span class="neon-text" style="color: #667eea; font-weight: bold;">@TH3Cen_cee</span>
            </div>
        </div>
    `;
    document.getElementById('passwordInfo').innerHTML = html;
    showElement('passwordResult');
    hideElement('passwordError');
}

function togglePasswordVisibility() {
    const input = document.getElementById('passwordInput');
    input.type = input.type === 'password' ? 'text' : 'password';
}

// ==================== QR CODE FUNCTIONS ====================
function generateQRCode() {
    const text = document.getElementById('qrText').value.trim();
    if (!text) { showError('qrError', '⚠️ PLEASE ENTER TEXT OR URL'); return; }
    const qrSize = 256;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(text)}`;
    const html = `
        <img src="${qrUrl}" alt="QR Code" style="max-width: 100%; border-radius: 10px; box-shadow: 0 5px 20px rgba(0,0,0,0.1);">
        <p style="margin-top: 10px; color: #666; word-break: break-all;">${text}</p>
    `;
    document.getElementById('qrImageContainer').innerHTML = html;
    showElement('qrResult');
    hideElement('qrError');
    showToast('📱 QR Code generated!');
}

function downloadQRCode() {
    const img = document.querySelector('#qrImageContainer img');
    if (img) {
        const link = document.createElement('a');
        link.download = 'qrcode.png';
        link.href = img.src;
        link.click();
        showToast('📸 QR Code downloaded!');
    } else {
        showError('qrError', '⚠️ No QR Code to download');
    }
}

// ==================== UTILITY FUNCTIONS ====================
function showLoading(elementId, show) {
    const element = document.getElementById(elementId);
    if (element) element.style.display = show ? 'flex' : 'none';
}

function showElement(elementId) {
    const element = document.getElementById(elementId);
    if (element) element.style.display = 'block';
}

function hideElement(elementId) {
    const element = document.getElementById(elementId);
    if (element) element.style.display = 'none';
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = message + '<br><br><span style="font-size:0.9em;"><i class="fas fa-crown"></i> DEVELOPED BY @TH3Cen_cee</span>';
        element.style.display = 'block';
        setTimeout(() => { element.style.display = 'none'; }, 4000);
    }
}
