/* motion.js - the enhancement layer, loaded as a module so it never
   blocks reading. Two jobs, both things CSS alone cannot do here:

     1. When the filter changes, move the surviving entries from where
        they were to where they now are, so the list reflows visibly
        instead of jumping. app.js stays in charge of what is shown; it
        just tells us before and after.
     2. When a summary is opened, let one seed go from the dandelion.
        The drawing is already called "a dandelion, swaying, its seeds
        letting go"; this ties that to the moment an idea is read.

   Everything here is optional. If the module fails to load, or the
   browser has no module support, the page behaves exactly as before.
   Nobody who has asked for reduced motion sees any of it. */

import { animate, stagger, cubicBezier } from './vendor/anime.esm.min.js';

const reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion) {
    /* A quick, slightly eased settle: fast out of the gate, soft landing.
       Deliberately short - this is a reading page, not a showreel. */
    const settle = cubicBezier(0.22, 0.61, 0.36, 1);
    const drift = cubicBezier(0.33, 0, 0.3, 1);

    /* ---------------------------------------------------------------
       1. Filter reflow (FLIP). Measure before the change, measure after,
          animate the difference away.
       --------------------------------------------------------------- */

    const list = document.getElementById('papers');

    if (list) {
        let before = new Map();

        document.addEventListener('papers:beforefilter', () => {
            before = new Map();
            for (const pub of list.querySelectorAll('.pub')) {
                if (!pub.hidden) {
                    before.set(pub, pub.getBoundingClientRect().top);
                }
            }
        });

        document.addEventListener('papers:afterfilter', () => {
            const moved = [];
            const entered = [];

            for (const pub of list.querySelectorAll('.pub')) {
                if (pub.hidden) { continue; }
                const was = before.get(pub);
                if (was === undefined) {
                    entered.push(pub);
                } else {
                    const shift = was - pub.getBoundingClientRect().top;
                    if (Math.abs(shift) > 1) { moved.push([pub, shift]); }
                }
            }

            if (!moved.length && !entered.length) { return; }

            document.body.classList.add('filtering');

            // Entries that stayed: start them where they used to be and
            // let them travel to their new place.
            for (const [pub, shift] of moved) {
                animate(pub, {
                    translateY: [shift, 0],
                    duration: 420,
                    ease: settle
                });
            }

            // Entries that are new to the list: fade up, one after another,
            // so it reads as an arrival rather than a repaint.
            if (entered.length) {
                animate(entered, {
                    opacity: [0, 1],
                    translateY: [8, 0],
                    duration: 380,
                    delay: stagger(45),
                    ease: settle,
                    onComplete: () => {
                        for (const pub of entered) {
                            pub.style.opacity = '';
                            pub.style.transform = '';
                        }
                    }
                });
            }

            window.setTimeout(() => {
                document.body.classList.remove('filtering');
            }, 600);
        });
    }

    /* ---------------------------------------------------------------
       2. A seed lets go when a summary is opened. The artwork is marked
          aria-hidden, so this is decoration only and is never announced.
       --------------------------------------------------------------- */

    const svg = document.querySelector('.artwork svg');
    const template = svg && svg.querySelector('.float .bob');

    if (svg && template && document.body.dataset.art === 'home') {
        let flying = 0;

        const release = () => {
            // Never let these pile up if somebody clicks through the list.
            if (flying >= 3) { return; }
            flying += 1;

            const seed = template.cloneNode(true);
            seed.removeAttribute('class');
            seed.removeAttribute('style');

            const carrier = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            carrier.setAttribute('aria-hidden', 'true');
            carrier.appendChild(seed);
            svg.appendChild(carrier);

            // Up and to the left, the way the drawn seeds already travel,
            // with enough variation that two releases never match.
            const dx = -140 - Math.random() * 160;
            const dy = -200 - Math.random() * 180;
            const rot = -20 - Math.random() * 40;

            animate(carrier, {
                translateX: [0, dx],
                translateY: [0, dy],
                rotate: [0, rot],
                opacity: [{ to: 0.75, duration: 500 }, { to: 0, duration: 3200 }],
                duration: 3700,
                ease: drift,
                onComplete: () => {
                    carrier.remove();
                    flying -= 1;
                }
            });
        };

        for (const button of document.querySelectorAll('.more[data-dialog]')) {
            button.addEventListener('click', release);
        }
    }
}
