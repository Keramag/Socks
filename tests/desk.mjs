// Run with Node and agent-browser against a served copy of public/.
// Example: node tests/desk.mjs http://127.0.0.1:8000/
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the running game');
const details = {
  photo: /My niece, Tara.*Uncle Kos.*keys to the boat/,
  report: /Det\. Kos K\. Rill.*14 Oct 1997.*Bulb loose in socket/is,
  clipping: /Nov 3, 1993.*Lone sock found.*Oct 16, 1997.*Tara Ellison’s death brings count to 31.*nearly four years.*blue sock/is,
  board: /Red string.*five suspects.*crossed out/,
  laptop: /Jo Vega · Detective.*Gazette.*Lin Shah · Forensic fiber analyst.*yarn.*Cal Reed · Forensic electrical engineer.*loose bulb/s,
};

function play(width, height, order) {
  const session = `socks-${process.pid}-${width}`;
  function browser(...args) {
    return execFileSync('agent-browser', ['--session', session, ...args], {
      encoding: 'utf8', timeout: 20000,
    }).trim();
  }
  const click = selector => browser('click', selector);
  const snapshot = () => browser('snapshot');
  const evaluate = code => JSON.parse(browser('eval', code));
  const reduced = width === 1280;
  let cueCount = 0;
  function watchSpeech() {
    if (reduced) browser('set', 'media', 'light', 'reduced-motion');
    // Observe real playback, including decode, resume and stop. Start the
    // short-screen run without Web Audio and restore it for the next visit.
    browser('eval', `{
      window.errors = [];
      window.cues = [];
      window.contexts = [];
      window.portraitEl = document.querySelector('.portrait');
      window.frame = () => getComputedStyle(portraitEl).backgroundPositionX;
      addEventListener('error', e => errors.push(e.message));
      addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
      window.TestContext = class extends AudioContext {
        constructor() { super(); contexts.push(this); }
      };
      window.AudioContext = ${reduced ? 'undefined' : 'TestContext'};
      const {start, stop} = AudioBufferSourceNode.prototype;
      AudioBufferSourceNode.prototype.start = function(...args) {
        start.apply(this, args);
        cues.push({ at: performance.now(), node: this,
          line: document.querySelector('#vance-line').textContent });
      };
      AudioBufferSourceNode.prototype.stop = function(...args) {
        stop.apply(this, args);
        cues.find(c => c.node === this).stopped = true;
      };
    }`);
  }
  function checkOnset() {
    browser('wait', '--fn', `cues.length >= ${++cueCount}`);
    assert.equal(evaluate('cues.length'), cueCount);
    assert.equal(evaluate('cues.at(-1).line'), browser('get', 'text', '#vance-line'));
    assert.equal(evaluate('contexts.length'), 1);
    assert.equal(evaluate('portraitEl.classList.contains("speaking")'), true);
    if (reduced) {
      assert.equal(evaluate('frame()'), '0%');
      assert.equal(evaluate('portraitEl.getAnimations().length'), 0);
    }
  }
  function checkSpokenExit() {
    checkOnset();
    browser('wait', '--fn', '!portraitEl.classList.contains("speaking")');
    assert.equal(evaluate('frame()'), '0%');
    checkOnset();
    const gap = evaluate('cues.at(-1).at - cues.at(-2).at');
    assert.ok(gap > 1400 && gap < 5000, `exit followed final answer by ${gap}ms`);
    browser('wait', '--fn', '!portraitEl.classList.contains("speaking")');
    assert.equal(evaluate('frame()'), '0%');
  }
  function checkQuiet() {
    assert.equal(evaluate('cues.length'), cueCount);
    assert.equal(evaluate('portraitEl.classList.contains("speaking")'), false);
    assert.deepEqual(evaluate('errors'), []);
  }
  const endingText = /acted suspiciously|DNA on the white sock|\bReplay\b/i;
  function checkProgress(count) {
    const desk = snapshot();
    assert.doesNotMatch(desk, endingText);
    assert.match(desk, count === 3 ? /choose a lead/i : new RegExp(`${count} of 3`, 'i'));
    if (count < 3) assert.doesNotMatch(desk, /choose a lead/i);
    assert.equal(browser('get', 'count', '.seen'), String(count));
  }
  function checkDialog(item) {
    const inspection = snapshot();
    assert.match(inspection, details[item]);
    assert.doesNotMatch(inspection, endingText);
    assert.equal(browser('eval', 'document.activeElement.id'), '"back"');
    assert.equal(browser('eval', 'document.querySelector("dialog").scrollHeight <= document.querySelector("dialog").clientHeight'), 'true');
    assert.equal(browser('eval', 'document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth'), 'true');
    if (item === 'laptop') assert.equal(browser('get', 'count', '#laptop section'), '3');
  }
  function readExtras(count) {
    for (const extra of ['board', 'laptop']) {
      click(`[data-optional=${extra}]`);
      checkDialog(extra);
      click('#back');
      checkProgress(count);
      assert.equal(browser('eval', 'document.activeElement.dataset.optional'), JSON.stringify(extra));
      browser('press', 'Enter');
      checkDialog(extra);
      browser('press', 'Escape');
      checkProgress(count);
      assert.equal(browser('eval', 'document.activeElement.dataset.optional'), JSON.stringify(extra));
    }
  }
  function checkFocus(selector, vw) {
    const filter = browser('eval', `getComputedStyle(document.querySelector('${selector}')).filter`);
    const blur = Number(filter.match(/blur\(([\d.]+)px\)/)?.[1]);
    assert.ok(Math.abs(blur - width * vw / 100) < .01, `${selector} expected ${vw}vw blur, got ${filter}`);
    assert.equal(browser('eval', 'getComputedStyle(document.querySelector("#evening figcaption")).filter'), '"none"');
  }
  function checkOpeningCleared() {
    assert.equal(browser('get', 'count', '#evening[hidden] #sofa[hidden]:not(.uncertain), #evening[hidden] #hall[hidden]'), '2');
    assert.equal(browser('get', 'text', '#evening figcaption'), '');
  }
  function checkDeskStart() {
    checkOpeningCleared();
    assert.equal(browser('eval', 'document.activeElement.dataset.item'), '"photo"');
    assert.match(snapshot(), /Kos K\. Rill/);
    checkProgress(0);
  }
  function watchOpening(skipAt) {
    browser('wait', '--text', 'My niece Tara was watching TV');
    if (skipAt === 'start') {
      browser('eval', `for (const flag of ['ctrlKey', 'metaKey', 'altKey', 'repeat']) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', [flag]: true }));
      }`);
      assert.match(snapshot(), /My niece Tara was watching TV/);
      browser('press', 's');
      checkDeskStart();
      return;
    }
    checkFocus('#sofa', .34);
    assert.equal(browser('eval', '[...document.images].every(image => image.naturalWidth > 0)'), 'true');
    assert.match(snapshot(), /My niece Tara was watching TV/);
    browser('press', 'Tab');
    browser('press', 'Escape');
    assert.doesNotMatch(snapshot(), /button|Inspect the evidence/i);
    browser('wait', '--text', 'Sorry. The TV was on.');
    assert.match(snapshot(), /I don’t know if she was watching/);
    assert.equal(browser('eval', 'getComputedStyle(document.querySelector("#sofa")).transitionDuration'), '"0.8s"');
    browser('wait', '--fn', 'document.querySelector("#sofa").getAnimations().length === 0');
    checkFocus('#sofa', .74);
    browser('wait', '#hall');
    checkFocus('#hall', .95);
    assert.match(snapshot(), /covered her face/);
    browser('wait', '#evening:has(#sofa[hidden]):has(#hall[hidden])');
    assert.doesNotMatch(snapshot(), /covered her face|Inspect the evidence/);
    if (skipAt === 'dark') browser('press', 'Shift+s');
    else browser('wait', '.desk');
    checkDeskStart();
  }

  function startReplay() {
    checkScene('#ending', '#replay');
    assert.equal(browser('get', 'attr', '#replay', 'aria-describedby'), 'summary');
    browser('press', 'Enter');
    assert.doesNotMatch(snapshot(), endingText);
    assert.equal(evaluate('document.querySelector("#neighborhood").hidden'), true);
    assert.equal(browser('get', 'count', '#roster button, #questions > *'), '0');
    assert.equal(browser('get', 'text', '#summary'), '');
    assert.equal(browser('get', 'text', '#selection'), '0 of 2 chosen');
    assert.equal(evaluate('notes.size + chosen.size'), 0);
    assert.equal(browser('get', 'count', '#messages[hidden] #incoming[hidden]'), '1');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").hidden'), 'true');
    assert.equal(evaluate('neighborState.askedWarmups.size'), 0);
    assert.equal(evaluate('neighborState.branch === null && neighborState.followUp === null'), true);
  }

  function checkNeighborBounds() {
    assert.equal(evaluate(`(() => {
      const rect = portraitEl.getBoundingClientRect();
      return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth &&
        rect.top >= 0 && rect.bottom <= innerHeight && Math.abs(rect.width / rect.height - .75) < .001;
    })()`), true);
    assert.equal(browser('eval', 'document.querySelector("#neighbor").scrollHeight <= document.querySelector("#neighbor").clientHeight'), 'true');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").scrollWidth <= document.querySelector("#neighbor").clientWidth'), 'true');
    assert.equal(browser('eval', 'document.querySelector("#neighbor .encounter").scrollHeight <= document.querySelector("#neighbor .encounter").clientHeight'), 'true');
    assert.equal(browser('eval', 'document.querySelector("#neighbor .encounter").scrollWidth <= document.querySelector("#neighbor .encounter").clientWidth'), 'true');
  }
  function checkNeighborStart() {
    assert.equal(browser('eval', 'document.querySelector("dialog").open'), 'false');
    assert.equal(browser('eval', 'document.querySelector("main").hidden'), 'true');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").hidden'), 'false');
    assert.match(snapshot(), /Mr\. Vance.*20 Birch Lane.*late for a double shift/s);
    assert.equal(browser('get', 'count', '#neighbor-choices button'), '2');
    assert.equal(browser('get', 'count', '#neighbor-choices [data-choice="fork"]'), '0');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"home"');
    assert.equal(browser('eval', 'document.querySelector("#replay").hidden'), 'true');
    assert.equal(browser('eval', 'document.querySelector("#neighbor-closing").hidden'), 'true');
    assert.doesNotMatch(snapshot(), /come in later|for questioning/i);
    checkNeighborBounds();
  }
  function checkNeighborExit(followUpPattern) {
    const end = snapshot();
    assert.match(end, followUpPattern);
    assert.match(end, /That’s everything I know\. Try across the street if you want more\./);
    assert.doesNotMatch(end, /come in later|for questioning/i);
    assert.match(end, /One question always costs another\. And Mr\. Vance knows more about Tuesday night than he’s saying\./);
    assert.equal(browser('get', 'count', '#neighbor-choices button'), '0');
    assert.doesNotMatch(end, endingText);
    assert.match(end, /button "return to desk"/i);
    assert.equal(browser('eval', 'document.activeElement.id'), '"return-to-desk"');
    checkNeighborBounds();
  }

  function checkMessages(action, description) {
    const screen = snapshot();
    assert.doesNotMatch(screen, /Choose a lead|Family photo|Laptop|Return to desk/i);
    assert.equal(screen.match(/button "/g)?.length, 1);
    assert.equal(browser('eval', 'document.activeElement.id'), JSON.stringify(action));
    assert.equal(browser('get', 'attr', '#' + action, 'aria-describedby'), description);
    assert.equal(browser('eval', `['main', '#neighbor', 'dialog'].every(selector =>
      !document.querySelector(selector).getClientRects().length)`), 'true');
    assert.equal(browser('eval', `[...document.querySelectorAll('#messages .inbox, #messages section, #messages button')]
      .filter(el => !el.hidden).every(el => {
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth
          && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight;
      })`), 'true');
    return screen;
  }

  function checkScene(panel, focus) {
    assert.equal(evaluate(`(() => {
      const active = document.activeElement;
      return active.matches('${focus}') && active.checkVisibility() &&
        active.closest('${panel}') && !document.querySelector('dialog').open &&
        ['#evening', 'main', '#messages', '#neighbor', '#interview', '#houses', '#ending']
          .filter(selector => selector !== '${panel}')
          .every(selector => document.querySelector(selector).hidden) &&
        [...document.querySelectorAll('${panel} *')].filter(el => el.checkVisibility()).every(el => {
          const box = el.getBoundingClientRect();
          return box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth &&
            el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth;
        });
    })()`), true, `expected a readable ${panel} with focus on ${focus}`);
  }

  function checkSelection(...names) {
    const text = browser('get', 'text', '#selection');
    assert.ok(text.startsWith(`${names.length} of 2 chosen`));
    for (const name of names) assert.ok(text.includes(name));
    assert.equal(browser('get', 'count', '#roster .selected'), String(names.length));
    assert.equal(evaluate('confirmPair.disabled'), names.length !== 2);
    assert.doesNotMatch(snapshot(), /Replay|Invitations confirmed/i);
  }

  function checkConfirmation(...names) {
    click('#confirm-pair');
    checkScene('#ending', '#replay');
    const end = snapshot();
    assert.equal(end.match(/button "/g)?.length, 1);
    assert.match(end, /Invitations confirmed.*for questioning this round/s);
    assert.equal(browser('get', 'text', '#summary'), `I’ve invited ${names[0]} and ${names[1]} for questioning this round.`);
    assert.equal(end.match(/Mr\. Vance/g)?.length ?? 0, names.includes('Mr. Vance') ? 1 : 0);
    // Hidden controls and navigation keys cannot reopen editing or change the pair.
    browser('eval', `for (const el of document.querySelectorAll('#houses button, #back-to-houses')) el.click()`);
    browser('press', 'Escape');
    browser('press', 's');
    checkScene('#ending', '#replay');
    assert.equal(snapshot(), end);
  }

  function reviewVance(reverse, ...picks) {
    click('[data-house=vance]');
    checkScene('#interview', '#back-to-houses');
    assert.equal(browser('get', 'count', '#questions button'), '0');
    const text = browser('get', 'text', '#questions');
    assert.match(text, /late for a double shift.*Doors locked.*That’s everything I know/s);
    if (reverse) {
      assert.match(text, /Some of us still have to clock in.*Doors locked.*Did you see Tara.*carrying groceries/s);
      assert.match(text, width === 1440 ? /shadow across the hedge/ : /head down, walking fast/);
      assert.doesNotMatch(text, /trash out|car door|barely looked/);
    } else {
      assert.match(text, /When was Tara’s porch light.*trash out at dusk/s);
      assert.match(text, width === 1440 ? /car door down the block/ : /barely looked at anyone/);
      assert.doesNotMatch(text, /clock in|carrying groceries|shadow across|head down/);
    }
    browser('press', 'Enter');
    checkScene('#houses', '[data-house=vance]');
    checkSelection(...picks);
    checkQuiet();
  }

  function visitNeighborhood(reverse) {
    const accounts = [
      ['bell', 'Ruth Bell',
        /Let me think\. Around six, I’d say.*Tara waved to me.*paper sack under one arm.*loaf of bread tucked right under her chin/,
        /Let me get this right.*pulled the curtains at seven\. The light was on then\. I could see the moths circling it/],
      ['ortiz', 'Luis Ortiz',
        /Just a silhouette against the front curtains\. About her height, I guess\. Couldn’t see a face\./,
        /Dark by nine\. Almost went over to tell them\. Saw the TV flicker blue\. Figured they were in for the night\./],
      ['park', 'Ellen Park',
        /in my notes.*Tara wanted to borrow my bike in the morning.*spoke through the kitchen window.*left it out for her/,
        /can’t see the bulb from here.*check my notes.*Just after eight.*wheeled my bike out.*strip of light along our fence/],
      ['shaw', 'Arthur Shaw',
        /bowling alley till half past nine.*Nobody was out when I got back\. Nobody on the street, I mean/,
        /white numbers on her door.*my headlights caught them, I should say.*cut the engine, I couldn’t see them anymore/],
    ];
    checkScene('#houses', '[data-house=bell]');
    const list = snapshot();
    assert.equal(list.match(/button ".*? VISIT"/g)?.length, accounts.length);
    assert.doesNotMatch(list, /DNA|Resume/i);
    assert.match(list, /20 Birch Lane · Mr\. Vance INTERVIEWED · REVIEW/i);
    assert.equal(browser('get', 'count', '[data-house]'), '5');
    assert.equal(browser('get', 'count', '[data-pick]'), '1');
    checkSelection();
    click('[data-pick=vance]');
    checkSelection('Mr. Vance');
    if (reverse) {
      reviewVance(true, 'Mr. Vance');
      click('[data-pick=vance]');
      checkSelection();
    }
    const visits = reverse ? accounts.toReversed() : accounts.slice(0, 1);
    const [[first, a], [, b] = [], [, c] = []] = visits;
    for (const [i, [id, name, tara, light]] of visits.entries()) {
      const house = `[data-house=${id}]`;
      // The replay visits every house. Swap the first question at the other viewport.
      const lightFirst = (i % 2 === 1) !== reduced;
      const remaining = lightFirst ? '[data-question=tara]' : '[data-question=light]';
      click(house);
      checkScene('#interview', '[data-question=tara]');
      assert.equal(browser('get', 'text', '#resident'), name);
      assert.equal(browser('get', 'count', '#questions button'), '2');
      if (lightFirst) browser('press', 'Tab');
      browser('press', 'Enter');
      checkScene('#interview', remaining);
      const partial = browser('get', 'text', '#questions');
      assert.match(partial, lightFirst ? light : tara);
      assert.doesNotMatch(partial, lightFirst ? tara : light);
      browser('press', 'Tab');
      browser('press', 'Enter');
      checkScene('#houses', house);
      assert.match(browser('get', 'text', house), /resume/i);
      assert.equal(browser('get', 'count', '[data-pick]'), String(i + 1));
      assert.equal(browser('get', 'count', '[data-pick=vance]'), '1');
      assert.equal(browser('get', 'count', `[data-pick=${id}]`), '0');
      if (i === 0) checkSelection(...(reverse ? [] : ['Mr. Vance']));
      browser('press', 'Enter');
      checkScene('#interview', remaining);
      assert.equal(browser('get', 'text', '#questions'), partial);
      browser('press', 'Enter');
      checkScene('#interview', '#back-to-houses');
      const both = browser('get', 'text', '#questions');
      assert.match(both, tara);
      assert.match(both, light);
      browser('press', 'Enter');
      checkScene('#houses', house);
      browser('press', 'Enter');
      checkScene('#interview', '#back-to-houses');
      assert.equal(browser('get', 'count', '#questions button'), '0');
      assert.equal(browser('get', 'text', '#questions'), both);
      browser('press', 'Enter');
      browser('press', 's');
      checkScene('#houses', house);
      assert.equal(evaluate(`[...document.querySelectorAll('#roster button')]
        .filter(el => el.textContent.includes('Interviewed')).length`), i + 2);
      assert.equal(browser('get', 'count', '[data-pick]'), String(i + 2));
      const pick = `[data-pick=${id}]`;
      if (i < 2) {
        browser('press', 'Tab');
        checkScene('#houses', pick);
        browser('press', 'Enter');
        if (!reverse) checkSelection(a, 'Mr. Vance');
        else checkSelection(...(i ? [a, b] : [a]));
      } else if (i === 2) {
        checkSelection(a, b);
        assert.equal(browser('get', 'count', pick + ':disabled'), '1');
        browser('eval', `document.querySelector('${pick}').dispatchEvent(new MouseEvent('click'))`);
        checkSelection(a, b);
        click(`[data-pick=${first}]`);
        checkSelection(b);
        click(pick);
        checkSelection(b, c);
      }
    }
    if (!reverse) {
      // Exercise the guard independently of disabled buttons, including stale notes.
      assert.equal(evaluate(`(() => {
        notes.set('absent', notes.get('bell'));
        for (const ids of [[], ['bell'], ['bell','bell'], ['bell','park'],
          ['bell','absent'], ['bell','absent','vance']]) {
          chosen.clear();
          for (const id of ids) chosen.add(id);
          confirmPair.click();
          if (!ending.hidden) return false;
        }
        notes.delete('absent');
        chosen.delete('absent');
        return true;
      })()`), true);
    }
    const pair = reverse ? [c, b] : [a, 'Mr. Vance'];
    checkSelection(...pair);
    reviewVance(reverse, ...pair);
    checkConfirmation(...pair);
    checkQuiet();
  }

  function finishAtDesk(reverse) {
    browser('press', 'Enter');
    checkQuiet();
    browser('press', 'Escape');
    browser('press', 's');
    const draft = checkMessages('send', 'outgoing');
    assert.match(draft, /Draft · To Detective Jo Vega.*Jo, I thought Vance acted suspiciously when I questioned him\./s);
    assert.doesNotMatch(draft, /Lin Shah|DNA|Replay/i);
    browser('press', 'Enter');
    const result = checkMessages('continue', 'incoming');
    assert.match(result, /Sent · To Detective Jo Vega.*Jo, I thought Vance acted suspiciously when I questioned him\..*From Lin Shah · Forensics.*The lab confirmed it\. The DNA on the white sock matched Tara’s\./s);
    assert.equal(result.match(/acted suspiciously/g).length, 1);
    assert.equal(result.match(/DNA on the white sock/g).length, 1);
    assert.equal(browser('get', 'count', '#replay'), '1');
    checkQuiet();
    browser('press', 'Enter');
    visitNeighborhood(reverse);
  }

  try {
    browser('open', url);
    browser('set', 'viewport', String(width), String(height));
    watchOpening(width === 1280 ? 'start' : undefined);
    for (const [index, item] of order.entries()) {
      if (index === 0 || index === 2) readExtras(index);
      // Reopening never advances the count. Exercise both ways back.
      for (const key of [false, true]) {
        click(`[data-item=${item}]`);
        checkDialog(item);
        if (key) browser('press', 'Escape');
        else click('#back');
        assert.equal(browser('eval', 'document.activeElement.dataset.item'), JSON.stringify(item));
        checkProgress(index + 1);
      }
    }
    click('#choose');
    click('#assumption');
    assert.match(snapshot(), /getting ahead of myself/);
    click('#back');
    click('#choose');
    assert.equal(browser('get', 'text', '#observation'), 'Ask next door about the porch light');
    watchSpeech();
    click('#observation');
    if (!reduced) {
      checkOnset();
      browser('wait', '--fn', 'frame() === "100%"');
      browser('wait', '--fn', 'frame() === "0%"');
      browser('eval', 'contexts[0].suspend()');
    }
    checkNeighborStart();
    // Escape must not leave #neighbor or return to the desk.
    browser('press', 'Escape');
    browser('press', 's');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"home"');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").hidden'), 'false');
    assert.equal(browser('eval', 'document.querySelector("main").hidden'), 'true');

    // Initial playthrough: 1 warm-up -> Fork A (porch light) -> Follow-up A1 -> Exit.
    click('[data-id="home"]');
    if (!reduced) checkOnset();
    assert.match(snapshot(), /Doors locked, same as everybody else/);
    assert.equal(browser('get', 'count', '[data-id="home"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '1');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    assert.match(snapshot(), /shuts the door on the other/i);
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"hurry"');
    checkNeighborBounds();

    click('[data-id="light"]');
    if (!reduced) checkOnset();
    assert.match(snapshot(), /trash out at dusk\. Then later, pitch black/);
    assert.equal(browser('get', 'count', '[data-id="tara"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="followup"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"sound"');
    checkNeighborBounds();

    const followUpA = width === 1440 ? 'sound' : 'bulb';
    click(`[data-id="${followUpA}"]`);
    if (!reduced) checkSpokenExit();
    checkNeighborExit(followUpA === 'sound' ? /car door down the block/ : /barely looked at anyone/);
    finishAtDesk(false);

    startReplay();
    watchOpening(width === 1440 ? 'dark' : undefined);
    checkQuiet();
    // Skip both optional objects on replay, in another evidence order.
    for (const [index, item] of order.toReversed().entries()) {
      click(`[data-item=${item}]`);
      checkDialog(item);
      browser('press', 'Escape');
      checkProgress(index + 1);
    }
    click('#choose');
    browser('eval', 'window.AudioContext = TestContext');
    click('#observation');
    checkOnset();
    checkNeighborStart();

    // Replay playthrough: both warm-ups -> Fork B (saw Tara) -> Follow-up B -> Exit.
    click('[data-id="hurry"]');
    checkOnset();
    assert.match(snapshot(), /Some of us still have to clock in/);
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="home"]'), '1');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    checkNeighborBounds();

    click('[data-id="home"]');
    checkOnset();
    assert.match(snapshot(), /Doors locked, same as everybody else/);
    assert.equal(browser('get', 'count', '[data-choice="warmup"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"light"');
    checkNeighborBounds();

    click('[data-id="tara"]');
    checkOnset();
    assert.match(snapshot(), /around six, carrying groceries/);
    assert.equal(browser('get', 'count', '[data-id="light"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="followup"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"near"');
    checkNeighborBounds();

    const followUp = width === 1440 ? 'near' : 'rattled';
    click(`[data-id="${followUp}"]`);
    checkSpokenExit();
    checkNeighborExit(followUp === 'near' ? /shadow across the hedge/ : /head down, walking fast/);
    finishAtDesk(true);

    if (width === 1280) {
      // Start another run before the skipped intro's first caption would expire.
      startReplay();
      watchOpening('start');
      browser('eval', `(async () => { for (const selector of [
        '[data-item=photo]', '#back', '[data-item=report]', '#back', '[data-item=clipping]', '#back',
        '#choose', '#observation', '[data-id=home]', '[data-id=light]', '[data-id=sound]',
        '#return-to-desk', '#send', '#continue',
      ]) {
        document.querySelector(selector).click();
        await new Promise(resolve => setTimeout(resolve, 10));
      } })()`);
      checkScene('#houses', '[data-house=bell]');
      assert.equal(browser('get', 'count', '[data-pick]'), '1');
      assert.equal(browser('get', 'count', '[data-pick=vance]'), '1');
      checkSelection();
      browser('eval', `for (const id of ['bell', 'ortiz']) {
        for (const selector of ['[data-house=' + id + ']', '[data-question=tara]',
          '[data-question=light]', '#back-to-houses', '[data-pick=' + id + ']']) {
          document.querySelector(selector).click();
        }
      }`);
      checkConfirmation('Ruth Bell', 'Luis Ortiz');
      startReplay();
      cueCount += 4;
      assert.equal(evaluate('cues.slice(-4).every(c => c.stopped)'), true);
      checkQuiet();
      watchOpening('start');
      click('[data-item=report]');
      checkDialog('report');
      click('#back');
      browser('press', 's');
      assert.equal(browser('eval', 'document.activeElement.dataset.item'), '"report"');
      // Neither skipped run may steal focus when its original 14.8 seconds elapse.
      browser('wait', '16000');
      assert.equal(browser('eval', 'document.activeElement.dataset.item'), '"report"');
      checkOpeningCleared();
      checkProgress(1);
      checkQuiet();
    }
    console.log(`Passed ${width}×${height}: ${order.join(' → ')} → Branch A → replay → Branch B`);
  } finally {
    browser('close');
  }
}

play(1440, 900, ['photo', 'report', 'clipping']);
play(1280, 650, ['clipping', 'photo', 'report']);
