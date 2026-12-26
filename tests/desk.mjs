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
  function checkProgress(count) {
    const desk = snapshot();
    assert.match(desk, count === 3 ? /choose a lead/i : new RegExp(`${count} of 3`, 'i'));
    if (count < 3) assert.doesNotMatch(desk, /choose a lead/i);
    assert.equal(browser('get', 'count', '.seen'), String(count));
  }
  function checkDialog(item) {
    assert.match(snapshot(), details[item]);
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
    click('#replay');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").hidden'), 'true');
    assert.equal(browser('get', 'count', '#invitation[hidden]:empty'), '1');
  }

  function checkNeighborBounds() {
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
    assert.equal(browser('get', 'count', '#invitation[hidden]:empty'), '1');
    checkNeighborBounds();
  }
  function checkNeighborExit(followUpPattern) {
    const end = snapshot();
    assert.match(end, followUpPattern);
    assert.match(end, /That’s everything I know\. Try across the street if you want more\./);
    const invitation = 'Kos: “Mr. Vance, could you come in later for questioning?”';
    assert.equal(end.split(invitation).length - 1, 1);
    assert.ok(end.indexOf('That’s everything') < end.indexOf(invitation));
    assert.ok(end.indexOf(invitation) < end.indexOf('One question always'));
    assert.match(end, /One question always costs another\. And Mr\. Vance knows more about Tuesday night than he’s saying\./);
    assert.equal(browser('get', 'count', '#neighbor-choices button'), '0');
    assert.equal(browser('eval', 'document.querySelector("#replay").hidden'), 'false');
    assert.equal(browser('eval', 'document.activeElement.id'), '"replay"');
    checkNeighborBounds();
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
    click('#observation');
    checkNeighborStart();
    // Escape must not leave #neighbor or return to the desk.
    browser('press', 'Escape');
    browser('press', 's');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"home"');
    assert.equal(browser('eval', 'document.querySelector("#neighbor").hidden'), 'false');
    assert.equal(browser('eval', 'document.querySelector("main").hidden'), 'true');

    // Initial playthrough: 1 warm-up -> Fork A (porch light) -> Follow-up A1 -> Exit.
    click('[data-id="home"]');
    assert.match(snapshot(), /Doors locked, same as everybody else/);
    assert.equal(browser('get', 'count', '[data-id="home"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '1');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    assert.match(snapshot(), /shuts the door on the other/i);
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"hurry"');
    checkNeighborBounds();

    click('[data-id="light"]');
    assert.match(snapshot(), /trash out at dusk\. Then later, pitch black/);
    assert.equal(browser('get', 'count', '[data-id="tara"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="followup"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"sound"');
    checkNeighborBounds();

    const followUpA = width === 1440 ? 'sound' : 'bulb';
    click(`[data-id="${followUpA}"]`);
    checkNeighborExit(followUpA === 'sound' ? /car door down the block/ : /barely looked at anyone/);

    startReplay();
    watchOpening(width === 1440 ? 'dark' : undefined);
    // Skip both optional objects on replay, in another evidence order.
    for (const [index, item] of order.toReversed().entries()) {
      click(`[data-item=${item}]`);
      checkDialog(item);
      browser('press', 'Escape');
      checkProgress(index + 1);
    }
    click('#choose');
    click('#observation');
    checkNeighborStart();

    // Replay playthrough: both warm-ups -> Fork B (saw Tara) -> Follow-up B -> Exit.
    click('[data-id="hurry"]');
    assert.match(snapshot(), /Some of us still have to clock in/);
    assert.equal(browser('get', 'count', '[data-id="hurry"]'), '0');
    assert.equal(browser('get', 'count', '[data-id="home"]'), '1');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    checkNeighborBounds();

    click('[data-id="home"]');
    assert.match(snapshot(), /Doors locked, same as everybody else/);
    assert.equal(browser('get', 'count', '[data-choice="warmup"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="fork"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"light"');
    checkNeighborBounds();

    click('[data-id="tara"]');
    assert.match(snapshot(), /around six, carrying groceries/);
    assert.equal(browser('get', 'count', '[data-id="light"]'), '0');
    assert.equal(browser('get', 'count', '[data-choice="followup"]'), '2');
    assert.equal(browser('eval', 'document.activeElement.dataset.id'), '"near"');
    checkNeighborBounds();

    const followUp = width === 1440 ? 'near' : 'rattled';
    click(`[data-id="${followUp}"]`);
    checkNeighborExit(followUp === 'near' ? /shadow across the hedge/ : /head down, walking fast/);

    if (width === 1280) {
      // Start another run before the skipped intro's first caption would expire.
      startReplay();
      watchOpening('start');
      browser('eval', `for (const selector of [
        '[data-item=photo]', '#back', '[data-item=report]', '#back', '[data-item=clipping]', '#back',
        '#choose', '#observation', '[data-id=home]', '[data-id=light]', '[data-id=sound]', '#replay',
      ]) document.querySelector(selector).click()`);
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
    }
    console.log(`Passed ${width}×${height}: ${order.join(' → ')} → Branch A → replay → Branch B`);
  } finally {
    browser('close');
  }
}

play(1440, 900, ['photo', 'report', 'clipping']);
play(1280, 650, ['clipping', 'photo', 'report']);
