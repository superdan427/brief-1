let pulseSensor = 0;
let smoothedPulse = 500;

const MIN_BPM = 0;
const MAX_BPM = 500;

let stressLevel = 0;
let time = 0;

let timestamp = [];
let finished = false;
let startTime = 0;

let flowLines = [];
let data = [];



async function setup () {


  createCanvas(windowWidth, windowHeight);

  colorMode(HSB, 360, 100, 100, 100); 




  data = await loadJSON("data.json");
  timestamp = data; 

  if (timestamp.length === 0) {
    console.error("No data loaded!");
    noLoop();
    return;
  }

  for (let i = 0; i < 120; i++) {
    flowLines.push({
      angle: (TWO_PI * i) / 120,
      baseRadius: 100 + random(200),
      speed: random(0.3, 1.5),
      offset: random(1000),
      wobble: random(0.3, 0.8)
    });
  }

  startTime = millis();
}


function draw() {


  background(250);

  if (finished) {
    fill(0);
    textSize(32);
    textAlign(CENTER, CENTER);
    text("END OF TEST", width/2, height/2);
    return;
  }

  if (timestamp.length === 0) return;

  let t = floor((millis() - startTime) / 1000);

  if (t >= timestamp.length) {
    finished = true;
    return;
  }

  let entry = timestamp[t];

  if (!entry || entry.bpm === null) {
    finished = true;
    return;
  }


  pulseSensor = entry.bpm;
  smoothedPulse = lerp(smoothedPulse, pulseSensor, 0.1);
  stressLevel = map(smoothedPulse, MIN_BPM, MAX_BPM, 0, 1, true);



  translate(width/2, height/2);

  let shape = map(stressLevel, 0, 1, 0, 8);
  translate(random(-shape, shape), random(-shape, shape));



  let numActiveLines = floor(map(stressLevel, 0, 1, 20, flowLines.length));

  for (let i = 0; i < numActiveLines; i++) {

    let line = flowLines[i];


let alpha = map(stressLevel, 0, 1, 20, 90);
let weight = map(stressLevel, 0, 1, 0.4, 3);


let hue = map(stressLevel, 0, 1, 190, 0);  
let sat = map(stressLevel, 0, 1, 30, 100);  
let bri = map(stressLevel, 0, 1, 100, 60);  

stroke(hue, sat, bri, alpha);
strokeWeight(weight);
noFill();




    beginShape();

    let numPoints = 1000; 

    for (let j = 0; j <= numPoints; j++) {

      let t_param = j / numPoints;
      let angle = line.angle + t_param * TWO_PI * 2;

      let noiseVal = noise(
        line.offset + time * line.speed,
        t_param * 2,
        i * 0.1
      );

      let radiusVariation = map(stressLevel, 0, 1, 20, 150);

      let r =
        line.baseRadius +
        sin(t_param * PI * 4) * 30 * line.wobble +
        map(noiseVal, 0, 1, -radiusVariation, radiusVariation);

      let spiralEffect = map(stressLevel, 0, 1, 0, t_param * 100);
      r += spiralEffect;


      let smooth = sin(t_param * PI) * map(stressLevel, 0, 1, 5, 20);

      let x = (r + smooth * sin(angle * 0.3)) * cos(angle);
      let y = (r + smooth * cos(angle * 0.3)) * sin(angle);

      vertex(x, y);
    }

    endShape();
  }


  if (stressLevel > 0.5) {
    let numRays = floor(map(stressLevel, 0.5, 1, 0, 30));

    for (let i = 0; i < numRays; i++) {

      let angle = (TWO_PI * i) / numRays + time * 0.5;
      let rayLength = map(stressLevel, 0.5, 1, 0, 400);

      stroke(0, map(stressLevel, 0.5, 1, 0, 40));
      strokeWeight(map(stressLevel, 0.5, 1, 0.5, 2));

      let x1 = cos(angle) * 50;
      let y1 = sin(angle) * 50;
      let x2 = cos(angle) * rayLength;
      let y2 = sin(angle) * rayLength;

      line(x1, y1, x2, y2);
    }
  }

  pop();




  time += map(stressLevel, 0, 1, 0.005, 0.03);
}



function tsToSec(ts) {
  let [m, s] = ts.split(":").map(Number);
  return m * 60 + s;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
