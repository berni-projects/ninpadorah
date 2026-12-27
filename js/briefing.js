/* ============================================================
   NINPHADORAH — briefing.js
   Antes de una partida nueva: los dos bandos, quién eres y qué
   puedes hacer. ENTER / → avanza, ← vuelve, ESC salta.
   ============================================================ */
'use strict';

(function () {
  const K = k => `<span class="kbd">${k}</span>`;
  const PAGES = [
    {
      title: 'Una galaxia en guerra',
      html: `<p>Veintitrés mundos, y dos poderes que se los disputan.</p>
        <div class="bfClans">
          <div class="bfClan" style="--c:#5aa8ff"><b>Consejo Intergaláctico</b>La ley de la galaxia: tribunal, jurado y cárcel, con bases y soldados en sus aldeas. Lo encabeza el <em>Emperador Valerius</em> desde una nave colosal de azul y oro.</div>
          <div class="bfClan" style="--c:#ff7a3a"><b>Clan Sertitniev</b>Clan guerrero errante, enemigo declarado del Consejo. Hierro, pieles y hogueras. Lo manda el Jefe <em>Radomir Sertitniev</em> desde su Fortaleza.</div>
        </div>
        <p>Hoy el Consejo domina 11 planetas y el Clan 6. Otros 6 son frentes de guerra: Aurelia, Crystallis, Vespera, Gemina, Zefiria y Harmonia. Cuando esos frentes se resuelvan, habrá una batalla final.</p>`
    },
    {
      title: 'Quién eres',
      html: `<p>Viajas por tu cuenta a bordo de tu propia nave, la <b>NINPHADORAH</b>. Te acompaña <b>R0-BOT</b>, un robot que te guía y te cubre las espaldas.</p>
        <p>No tienes bando. Ni el Consejo ni el Clan mandan sobre ti, y ninguno de los dos ejércitos te ataca mientras no les des motivos.</p>
        <p>Puedes seguir así toda la vida, o jurar lealtad a uno. Esa decisión es <b>definitiva</b>: quien se alista en un bando queda perseguido por el otro.</p>`
    },
    {
      title: 'Qué puedes hacer',
      html: `<ul>
        <li><b>Visitar planetas.</b> Siéntate en la cabina (${K('E')}), acércate a un mundo y confirma con ${K('ENTER')}. ${K('F')} aterriza. Ponte el traje y sal por la esclusa. ${K('M')} abre el mapa e hiperviaje.</li>
        <li><b>Conocer a la gente.</b> Habla con ${K('T')}: haz regalos, acepta encargos, pide que te sigan o invítalos a tu tripulación.</li>
        <li><b>Comerciar.</b> Saca el carrito de la esclusa, recoge madera, minerales y plantas, y véndelos. Lo traído de otros mundos se paga mejor.</li>
        <li><b>Luchar, con consecuencias.</b> ${K('P')} desenfunda. Si haces daño, las aldeas se defienden y el Consejo te busca.</li>
        <li><b>Entrar en la guerra.</b> Visita la nave del Consejo o la Fortaleza del Clan, alístate, combate y asciende. ${K('J')} muestra el diario de guerra.</li>
        <li><b>Ir más allá.</b> Cruza el borde del espacio conocido y descubre qué hay al otro lado.</li>
      </ul>
      <p style="margin-top:12px">${K('F1')} muestra todos los controles en cualquier momento.</p>`
    }
  ];

  let open = null;
  UI.briefing = function (first) {
    if (open) return open;
    open = new Promise(resolve => {
      let i = clamp(first || 0, 0, PAGES.length - 1);
      const box = document.createElement('div'); box.id = 'brief';
      box.innerHTML = `<div class="panel"><h2></h2><div class="bfBody"></div>
        <div class="bfFoot"><button class="btn small" data-a="skip">Saltar</button><span class="bfPage"></span>
        <div class="bfNav"><button class="btn small" data-a="prev">Atrás</button><button class="btn small" data-a="next"></button></div></div></div>`;
      document.body.appendChild(box);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const q = s => box.querySelector(s);
      const show = () => {
        q('h2').textContent = PAGES[i].title; q('.bfBody').innerHTML = PAGES[i].html; q('.bfBody').scrollTop = 0;
        q('.bfPage').textContent = (i + 1) + ' / ' + PAGES.length;
        q('[data-a=prev]').style.visibility = i ? 'visible' : 'hidden';
        q('[data-a=next]').textContent = i === PAGES.length - 1 ? 'Empezar' : 'Siguiente';
      };
      const close = () => {
        window.removeEventListener('keydown', onKey, true); box.classList.add('out');
        setTimeout(() => { box.remove(); open = null; }, 500); resolve();
      };
      const step = d => { if (i + d >= PAGES.length) return close(); i = Math.max(0, i + d); A.play('click'); show(); };
      const onKey = e => {
        if (e.code === 'F5' || e.code === 'F11' || e.code === 'F12') return;
        e.preventDefault(); e.stopPropagation();
        if (e.repeat) return;
        if (e.code === 'Escape') close();
        else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') step(1);
        else if (e.code === 'ArrowLeft') step(-1);
      };
      window.addEventListener('keydown', onKey, true);
      box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'skip') close(); else step(a === 'next' ? 1 : -1); });
      show();
    });
    return open;
  };
})();
