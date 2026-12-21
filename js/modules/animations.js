import { state } from './state.js';
import { getAnimalX, getAnimationProgress } from './stage.js';
import { drawScene } from '../kids-scenes.js';
import {
  beatClock, buildPath, drift, elbowPosition, PoseBlend, positionAt, tempoScale, velocityAt,
} from './conducting-motion.js';


class Circle {
  constructor(direction){
    this.direction = direction;
    this.x = 100;
    this.y = 240;
    this.baseY = 240;
    this.size = 180; // Diameter of the circle
  }

  pigmove(){
    this.x = getAnimalX(this.direction);
    this.y = this.baseY;
  }

  display(){
    var bx = this.x;
    var by = this.y;
    var r  = this.size / 2;
    noStroke();

    switch (state.notationBallStyle) {
      case 'shoe': {
        var uc = color(state.circleColor);
        // Sole (white, thick)
        fill(240);
        beginShape();
        vertex(bx - r, by + r * 0.12);
        vertex(bx - r, by + r * 0.52);
        quadraticVertex(bx - r, by + r * 0.68, bx - r * 0.85, by + r * 0.68);
        vertex(bx + r * 0.85, by + r * 0.68);
        quadraticVertex(bx + r, by + r * 0.68, bx + r, by + r * 0.52);
        vertex(bx + r, by + r * 0.12);
        endShape(CLOSE);
        // Upper (colored, heel taller on left)
        fill(uc);
        beginShape();
        vertex(bx - r * 0.9, by + r * 0.12);
        bezierVertex(bx - r, by - r * 0.5, bx - r * 0.85, by - r, bx - r * 0.3, by - r);
        bezierVertex(bx + r * 0.45, by - r, bx + r * 0.95, by - r * 0.42, bx + r, by + r * 0.12);
        endShape(CLOSE);
        break;
      }
      case 'heart': {
        fill(color(state.circleColor));
        beginShape();
        vertex(bx, by + r * 0.8);
        bezierVertex(bx - r * 0.1, by + r * 0.4, bx - r, by - r * 0.05, bx - r, by - r * 0.2);
        bezierVertex(bx - r, by - r * 0.8, bx - r * 0.1, by - r, bx, by - r * 0.5);
        bezierVertex(bx + r * 0.1, by - r, bx + r, by - r * 0.8, bx + r, by - r * 0.2);
        bezierVertex(bx + r, by - r * 0.05, bx + r * 0.1, by + r * 0.4, bx, by + r * 0.8);
        endShape(CLOSE);
        break;
      }
      case 'star': {
        fill(color(state.circleColor));
        beginShape();
        for (var i = 0; i < 10; i++) {
          var a = (i * TWO_PI / 10) - HALF_PI;
          var rad = (i % 2 === 0) ? r : r * 0.42;
          vertex(bx + cos(a) * rad, by + sin(a) * rad);
        }
        endShape(CLOSE);
        break;
      }
      case 'face': {
        fill(255, 220, 80);
        ellipse(bx, by, this.size, this.size);
        fill(30);
        ellipse(bx - r * 0.3, by - r * 0.2, r * 0.22, r * 0.3);
        ellipse(bx + r * 0.3, by - r * 0.2, r * 0.22, r * 0.3);
        noFill();
        stroke(30);
        strokeWeight(r * 0.1);
        arc(bx, by + r * 0.1, r * 0.8, r * 0.55, 0, PI);
        noStroke();
        break;
      }
      case 'note': {
        fill(color(state.circleColor));
        push();
        translate(bx - r * 0.15, by + r * 0.35);
        rotate(-0.4);
        ellipse(0, 0, r * 0.75, r * 0.52);
        pop();
        rect(bx + r * 0.19, by - r * 0.6, r * 0.13, r * 0.98);
        noFill();
        stroke(color(state.circleColor));
        strokeWeight(r * 0.12);
        beginShape();
        vertex(bx + r * 0.32, by - r * 0.6);
        bezierVertex(bx + r * 0.9, by - r * 0.25, bx + r * 0.7, by + r * 0.05, bx + r * 0.32, by + r * 0.05);
        endShape();
        noStroke();
        break;
      }
      default: { // 'ball'
        fill(color(state.circleColor));
        ellipse(bx, by, this.size, this.size);
      }
    }
  }
}

