/* Pure DOM rendering helpers. No state lives here — app.js owns state and calls these. */

const UI = (() => {
  const el = {
    tunerStatus: document.getElementById("tuner-status"),
    noteName: document.getElementById("note-name"),
    noteOctave: document.getElementById("note-octave"),
    freqReadout: document.getElementById("freq-readout"),
    needle: document.getElementById("meter-needle"),
    meterTicks: document.getElementById("meter-ticks"),
    btnMic: document.getElementById("btn-mic"),
    bpmValue: document.getElementById("bpm-value"),
    bpmSlider: document.getElementById("bpm-slider"),
    timeSigSelect: document.getElementById("time-sig-select"),
    beatIndicator: document.getElementById("beat-indicator"),
    rhythmSelect: document.getElementById("rhythm-select"),
    btnPlay: document.getElementById("btn-play"),
    volumeSlider: document.getElementById("volume-slider"),
    volumeWrap: document.querySelector(".volume-wrap"),
  };

  const CENTER = { x: 150, y: 150 };
  const MAX_CENTS = 50;
  const MAX_ANGLE = 48; // degrees of needle sweep to either side

  function buildMeterTicks() {
    const marks = [-50, -37.5, -25, -12.5, 0, 12.5, 25, 37.5, 50];
    const html = marks
      .map((cents) => {
        const angle = (cents / MAX_CENTS) * MAX_ANGLE;
        const rad = (angle * Math.PI) / 180;
        const isCenter = cents === 0;
        const rOuter = 128;
        const rInner = isCenter ? 108 : 116;
        const x1 = CENTER.x + rInner * Math.sin(rad);
        const y1 = CENTER.y - rInner * Math.cos(rad);
        const x2 = CENTER.x + rOuter * Math.sin(rad);
        const y2 = CENTER.y - rOuter * Math.cos(rad);
        const cls = isCenter ? "meter-tick center" : "meter-tick";
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${cls}" />`;
      })
      .join("");
    // 09/12: faixa verde (afinado = ±5 cents) e ♭/♯ nas pontas, para o iniciante saber o alvo e o lado
    const pt = (c, r) => { const a = (c / MAX_CENTS) * MAX_ANGLE * Math.PI / 180; return [(CENTER.x + r * Math.sin(a)).toFixed(1), (CENTER.y - r * Math.cos(a)).toFixed(1)]; };
    const [zx1, zy1] = pt(-5, 130), [zx2, zy2] = pt(5, 130);
    const zona = `<path id="meter-zone" class="meter-zone" d="M${zx1},${zy1} A130,130 0 0,1 ${zx2},${zy2}" />`;
    const lados = `<text x="16" y="168" class="meter-lado" id="lado-b">♭</text><text x="284" y="168" text-anchor="end" class="meter-lado" id="lado-s">♯</text>`;
    el.meterTicks.innerHTML = zona + html + lados;
  }

  function updateTuner(result) {
    if (!result) {
      el.noteName.textContent = "—";
      el.noteName.className = "note-name idle";
      el.noteOctave.textContent = "";
      el.freqReadout.textContent = "Toque uma corda";
      el.freqReadout.className = "freq-readout";
      setNeedle(0, false, false, true);
      return;
    }
    const { note, octave, cents, frequency } = result;
    el.noteName.textContent = note;
    el.noteOctave.textContent = octave;
    // 09/12: em vez de Hz, quanto falta (cents) e o que fazer
    const cr = Math.round(cents);
    el.freqReadout.textContent = Math.abs(cents) <= 5 ? "Afinado ✓" : `${cr > 0 ? "+" : ""}${cr} · ${cents < 0 ? "aperte um pouco" : "solte um pouco"}`;
    el.freqReadout.title = `${frequency.toFixed(1)} Hz`;

    const clamped = Math.max(-MAX_CENTS, Math.min(MAX_CENTS, cents));
    const inTune = Math.abs(cents) <= 5;
    const close = Math.abs(cents) <= 15;
    el.noteName.className = "note-name" + (inTune ? " in-tune" : close ? " close" : "");
    el.freqReadout.className = "freq-readout" + (inTune ? " in-tune" : " fora");
    setNeedle(clamped, inTune, close, false, cents);
  }

  function setNeedle(cents, inTune, close, idle, bruto) {
    const angle = (cents / MAX_CENTS) * MAX_ANGLE;
    el.needle.style.transform = `rotate(${angle}deg)`;
    el.needle.setAttribute("class", "meter-needle" + (idle ? " idle" : inTune ? " in-tune" : " close"));
    const z = document.getElementById("meter-zone"); if (z) z.setAttribute("class", "meter-zone" + (inTune ? " on" : ""));
    const lb = document.getElementById("lado-b"), ls = document.getElementById("lado-s");
    if (lb && ls) { lb.setAttribute("class", "meter-lado" + (!idle && !inTune && bruto < 0 ? " on" : "")); ls.setAttribute("class", "meter-lado" + (!idle && !inTune && bruto > 0 ? " on" : "")); }
  }

  function setTunerStatus(text) {
    el.tunerStatus.textContent = text;
  }

  function setMicButton(active) {
    el.btnMic.textContent = active ? "🎤 Microfone ativo" : "🎤 Ativar microfone";
    el.btnMic.classList.toggle("is-active", active);
  }

  function setBpm(bpm) {
    el.bpmValue.textContent = bpm;
    el.bpmSlider.value = bpm;
  }

  function populateTimeSignatures(options, selected) {
    el.timeSigSelect.innerHTML = options
      .map((o) => `<option value="${o.value}" ${o.value === selected ? "selected" : ""}>${o.label}</option>`)
      .join("");
  }

  function setTimeSigEnabled(enabled) {
    el.timeSigSelect.disabled = !enabled;
    el.timeSigSelect.style.opacity = enabled ? "1" : "0.5";
  }

  function renderRhythmChips(list, activeId, onSelect) {
    el.rhythmSelect.innerHTML = list
      .map((r, i) => (r.group && r.group !== "Metrônomo" && r.group !== (list[i - 1] || {}).group ? `<div class="rhythm-group">${r.group}</div>` : "") +
        `<button class="rhythm-chip${r.id === activeId ? " active" : ""}" data-id="${r.id}">${r.name.replace("/", "/<wbr>")}</button>`)
      .join("");
    // 23/12: Tocar fica na linha do Metrônomo, à vista sem rolar (o innerHTML acima o solta; aqui ele volta)
    const primeiro = el.rhythmSelect.querySelector(".rhythm-chip");
    // 29/12: o volume vem logo abaixo do Tocar (ficava perdido depois de todos os ritmos)
    if (primeiro) primeiro.after(el.btnPlay, el.volumeWrap);
    el.rhythmSelect.querySelectorAll(".rhythm-chip").forEach((btn) => {
      btn.addEventListener("click", () => onSelect(btn.dataset.id));
    });
  }

  function renderBeatDots(totalSteps, accentSteps) {
    el.beatIndicator.innerHTML = Array.from({ length: totalSteps }, (_, i) => {
      const isAccent = accentSteps.includes(i);
      return `<span class="beat-dot${isAccent ? " accent" : ""}" data-step="${i}"></span>`;
    }).join("");
  }

  function litBeatDot(stepIndex) {
    el.beatIndicator.querySelectorAll(".beat-dot").forEach((dot) => {
      dot.classList.toggle("lit", Number(dot.dataset.step) === stepIndex);
    });
  }

  function clearBeatDots() {
    el.beatIndicator.querySelectorAll(".beat-dot").forEach((dot) => dot.classList.remove("lit"));
  }

  function setPlayButton(playing) {
    el.btnPlay.textContent = playing ? "■ Parar" : "▶ Tocar";
    el.btnPlay.classList.toggle("is-active", playing);
  }

  function applyTheme(dark) {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }

  function toggleSettings(show) {
    document.getElementById("settings-sheet").hidden = !show;
  }

  return {
    el,
    buildMeterTicks,
    updateTuner,
    setTunerStatus,
    setMicButton,
    setBpm,
    populateTimeSignatures,
    setTimeSigEnabled,
    renderRhythmChips,
    renderBeatDots,
    litBeatDot,
    clearBeatDots,
    setPlayButton,
    applyTheme,
    toggleSettings,
  };
})();
