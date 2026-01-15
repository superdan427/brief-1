let solo = [];
let group = [];

let startTime = 0;
let duration = 0;

const MAX_BPM = 120;
const PADDING = 100;

let speedSlider; 

async function setup() {
  solo = await loadJSON("solo.json");
  group = await loadJSON("group.json");

  solo = Object.values(solo);
  group = Object.values(group);

  duration = findDuration(solo, group);

  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);

  textAlign(CENTER, CENTER);


  speedSlider = createSlider(0.1, 4, 1, 0.1);
  speedSlider.position(20, height - 40);
  speedSlider.style("width", "200px");

  startAnimation();
}

function startAnimation() {
  startTime = millis();
}

function draw() {
  background(255);

  let speed = speedSlider.value();


  let elapsed = floor(((millis() - startTime) / 1000) * speed);

  if (elapsed >= duration) {
    startAnimation();
    return;
  }


  let mm = nf(floor(elapsed / 60), 2);
  let ss = nf(elapsed % 60, 2);
  let timestampString = `${mm}:${ss}`;

  fill(0);
  noStroke();
  textSize(18);
  textAlign(CENTER, TOP);
  text(timestampString, width / 2, 20);


  drawAxes();


  drawVerticalCursor(elapsed);


  drawGlowingLine(solo, elapsed, 210); 
  drawGlowingLine(group, elapsed, 0);  

  drawSpeedLabel();
}



function findDuration(solo, group) {
  let lastSec = 0;

  for (let e of solo) {
    if (e.bpm === null) break;
    lastSec = max(lastSec, tsToSec(e.time));
  }
  for (let e of group) {
    if (e.bpm === null) break;
    lastSec = max(lastSec, tsToSec(e.time));
  }
  return lastSec;
}

function tsToSec(ts) {
  let [m, s] = ts.split(":").map(Number);
  return m * 60 + s;
}

function getBPMAtSecond(data, sec) {
  let bpm = null;
  for (let d of data) {
    if (d.bpm !== null && tsToSec(d.time) <= sec) {
      bpm = d.bpm;
    }
  }
  return bpm;
}



function drawAxes() {
  stroke(0);
  strokeWeight(1);


  line(PADDING, height - PADDING, width - PADDING, height - PADDING);


  for (let b = 0; b <= 120; b += 20) {
    let y = map(b, 0, MAX_BPM, height - PADDING, PADDING);
    stroke(180);
    line(PADDING - 5, y, PADDING + 5, y);

    noStroke();
    fill(0);
    textAlign(RIGHT, CENTER);
    text(b, PADDING - 15, y);
  }





  textAlign(CENTER, TOP);
  textSize(16);
  fill(0);

  for (let t = 0; t <= duration; t += 5) {
    let x = map(t, 0, duration, PADDING, width - PADDING);

    stroke(120);
    line(x, height - PADDING - 6, x, height - PADDING + 6);

    noStroke();
    let label = nf(floor(t / 60), 2) + ":" + nf(t % 60, 2);
    text(label, x, height - PADDING + 10);
  }


  fill(0);
  textAlign(CENTER, CENTER);
  text("Time→", width / 2, height - PADDING + 40);
}

function drawVerticalCursor(elapsed) {
  let x = map(elapsed, 0, duration, PADDING, width - PADDING);

  stroke(0, 0, 60);
  strokeWeight(2);
  line(x, PADDING, x, height - PADDING);
}

function drawGlowingLine(data, elapsed, hueVal) {
  let currentBPM = getBPMAtSecond(data, elapsed);
  if (currentBPM === null) currentBPM = 0;

  let beatInterval = 60000 / max(currentBPM, 1);
  let visualInterval = beatInterval / 2;

  let glowPhase = abs(sin(millis() / visualInterval));
  let glowBrightness = map(glowPhase, 0, 1, 40, 100);

  stroke(hueVal, 80, glowBrightness);
  strokeWeight(3);

  noFill();
  beginShape();

  for (let i = 0; i <= elapsed; i++) {
    let bpm = getBPMAtSecond(data, i);
    if (bpm === null) continue;

    bpm = constrain(bpm, 0, MAX_BPM);

    let x = map(i, 0, duration, PADDING, width - PADDING);
    let y = map(bpm, 0, MAX_BPM, height - PADDING, PADDING);

    vertex(x, y);
  }

  endShape();
}

function drawSpeedLabel() {
  fill(0);
  noStroke();
  textAlign(LEFT, CENTER);
  textSize(16);
  text("Speed", 20, height - 60);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  speedSlider.position(20, height - 40);
}