class Pig {
  constructor(direction){
    this.direction=direction;
    this.x = 100;
    this.y = 240; // Base Y position
    this.baseY = 240;
  }

  pigmove(){
    this.x = getAnimalX(this.direction);
    this.y = this.baseY;
  }

  display(){
      var bodyX = this.x; // variables
      var bodyY = this.y;
      fill(250, 192, 196); //legs
    rect(bodyX+18, bodyY+73, 18, 68);
    rect(bodyX-47, bodyY+71, 18, 68);

    ellipse(bodyX, bodyY, 245, 245); // body

    fill(163, 124, 127);//lefteare
    triangle(bodyX, bodyY-54, bodyX-70, bodyY+15, bodyX-66,bodyY-87);

    //rightears
    triangle(bodyX+65, bodyY+24, bodyX+70, bodyY-85, bodyX-8,bodyY-58);
    fill(13, 13, 13); // earefill

    triangle(bodyX+26, bodyY+62, bodyX+65, bodyY-77, bodyX-38,bodyY-24); // earefill
    triangle(bodyX, bodyY-31, bodyX-52, bodyY+38, bodyX-59,bodyY-77);
    fill(217, 165, 169);
    ellipse(bodyX, bodyY, 155, 144); //head

    fill(224, 107, 117); //nose
    ellipse(bodyX, bodyY+13, 71, 60);

    fill(0, 0, 0); //nosefill
    ellipse(bodyX-10, bodyY+12, 11, 19);
    ellipse(bodyX+10, bodyY+12, 11, 19);

    ellipse(bodyX-17, bodyY-24, 6, 15); //pupils
    ellipse(bodyX+17, bodyY-24, 6, 15);

    fill(259, 192, 196); //legs
    rect(bodyX-81, bodyY+78, 18, 68);
    rect(bodyX+51, bodyY+72, 18, 68);
    fill(8, 8, 8);
    ellipse(bodyX-72, bodyY+141, 21, 11);
    ellipse(bodyX+60, bodyY+141, 21, 11);
    ellipse(bodyX-38, bodyY+138, 18, 10);
    ellipse(bodyX+28, bodyY+138, 18, 10);
  }
}

class Selfie {
  constructor(direction){
    this.direction = direction;
    this.x = 100;
    this.y = 240;
    this.baseY = 240;
    this.size = 280; // Size of the circular face (larger for better visibility)
  }

  pigmove(){
    this.x = getAnimalX(this.direction);
    this.y = this.baseY;
  }

  display(){
    var bodyX = this.x;
    var bodyY = this.y;

    if (state.selfieImage) {
      // Draw the selfie image in a circle
      push();

      // Create circular clipping mask
      imageMode(CENTER);

      // Draw circular border/background
      fill(255);
      stroke(102, 126, 234); // Purple border
      strokeWeight(4);
      ellipse(bodyX, bodyY, this.size + 8, this.size + 8);

      // Clip to circle and draw image
      // Use a graphics buffer for circular mask
      let diameter = this.size;

      // Draw the image
      noStroke();

      // Create circular clip using drawingContext
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.arc(bodyX, bodyY, diameter / 2, 0, Math.PI * 2);
      drawingContext.clip();

      // Draw the selfie image
      // When mirrorSelfies is true, mirror based on direction so images face each other
      // direction 1 = right side, direction -1 = left side
      push();
      translate(bodyX, bodyY);
      if (state.mirrorSelfies) {
        // Mirror the right image (direction 1) so they face each other
        if (this.direction === 1) {
          scale(-1, 1);
        }
      } else {
        // When not mirroring, show both images with same orientation (mirrored for natural selfie look)
        scale(-1, 1);
      }
      image(state.selfieImage, 0, 0, diameter, diameter);
      pop();

      drawingContext.restore();

      pop();
    } else {
      // Placeholder when no selfie is captured
      fill(200);
      stroke(150);
      strokeWeight(3);
      ellipse(bodyX, bodyY, this.size, this.size);

      // Draw camera icon placeholder
      noStroke();
      fill(120);
      textAlign(CENTER, CENTER);
      textSize(40);
      text("📸", bodyX, bodyY);

      textSize(14);
      fill(100);
      text("Select Selfie", bodyX, bodyY + 50);
    }
  }
}

