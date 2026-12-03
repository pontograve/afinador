/* Escolha de afinação + cordas do baixo (v6). A afinação escolhida fica no navegador.
   A corda mais perto da nota tocada acende; parada afinada por ~1 s, fica marcada como pronta. */
const Afinacoes = (() => {
  const LISTA = {
    padrao: { nome: "4 cordas (Mi Lá Ré Sol)", cordas: [["Mi", 28], ["Lá", 33], ["Ré", 38], ["Sol", 43]] },
    cinco: { nome: "5 cordas (Si Mi Lá Ré Sol)", cordas: [["Si", 23], ["Mi", 28], ["Lá", 33], ["Ré", 38], ["Sol", 43]] },
    meio: { nome: "Meio tom abaixo (Mi♭ Lá♭ Ré♭ Sol♭)", cordas: [["Mi♭", 27], ["Lá♭", 32], ["Ré♭", 37], ["Sol♭", 42]] },
    dropd: { nome: "Drop D (Ré Lá Ré Sol)", cordas: [["Ré", 26], ["Lá", 33], ["Ré", 38], ["Sol", 43]] },
  };
  const KEY = "afinador-afinacao";
  let atual = localStorage.getItem(KEY); if (!LISTA[atual]) atual = "padrao";
  const sel = document.getElementById("afinacao"), box = document.getElementById("cordas");
  if (!sel || !box) return { update() {} };
  sel.innerHTML = Object.entries(LISTA).map(([k, v]) => `<option value="${k}">${v.nome}</option>`).join("");
  sel.value = atual;
  let prontas = new Set(), alvo = -1, desde = 0;
  const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
  const desenhar = () => {
    box.innerHTML = LISTA[atual].cordas.map(([n], i) =>
      `<span class="corda${i === alvo ? " ativa" : ""}${prontas.has(i) ? " pronta" : ""}">${n}</span>`).join("");
  };
  sel.addEventListener("change", () => {
    atual = sel.value; localStorage.setItem(KEY, atual); prontas = new Set(); alvo = -1; desenhar();
    if (window.gtag) gtag("event", "afinacao_escolhida", { afinacao: atual });
  });
  desenhar();
  function update(r) {
    if (!r) { if (alvo !== -1) { alvo = -1; desenhar(); } return; }
    const cordas = LISTA[atual].cordas;
    let best = 0, bd = 1e9;
    cordas.forEach(([, m], i) => { const d = Math.abs(1200 * Math.log2(r.frequency / midiHz(m))); if (d < bd) { bd = d; best = i; } });
    if (bd > 300) { alvo = -1; desenhar(); return null; }
    const cents = 1200 * Math.log2(r.frequency / midiHz(cordas[best][1]));
    const agora = performance.now();
    if (best !== alvo) { alvo = best; desde = agora; }
    if (Math.abs(cents) > 5) desde = agora;
    else if (agora - desde > 1000 && !prontas.has(best)) { prontas.add(best); if (navigator.vibrate) navigator.vibrate(60); }
    desenhar();
    return { corda: cordas[best][0], cents };
  }
  return { update };
})();
