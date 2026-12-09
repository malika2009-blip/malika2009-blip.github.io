(() => {
  const game = document.querySelector("[data-academy-game]");
  if (!game) return;

  const canvas = game.querySelector("[data-academy-canvas]");
  const context = canvas.getContext("2d");
  const world = game.querySelector("[data-academy-world]");
  const scroll = game.querySelector("[data-academy-scroll]");
  const scrollKicker = game.querySelector("[data-scroll-kicker]");
  const scrollTitle = game.querySelector("[data-scroll-title]");
  const scrollContent = game.querySelector("[data-scroll-content]");
  const hallCount = game.querySelector("#academy-hall-count");
  const hallName = game.querySelector("#academy-hall-name");
  const progressTrack = game.querySelector(".academy-progress-track");
  const progressFill = game.querySelector(".academy-progress-fill");
  const sealCount = game.querySelector("[data-seal-count]");
  const announcer = game.querySelector("[data-academy-announcer]");
  const controls = game.querySelector(".academy-controls");

  if (!context) {
    game.querySelector(".academy-world-hint").textContent = "The academy scene needs canvas support. Use the navigation above to explore the portfolio.";
    controls.hidden = true;
    game.querySelector("[data-restart]").disabled = true;
    return;
  }

  const HALL_WIDTH = 900;
  const WORLD_WIDTH = HALL_WIDTH * 4;
  const FLOOR_RISE = 165;
  const STAIR_RUN = 250;
  const STAIR_STEPS = 5;
  const PLAYER_WIDTH = 36;
  const PLAYER_HEIGHT = 78;
  const CHARACTER_SCALE = 1.42;
  const FLOOR_NAMES = [
    "Profile · The Grand Entrance",
    "Academic milestones · The Scholar's Spire",
    "Projects · Engineering & Alchemy",
    "Extracurricular · The Quiet Courtyard",
  ];
  const stations = [
    {
      hall: 0,
      x: 255,
      marker: "ENTRY",
      kicker: "Ground Floor — Profile",
      title: "Malika Abbasova",
      intro: "Computer Science student at ADA University.",
      items: [
        "Languages — English (C1 level) and Turkish.",
        "Hobbies — Listening to pop and classical music; playing computer games; traveling or exploring new things.",
      ],
    },
    {
      hall: 1,
      x: 1120,
      marker: "RECORDS",
      kicker: "Second Floor — Academic milestones",
      title: "The Scholar's Spire",
      intro: "Exam results and school recognition.",
      items: [
        "SAT — 1460",
        "IELTS — 7.0",
        "DİM — 263/300",
        "High school academic certificates — School No. 179 and School No. 3.",
      ],
    },
    {
      hall: 2,
      x: 1850,
      marker: "01",
      kicker: "Third Floor — Engineering & Alchemy Wing",
      title: "Project 1: Logic Gates",
      description: "We built some logic gates on breadboard for 3 sessions in lab: NOT Gate, AND Gate, and OR Gate.",
    },
    {
      hall: 2,
      x: 2225,
      marker: "02",
      kicker: "Third Floor — Engineering & Alchemy Wing",
      title: "Project 2: Hour of Code",
      description: "We conducted a meeting in a shelter with children aged 9-15, and introduced technology and computer science by teaching how to make and algorithm with AI based on a game called 'Bug Arena'. This project was done as a Computer Science Education Week 2026 event.",
    },
    {
      hall: 2,
      x: 2390,
      marker: "03",
      kicker: "Third Floor — Engineering & Alchemy Wing",
      title: "Project 3: Robotics",
      description: "Basic coding and algorithms were applied to the LEGO EV3 robots, and we managed to make the robots to move on complicated black paths with the help of color sensor.",
    },
    {
      hall: 3,
      x: 3190,
      marker: "COURTYARD",
      kicker: "Fourth Floor — Quiet Courtyard",
      title: "Gymnastics & appreciation letters",
      description: "Awarded by 102-SH Society for active participation in gymnastics training.",
    },
  ];
  const seals = Array.from({ length: 4 }, (_, hall) => ({
    hall,
    x: hall * HALL_WIDTH + 700,
  }));
  const platforms = [];

  for (let hall = 0; hall < 4; hall += 1) {
    const firstStep = hall * HALL_WIDTH + (hall === 3 ? 430 : 390);
    for (let step = 0; step < 3; step += 1) {
      platforms.push({
        hall,
        x: firstStep + step * 112,
        width: 128,
        rise: 28 + step * 28,
      });
    }
  }

  const dustMotes = Array.from({ length: 72 }, (_, index) => ({
    x: (index * 197 + 71) % WORLD_WIDTH,
    yRatio: ((index * 61) % 100) / 100,
    size: 0.8 + (index % 4) * 0.35,
    phase: index * 1.73,
    drift: 0.35 + (index % 5) * 0.08,
  }));
  const keys = new Set();
  const heldPointers = new Map();
  const visitedStations = new Set();
  const collectedSeals = new Set();
  const sealBursts = [];
  const player = {
    x: 72,
    y: 0,
    velocityX: 0,
    velocityY: 0,
    onGround: true,
  };
  const view = { width: 0, height: 0, pixelRatio: 1 };
  let cameraX = 0;
  let nearbyStation = -1;
  let currentHall = -1;
  let previousFrame = 0;
  let walkingUntil = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function floorLevelAt(x) {
    const worldX = clamp(x, 0, WORLD_WIDTH - 1);
    const hall = Math.floor(worldX / HALL_WIDTH);
    if (hall === 3) return hall;

    const positionInHall = worldX - hall * HALL_WIDTH;
    const stairStart = HALL_WIDTH - STAIR_RUN;
    if (positionInHall < stairStart) return hall;

    const stepWidth = STAIR_RUN / STAIR_STEPS;
    const stepsClimbed = Math.floor((positionInHall - stairStart) / stepWidth) + 1;
    return hall + clamp(stepsClimbed / STAIR_STEPS, 0, 1);
  }

  function floorYAt(x) {
    return view.height - 66 - floorLevelAt(x) * FLOOR_RISE;
  }

  function floorYForHall(hall) {
    return view.height - 66 - hall * FLOOR_RISE;
  }

  function cameraYOffset() {
    return floorLevelAt(player.x) * FLOOR_RISE;
  }

  function toScreenY(worldY) {
    return worldY + cameraYOffset();
  }

  function floorY() {
    return floorYAt(player.x);
  }

  function platformY(platform) {
    return floorYForHall(platform.hall) - platform.rise;
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    view.width = bounds.width;
    view.height = bounds.height;
    view.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.width * view.pixelRatio);
    canvas.height = Math.round(view.height * view.pixelRatio);
    context.setTransform(view.pixelRatio, 0, 0, view.pixelRatio, 0, 0);

    if (player.onGround || !player.y) player.y = floorYAt(player.x);
    cameraX = clamp(player.x - view.width * 0.36, 0, WORLD_WIDTH - view.width);
  }

  function announceFloor(index) {
    if (index === currentHall) return;
    currentHall = index;
    hallCount.textContent = `Floor ${index + 1} / 4`;
    hallName.textContent = FLOOR_NAMES[index];
    announcer.textContent = `${hallCount.textContent}: ${FLOOR_NAMES[index]}.`;
  }

  function updateProgress() {
    const hallIndex = Math.min(3, Math.floor(player.x / HALL_WIDTH));
    announceFloor(hallIndex);

    const percent = Math.round((player.x / (WORLD_WIDTH - PLAYER_WIDTH)) * 100);
    progressFill.style.width = `${percent}%`;
    progressTrack.setAttribute("aria-valuenow", String(percent));
  }

  function showStation(index) {
    const station = stations[index];
    scrollKicker.textContent = station.kicker;
    scrollTitle.textContent = station.title;
    scrollContent.replaceChildren();

    if (station.intro) {
      const intro = document.createElement("p");
      intro.className = "academy-scroll-intro";
      intro.textContent = station.intro;
      scrollContent.append(intro);
    }

    if (station.items) {
      const list = document.createElement("ul");
      list.className = "academy-scroll-list";
      for (const item of station.items) {
        const entry = document.createElement("li");
        entry.textContent = item;
        list.append(entry);
      }
      scrollContent.append(list);
    }

    if (station.description) {
      const description = document.createElement("p");
      description.className = "academy-scroll-description";
      description.textContent = station.description;
      scrollContent.append(description);
    }

    scroll.hidden = false;
    visitedStations.add(index);
    announcer.textContent = `${station.kicker}. ${station.title}.`;
  }

  function checkStations() {
    const playerCenter = player.x + PLAYER_WIDTH / 2;
    const nextStation = stations.findIndex((station) => {
      const stationFloor = floorYForHall(station.hall);
      return Math.abs(playerCenter - station.x) < 62
        && Math.abs(player.y - stationFloor) < 38;
    });

    if (nextStation !== nearbyStation) {
      nearbyStation = nextStation;
      if (nearbyStation !== -1) showStation(nearbyStation);
    }
  }

  function collectSeals(time) {
    const playerCenter = player.x + PLAYER_WIDTH / 2;

    seals.forEach((seal, index) => {
      if (collectedSeals.has(index)) return;
      const targetY = floorYAt(seal.x) - 66;
      if (Math.abs(playerCenter - seal.x) >= 58 || Math.abs(player.y - targetY) >= 54) return;

      collectedSeals.add(index);
      sealBursts.push({ x: seal.x, y: targetY, startedAt: time });
      sealCount.textContent = String(collectedSeals.size);
      announcer.textContent = collectedSeals.size === seals.length
        ? "All four academy star-seals found."
        : `Academy star-seal collected. ${collectedSeals.size} of ${seals.length}.`;
    });

    for (let index = sealBursts.length - 1; index >= 0; index -= 1) {
      if (time - sealBursts[index].startedAt > 720) sealBursts.splice(index, 1);
    }
  }

  function jump() {
    if (!player.onGround) return;
    player.velocityY = -510;
    player.onGround = false;
  }

  function dropThroughPlatform() {
    if (!player.onGround) return;
    const standingOnPlatform = platforms.some((platform) => (
      player.x + PLAYER_WIDTH > platform.x
      && player.x < platform.x + platform.width
      && Math.abs(player.y - platformY(platform)) < 2
    ));

    if (standingOnPlatform) {
      player.velocityY = 150;
      player.onGround = false;
    }
  }

  function update(deltaSeconds, time) {
    const direction = Number(keys.has("right")) - Number(keys.has("left"));
    const targetVelocity = direction * 225;
    const acceleration = direction ? 11 : 8;
    player.velocityX += (targetVelocity - player.velocityX) * Math.min(1, acceleration * deltaSeconds);

    if (Math.abs(player.velocityX) < 2) player.velocityX = 0;
    player.x = clamp(player.x + player.velocityX * deltaSeconds, 0, WORLD_WIDTH - PLAYER_WIDTH);

    if (player.onGround) player.y = floorYAt(player.x);
    const oldY = player.y;
    if (!player.onGround) {
      player.velocityY += 1380 * deltaSeconds;
      player.y += player.velocityY * deltaSeconds;

      if (player.velocityY >= 0) {
        let landingY = floorYAt(player.x);
        for (const platform of platforms) {
          const platformSurfaceY = platformY(platform);
          const overlapsPlatform = player.x + PLAYER_WIDTH > platform.x
            && player.x < platform.x + platform.width;
          if (overlapsPlatform && oldY <= platformSurfaceY && player.y >= platformSurfaceY) {
            landingY = Math.min(landingY, platformSurfaceY);
          }
        }

        if (player.y >= landingY) {
          player.y = landingY;
          player.velocityY = 0;
          player.onGround = true;
        }
      }
    }

    cameraX = clamp(player.x - view.width * 0.36, 0, WORLD_WIDTH - view.width);
    checkStations();
    collectSeals(time);
    updateProgress();
    drawScene(time);
  }

  function drawStar(x, y, radius, color, rotation = 0) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, -radius);
    context.quadraticCurveTo(radius * 0.17, -radius * 0.17, radius, 0);
    context.quadraticCurveTo(radius * 0.17, radius * 0.17, 0, radius);
    context.quadraticCurveTo(-radius * 0.17, radius * 0.17, -radius, 0);
    context.quadraticCurveTo(-radius * 0.17, -radius * 0.17, 0, -radius);
    context.fill();
    context.restore();
  }

  function drawFlame(x, y, radius, time, phase = 0) {
    const flicker = 0.84 + Math.sin(time * 0.009 + phase) * 0.12;
    const glow = context.createRadialGradient(x, y, 1, x, y, radius * 3.5);
    glow.addColorStop(0, "rgba(242, 198, 111, 0.22)");
    glow.addColorStop(1, "rgba(242, 198, 111, 0)");
    context.fillStyle = glow;
    context.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);

    context.save();
    context.translate(x, y);
    context.scale(flicker, 1 + (1 - flicker) * 0.4);
    context.fillStyle = "#e8c878";
    context.beginPath();
    context.moveTo(0, -radius * 1.8);
    context.quadraticCurveTo(radius * 1.35, -radius * 0.1, 0, radius);
    context.quadraticCurveTo(-radius * 1.15, -radius * 0.05, 0, -radius * 1.8);
    context.fill();
    context.restore();
  }

  function drawArch(worldX, width, top, height, time) {
    const x = worldX - cameraX;
    if (x + width < -40 || x > view.width + 40) return;

    context.save();
    context.beginPath();
    context.moveTo(x, top + height);
    context.lineTo(x, top + 44);
    context.quadraticCurveTo(x, top, x + width / 2, top);
    context.quadraticCurveTo(x + width, top, x + width, top + 44);
    context.lineTo(x + width, top + height);
    context.closePath();

    const stone = context.createLinearGradient(x, top, x + width, top + height);
    stone.addColorStop(0, "rgba(120, 94, 64, 0.28)");
    stone.addColorStop(0.5, "rgba(54, 45, 37, 0.36)");
    stone.addColorStop(1, "rgba(119, 88, 55, 0.19)");
    context.fillStyle = stone;
    context.fill();
    context.clip();

    const moonlight = context.createRadialGradient(x + width * 0.54, top + 82, 4, x + width * 0.54, top + 100, width * 0.74);
    moonlight.addColorStop(0, "rgba(212, 190, 151, 0.19)");
    moonlight.addColorStop(0.4, "rgba(141, 130, 113, 0.08)");
    moonlight.addColorStop(1, "rgba(7, 9, 13, 0)");
    context.fillStyle = moonlight;
    context.fillRect(x, top, width, height);

    context.fillStyle = "rgba(227, 210, 174, 0.42)";
    context.beginPath();
    context.arc(x + width * 0.55, top + 72 + Math.sin(time * 0.0004 + worldX) * 2, 8, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "rgba(224, 193, 138, 0.16)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + width * 0.34, top + 64);
    context.lineTo(x + width * 0.34, top + height);
    context.moveTo(x + width * 0.68, top + 64);
    context.lineTo(x + width * 0.68, top + height);
    context.moveTo(x, top + height * 0.62);
    context.lineTo(x + width, top + height * 0.62);
    context.stroke();
    context.restore();

    context.beginPath();
    context.moveTo(x, top + height);
    context.lineTo(x, top + 44);
    context.quadraticCurveTo(x, top, x + width / 2, top);
    context.quadraticCurveTo(x + width, top, x + width, top + 44);
    context.lineTo(x + width, top + height);
    context.strokeStyle = "rgba(198, 167, 119, 0.24)";
    context.lineWidth = 5;
    context.stroke();

    context.fillStyle = "rgba(228, 199, 150, 0.23)";
    context.fillRect(x - 4, top + height - 12, width + 8, 8);
    drawFlame(x + width * 0.17, top + height - 18, 3.2, time, worldX);
  }

  function drawPillar(worldX, ground) {
    const x = worldX - cameraX;
    if (x + 62 < -20 || x > view.width + 20) return;

    const top = ground - (view.height - 150);
    const shaftWidth = 38;
    const bottom = ground - 4;
    if (bottom < 0 || top > view.height) return;
    const shaft = context.createLinearGradient(x, 0, x + shaftWidth, 0);
    shaft.addColorStop(0, "rgba(68, 51, 36, 0.22)");
    shaft.addColorStop(0.22, "rgba(185, 147, 99, 0.18)");
    shaft.addColorStop(0.48, "rgba(218, 188, 143, 0.25)");
    shaft.addColorStop(0.76, "rgba(132, 97, 60, 0.22)");
    shaft.addColorStop(1, "rgba(55, 41, 30, 0.3)");
    context.fillStyle = shaft;
    context.fillRect(x + 12, top + 24, shaftWidth, bottom - top - 42);

    context.strokeStyle = "rgba(227, 198, 151, 0.13)";
    context.lineWidth = 2;
    for (let flute = 0; flute < 5; flute += 1) {
      const fluteX = x + 17 + flute * 7;
      context.beginPath();
      context.moveTo(fluteX, top + 31);
      context.lineTo(fluteX, bottom - 25);
      context.stroke();
    }

    context.fillStyle = "rgba(111, 82, 53, 0.42)";
    context.fillRect(x + 3, top + 14, 56, 10);
    context.fillStyle = "rgba(226, 194, 143, 0.35)";
    context.fillRect(x, top + 7, 62, 8);
    context.fillStyle = "rgba(89, 65, 43, 0.52)";
    context.fillRect(x + 2, bottom - 20, 58, 8);
    context.fillStyle = "rgba(221, 188, 137, 0.31)";
    context.fillRect(x - 2, bottom - 12, 66, 8);
    context.fillStyle = "rgba(84, 61, 40, 0.48)";
    context.fillRect(x - 7, bottom - 4, 76, 8);
  }

  function drawChandelier(worldX, time, ground) {
    const x = worldX - cameraX;
    if (x < -40 || x > view.width + 40) return;
    const swing = Math.sin(time * 0.0008 + worldX) * 5;
    const y = ground - (view.height - 97);
    if (y < -45 || y > view.height) return;

    context.save();
    context.translate(x, y);
    context.rotate(swing * 0.003);
    context.strokeStyle = "rgba(209, 175, 120, 0.42)";
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(0, -40);
    context.lineTo(0, 4);
    context.moveTo(-26, 7);
    context.lineTo(26, 7);
    context.moveTo(-24, 7);
    context.lineTo(-34, 20);
    context.moveTo(24, 7);
    context.lineTo(34, 20);
    context.moveTo(0, 7);
    context.lineTo(0, 24);
    context.stroke();

    context.fillStyle = "rgba(157, 121, 76, 0.74)";
    context.fillRect(-28, 4, 56, 5);
    for (const candleX of [-34, 0, 34]) {
      context.fillStyle = "#92734f";
      context.fillRect(candleX - 3, 17, 6, 12);
      drawFlame(candleX, 15, 3, time, worldX + candleX);
    }
    context.restore();
  }

  function drawPlaque(hall, time, ground) {
    const title = [
      "Ground Floor · Profile",
      "Second Floor · Academic Milestones",
      "Third Floor · Projects",
      "Fourth Floor · Extracurricular",
    ][hall];
    const x = hall * HALL_WIDTH + 36 - cameraX;
    if (x > view.width + 280 || x < -300) return;
    const y = ground - (view.height - 91);
    if (y + 31 < 0 || y > view.height) return;
    const width = hall === 2 ? 280 : 250;

    context.fillStyle = "rgba(9, 11, 15, 0.72)";
    context.fillRect(x, y, width, 31);
    context.strokeStyle = "rgba(215, 184, 122, 0.34)";
    context.strokeRect(x, y, width, 31);
    context.fillStyle = "#d9c397";
    context.font = "11px Georgia, serif";
    context.textAlign = "center";
    context.fillText(title, x + width / 2, y + 20, width - 18);
    drawStar(x + width - 13, y + 15, 3.5, "rgba(232, 200, 120, 0.82)", time * 0.0004);
    context.textAlign = "left";
  }

  function drawDust(time) {
    for (const mote of dustMotes) {
      const x = mote.x - cameraX * 0.72 + Math.sin(time * 0.0005 + mote.phase) * 10;
      if (x < -8 || x > view.width + 8) continue;
      const y = 82 + mote.yRatio * (view.height - 180) + Math.sin(time * 0.001 + mote.phase) * 8;
      const opacity = 0.18 + (Math.sin(time * 0.0017 + mote.phase) + 1) * 0.13;
      context.fillStyle = `rgba(235, 203, 143, ${opacity})`;
      context.beginPath();
      context.arc(x, y, mote.size, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(235, 203, 143, ${opacity * 0.18})`;
      context.beginPath();
      context.arc(x, y, mote.size * 3.6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFloorSection(worldX, width, ground) {
    const x = worldX - cameraX;
    if (x + width < -20 || x > view.width + 20 || ground > view.height + 40 || ground < -40) return;

    const floorDepth = 42;
    const floorGradient = context.createLinearGradient(0, ground, 0, ground + floorDepth);
    floorGradient.addColorStop(0, "#71583a");
    floorGradient.addColorStop(0.12, "#352a20");
    floorGradient.addColorStop(1, "#121418");
    context.fillStyle = floorGradient;
    context.fillRect(x, ground, width, floorDepth);
    context.fillStyle = "rgba(229, 194, 139, 0.7)";
    context.fillRect(x, ground, width, 2);
    context.fillStyle = "rgba(202, 166, 112, 0.24)";
    context.fillRect(x, ground + 5, width, 1);

    for (let tileX = worldX + 48; tileX < worldX + width; tileX += 96) {
      const screenX = tileX - cameraX;
      context.strokeStyle = "rgba(198, 163, 111, 0.12)";
      context.beginPath();
      context.moveTo(screenX, ground + 9);
      context.lineTo(screenX, ground + floorDepth);
      context.stroke();
    }
  }

  function drawFloors() {
    for (let hall = 0; hall < 4; hall += 1) {
      const start = hall * HALL_WIDTH;
      const hallGround = toScreenY(floorYForHall(hall));
      drawFloorSection(start, HALL_WIDTH - STAIR_RUN, hallGround);

      if (hall < 3) {
        const stepWidth = STAIR_RUN / STAIR_STEPS;
        const stepHeight = FLOOR_RISE / STAIR_STEPS;
        for (let step = 0; step < STAIR_STEPS; step += 1) {
          const x = start + HALL_WIDTH - STAIR_RUN + step * stepWidth;
          const y = toScreenY(floorYForHall(hall) - (step + 1) * stepHeight);
          drawFloorSection(x, stepWidth, y);
        }
      }
    }
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const x = platform.x - cameraX;
      if (x + platform.width < -20 || x > view.width + 20) continue;
      const y = toScreenY(platformY(platform));
      const stone = context.createLinearGradient(x, y, x, y + 15);
      stone.addColorStop(0, "#8c704d");
      stone.addColorStop(0.18, "#3c332a");
      stone.addColorStop(1, "#17191d");
      context.fillStyle = stone;
      context.fillRect(x, y, platform.width, 15);
      context.fillStyle = "rgba(241, 210, 157, 0.48)";
      context.fillRect(x, y, platform.width, 2);
      context.strokeStyle = "rgba(221, 185, 130, 0.22)";
      context.strokeRect(x + 0.5, y + 1.5, platform.width - 1, 12);
      context.fillStyle = "rgba(10, 12, 16, 0.6)";
      context.fillRect(x + 9, y + 7, 3, 3);
      context.fillRect(x + platform.width - 12, y + 7, 3, 3);
    }
  }

  function drawStation(station, index, time, ground) {
    const x = station.x - cameraX;
    if (x < -90 || x > view.width + 90) return;
    const visited = visitedStations.has(index);
    const near = nearbyStation === index;
    const glowColor = near || visited ? "rgba(235, 195, 110, 0.27)" : "rgba(211, 176, 113, 0.12)";
    const glow = context.createRadialGradient(x, ground - 21, 2, x, ground - 21, 74);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, "rgba(235, 195, 110, 0)");
    context.fillStyle = glow;
    context.fillRect(x - 78, ground - 97, 156, 100);

    const pulse = 1 + Math.sin(time * 0.003 + index) * 0.08;
    context.save();
    context.translate(x, ground);
    context.strokeStyle = near || visited ? "rgba(248, 215, 145, 0.84)" : "rgba(203, 170, 114, 0.48)";
    context.lineWidth = 1.2;
    context.beginPath();
    context.ellipse(0, -3, 36 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(0, -3, 23 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = "rgba(28, 25, 21, 0.95)";
    context.beginPath();
    context.moveTo(-22, -5);
    context.lineTo(-16, -37);
    context.lineTo(16, -37);
    context.lineTo(22, -5);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(215, 184, 122, 0.52)";
    context.stroke();
    context.fillStyle = "rgba(195, 158, 101, 0.75)";
    context.fillRect(-27, -7, 54, 5);
    context.fillRect(-22, -40, 44, 4);

    context.fillStyle = "rgba(229, 208, 171, 0.8)";
    context.beginPath();
    context.moveTo(-11, -40);
    context.lineTo(0, -49);
    context.lineTo(11, -40);
    context.lineTo(0, -36);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(171, 125, 68, 0.8)";
    context.beginPath();
    context.moveTo(0, -47);
    context.lineTo(0, -38);
    context.stroke();

    drawStar(0, -60 - Math.sin(time * 0.002 + index) * 3, near ? 6 : 4.5, near || visited ? "#f5d17e" : "#b79b6a", time * 0.00045);
    context.fillStyle = "rgba(223, 199, 157, 0.7)";
    context.font = "9px monospace";
    context.textAlign = "center";
    context.fillText(station.marker, 0, 19);
    context.restore();
  }

  function drawSeal(seal, index, time, ground) {
    const x = seal.x - cameraX;
    if (x < -40 || x > view.width + 40) return;

    const y = ground - 66 + Math.sin(time * 0.002 + index) * 4;
    const glow = context.createRadialGradient(x, y, 1, x, y, 34);
    glow.addColorStop(0, "rgba(246, 211, 132, 0.28)");
    glow.addColorStop(1, "rgba(246, 211, 132, 0)");
    context.fillStyle = glow;
    context.fillRect(x - 36, y - 36, 72, 72);

    context.save();
    context.translate(x, y);
    context.rotate(time * 0.00035 + index);
    context.strokeStyle = "rgba(239, 209, 147, 0.66)";
    context.lineWidth = 1;
    context.beginPath();
    context.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2);
    context.stroke();
    drawStar(0, 0, 8, "#f5d992");
    drawStar(0, -13, 2.2, "rgba(255, 239, 196, 0.9)");
    context.restore();
  }

  function drawSealBursts(time) {
    for (const burst of sealBursts) {
      const progress = (time - burst.startedAt) / 720;
      const x = burst.x - cameraX;
      const y = toScreenY(burst.y);
      const radius = 8 + progress * 28;
      context.save();
      context.globalAlpha = 1 - progress;
      context.strokeStyle = "#f4d28d";
      context.lineWidth = 1.4;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
      for (let point = 0; point < 4; point += 1) {
        const angle = point * Math.PI / 2 + progress * 0.7;
        drawStar(
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
          3.2,
          "#f7e3ad",
        );
      }
      context.restore();
    }
  }

  function drawCharacter(screenX, footY, time) {
    const isWalking = (Math.abs(player.velocityX) > 18 || time < walkingUntil) && player.onGround;
    const stride = isWalking ? Math.sin(time * 0.014) : 0;
    const breath = player.onGround ? Math.sin(time * 0.0026) * 1.3 : 0;
    const centerX = screenX + PLAYER_WIDTH / 2;
    const lanternX = 25;
    const lanternY = -43;

    context.save();
    context.translate(centerX, footY + breath);
    context.scale(CHARACTER_SCALE, CHARACTER_SCALE);
    context.fillStyle = "rgba(0, 0, 0, 0.42)";
    context.beginPath();
    context.ellipse(0, -1, 20, 5, 0, 0, Math.PI * 2);
    context.fill();

    const lanternGlow = context.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 55);
    lanternGlow.addColorStop(0, "rgba(249, 209, 119, 0.32)");
    lanternGlow.addColorStop(0.35, "rgba(220, 168, 82, 0.12)");
    lanternGlow.addColorStop(1, "rgba(220, 168, 82, 0)");
    context.fillStyle = lanternGlow;
    context.fillRect(-36, -103, 116, 100);

    context.lineCap = "round";
    context.lineWidth = 7;
    for (const side of [-1, 1]) {
      const legSwing = isWalking ? stride * 5 * side : 0;
      context.strokeStyle = "#242329";
      context.beginPath();
      context.moveTo(side * 6, -28);
      context.lineTo(side * 7 + legSwing * 0.55, -14);
      context.lineTo(side * 8 + legSwing, -4);
      context.stroke();
      context.strokeStyle = "#9c7951";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(side * 8 + legSwing, -5);
      context.lineTo(side * 13 + legSwing, -5);
      context.stroke();
      context.lineWidth = 7;
    }

    context.fillStyle = "#392b2c";
    context.beginPath();
    context.moveTo(-11, -49);
    context.lineTo(-18, -44);
    context.lineTo(-19, -28);
    context.lineTo(-12, -27);
    context.lineTo(-10, -39);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(215, 184, 122, 0.42)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#5b4240";
    context.fillRect(-20, -38, 9, 12);
    context.strokeStyle = "rgba(230, 199, 144, 0.58)";
    context.strokeRect(-20, -38, 9, 12);
    context.fillStyle = "#d5bc8d";
    context.fillRect(-17, -35, 3, 1);
    context.fillRect(-17, -32, 3, 1);

    context.fillStyle = "#29282e";
    context.beginPath();
    context.moveTo(-12, -54);
    context.quadraticCurveTo(-9, -57, -6, -57);
    context.lineTo(7, -57);
    context.quadraticCurveTo(12, -56, 13, -52);
    context.lineTo(14, -30);
    context.quadraticCurveTo(8, -24, 0, -24);
    context.quadraticCurveTo(-9, -24, -14, -30);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(215, 184, 122, 0.5)";
    context.lineWidth = 1.2;
    context.stroke();

    context.fillStyle = "#e0d5c2";
    context.beginPath();
    context.moveTo(-5, -55);
    context.lineTo(0, -49);
    context.lineTo(5, -55);
    context.lineTo(4, -37);
    context.lineTo(0, -33);
    context.lineTo(-4, -37);
    context.closePath();
    context.fill();
    context.fillStyle = "#7b4948";
    context.beginPath();
    context.moveTo(-2, -49);
    context.lineTo(2, -49);
    context.lineTo(3, -45);
    context.lineTo(0, -42);
    context.lineTo(-3, -45);
    context.closePath();
    context.fill();
    context.fillRect(-1.5, -43, 3, 10);
    context.fillStyle = "#d2ae6c";
    context.beginPath();
    context.arc(0, -39, 1, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#343239";
    context.beginPath();
    context.moveTo(-6, -55);
    context.lineTo(0, -49);
    context.lineTo(-3, -38);
    context.lineTo(-10, -50);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(6, -55);
    context.lineTo(0, -49);
    context.lineTo(3, -38);
    context.lineTo(10, -50);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(215, 184, 122, 0.5)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(0, -49);
    context.lineTo(0, -35);
    context.stroke();
    context.strokeStyle = "rgba(221, 193, 148, 0.78)";
    context.strokeRect(6, -42, 4, 5);
    context.fillStyle = "#d5bc8d";
    context.fillRect(8, -41, 1, 3);

    context.strokeStyle = "#353137";
    context.lineWidth = 5.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-11, -50);
    context.lineTo(-16, -39 + (isWalking ? stride * 2 : 0));
    context.moveTo(11, -50);
    context.lineTo(18, -43);
    context.stroke();
    context.fillStyle = "#d3b39a";
    context.beginPath();
    context.arc(-16, -37 + (isWalking ? stride * 2 : 0), 2.2, 0, Math.PI * 2);
    context.arc(18, -43, 2.2, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#211b20";
    context.beginPath();
    context.moveTo(-10, -65);
    context.quadraticCurveTo(-13, -79, 0, -80);
    context.quadraticCurveTo(13, -78, 10, -64);
    context.lineTo(9, -53);
    context.quadraticCurveTo(7, -50, 5, -54);
    context.lineTo(6, -65);
    context.lineTo(-6, -65);
    context.lineTo(-6, -54);
    context.quadraticCurveTo(-9, -51, -11, -56);
    context.closePath();
    context.fill();
    context.fillStyle = "#d6b69e";
    context.beginPath();
    context.arc(0, -66, 9, 0, Math.PI * 2);
    context.closePath();
    context.fill();

    context.fillStyle = "rgba(175, 102, 94, 0.23)";
    context.beginPath();
    context.arc(-6, -62, 1.8, 0, Math.PI * 2);
    context.arc(6, -62, 1.8, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#211b20";
    context.beginPath();
    context.moveTo(-9, -68);
    context.quadraticCurveTo(-12, -78, 0, -79);
    context.quadraticCurveTo(12, -78, 9, -67);
    context.quadraticCurveTo(5, -70, 2, -68);
    context.quadraticCurveTo(-2, -67, -4, -69);
    context.quadraticCurveTo(-7, -67, -9, -68);
    context.closePath();
    context.fill();

    context.strokeStyle = "#17171b";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-8, -66);
    context.lineTo(-7, -69);
    context.quadraticCurveTo(-7, -70, -5.5, -70);
    context.lineTo(-2, -70);
    context.quadraticCurveTo(-0.5, -70, -0.5, -68.5);
    context.lineTo(-0.5, -64.5);
    context.quadraticCurveTo(-0.5, -63, -2, -63);
    context.lineTo(-6, -63);
    context.quadraticCurveTo(-8, -63, -8, -66);
    context.moveTo(0.5, -68.5);
    context.quadraticCurveTo(0.5, -70, 2, -70);
    context.lineTo(5.5, -70);
    context.quadraticCurveTo(7, -70, 7, -69);
    context.lineTo(8, -66);
    context.quadraticCurveTo(8, -63, 6, -63);
    context.lineTo(2, -63);
    context.quadraticCurveTo(0.5, -63, 0.5, -64.5);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.moveTo(-0.5, -67);
    context.lineTo(0.5, -67);
    context.moveTo(-8, -66);
    context.lineTo(-10, -65);
    context.moveTo(8, -66);
    context.lineTo(10, -65);
    context.stroke();
    context.fillStyle = "#30231f";
    context.beginPath();
    context.arc(-4, -66.5, 0.7, 0, Math.PI * 2);
    context.arc(4, -66.5, 0.7, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "rgba(105, 61, 55, 0.82)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(0, -63);
    context.lineTo(-0.5, -60.5);
    context.quadraticCurveTo(0, -59.5, 1.5, -60.2);
    context.stroke();
    context.beginPath();
    context.moveTo(-2, -57.5);
    context.quadraticCurveTo(0, -56.2, 2, -57.5);
    context.stroke();
    drawStar(-6, -76, 2.2, "#e4c47f", time * 0.0007);

    context.strokeStyle = "#c7a86f";
    context.lineWidth = 1.3;
    context.beginPath();
    context.moveTo(18, -46);
    context.lineTo(lanternX, -49);
    context.stroke();
    context.fillStyle = "#403126";
    context.fillRect(lanternX - 5, lanternY - 5, 10, 15);
    context.strokeStyle = "#d8b776";
    context.lineWidth = 1.1;
    context.strokeRect(lanternX - 5, lanternY - 5, 10, 15);
    context.beginPath();
    context.arc(lanternX, lanternY - 5, 4, Math.PI, 0);
    context.stroke();
    context.fillStyle = "rgba(246, 202, 111, 0.9)";
    context.fillRect(lanternX - 1.5, lanternY - 2, 3, 8);
    context.fillStyle = "rgba(242, 214, 159, 0.8)";
    context.fillRect(lanternX - 0.5, lanternY - 1, 1, 6);
    context.restore();
  }

  function drawScene(time) {
    if (!view.width || !view.height) return;
    const width = view.width;
    const height = view.height;

    const backdrop = context.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, "#0b0d12");
    backdrop.addColorStop(0.57, "#111216");
    backdrop.addColorStop(1, "#1a1713");
    context.fillStyle = backdrop;
    context.fillRect(0, 0, width, height);

    for (let hall = 0; hall < 4; hall += 1) {
      const hallGround = toScreenY(floorYForHall(hall));
      const x = hall * HALL_WIDTH - cameraX * 0.18;
      const glow = context.createRadialGradient(x + HALL_WIDTH * 0.45, hallGround * 0.38, 0, x + HALL_WIDTH * 0.45, hallGround * 0.38, HALL_WIDTH * 0.75);
      glow.addColorStop(0, hall % 2 ? "rgba(158, 120, 66, 0.075)" : "rgba(184, 141, 77, 0.095)");
      glow.addColorStop(1, "rgba(8, 10, 14, 0)");
      context.fillStyle = glow;
      context.fillRect(x - 200, 0, HALL_WIDTH + 400, Math.max(0, Math.min(height, hallGround)));
      drawPlaque(hall, time, hallGround);

      if (hallGround < -80 || hallGround > height + 80) continue;

      const archTop = hallGround - Math.min(366, height - 154);
      const archHeight = hallGround - archTop - 72;
      for (let offset = 88; offset < HALL_WIDTH; offset += 290) {
        drawArch(hall * HALL_WIDTH + offset, 132, archTop, archHeight, time);
      }

      drawPillar(hall * HALL_WIDTH + 280, hallGround);
      drawPillar(hall * HALL_WIDTH + 700, hallGround);
      drawChandelier(hall * HALL_WIDTH + 450, time, hallGround);
      drawChandelier(hall * HALL_WIDTH + 825, time + 700, hallGround);
    }

    drawDust(time);
    drawFloors();
    drawPlatforms();
    stations.forEach((station, index) => {
      drawStation(station, index, time, toScreenY(floorYForHall(station.hall)));
    });
    seals.forEach((seal, index) => {
      if (!collectedSeals.has(index)) drawSeal(seal, index, time, toScreenY(floorYAt(seal.x)));
    });
    drawSealBursts(time);
    drawCharacter(player.x - cameraX, toScreenY(player.y || floorY()), time);
  }

  function handleKeyDown(event) {
    const target = event.target instanceof Element ? event.target : null;
    const focusedButton = target?.closest("button:not([data-control])");
    const focusedLink = target?.closest("a, input, textarea, select");
    if (focusedButton || focusedLink) return;

    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      keys.add("left");
    } else if (key === "arrowright" || key === "d") {
      keys.add("right");
    } else if (key === "arrowup" || key === "w" || event.code === "Space") {
      if (!event.repeat) jump();
    } else if (key === "arrowdown" || key === "s") {
      dropThroughPlatform();
    } else {
      return;
    }

    event.preventDefault();
    walkingUntil = performance.now() + 180;
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") keys.delete("left");
    if (key === "arrowright" || key === "d") keys.delete("right");
  }

  game.addEventListener("click", (event) => {
    if (event.target.closest("[data-restart]")) {
      player.x = 72;
      player.y = floorY();
      player.velocityX = 0;
      player.velocityY = 0;
      player.onGround = true;
      keys.clear();
      visitedStations.clear();
      collectedSeals.clear();
      sealBursts.length = 0;
      sealCount.textContent = "0";
      nearbyStation = -1;
      currentHall = -1;
      scroll.hidden = true;
      announcer.textContent = "The academy journey has restarted.";
      updateProgress();
      canvas.focus({ preventScroll: true });
      return;
    }

    if (event.target.closest("[data-close-scroll]")) {
      scroll.hidden = true;
      canvas.focus({ preventScroll: true });
      return;
    }

    if (event.target.closest('[data-control="jump"]')) jump();
    if (event.target.closest('[data-control="left"]') && event.detail === 0) player.x = clamp(player.x - 42, 0, WORLD_WIDTH - PLAYER_WIDTH);
    if (event.target.closest('[data-control="right"]') && event.detail === 0) player.x = clamp(player.x + 42, 0, WORLD_WIDTH - PLAYER_WIDTH);
  });

  controls.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-control]");
    if (!button || button.dataset.control === "jump") return;
    event.preventDefault();
    const direction = button.dataset.control;
    heldPointers.set(event.pointerId, direction);
    keys.add(direction);
    button.setPointerCapture(event.pointerId);
  });

  function releasePointer(event) {
    const direction = heldPointers.get(event.pointerId);
    if (!direction) return;
    heldPointers.delete(event.pointerId);
    if (![...heldPointers.values()].includes(direction)) keys.delete(direction);
  }

  controls.addEventListener("pointerup", releasePointer);
  controls.addEventListener("pointercancel", releasePointer);
  controls.addEventListener("lostpointercapture", releasePointer);

  world.addEventListener("wheel", (event) => {
    if (scroll.contains(event.target)) return;
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? view.width : 1;
    const amount = clamp(delta * multiplier, -260, 260);
    player.x = clamp(player.x + amount * 0.82, 0, WORLD_WIDTH - PLAYER_WIDTH);
    player.velocityX = Math.sign(amount) * Math.min(170, Math.abs(amount) * 0.7);
    walkingUntil = performance.now() + 220;
  }, { passive: false });

  canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }));
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => {
    keys.clear();
    heldPointers.clear();
  });
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  updateProgress();

  function frame(time) {
    const deltaSeconds = previousFrame ? Math.min((time - previousFrame) / 1000, 0.04) : 0;
    previousFrame = time;
    update(deltaSeconds, time);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