class Conductor {
  constructor(direction) {
    this.direction = direction; // 1 = screen right (his left hand), -1 = screen left (his right, baton)
    this.x = direction === 1 ? 450 : 190;
    this.y = 385;
    this.velY = 0;              // px/s, positive = falling
    this.scale = null;          // stroke size, eased when the tempo changes
    this.lastFrame = 0;
    this.blend = new PoseBlend();
  }

  // Each beat has an ictus (where the beat lands) and a control point that the
  // rebound bends toward; conducting-motion.js turns them into the hand path.
  //
  // Standard conducting patterns (right hand, viewer's perspective):
  //   2-beat: Down, Up                     (J-arc)
  //   3-beat: Down, Right, Up              (triangle)
  //   4-beat: Down, Left, Right, Up        (cross / t-shape)
  //   5-beat: Down, Left, Center, Right, Up (3+2 subdivision)
  //   6-beat: Down, Left-low, Left, Right, Right, Up (German six)
  //
  // All ictus x-values are >= 320 so hands never cross the center line.
  // Left hand is mirrored around x = 320.

  getRightHandPattern() {
    const n = state.beatsPerMeasure;

    // { ictus: [x,y] = where the beat lands, control: [x,y] = rebound peak after }
    const patterns = {
      1: [
        { ictus: [465, 440], control: [465, 175] }
      ],
      2: [
        { ictus: [465, 442], control: [478, 330] },   // beat 1 (down) → rebound up-right
        { ictus: [478, 436], control: [465, 175] }     // beat 2 (up)   → BIG rebound (prep)
      ],
      3: [
        { ictus: [458, 442], control: [505, 325] },   // beat 1 (down)  → rebound up-right
        { ictus: [535, 435], control: [502, 320] },    // beat 2 (right) → rebound up
        { ictus: [478, 360], control: [460, 175] }     // beat 3 (up)    → BIG rebound
      ],
      4: [
        { ictus: [462, 445], control: [418, 330] },   // beat 1 (down)  → rebound up-left
        { ictus: [385, 438], control: [460, 325] },    // beat 2 (left)  → rebound up-right
        { ictus: [538, 435], control: [512, 320] },    // beat 3 (right) → rebound up
        { ictus: [480, 358], control: [462, 175] }     // beat 4 (up)    → BIG rebound
      ],
      5: [
        { ictus: [460, 445], control: [412, 335] },   // beat 1 (down)  → rebound up-left
        { ictus: [385, 440], control: [462, 330] },    // beat 2 (left)  → rebound up-center
        { ictus: [465, 442], control: [510, 328] },    // beat 3 (center)→ rebound up-right
        { ictus: [535, 434], control: [510, 320] },    // beat 4 (right) → rebound up
        { ictus: [480, 358], control: [462, 175] }     // beat 5 (up)    → BIG rebound
      ],
      6: [
        { ictus: [462, 445], control: [420, 340] },   // beat 1 (down)      → rebound up-left
        { ictus: [392, 442], control: [396, 345] },    // beat 2 (left-low)  → rebound up
        { ictus: [402, 438], control: [468, 328] },    // beat 3 (left)      → rebound up-right
        { ictus: [530, 440], control: [522, 335] },    // beat 4 (right)     → rebound up
        { ictus: [512, 434], control: [496, 322] },    // beat 5 (right-in)  → rebound up
        { ictus: [478, 358], control: [462, 175] }     // beat 6 (up)        → BIG rebound
      ]
    };

    if (patterns[n]) return patterns[n];

    // Fallback for 7+ beats: alternate inner/outer ictus positions with
    // proportional rebound heights; last beat gets the big preparatory rebound.
    const pts = [{ ictus: [462, 445], control: [420, 335] }];
    for (let i = 1; i < n - 1; i++) {
      const isInner = i % 2 === 1;
      const ix = isInner ? 390 : 535;
      const iy = 440 - i * 0.5;               // subtle staircase up
      const cx = isInner ? 440 : 510;
      const cy = 330 - i * 0.5;
      pts.push({ ictus: [ix, iy], control: [cx, cy] });
    }
    pts.push({ ictus: [478, 358], control: [462, 175] });
    return pts;
  }

