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
  const watchOpening = () => {
    browser('wait', '--text', 'My niece Tara was watching TV');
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
    browser('wait', '.desk');
    assert.equal(browser('eval', 'document.activeElement.dataset.item'), '"photo"');
    assert.match(snapshot(), /Kos K\. Rill/);
    checkProgress(0);
  };

  try {
    browser('open', url);
    browser('set', 'viewport', String(width), String(height));
    watchOpening();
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
    click('#observation');
    browser('press', 'Escape');
    browser('press', 'Escape');
    assert.match(snapshot(), /ask the neighbors/);
    click('#replay');
    watchOpening();
    // Skip both optional objects on replay, in another evidence order.
    for (const [index, item] of order.toReversed().entries()) {
      click(`[data-item=${item}]`);
      checkDialog(item);
      browser('press', 'Escape');
      checkProgress(index + 1);
    }
    click('#choose');
    click('#observation');
    assert.match(snapshot(), /ask the neighbors/);
    console.log(`Passed ${width}×${height}: ${order.join(' → ')} → lead → replay`);
  } finally {
    browser('close');
  }
}

play(1440, 900, ['photo', 'report', 'clipping']);
play(1280, 650, ['clipping', 'photo', 'report']);
