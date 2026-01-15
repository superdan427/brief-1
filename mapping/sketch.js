let solo = [];
let group = [];

let startTime = 0;
let duration = 0;

let speedSlider;


const FIELD_RES = 30;


let soloBPM_s = 70, groupBPM_s = 70;
let soloHRV_s = 0, groupHRV_s = 0;


const BLUE_BASE   = [0, 80, 200];
const BLUE_STRESS = [0, 150, 255];

const RED_BASE    = [180, 0, 0];
const RED_STRESS  = [255, 0, 0];


async function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(RGB, 255);
  textAlign(CENTER, CENTER);

  solo = Object.values(await loadJSON("solo.json"));
  group = Object.values(await loadJSON("group.json"));

  duration = findDuration(solo, group);


  speedSlider = createSlider(0.1, 4, 1, 0.1);
  speedSlider.position(20, height - 40);
  speedSlider.style("width", "200px");

  startTime = millis();
}


function draw() {
  background(255);

  let speed = speedSlider.value();
  let elapsed = floor(((millis() - startTime) / 1000) * speed);


  if (elapsed >= duration) {
    startTime = millis();
    return;
  }


  let mm = nf(floor(elapsed / 60), 2);
  let ss = nf(elapsed % 60, 2);
  let timestampString = `${mm}:${ss}`;

  fill(0);
  noStroke();
  textSize(16);
  text(timestampString, width / 2, 30);


  let soloBPM_t = getBPMAtSecond(solo, elapsed);
  let groupBPM_t = getBPMAtSecond(group, elapsed);

  let soloHRV_t = getHRV(solo, elapsed);
  let groupHRV_t = getHRV(group, elapsed);

  soloBPM_s = lerp(soloBPM_s, soloBPM_t, 0.08);
  groupBPM_s = lerp(groupBPM_s, groupBPM_t, 0.08);

  soloHRV_s = lerp(soloHRV_s, soloHRV_t, 0.08);
  groupHRV_s = lerp(groupHRV_s, groupHRV_t, 0.08);


  let margin = 120;
  let gap = 80;
  let boxW = (width - margin * 2 - gap) / 2;
  let boxH = height - margin * 2;


  push();
  translate(margin, margin);
  drawTopologyRegion(boxW, boxH, soloBPM_s, soloHRV_s, BLUE_BASE, BLUE_STRESS);
  pop();


  push();
  translate(margin + boxW + gap, margin);
  drawTopologyRegion(boxW, boxH, groupBPM_s, groupHRV_s, RED_BASE, RED_STRESS);
  pop();


  drawLabels(soloBPM_s, soloHRV_s, groupBPM_s, groupHRV_s);
}


function drawTopologyRegion(boxW, boxH, bpm, hrv, colA, colB) {


  let stress = constrain(map(bpm, 60, 120, 0, 1), 0, 1);


  let r = lerp(colA[0], colB[0], stress);
  let g = lerp(colA[1], colB[1], stress);
  let b = lerp(colA[2], colB[2], stress);


  let noiseScale = map(hrv, 0, 10, 0.004, 0.028);
  let amp = map(bpm, 60, 120, 0.3, 1.6);

  stroke(r, g, b);
  strokeWeight(map(amp, 0.3, 1.6, 1, 3));

  for (let x = 0; x < boxW; x += FIELD_RES) {
    for (let y = 0; y < boxH; y += FIELD_RES) {

      let angle =
        noise(x * noiseScale, y * noiseScale, frameCount * 0.01 * amp) *
        TWO_PI * 2;

      let x2 = x + cos(angle) * FIELD_RES * amp;
      let y2 = y + sin(angle) * FIELD_RES * amp;

      line(x, y, x2, y2);
    }
  }
}


function drawLabels(sBPM, sHRV, gBPM, gHRV) {
  fill(0);
  textSize(10);
  noStroke();


  textAlign(LEFT, TOP);
  text(`SOLO\nBPM: ${sBPM.toFixed(0)}\nInstability: ${sHRV.toFixed(1)}`, 40, 120);


  textAlign(RIGHT, TOP);
  text(`GROUP\nBPM: ${gBPM.toFixed(0)}\nInstability: ${gHRV.toFixed(1)}`, width - 40, 120);
}



function getHRV(data, sec) {
  let now = getBPMAtSecond(data, sec);
  let prev = getBPMAtSecond(data, sec - 1);
  if (now === null || prev === null) return 0;
  return abs(now - prev);
}

function getBPMAtSecond(data, sec) {
  let bpm = null;
  for (let d of data) {
    if (d.bpm !== null && tsToSec(d.time) <= sec) bpm = d.bpm;
  }
  return bpm;
}

function findDuration(solo, group) {
  let lastSec = 0;
  for (let e of solo) if (e.bpm !== null) lastSec = max(lastSec, tsToSec(e.time));
  for (let e of group) if (e.bpm !== null) lastSec = max(lastSec, tsToSec(e.time));
  return lastSec;
}

function tsToSec(ts) {
  let [m, s] = ts.split(":").map(Number);
  return m * 60 + s;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  speedSlider.position(20, height - 40);
}