  // Stroke path at the current size. The baton hand leads; his left hand makes
  // the same figure smaller, so the two don't look like mirror-image machinery.
  getPath(seconds) {
    const sizes = this.direction === -1 ? [0.95, 1.1] : [0.7, 0.68];
    const vary = 1 + 0.05 * drift(seconds, this.direction);
    const place = ([x, y]) => {
      const px = 460 + (x - 460) * sizes[0] * this.scale * vary;
      const py = 430 + (y - 430) * sizes[1] * this.scale * vary;
      return [this.direction === 1 ? px : 640 - px, py];
    };
    const pattern = this.getRightHandPattern()
      .map(({ ictus, control }) => ({ ictus: place(ictus), rebound: place(control) }));
    return buildPath(pattern, { up: -1, minBounce: 34 * this.scale });
  }

  pigmove() {
    const seconds = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, seconds - this.lastFrame));
    this.lastFrame = seconds;

    const targetScale = tempoScale(state.cachedBPM || 96);
    if (this.scale === null) this.scale = targetScale;
    this.scale += (targetScale - this.scale) * (1 - Math.exp(-dt / 0.3));

    const playing = Tone.Transport.state === 'started' && state.lastBeatTime > 0;
    let target, velY = 0;
    if (playing) {
      const beatSeconds = state.secondsPerBeat || (60 / (Tone.Transport.bpm.value || 96));
      const { index, progress } = beatClock({
        now: Tone.now(),
        lastBeatTime: state.lastBeatTime,
        delay: state.bluetoothDelay / 1000,
        beatSeconds,
        animBeat: state.animBeat,
        beats: state.beatsPerMeasure
      });
      const path = this.getPath(seconds);
      target = positionAt(path, index + progress, beatSeconds);
      velY = velocityAt(path, index + progress, beatSeconds)[1];
    } else {
      // Ready position: hands relaxed in front of the waist, barely moving.
      target = [320 + this.direction * 118, 385 + 2.5 * drift(seconds * 1.6, this.direction)];
    }
    [this.x, this.y] = this.blend.update(target, playing ? state.beatsPerMeasure : 0, dt);
    this.velY = velY * (1 - this.blend.left);
  }

  display() {
    // Silhouette geometry — shared with the arms so they connect to the shoulders
    const headX = 320;
    const headY = 144;
    const headDiam = 259;
    const neckW = 40;
    const neckTop = headY + headDiam / 2 - 10;
    const torsoTop = neckTop + 30;
    const shoulderW = 200;
    // Light figure in dark mode so it's visible against the dark canvas
    const onDark = window.vmCanvasBg === '#1e293b';

    // Draw silhouette and head — once only from the direction===1 instance
    if (this.direction === 1) {
      push();
      noStroke();
      if (onDark) fill(134, 146, 161); else fill(172, 176, 184);

      ellipse(headX, headY, headDiam, headDiam);
      rect(headX - neckW / 2, neckTop, neckW, 35);

      const torsoBot = 465;
      const waistW = 130;
      const r = 26; // rounded shoulders
      beginShape();
      vertex(headX - shoulderW / 2 + r, torsoTop);
      vertex(headX + shoulderW / 2 - r, torsoTop);
      quadraticVertex(headX + shoulderW / 2, torsoTop, headX + shoulderW / 2 - 4, torsoTop + r);
      vertex(headX + waistW / 2, torsoBot);
      vertex(headX - waistW / 2, torsoBot);
      vertex(headX - shoulderW / 2 + 4, torsoTop + r);
      quadraticVertex(headX - shoulderW / 2, torsoTop, headX - shoulderW / 2 + r, torsoTop);
      endShape(CLOSE);

      pop();

      if (state.conductorSelfieImage) {
        // Purple border ring matching the selfie mode style
        noStroke();
        fill(102, 126, 234);
        ellipse(headX, headY, headDiam + 8, headDiam + 8);

        // Circular clip and draw selfie
        drawingContext.save();
        drawingContext.beginPath();
        drawingContext.arc(headX, headY, headDiam / 2, 0, Math.PI * 2);
        drawingContext.clip();

        push();
        imageMode(CENTER);
        noStroke();
        image(state.conductorSelfieImage, headX, headY, headDiam, headDiam);
        pop();

        drawingContext.restore();
      }
    }

    this.drawArm(headX + this.direction * (shoulderW / 2 - 14), torsoTop + 17, onDark);
  }

  // Sleeve, cuff, hand and (his right hand only) baton. The arm is solved with
  // depth — hands in front of the body, elbows out, down and back — so it
  // foreshortens and the elbow swings naturally instead of flipping sides.
  drawArm(shoulderX, shoulderY, onDark) {
    // The shoulder gives a little as the hand rises.
    const raise = constrain((400 - this.y) / 130, 0, 1);
    const shoulder = [shoulderX, shoulderY - 5 * raise, 0];
    const hand = [this.x, this.y, 80];
    const pole = [this.direction * (0.5 + 0.2 * raise), 0.8 - 0.2 * raise, -0.3];
    const [ex, ey] = elbowPosition(shoulder, hand, 104, 100, pole);

    // Unit vector along the forearm as seen on screen.
    const fx = this.x - ex, fy = this.y - ey;
    const fLen = Math.hypot(fx, fy) || 1;
    const ux = fx / Math.max(fLen, 40), uy = fy / Math.max(fLen, 40);

    push();
    strokeCap(ROUND);
    strokeJoin(ROUND);
    noFill();
    if (onDark) stroke(168, 181, 198); else stroke(112, 119, 134);
    strokeWeight(30);
    line(shoulder[0], shoulder[1], ex, ey);
    strokeWeight(25);
    line(ex, ey, this.x - ux * 22, this.y - uy * 22);
    // Shirt cuff
    stroke(250);
    strokeWeight(18);
    line(this.x - ux * 14, this.y - uy * 14, this.x - ux * 11, this.y - uy * 11);

    // The tip trails the stroke — high while the hand falls, low while it
    // rises — and snaps level on the beat, where the hand turns around.
    const wrist = constrain(this.velY * 0.0007, -0.5, 0.5);

    if (this.direction === -1) {
      const angle = -0.22 - wrist;
      const cx = Math.cos(angle), cy = Math.sin(angle);
      if (onDark) stroke(240, 232, 214); else stroke(124, 84, 48);
      strokeWeight(3.5);
      line(this.x, this.y, this.x + cx * 92, this.y + cy * 92);
      strokeWeight(8);  // cork grip
      line(this.x, this.y, this.x + cx * 14, this.y + cy * 14);
    }

    // Hand: palm along the forearm, flexing at the wrist, thumb on the inside.
    noStroke();
    translate(this.x, this.y);
    // Biased up and inward so the hand can't spin when the forearm points
    // almost straight at the viewer and its on-screen direction is ambiguous.
    rotate(Math.atan2(fy - 45, fx - this.direction * 60) + this.direction * wrist * 0.6);
    fill(255, 210, 170);
    ellipse(1, 0, 35, 27);
    fill(246, 194, 150);
    ellipse(5, this.direction * 9, 19, 10);
    pop();
  }
}

