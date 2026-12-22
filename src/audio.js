export function sound(get) {
  const settings = {
    总音量: 35,
    音乐: 35,
    环境: 55,
    交互: 20,
    空间: 25,
    ...JSON.parse(localStorage.getItem("es-volume") || "{}"),
  };
  let ctx,
    master,
    music,
    nature,
    fx,
    space,
    on = false,
    voices = [],
    last = -1,
    time = 0,
    scan = 0,
    pan,
    friction;
  const button = document.createElement("button"),
    panel = document.createElement("div");
  button.title = "声音 M";
  button.textContent = "♩ ×";
  button.id = "music";
  document.querySelector("header .tools").prepend(button);
  panel.id = "sound";
  panel.hidden = true;
  document.querySelector("header").append(panel);
  const toggle = document.createElement("button");
  panel.append(toggle);
  toggle.textContent = "开启声音 · M";
  for (let k of ["总音量", "音乐", "环境", "交互", "空间"]) {
    const el = document.createElement("label");
    el.textContent = k;
    let v = document.createElement("input");
    v.type = "range";
    v.value = settings[k];
    el.append(v);
    panel.append(el);
    v.oninput = () => {
      settings[k] = +v.value;
      localStorage.setItem("es-volume", JSON.stringify(settings));
      update();
    };
  }
  function gain(dest, value = 0) {
    let g = ctx.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }
  function fade(param, v, t = 0.1) {
    param.setTargetAtTime(v, ctx.currentTime, t);
  }
  function init() {
    ctx = new AudioContext();
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    master = gain(limiter);
    music = gain(master);
    nature = gain(master);
    fx = gain(master);
    space = gain(master);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    function texture(out, hz) {
      let src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        v = gain(out);
      f.type = "bandpass";
      f.frequency.value = hz;
      src.buffer = noise;
      src.loop = true;
      src.connect(f).connect(v);
      src.start();
      return { v, f };
    }
    pan = ctx.createStereoPanner();
    pan.connect(nature);
    friction = texture(fx, 1400);
    for (let i = 1; i < 4; i++) {
      let pad = gain(music),
        air = texture(pan, [450, 110, 800, 230][i]);
      for (let hz of [
        [],
        [55, 82.4, 110.15, 166],
        [146.8, 220, 293.75],
        [98, 147],
      ][i]) {
        let src = ctx.createOscillator();
        src.frequency.value = hz;
        src.connect(pad);
        src.start();
      }
      voices[i] = { pad, air };
    }
    setInterval(update, 240);
  }
  function note(hz, d, out, amount, end = hz) {
    const osc = ctx.createOscillator(),
      a = gain(out),
      t = ctx.currentTime;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + d);
    osc.connect(a);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(amount, t + Math.min(0.08, d * 0.1));
    a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.start();
    osc.stop(t + d);
    osc.onended = () => {
      osc.disconnect();
      a.disconnect();
    };
  }
  function update() {
    if (!ctx) return;
    const p = get(),
      i = document.querySelector("dialog.museum") ? 3 : p.env,
      t = ctx.currentTime;
    fade(master.gain, on && !document.hidden ? settings.总音量 / 100 : 0);
    if (!on || document.hidden) return;
    fade(music.gain, settings.音乐 / 100);
    fade(fx.gain, settings.交互 / 100);
    fade(space.gain, settings.空间 / 100);
    fade(nature.gain, settings.环境 / 100);
    fade(pan.pan, Math.sin(t * 0.17 + p.az * 0.017) * 0.55);
    voices.forEach(({ pad, air }, j) => {
      fade(
        pad.gain,
        i === j
          ? [0.066, 0.08, 0.038, 0.024][i] * (p.view === 1 ? 0.55 : 1)
          : 0,
        0.42,
      );
      fade(
        air.v.gain,
        i === j
          ? [0, 0.18, p.waterOn ? p.waterPower * 0.002 : 0, 0.04][i] *
              (1 + 0.25 * Math.sin(t * 0.77))
          : 0,
        0.63,
      );
      if (i === j)
        fade(
          air.f.frequency,
          [
            0,
            110 + Math.sin(t) * 19,
            700 + 240 * Math.sin(t * p.waterSpeed * 0.05),
            230,
          ][i],
        );
    });
    if (t > time || i !== last) {
      time = t + 4 + Math.random() * 7;
      last = i;
      let f =
        [220, 164.81, 293.66, 196][i] *
        [1, 1.5, 2, 3][Math.floor(Math.random() * 4)];
      note(f, 5, music, 0.1);
      note(f * 2.001, 3, space, 0.05);
      if (i === 2 && p.waterOn) note(890, 0.33, nature, 0.064, 1410);
    }
    if ((p.view === 3 || (i === 1 && p.autoScan)) && t > scan) {
      note(265, 0.87, space, 0.06, 760);
      scan = t + 9 - p.scanSpeed * 0.077 + (p.view === 3 ? 0 : p.interval);
    }
  }
  async function flip() {
    if (!ctx) init();
    await ctx.resume();
    on = !on;
    button.textContent = on ? "♫ ●" : "♩ ×";
    toggle.textContent = on ? "关闭声音 · M" : "开启声音 · M";
    update();
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !on) flip();
  };
  toggle.onclick = flip;
  document.addEventListener("visibilitychange", update);
  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "m" && !e.target.matches("input,textarea"))
      flip();
  });
  let lastClick = 0;
  document.addEventListener("click", (e) => {
    if (!panel.contains(e.target) && e.target !== button) panel.hidden = true;
    if (
      !on ||
      !e.target.closest("button") ||
      ctx.currentTime - lastClick < 0.09
    )
      return;
    lastClick = ctx.currentTime;
    let f = [184, 440, 680][get().env];
    if (e.target.closest("#save")) note(f * 2, 0.55, fx, 0.15);
    note(f, 0.17, fx, 0.18, f * 0.82);
  });
  function rub(e) {
    if (!on) return;
    const p = get(),
      t = ctx.currentTime,
      g = friction.v.gain;
    fade(friction.f.frequency, 1900 - p.scale * 7);
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.25, t, 0.022);
    g.setTargetAtTime(0, t + 0.06, 0.06);
  }
  document.addEventListener("input", rub);
  document.querySelector("canvas").addEventListener("pointermove", (e) => {
    if (e.buttons) rub();
  });
}
