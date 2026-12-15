
const SAVE_KEY = "edenRngSimulatorSave_v1";
const MAX_LOG_ENTRIES = 500;
const CHANGELOG_SEEN_KEY = "edenRngSimulatorLastSeenChangelogVersion";

let seconds = 120;
let speed = 1;
let attempts = 0;
let last = Date.now();
let edenActive = false;
let isResetting = false;

let resultText = "WAITING...";
let resultColor = "";
let logEntries = [];
let calculatorMode = "attempts";
let activeChangelogVersion = null;

const validSpeeds = [1, 2, 5, 10, 25, 50, 100, 250];

// ==========================================
// LOAD SAVED PLAYER PROGRESS
// ==========================================
function loadState() {
    try {
        const saved = localStorage.getItem(SAVE_KEY);
        if (!saved) return;

        const data = JSON.parse(saved);
        if (data.version !== 1) return;

        if (Number.isFinite(data.seconds) && data.seconds > 0) {
            seconds = Math.min(data.seconds, 1800);
        }

        if (validSpeeds.includes(data.speed)) {
            speed = data.speed;
        }

        if (Number.isInteger(data.attempts) && data.attempts >= 0) {
            attempts = data.attempts;
        }

        if (["attempts", "days"].includes(data.calculatorMode)) {
            calculatorMode = data.calculatorMode;
        }

        edenActive = Boolean(data.edenActive);

        if (typeof data.resultText === "string") {
            resultText = data.resultText;
        }

        if (["#66ff99", "#ff4d4d", ""].includes(data.resultColor)) {
            resultColor = data.resultColor;
        }

        if (Array.isArray(data.logEntries)) {
            logEntries = data.logEntries
                .filter(entry =>
                    entry &&
                    typeof entry.win === "boolean" &&
                    Number.isFinite(entry.attempts) &&
                    Number.isFinite(entry.roll) &&
                    typeof entry.time === "string"
                )
                .slice(0, MAX_LOG_ENTRIES);
        }

        const attemptInput = document.getElementById("attemptInput");
        const calcResult = document.getElementById("calcResult");

        if (attemptInput && typeof data.calculatorInput === "string") {
            attemptInput.value = data.calculatorInput;
        }

        if (calcResult && typeof data.calculatorResult === "string") {
            calcResult.textContent = data.calculatorResult;
        }

    } catch (error) {
        console.error("Could not load saved progress:", error);
    }
}

// ==========================================
// SAVE PLAYER PROGRESS
// ==========================================
function saveState() {
    if (isResetting) return;

    try {
        const data = {
            version: 1,
            seconds,
            speed,
            attempts,
            edenActive,
            calculatorMode,
            resultText,
            resultColor,
            logEntries: logEntries.slice(0, MAX_LOG_ENTRIES),

            calculatorInput:
                document.getElementById("attemptInput")?.value || "",

            calculatorResult:
                document.getElementById("calcResult")?.textContent || ""
        };

        localStorage.setItem(SAVE_KEY, JSON.stringify(data));

    } catch (error) {
        console.error("Could not save progress:", error);
    }
}

// ==========================================
// DISPLAY LAST RNG RESULT
// ==========================================
function updateResult(text, color) {
    resultText = text;
    resultColor = color;

    const result = document.getElementById("result");

    if (result) {
        result.textContent = text;
        result.style.color = color;
    }
}

// ==========================================
// RENDER RNG LOG
// ==========================================
function renderLogEntry(entry) {
    const log = document.getElementById("log");

    if (!log) return;

    const row = document.createElement("div");

    row.className = "log-row " +
        (entry.win ? "log-success" : "log-fail");

    row.innerHTML = `
        <div class="corner tl"></div>
        <div class="corner tr"></div>
        <div class="corner bl"></div>
        <div class="corner br"></div>
    `;

    const details = document.createElement("div");

    const label = document.createElement("b");
    label.textContent = entry.win ? "SPAWNED" : "FAILED";

    details.append(
        label,
        document.createTextNode(
            ` | Attempt #${entry.attempts.toLocaleString()}` +
            ` | Roll: ${entry.roll.toLocaleString()}`
        )
    );

    const time = document.createElement("div");

    time.className = "log-right";
    time.textContent = entry.time;

    row.append(details, time);

    log.prepend(row);
}

// ==========================================
// CALCULATOR MODE DISPLAY
// ==========================================
function updateCalculatorModeUI() {
    const label = document.getElementById("calcModeLabel");
    const input = document.getElementById("attemptInput");

    if (label) {
        label.textContent =
            calculatorMode === "days"
                ? "DAYS NUMBER"
                : "ATTEMPT NUMBER";
    }

    if (input) {
        input.placeholder =
            calculatorMode === "days"
                ? "ENTER DAYS"
                : "ENTER ATTEMPT";
    }

    document.querySelectorAll(".calc-mode-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.mode === calculatorMode
        );
    });
}