class PendulumMetronome {
  constructor() {
    this.direction = 1; // kept for API compatibility
  }

  pigmove() {}

  display() {
    const progress = getAnimationProgress();
    const isRunning = Tone.Transport.state === 'started' && state.lastBeatTime > 0;

    let angle = 0;
    if (isRunning) {
      const maxAngle = 0.42;
      const sideSign = (state.animBeat % 2 === 0) ? 1 : -1;
      angle = Math.cos(progress * Math.PI) * maxAngle * sideSign;
    }

    const cx = 320;

    // Classic pyramidal case: wide base at bottom, narrow tip at top
    const bodyTopY  = 195;
    const bodyBotY  = 445;
    const bodyTopHW = 22;
    const bodyBotHW = 90;

    const panelTopY  = bodyTopY + 8;
    const panelBotY  = bodyBotY - 6;
    const panelTopHW = bodyTopHW - 5;
    const panelBotHW = bodyBotHW - 10;

    // Pivot is near the base, hidden inside the wood
    const pivotX   = cx;
    const pivotY   = 428;
    const rodLen   = 345; // tip at y = 428-345 = 83

    // Weight: slow BPM → high (far from pivot), fast BPM → lower (near case top)
    const bpm       = constrain(state.cachedBPM, 40, 240);
    // weightDst is the signed distance from pivot along the rod (positive = above pivot).
    // Range: 310 (near tip, slow) → -10 (near case bottom, fast)
    const weightDst = map(bpm, 40, 240, 310, -10);

    // ── 1. Body drawn first (behind the pendulum) ─────────────────
    push();
    translate(cx, 0);

    // Drop shadow
    fill(0, 0, 0, 40);
    noStroke();
    beginShape();
    vertex(-bodyBotHW + 6, bodyBotY + 6);
    vertex( bodyBotHW + 6, bodyBotY + 6);
    vertex( bodyTopHW + 6, bodyTopY + 6);
    vertex(-bodyTopHW + 6, bodyTopY + 6);
    endShape(CLOSE);

    // Main body — dark mahogany
    fill(95, 52, 22);
    noStroke();
    beginShape();
    vertex(-bodyBotHW, bodyBotY);
    vertex( bodyBotHW, bodyBotY);
    vertex( bodyTopHW, bodyTopY);
    vertex(-bodyTopHW, bodyTopY);
    endShape(CLOSE);

    // Left wood-grain highlight
    fill(130, 75, 35, 70);
    beginShape();
    vertex(-bodyBotHW,      bodyBotY);
    vertex(-bodyBotHW + 22, bodyBotY);
    vertex(-bodyTopHW + 8,  bodyTopY);
    vertex(-bodyTopHW,      bodyTopY);
    endShape(CLOSE);

    // Right-edge darkening
    fill(60, 30, 10, 60);
    beginShape();
    vertex( bodyBotHW,      bodyBotY);
    vertex( bodyBotHW - 12, bodyBotY);
    vertex( bodyTopHW - 4,  bodyTopY);
    vertex( bodyTopHW,      bodyTopY);
    endShape(CLOSE);

    // Front panel — lighter face
    fill(140, 95, 48);
    beginShape();
    vertex(-panelBotHW, panelBotY);
    vertex( panelBotHW, panelBotY);
    vertex( panelTopHW, panelTopY);
    vertex(-panelTopHW, panelTopY);
    endShape(CLOSE);

    // Tempo scale lines etched on panel
    stroke(70, 45, 20);
    strokeWeight(1.5);
    const lineCount = 8;
    for (let i = 0; i <= lineCount; i++) {
      const t  = i / lineCount;
      const ly = panelBotY + (panelTopY - panelBotY) * t;
      const hw = panelBotHW + (panelTopHW - panelBotHW) * t;
      const ml = (i === 0 || i === lineCount || i === Math.round(lineCount / 2)) ? 12 : 7;
      line(-hw + 4, ly, -hw + 4 + ml, ly);
      line( hw - 4, ly,  hw - 4 - ml, ly);
    }
    noStroke();

    // Slot at top of case where the rod exits
    fill(75, 40, 15);
    rect(-3, bodyTopY - 1, 6, 14);

    // Base platform
    fill(65, 35, 12);
    rect(-bodyBotHW - 10, bodyBotY, bodyBotHW * 2 + 20, 14, 3);

    // Feet
    fill(50, 25, 8);
    rect(-bodyBotHW - 10, bodyBotY + 14, 20, 7, 2);
    rect( bodyBotHW - 10, bodyBotY + 14, 20, 7, 2);

    pop();

    // ── 2. Pendulum drawn on top of body, only the above-case portion ─
    // Only draw from the case-top exit point to the rod tip — this keeps
    // the rod from visually crossing the body face below the exit slot.
    push();
    translate(pivotX, pivotY);
    rotate(angle);

    stroke(55, 55, 62);
    strokeWeight(3.5);
    line(0, bodyBotY - pivotY, 0, -rodLen);
    noStroke();

    // Pointer tip — triangle at top of rod
    fill(45, 45, 52);
    triangle(-5, -rodLen + 5, 5, -rodLen + 5, 0, -rodLen - 12);

    // Sliding weight (diamond / lozenge)
    push();
    translate(0, -weightDst);
    const ww = 22, wh = 32;
    fill(75, 75, 82);
    stroke(45, 45, 52);
    strokeWeight(1);
    beginShape();
    vertex(0,       -wh / 2);
    vertex( ww / 2,  0);
    vertex(0,        wh / 2);
    vertex(-ww / 2,  0);
    endShape(CLOSE);
    noStroke();
    fill(130, 130, 138, 140);
    beginShape();
    vertex(0,       -wh / 2);
    vertex( ww / 2,  0);
    vertex(0,        0);
    vertex(-ww / 4, -wh / 4);
    endShape(CLOSE);
    pop();

    pop();
  }
}

