let bridge;
let stroopTest;
let currentBPM = 80;

const MIN_BPM = 40;
const MAX_BPM = 90;

const colorData = [
    { name: "red", hex: [255, 0, 0] },
    { name: "green", hex: [0, 200, 0] },
    { name: "blue", hex: [0, 0, 255] },
    { name: "yellow", hex: [255, 230, 0] },
    { name: "orange", hex: [255, 140, 0] },
    { name: "black", hex: [0, 0, 0] },
    { name: "brown", hex: [139, 69, 19] },
];

class StroopTest {
    constructor({
        colors = [],
        minBpm = MIN_BPM,
        maxBpm = MAX_BPM,
        minDuration = 600,
        maxDuration = 1800,
    } = {}) {
        this.colors = colors;
        this.minBpm = minBpm;
        this.maxBpm = maxBpm;
        this.minDuration = minDuration;
        this.maxDuration = maxDuration;
        this.reset();
    }

    reset() {
        this.log = [];
        this.running = false;
        this.startTime = null;
        this.currentWord = '';
        this.currentColor = this.colors[0] || { name: '', hex: [0, 0, 0] };
        this.lastSwitchTime = 0;
        this.displayDuration = this.maxDuration;
    }

    start(now, bpm) {
        if (this.running) return;
        this.log = [];
        this.running = true;
        this.startTime = now;
        this.lastSwitchTime = now;
        this.pickNewWord(now, bpm);
    }

    stop() {
        this.running = false;
    }

    isRunning() {
        return this.running;
    }

    update(now, bpm) {
        if (!this.running) return;
        const safeBpm = constrain(bpm, this.minBpm, this.maxBpm);
        this.displayDuration = map(
            safeBpm,
            this.minBpm,
            this.maxBpm,
            this.maxDuration,
            this.minDuration,
            true
        );

        if (now - this.lastSwitchTime >= this.displayDuration) {
            this.pickNewWord(now, bpm);
        }
    }

    pickNewWord(now, bpm = 0) {
        if (this.colors.length === 0) return;
        const wordIndex = floor(random(this.colors.length));
        let colorIndex = floor(random(this.colors.length));

        while (this.colors.length > 1 && colorIndex === wordIndex) {
            colorIndex = floor(random(this.colors.length));
        }

        this.currentWord = this.colors[wordIndex].name;
        this.currentColor = this.colors[colorIndex];
        this.logDataPoint(now, bpm);
        this.lastSwitchTime = now;
    }

    logDataPoint(now, bpm = 0) {
        if (!this.running || this.startTime === null) return;
        const elapsed = Math.max(0, now - this.startTime);
        const minute = floor(elapsed / 60000);
        const second = floor((elapsed % 60000) / 1000);
        const time = `${nf(minute, 2)}:${nf(second, 2)}`;

        this.log.push({
            time,
            bpm
        });
    }

    getCurrentWord() {
        return this.currentWord;
    }

    getCurrentColorHex() {
        return this.currentColor?.hex || [0, 0, 0];
    }

    getLog() {
        return [...this.log];
    }

    clearLog() {
        this.log = [];
        this.startTime = null;
    }
}

function setup() {
    createCanvas(windowWidth, windowHeight);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);

    stroopTest = new StroopTest({
        colors: colorData,
        minBpm: MIN_BPM,
        maxBpm: MAX_BPM,
        minDuration: 400,
        maxDuration: 1700,
    });

    setupSerialBridge();
}

function draw() {
    background(220);

    if (stroopTest.isRunning()) {
        stroopTest.update(millis(), currentBPM);
        drawStroopWord();
    } else {
        drawStartPage();
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

function setupSerialBridge() {
    bridge = new SerialBridge();
    bridge.onData("arduino_1", (data) => {
        const command = data.trim();
        const val = parseInt(command, 10);

        if (command === "START") {
            handleStartCommand();
        } else if (command === "SAVE") {
            endTestAndSave();
        } else if (!isNaN(val) && val > 30 && val < 200) {
            currentBPM = val;
        }
    });
}

function handleStartCommand() {
    if (stroopTest.isRunning()) return;
    const now = millis();
    stroopTest.start(now, currentBPM);
    console.log("Test started!");
}

function endTestAndSave() {
    if (!stroopTest.isRunning()) {
        console.log("No active test to save.");
        return;
    }

    stroopTest.stop();
    saveData();
    stroopTest.clearLog();
}

function drawStroopWord() {
    textSize(80);
    const rgb = stroopTest.getCurrentColorHex();
    noStroke();
    fill(rgb[0], rgb[1], rgb[2]);
    text(stroopTest.getCurrentWord(), width / 2, height / 2);
}

function drawStartPage() {
    fill(100);
    textSize(40);
    text("Press the START Arduino Button to Begin", width / 2, height / 2 - 40);
    textSize(30);
    text("Send SAVE from Arduino when you want to capture the session", width / 2, height / 2 + 20);
}

function saveData() {
    if (!stroopTest) return;
    const heartLog = stroopTest.getLog();
    if (!heartLog.length) {
        console.log("No data to save.");
        return;
    }

    const sessionTimestamp = getSessionTimestamp();
    const sessionData = {
        sessionTimestamp,
        bpmLog: heartLog,
    };

    saveJSON(sessionData, `stroop_session_${sessionTimestamp}.json`);
    console.log(`Data saved for session ${sessionTimestamp}`);
}

function getSessionTimestamp() {
    return `${nf(minute(), 2)}m${nf(second(), 2)}s`;
}
