(function (ns) {
/**
 * Multi-layered drifting cumulus cloud canvas controller.
 */
function createCluster(width, height, layer, mode, randomX = true) {
  const isCockpit = mode === 'cockpitWindow';
  const puffCount = isCockpit
    ? layer === 0
      ? 5
      : layer === 1
        ? 6
        : 7
    : layer === 0
      ? 4
      : layer === 1
        ? 6
        : 7;

  const puffs = [];
  const baseRadius = isCockpit
    ? layer === 0
      ? 40
      : layer === 1
        ? 56
        : 72
    : layer === 0
      ? 28
      : layer === 1
        ? 46
        : 64;

  for (let i = 0; i < puffCount; i++) {
    const spread = (i / Math.max(1, puffCount - 1) - 0.5) * baseRadius * 2.8;
    puffs.push({
      offsetX: spread + (Math.random() - 0.5) * baseRadius * 0.45,
      offsetY:
        (Math.random() - 0.55) * baseRadius * 0.6 -
        (i === Math.floor(puffCount / 2) ? baseRadius * 0.28 : 0),
      radius: baseRadius * (0.65 + Math.random() * 0.5),
      opacity: isCockpit
        ? layer === 0
          ? 0.48 + Math.random() * 0.16
          : layer === 1
            ? 0.64 + Math.random() * 0.18
            : 0.76 + Math.random() * 0.18
        : layer === 0
          ? 0.22 + Math.random() * 0.14
          : layer === 1
            ? 0.34 + Math.random() * 0.18
            : 0.42 + Math.random() * 0.22,
    });
  }

  const yBands = isCockpit
    ? {
        0: [0.36, 0.6],
        1: [0.24, 0.54],
        2: [0.18, 0.46],
      }
    : {
        0: [0.58, 0.86],
        1: [0.28, 0.64],
        2: [0.1, 0.48],
      };

  const [minY, maxY] = yBands[layer] || [0.2, 0.6];

  const baseSpeed = isCockpit
    ? layer === 0
      ? 24
      : layer === 1
        ? 42
        : 66
    : layer === 0
      ? 9
      : layer === 1
        ? 18
        : 29;

  return {
    x: randomX ? Math.random() * (width + 320) - 160 : -260 - Math.random() * 140,
    y: height * (minY + Math.random() * (maxY - minY)),
    speed: baseSpeed * (0.85 + Math.random() * 0.35),
    scale: isCockpit ? 0.85 + Math.random() * 0.45 : 0.75 + Math.random() * 0.55,
    layer,
    puffs,
  };
}

function attachDriftingClouds(canvas, options = {}) {
  if (!canvas) {
    return {
      setSpeedMultiplier() {},
      refresh() {},
      destroy() {},
    };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      setSpeedMultiplier() {},
      refresh() {},
      destroy() {},
    };
  }

  const mode = options.mode || 'windshieldOverlay';
  let speedMultiplier = typeof options.speedMultiplier === 'number' ? options.speedMultiplier : 1;
  const pitchOffset = typeof options.pitchOffset === 'number' ? options.pitchOffset : 0;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let animId = 0;
  let width = 0;
  let height = 0;
  let clusters = [];

  const ensureClusters = () => {
    if (clusters.length === 0 && width > 10 && height > 10) {
      const counts =
        mode === 'fullSky'
          ? [7, 8, 6]
          : mode === 'cockpitWindow'
            ? [6, 7, 5]
            : [5, 6, 4];
      const next = [];
      counts.forEach((count, layer) => {
        for (let i = 0; i < count; i++) {
          next.push(createCluster(width, height, layer, mode, true));
        }
      });
      clusters = next;
    }
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const layoutWidth = canvas.clientWidth || rect.width;
    const layoutHeight = canvas.clientHeight || rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(layoutWidth));
    height = Math.max(1, Math.floor(layoutHeight));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ensureClusters();
  };

  resize();
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (resizeObserver) {
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }

  let lastTime = performance.now();

  const draw = (now) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (width <= 10 || height <= 10) {
      resize();
    }

    ctx.clearRect(0, 0, width, height);

    if (mode === 'fullSky') {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#17437c');
      skyGrad.addColorStop(0.5, '#4c88c9');
      skyGrad.addColorStop(0.84, '#a6cde9');
      skyGrad.addColorStop(1, '#dcebf7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);
    }

    const activeSpeed = prefersReducedMotion ? 0 : speedMultiplier;

    for (const cluster of clusters) {
      cluster.x += cluster.speed * activeSpeed * dt;
      if (cluster.x > width + 260) {
        const respawn = createCluster(width, height, cluster.layer, mode, false);
        cluster.x = respawn.x;
        cluster.y = respawn.y;
        cluster.puffs = respawn.puffs;
        cluster.scale = respawn.scale;
      }

      const parallaxY = pitchOffset * (0.25 + cluster.layer * 0.35);

      if (mode === 'cockpitWindow') {
        for (const puff of cluster.puffs) {
          const px = cluster.x + puff.offsetX * cluster.scale;
          const py = cluster.y + puff.offsetY * cluster.scale + parallaxY + 11 * cluster.scale;
          const r = puff.radius * cluster.scale * 1.04;
          const shadowAlpha = puff.opacity * 0.42;

          const shadowGrad = ctx.createRadialGradient(px, py, r * 0.12, px, py, r);
          shadowGrad.addColorStop(0, `rgba(92, 128, 166, ${shadowAlpha})`);
          shadowGrad.addColorStop(0.55, `rgba(115, 148, 182, ${shadowAlpha * 0.52})`);
          shadowGrad.addColorStop(1, 'rgba(115, 148, 182, 0)');

          ctx.fillStyle = shadowGrad;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const puff of cluster.puffs) {
        const px = cluster.x + puff.offsetX * cluster.scale;
        const py = cluster.y + puff.offsetY * cluster.scale + parallaxY;
        const r = puff.radius * cluster.scale;

        const grad = ctx.createRadialGradient(px, py - r * 0.16, r * 0.08, px, py, r);
        const peakAlpha =
          mode === 'cockpitWindow'
            ? puff.opacity
            : mode === 'windshieldOverlay'
              ? puff.opacity * 0.72
              : puff.opacity * 0.95;

        grad.addColorStop(0, `rgba(255, 255, 255, ${peakAlpha})`);
        grad.addColorStop(0.45, `rgba(241, 247, 255, ${peakAlpha * 0.65})`);
        grad.addColorStop(0.8, `rgba(216, 232, 248, ${peakAlpha * 0.2})`);
        grad.addColorStop(1, 'rgba(216, 232, 248, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!prefersReducedMotion) {
      animId = window.requestAnimationFrame(draw);
    }
  };

  animId = window.requestAnimationFrame(draw);

  return {
    setSpeedMultiplier(next) {
      speedMultiplier = next;
    },
    refresh() {
      resize();
    },
    destroy() {
      window.cancelAnimationFrame(animId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
    },
  };
}

ns.attachDriftingClouds = attachDriftingClouds;
})((window.SkyHooper = window.SkyHooper || {}));