// Kids mode's clapping hands, in grown-up sleeves.
const NEUTRAL_SLEEVES = {
  colors: ['#7d8794', '#7d8794'],
  bands: ['#b9c0c9', '#b9c0c9'],
};

class ClappingHands {
  constructor() {
    this.direction = 1; // kept for API compatibility
  }

  pigmove() {}

  // Where we are in the current beat, in the shape kids-scenes.js expects:
  // { phase, beat, interval }, or null while stopped. Same clock math as
  // stage.getAnimationProgress().
  beatInfo() {
    if (Tone.Transport.state !== 'started' || state.lastBeatTime <= 0) return null;
    const interval = state.secondsPerBeat || (60 / (Tone.Transport.bpm.value || 96));
    const since = Tone.now() - state.lastBeatTime - (state.bluetoothDelay / 1000);
    let phase = since / interval;
    let animBeat = state.animBeat;
    if (since < 0) {
      // Bluetooth delay window: still finishing the previous beat.
      phase = Math.max(0, phase + 1);
      animBeat -= 1;
    }
    const n = state.beatsPerMeasure;
    const beat = (((animBeat - 1) % n) + n) % n;
    return { phase: Math.min(phase, 0.999), beat, interval };
  }

  display() {
    const g = drawingContext;
    g.save();
    drawScene('hands', g, {
      // The canvas is already scaled to the 640×480 stage.
      w: state.canvasWidth / state.canvasScale,
      h: state.canvasHeight / state.canvasScale,
      t: performance.now(),
      beats: state.beatsPerMeasure,
      info: this.beatInfo(),
      sleeves: NEUTRAL_SLEEVES,
      bottom: 40,
    });
    g.restore();
  }
}