// ==========================================
// SWITCH BETWEEN ATTEMPTS AND DAYS
// ==========================================
function setCalculatorMode(mode) {
    if (!["attempts", "days"].includes(mode)) return;

    calculatorMode = mode;

    const input = document.getElementById("attemptInput");
    const result = document.getElementById("calcResult");

    if (input) input.value = "";
    if (result) result.textContent = "";

    updateCalculatorModeUI();
    saveState();
}

// ==========================================
// RESTORE SAVED SIMULATOR
// ==========================================
function restoreState() {
    updateResult(resultText, resultColor);

    const log = document.getElementById("log");

    if (log) {
        log.innerHTML = "";
        logEntries.forEach(renderLogEntry);
    }

    updateTimerDisplay();
    updateCalculatorModeUI();

    document.querySelectorAll(".speed-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.getAttribute("onclick")?.includes(`setSpeed(${speed},`)
        );
    });
}

// ==========================================
// SPEED OPTIONS
// ==========================================
function setSpeed(value, button) {
    if (!validSpeeds.includes(value)) return;

    speed = value;

    document.querySelectorAll(".speed-btn").forEach(item => {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }

    saveState();
}

// ==========================================
// RNG SYSTEM
// ==========================================
function RNG() {
    attempts++;

    const roll = Math.floor(Math.random() * 50000) + 1;
    const now = new Date();
    const win = roll === 50000;

    if (win) {
        updateResult("✨ EDEN SPAWNED ✨", "#66ff99");

        edenActive = true;
        seconds = 1800;

    } else {
        updateResult("❌ FAILED", "#ff4d4d");
    }

    const entry = {
        win,
        attempts,
        roll,
        time: now.toLocaleTimeString()
    };

    logEntries.unshift(entry);

    if (logEntries.length > MAX_LOG_ENTRIES) {
        logEntries.pop();
    }

    renderLogEntry(entry);
    saveState();
}

// ==========================================
// TIMER DISPLAY
// ==========================================
function updateTimerDisplay() {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    const timer = document.getElementById("timer");

    if (timer) {
        timer.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(remainingSeconds).padStart(2, "0");
    }
}

// ==========================================
// ROLL CALCULATOR
// ==========================================
function calculateTime() {
    const value = Number(
        document.getElementById("attemptInput")?.value
    );

    const result = document.getElementById("calcResult");

    if (!result) return;

    if (!Number.isFinite(value) || value <= 0) {
        result.textContent =
            calculatorMode === "days"
                ? "INVALID DAYS"
                : "INVALID ATTEMPT";

        saveState();
        return;
    }

    if (calculatorMode === "days") {
        const calculatedAttempts = Math.round(value * 720);

        result.textContent =
            `${value.toLocaleString()} DAYS = ` +
            `${calculatedAttempts.toLocaleString()} ATTEMPTS`;

        saveState();
        return;
    }

    const totalSeconds = value * 120;

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    let output = "";

    if (days > 0) output += days + " DAYS ";
    if (hours > 0) output += hours + " HOURS ";
    if (minutes > 0) output += minutes + " MINUTES";

    if (output === "") output = "0 MINUTES";

    result.textContent =
        `${value.toLocaleString()} ATTEMPTS = ${output.trim()}`;

    saveState();
}

// ==========================================
// RESET PLAYER PROGRESS
// ==========================================
function resetProgress() {
    const confirmed = confirm(
        "Are you sure you want to reset all your progress? This cannot be undone."
    );

    if (!confirmed) return;

    isResetting = true;

    try {
        localStorage.removeItem(SAVE_KEY);

    } catch (error) {
        console.error("Could not remove saved progress:", error);
        isResetting = false;
        return;
    }

    location.reload();
}

// ==========================================
// RANDOM ROMAN NUMERALS AND BLACK BARS
// ==========================================

function initializeRandomRomanNumerals() {
    const field = document.querySelector(".roman-field");

    if (!field) return;

    const numerals = ["I", "II", "III", "IV", "V"];

    const MAX_PARTICLES = 5;
    const MAX_BARS = 25;

    function spawnRomanNumeral() {
        if (!field.isConnected) return;

        if (field.querySelectorAll(".roman-particle").length >= MAX_PARTICLES) {
            return;
        }

        const width = field.clientWidth;
        const height = field.clientHeight;

        if (!width || !height) return;

        const particle = document.createElement("span");

        particle.className = "roman-particle";
        particle.textContent =
            numerals[Math.floor(Math.random() * numerals.length)];

        particle.style.left =
            `${width / 2 - 112 + Math.random() * 225}px`;

        particle.style.top =
            `${height / 2 - 12 + Math.random() * 24}px`;

        particle.addEventListener("animationend", () => {
            particle.remove();
        }, { once: true });

        field.appendChild(particle);
    }

    function spawnBlackBar() {
        if (!field.isConnected) return;

        if (field.querySelectorAll(".black-glitch-bar").length >= MAX_BARS) {
            return;
        }

        const width = field.clientWidth;
        const height = field.clientHeight;

        if (!width || !height) return;

        const bar = document.createElement("span");

        bar.className = "black-glitch-bar";

        bar.style.width = `${80 + Math.random() * 140}px`;
        bar.style.height = `${5 + Math.random() * 8}px`;

        const textWidth = document.querySelector(".signature-main").offsetWidth;
        const centerX = width / 2;
        const barWidth = parseFloat(bar.style.width);
        const side = Math.random() < 0.5 ? -1 : 1;

        bar.style.left = side === -1
            ? `${centerX - textWidth / 2 - barWidth / 2 + Math.random() * 60}px`
            : `${centerX + textWidth / 2 - barWidth / 2 - Math.random() * 60}px`;

        bar.style.top =
            `${height / 2 - 20 + Math.random() * 40}px`;

        window.setTimeout(() => {
            bar.remove();
        }, 180);

        field.appendChild(bar);
    }

    // Start immediately with all five numerals and several bars
    for (let i = 0; i < MAX_PARTICLES; i++) {
        spawnRomanNumeral();
    }

    for (let i = 0; i < 3; i++) {
        spawnBlackBar();
    }

    // Continue creating random effects
    window.setInterval(() => {
        spawnRomanNumeral();

        for (let i = 0; i < 5; i++) {
            spawnBlackBar();
        }
    }, 100);
}

// ==========================================
// WHAT'S NEW CHANGELOG SYSTEM
// ==========================================
async function showChangelog() {
    const overlay = document.getElementById("changelogOverlay");
    const title = document.getElementById("changelogTitle");
    const content = document.getElementById("changelogContent");

    if (!overlay || !title || !content) return;

    try {
        if (!window.edenApp?.getVersion) return;

        const installedVersion = await window.edenApp.getVersion();

        if (!installedVersion) return;

        if (
            localStorage.getItem(CHANGELOG_SEEN_KEY) === installedVersion
        ) {
            return;
        }

        const response = await fetch(
            `https://api.github.com/repos/RealAress/Eden-RNG-Simulator/releases/tags/v${encodeURIComponent(installedVersion)}`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve GitHub release notes.");
        }

        const release = await response.json();

        title.textContent = `WHAT'S NEW? — v${installedVersion}`;

        content.replaceChildren();

        const lines = (
            release.body || "No release notes available."
        ).split(/\r?\n/);

        let currentList = null;

        lines.forEach(line => {
            const text = line.trim();

            if (!text) {
                currentList = null;
                return;
            }

            if (text.startsWith("## ") || text.startsWith("### ")) {
                currentList = null;

                const heading = document.createElement("h3");

                heading.textContent =
                    text.replace(/^#{2,3}\s+/, "");

                content.appendChild(heading);

            } else if (text.startsWith("- ") || text.startsWith("* ")) {
                if (!currentList) {
                    currentList = document.createElement("ul");
                    content.appendChild(currentList);
                }

                const item = document.createElement("li");

                item.textContent = text.slice(2);

                currentList.appendChild(item);

            } else {
                currentList = null;

                const paragraph = document.createElement("p");

                paragraph.textContent = text;

                content.appendChild(paragraph);
            }
        });

        activeChangelogVersion = installedVersion;
        overlay.hidden = false;

    } catch (error) {
        console.error("Could not load changelog:", error);
    }
}

// ==========================================
// INITIALIZE AFTER HTML IS READY
// ==========================================
loadState();

document.addEventListener("DOMContentLoaded", () => {

    restoreState();

    const calcButton = document.getElementById("calcButton");

    if (calcButton) {
        calcButton.onclick = calculateTime;
    }

    const attemptInput = document.getElementById("attemptInput");

    if (attemptInput) {
        attemptInput.addEventListener("input", saveState);
    }

    const resetButton = document.getElementById("resetButton");

    if (resetButton) {
        resetButton.addEventListener("click", resetProgress);
    }

    const closeButton = document.getElementById("closeChangelog");
    const overlay = document.getElementById("changelogOverlay");

    if (closeButton && overlay) {
        closeButton.addEventListener("click", () => {

            if (activeChangelogVersion) {
                localStorage.setItem(
                    CHANGELOG_SEEN_KEY,
                    activeChangelogVersion
                );
            }

            overlay.hidden = true;
        });
    }

    initializeRandomRomanNumerals();

    updateTimerDisplay();
    saveState();
});

// ==========================================
// AUTOMATIC SAVING
// ==========================================
window.addEventListener("beforeunload", saveState);
window.addEventListener("pagehide", saveState);

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        saveState();
    }
});

// ==========================================
// AUTOMATIC TIMER
// ==========================================
let lastSave = Date.now();

setInterval(() => {
    const now = Date.now();

    const delta = (now - last) / 1000;

    last = now;

    seconds -= delta * speed;

    if (seconds <= 0) {

        if (edenActive) {
            edenActive = false;
            seconds = 120;

            updateResult("❌ EDEN DESPAWNED", "#ff4d4d");

        } else {
            seconds = 120;
            RNG();
        }
    }

    updateTimerDisplay();

    if (now - lastSave >= 1000) {
        saveState();
        lastSave = now;
    }

}, 100);

// ==========================================
// STARTUP WARNING AND CHANGELOG
// ==========================================
function closeWarning() {
    const warning = document.getElementById("warning");

    if (warning) {
        warning.style.display = "none";
    }

    showChangelog();
}
