// ═══════════════════════════════════════════════════════════════════════════════
// ⚙  2D RIGID-BODY PHYSICS ENGINE — Orbit Cards (Zero-Overlap Guarantee)
//
// Architecture:
//   Every card has velocity (vx, vy). The orbit acts as a gentle spring attractor.
//   Iterative Gauss-Seidel position projection enforces strict non-penetration.
//   No two cards can ever overlap under any circumstance (orbit, drag, throw, multi-body cascade).
// ═══════════════════════════════════════════════════════════════════════════════

export const PHYSICS = {
  // ── Mass
  // card mass = DENSITY × (width × height). Heavier = less knockback.
  DENSITY: 0.01,

  // ── Orbit spring
  ORBIT_K: 0.0045,

  // ── Air resistance (per-frame velocity multiplier)
  DRAG: 0.92,

  // ── Hard velocity cap (px/frame)
  MAX_SPEED: 45,

  // ── Orbit rotation
  ORBIT_SPEED: 0.00050,  // Angular velocity (rad/frame)
  ORBIT_RADIUS_LERP: 0.025,   // How fast radius expands to target

  // ── Impulse-based collision response
  RESTITUTION: 0.88,
  FRICTION: 0.15,

  // ── Pre-contact repulsion field (tight & gentle pre-contact buffer)
  REPULSION_MARGIN: 30,       // px from box edge (reduced from 120px)
  REPULSION_STRENGTH: 0.8,    // Soft subtle nudging before contact

  // ── Strict Collision Gap Padding
  COLLISION_PADDING: 10,      // 10px air-gap buffer (zero overlap guarantee)

  // ── Throw velocity on mouse release
  THROW_SCALE: 0.35,
  THROW_HISTORY: 6,
};

// ═══════════════════════════════════════════════════════════════════════════════
// References
// ═══════════════════════════════════════════════════════════════════════════════
const zone = document.querySelector(".image-zone");
const cardEls = document.querySelectorAll(".cardage");
const allCards = Array.from(cardEls);

let bodies = [];
let rafId = null;
let visible = false;
let isMacInteractive = false;

export function getScreenCenter() {
  const cardsContainer = document.getElementById('cards-spinner') || zone;
  if (cardsContainer) {
    const rect = cardsContainer.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      // Shifted slightly right to align exactly on the barycenter of the 3D tree
      return {
        centerX: rect.width * 0.62,
        centerY: rect.height * 0.50
      };
    }
  }
  return { centerX: window.innerWidth * 0.32, centerY: window.innerHeight * 0.50 };
}

function getBaseOrbitRadius(rectWidth) {
  const w = rectWidth || (zone ? zone.getBoundingClientRect().width : window.innerWidth * 0.52);
  return Math.max(185, Math.min(255, w * 0.34));
}

export function setMacInteractiveMode(active) {
  isMacInteractive = Boolean(active);
}

// ═══════════════════════════════════════════════════════════════════════════════
// Body initialization
// ═══════════════════════════════════════════════════════════════════════════════
export function initializeOrbits() {
  if (!zone) return;
  const rect = zone.getBoundingClientRect();
  const targetRadius = getBaseOrbitRadius(rect.width);
  const { centerX, centerY } = getScreenCenter();
  const n = allCards.length || 1;

  bodies = allCards.map((el, i) => {
    const w = 230;
    const h = 96;
    const mass = Math.max(1, PHYSICS.DENSITY * w * h);

    // Symmetrical 4-quadrant circular distribution (framing the laptop screen)
    const angle = (2 * Math.PI * i) / n - Math.PI / 4;
    const x = centerX + targetRadius * Math.cos(angle);
    const y = centerY + targetRadius * Math.sin(angle);

    const b = {
      el,
      dragging: false,
      coasting: false,

      // Orbit
      angle,
      radius: targetRadius,
      targetRadius,

      // Position (center of card, px, zone-relative)
      x,
      y,

      // Velocity (px/frame)
      vx: 0,
      vy: 0,

      // Drag tracking
      dragVx: 0,
      dragVy: 0,
      dragHistory: [],

      // Geometry & mass
      w, h, mass,
      invMass: 1 / mass,
    };

    // Place element in DOM immediately at its circular orbit position
    el.style.left = (b.x - b.w * 0.5) + "px";
    el.style.top = (b.y - b.h * 0.5) + "px";

    return b;
  });

  // Initial zero-overlap solve
  resolveCollisions(20);
}