// Function to create animals based on selected type
export function createAnimals() {
  switch(state.animalType) {
    case 'circle':
      if (state.notationBallStyle === 'pig') {
        state.animal1 = new Pig(1);
        state.animal2 = new Pig(-1);
      } else if (state.notationBallStyle === 'selfie') {
        state.animal1 = new Selfie(1);
        state.animal2 = new Selfie(-1);
      } else {
        state.animal1 = new Circle(1);
        state.animal2 = new Circle(-1);
      }
      break;
    // case 'pig':    // removed from animation menu; available as a shape in 'circle' mode
    //   animal1 = new Pig(1);
    //   animal2 = new Pig(-1);
    //   break;
    // case 'selfie': // removed from animation menu
    //   animal1 = new Selfie(1);
    //   animal2 = new Selfie(-1);
    //   break;
    case 'conductor':
      state.animal1 = new Conductor(1);  // right hand
      state.animal2 = new Conductor(-1); // left hand
      break;
    case 'pendulum':
      state.animal1 = new PendulumMetronome();
      state.animal2 = null;
      break;
    case 'hands':
      state.animal1 = new ClappingHands();
      state.animal2 = null;
      break;
    case 'conductor3d':
      // The 3D conductor renders via its own Three.js loop; these p5 animals
      // are never drawn but are created so any code reading state.animal1/2
      // (e.g. resize paths) still finds valid objects.
      state.animal1 = new Circle(1);
      state.animal2 = new Circle(-1);
      break;
    // case 'webgpu':      // disabled — re-enable by restoring webgpu-ball.js script tag
    //   animal1 = new Circle(1);
    //   animal2 = new Circle(-1);
    //   break;
    case 'score':
      // Notation display handles its own rendering; p5 animals are unused
      state.animal1 = new Circle(1);
      state.animal2 = new Circle(-1);
      break;
    default:
      state.animal1 = new Circle(1);
      state.animal2 = new Circle(-1);
      break;
  }
}
