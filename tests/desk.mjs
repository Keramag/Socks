// Run with Node and agent-browser against a served copy of public/.
// Example: node tests/desk.mjs http://127.0.0.1:8000/
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the running game');
const details = {
  photo: /My niece, Tara/,
  report: /Bulb loose in socket/,
  clipping: /decade since the first murder/,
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
    assert.match(snapshot(), /0 of 3/i);
    assert.doesNotMatch(snapshot(), /choose a lead/i);
  };

  try {
    browser('open', url);
    browser('set', 'viewport', String(width), String(height));
    watchOpening();
    for (const [index, item] of order.entries()) {
      // Reopening never advances the count. Exercise both ways back.
      for (const key of [false, true]) {
        click(`[data-item=${item}]`);
        assert.match(snapshot(), details[item]);
        assert.equal(browser('eval', 'document.querySelector("dialog").scrollHeight <= document.querySelector("dialog").clientHeight'), 'true');
        if (key) browser('press', 'Escape');
        else click('#back');
        assert.equal(browser('eval', 'document.activeElement.dataset.item'), JSON.stringify(item));
        assert.match(snapshot(), index === 2 ? /choose a lead/i : new RegExp(`${index + 1} of 3`, 'i'));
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
    assert.equal(browser('get', 'count', '.seen'), '0');
    click('[data-item=photo]');
    assert.match(snapshot(), details.photo);
    browser('press', 'Escape');
    assert.match(snapshot(), /1 of 3/i);
    console.log(`Passed ${width}×${height}: ${order.join(' → ')} → lead → replay`);
  } finally {
    browser('close');
  }
}

play(1440, 900, ['photo', 'report', 'clipping']);
play(1280, 650, ['clipping', 'photo', 'report']);