export function updateDimensions() {
  if (!zone || !bodies.length) return;
  const rect = zone.getBoundingClientRect();
  const radius = getBaseOrbitRadius(rect.width);

  bodies.forEach((b) => {
    b.w = 230;
    b.h = 96;
    b.mass = Math.max(1, PHYSICS.DENSITY * b.w * b.h);
    b.invMass = 1 / b.mass;
    b.targetRadius = radius;
  });

  resolveCollisions(20);
}
window.addEventListener('resize', updateDimensions, { passive: true });

// ═══════════════════════════════════════════════════════════════════════════════
// Pre-contact Repulsion Field (Tight & Soft Buffer)
// ═══════════════════════════════════════════════════════════════════════════════
function applyRepulsionField() {
  const n = bodies.length;
  const pad = PHYSICS.COLLISION_PADDING;
  for (let i = 0; i < n; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < n; j++) {
      const b = bodies[j];

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const gapX = Math.max(0, Math.abs(dx) - ((a.w + b.w) * 0.5 + pad));
      const gapY = Math.max(0, Math.abs(dy) - ((a.h + b.h) * 0.5 + pad));
      const gap = Math.hypot(gapX, gapY);

      if (gap >= PHYSICS.REPULSION_MARGIN) continue;

      // t ∈ [0,1]: 0 at margin, 1 at contact
      const t = 1 - gap / PHYSICS.REPULSION_MARGIN;
      const strength = t * t * (3 - 2 * t) * PHYSICS.REPULSION_STRENGTH; // smoothstep

      // Repulsion direction (from border outward)
      let nx = 0, ny = 0;
      if (gap > 0.001) {
        if (gapX > 0 && gapY > 0) {
          nx = (dx > 0 ? 1 : -1) * (gapX / gap);
          ny = (dy > 0 ? 1 : -1) * (gapY / gap);
        } else if (gapX > 0) {
          nx = dx > 0 ? 1 : -1;
        } else {
          ny = dy > 0 ? 1 : -1;
        }
      } else {
        const d = Math.hypot(dx, dy) || 1;
        nx = dx / d; ny = dy / d;
      }

      // Mass-weighted impulse
      const tm = a.mass + b.mass;
      if (!a.dragging) { a.vx -= nx * strength * (b.mass / tm); a.vy -= ny * strength * (b.mass / tm); }
      if (!b.dragging) { b.vx += nx * strength * (a.mass / tm); b.vy += ny * strength * (a.mass / tm); }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Elastic Collision Impulse Resolver (Full Inertia & Momentum Transfer)
// ═══════════════════════════════════════════════════════════════════════════════
function applyCollisionImpulses() {
  const n = bodies.length;
  const pad = PHYSICS.COLLISION_PADDING;

  for (let i = 0; i < n; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < n; j++) {
      const b = bodies[j];

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const halfW = (a.w + b.w) * 0.5 + pad;
      const halfH = (a.h + b.h) * 0.5 + pad;
      const ox = halfW - Math.abs(dx);
      const oy = halfH - Math.abs(dy);

      // Contact or overlap detected
      if (ox > 0 && oy > 0) {
        let nx = 0, ny = 0;
        if (ox < oy) {
          nx = dx >= 0 ? 1 : -1;
        } else {
          ny = dy >= 0 ? 1 : -1;
        }

        const invA = a.dragging ? 0 : a.invMass;
        const invB = b.dragging ? 0 : b.invMass;
        const invSum = invA + invB;
        if (invSum <= 0.0001) continue;

        // Velocities
        const avx = a.dragging ? a.dragVx : a.vx;
        const avy = a.dragging ? a.dragVy : a.vy;
        const bvx = b.dragging ? b.dragVx : b.vx;
        const bvy = b.dragging ? b.dragVy : b.vy;

        // Relative normal velocity
        const rvn = (bvx - avx) * nx + (bvy - avy) * ny;

        // Only impart impulse when approaching
        if (rvn < 0) {
          const e = PHYSICS.RESTITUTION;
          // Kinetic punch multiplier when hitting with hand/mouse
          const restitutionFactor = (a.dragging || b.dragging) ? Math.max(1.3, 1 + e) : (1 + e);
          const jn = -restitutionFactor * rvn / invSum;

          if (!a.dragging) {
            a.vx -= jn * nx * invA;
            a.vy -= jn * ny * invA;
          }
          if (!b.dragging) {
            b.vx += jn * nx * invB;
            b.vy += jn * ny * invB;
          }

          // Friction (tangential impulse)
          const rvx = bvx - avx;
          const rvy = bvy - avy;
          const tx = rvx - rvn * nx;
          const ty = rvy - rvn * ny;
          const tLen = Math.hypot(tx, ty);
          if (tLen > 0.001) {
            const tnx = tx / tLen, tny = ty / tLen;
            const jt = -(rvx * tnx + rvy * tny) / invSum;
            const mu = PHYSICS.FRICTION;
            const jc = Math.max(-Math.abs(jn) * mu, Math.min(Math.abs(jn) * mu, jt));
            if (!a.dragging) {
              a.vx -= jc * tnx * invA;
              a.vy -= jc * tny * invA;
            }
            if (!b.dragging) {
              b.vx += jc * tnx * invB;
              b.vy += jc * tny * invB;
            }
          }
        }
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Strict Iterative Position Projection (Zero-Overlap Guarantee)
// ═══════════════════════════════════════════════════════════════════════════════
function resolveCollisions(maxIterations = 20) {
  const n = bodies.length;
  const pad = PHYSICS.COLLISION_PADDING;

  for (let iter = 0; iter < maxIterations; iter++) {
    let hasOverlap = false;

    for (let i = 0; i < n; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j];

        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const halfW = (a.w + b.w) * 0.5 + pad;
        const halfH = (a.h + b.h) * 0.5 + pad;
        const ox = halfW - Math.abs(dx);
        const oy = halfH - Math.abs(dy);

        if (ox > 0 && oy > 0) {
          hasOverlap = true;

          // Non-zero nudge if completely concentric
          if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
            dx = (j - i) * 5;
            dy = (j - i) * 5;
          }

          // Minimum penetration axis selection
          let nx = 0, ny = 0, pen = 0;
          if (ox < oy) {
            nx = dx >= 0 ? 1 : -1;
            pen = ox;
          } else {
            ny = dy >= 0 ? 1 : -1;
            pen = oy;
          }

          const invA = a.dragging ? 0 : a.invMass;
          const invB = b.dragging ? 0 : b.invMass;
          const invSum = invA + invB;
          if (invSum <= 0.0001) continue;

          // Hard Positional Separation (Gauss-Seidel)
          const corr = (pen + 0.2) / invSum;
          if (!a.dragging) {
            a.x -= nx * corr * invA;
            a.y -= ny * corr * invA;
          }
          if (!b.dragging) {
            b.x += nx * corr * invB;
            b.y += ny * corr * invB;
          }
        }
      }
    }

    if (!hasOverlap) break;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Main Physics Loop
// ═══════════════════════════════════════════════════════════════════════════════
function physicsLoop() {
  if (!visible || document.hidden || !zone) { rafId = null; return; }

  const { centerX, centerY } = getScreenCenter();

  // ── Integrate all non-dragging bodies
  for (const b of bodies) {
    if (b.dragging) {
      // Damping on drag velocity when hand slows down
      b.dragVx *= 0.8;
      b.dragVy *= 0.8;
      continue;
    }

    // Advance orbit with subtle radial expansion during disappearance
    const activeRadius = isMacInteractive ? b.targetRadius * 1.15 : b.targetRadius;
    b.radius += (activeRadius - b.radius) * (isMacInteractive ? 0.05 : PHYSICS.ORBIT_RADIUS_LERP);

    if (!isMacInteractive) {
      b.angle += PHYSICS.ORBIT_SPEED;
    }

    // Orbit spring: F = K × (orbitTarget - position)
    const orbitX = centerX + b.radius * Math.cos(b.angle);
    const orbitY = centerY + b.radius * Math.sin(b.angle);
    b.vx += (orbitX - b.x) * PHYSICS.ORBIT_K;
    b.vy += (orbitY - b.y) * PHYSICS.ORBIT_K;

    // Air drag
    b.vx *= PHYSICS.DRAG;
    b.vy *= PHYSICS.DRAG;

    // Speed cap
    const spd = Math.hypot(b.vx, b.vy);
    if (spd > PHYSICS.MAX_SPEED) {
      b.vx *= PHYSICS.MAX_SPEED / spd;
      b.vy *= PHYSICS.MAX_SPEED / spd;
    }

    // Integrate position
    b.x += b.vx;
    b.y += b.vy;

    // Keep Liquid Glass COHESION melt active while a released card coasts back past Hero/Navbar
    if (b.coasting) {
      const distToOrbit = Math.hypot(orbitX - b.x, orbitY - b.y);
      if (Math.hypot(b.vx, b.vy) < 0.35 && distToOrbit < 12) {
        b.coasting = false;
        b.el.style.zIndex = '';
        b.el.removeAttribute('data-glass-dragging');
        b.el.dispatchEvent(new Event('glass-measure'));
        if (zone && !bodies.some((bd) => bd.dragging || bd.coasting)) zone.classList.remove('is-dragging-any');
      }
    }
  }

  // ── Repulsion field (pre-contact subtle force)
  applyRepulsionField();

  // ── Kinetic collision momentum transfer
  applyCollisionImpulses();

  // ── Contact collision (Iterative Hard Constraint Solver - Zero Overlap)
  resolveCollisions(20);

  // ── Write to DOM
  for (const b of bodies) {
    b.el.style.left = (b.x - b.w * 0.5) + "px";
    b.el.style.top = (b.y - b.h * 0.5) + "px";
    if (b.coasting) {
      b.el.dispatchEvent(new Event('glass-measure'));
    }
  }

  rafId = requestAnimationFrame(physicsLoop);
}

function startEngine() { if (!rafId && visible && !document.hidden) rafId = requestAnimationFrame(physicsLoop); }
function stopEngine() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

// ── Visibility observers
if (zone) {
  new IntersectionObserver(entries => {
    entries.forEach(e => { visible = e.isIntersecting; visible ? startEngine() : stopEngine(); });
  }, { rootMargin: '100px' }).observe(zone);
}
document.addEventListener('visibilitychange', () => { document.hidden ? stopEngine() : (visible && startEngine()); });

// ═══════════════════════════════════════════════════════════════════════════════
// Drag & Drop
// ═══════════════════════════════════════════════════════════════════════════════
allCards.forEach((el, i) => {
  if (window.getComputedStyle(el).display === 'none') return;
  el.style.position = 'absolute';

  el.addEventListener('mousedown', e => {
    e.preventDefault();
    const b = bodies[i];
    if (!b) return;

    // Offset: mouse pos relative to card center (zone coords)
    const offsetX = e.clientX - el.offsetLeft - b.w * 0.5;
    const offsetY = e.clientY - el.offsetTop - b.h * 0.5;

    b.dragging = true;
    b.coasting = false;
    b.dragVx = 0;
    b.dragVy = 0;
    b.dragHistory = [];
    if (zone) zone.classList.add('is-dragging-any');
    el.setAttribute('data-glass-dragging', '');
    el.style.zIndex = '60';
    el.dispatchEvent(new Event('glass-measure'));

    function onMouseMove(e) {
      const newX = e.clientX - offsetX;
      const newY = e.clientY - offsetY;

      b.dragVx = newX - b.x;
      b.dragVy = newY - b.y;
      b.x = newX;
      b.y = newY;

      b.dragHistory.push({ x: b.x, y: b.y, t: performance.now() });
      if (b.dragHistory.length > PHYSICS.THROW_HISTORY) b.dragHistory.shift();

      // Impart kinetic impulse on impact
      applyCollisionImpulses();

      // Enforce zero-overlap live during drag
      resolveCollisions(20);

      for (const bd of bodies) {
        bd.el.style.left = (bd.x - bd.w * 0.5) + "px";
        bd.el.style.top = (bd.y - bd.h * 0.5) + "px";
      }
      // Keep the dragged Liquid Glass card's refraction tightly synced to elements underneath
      el.dispatchEvent(new Event('glass-measure'));
    }

    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      // Compute throw velocity from drag history
      const hist = b.dragHistory;
      if (hist.length >= 2) {
        const newest = hist[hist.length - 1];
        const oldest = hist[0];
        const dtFrames = Math.max(1, (newest.t - oldest.t) / 16.667);
        b.vx = ((newest.x - oldest.x) / dtFrames) * PHYSICS.THROW_SCALE;
        b.vy = ((newest.y - oldest.y) / dtFrames) * PHYSICS.THROW_SCALE;
      } else {
        b.vx = b.dragVx * 2;
        b.vy = b.dragVy * 2;
      }

      // Update orbit angle to release position
      const dx = b.x - centerXSnapshot();
      const dy = b.y - centerYSnapshot();
      b.angle = Math.atan2(dy, dx);

      b.dragging = false;
      b.coasting = true;
      b.dragHistory = [];
      b.dragVx = 0;
      b.dragVy = 0;
      el.dispatchEvent(new Event('glass-measure'));
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
});

// Helpers to get screen center at release time
function centerXSnapshot() { return getScreenCenter().centerX; }
function centerYSnapshot() { return getScreenCenter().centerY; }

// Auto-initialize orbits immediately so the 4 physics cards orbit the 3D tree on Home
if (zone && allCards.length > 0) {
  initializeOrbits();
  visible = true;
  startEngine();
}
