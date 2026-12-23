const items = document.querySelectorAll('[data-item]');
const dialog = document.querySelector('dialog');
const back = document.querySelector('#back');
const choose = document.querySelector('#choose');
const progress = document.querySelector('#progress');
const thought = document.querySelector('#thought');
const opening = thought.textContent;
const correction = document.querySelector('#correction');
const inspected = new Set();

const evening = document.querySelector('#evening');
const sofa = document.querySelector('#sofa');
const hall = document.querySelector('#hall');
const caption = evening.querySelector('figcaption');
const desk = document.querySelector('main');

// Count screen time so switching tabs can't run down a caption in the background.
function hold(milliseconds) {
  return new Promise(resolve => {
    let previous;
    function tick(now) {
      if (previous !== undefined) milliseconds -= Math.min(now - previous, 100);
      previous = now;
      if (milliseconds > 0) requestAnimationFrame(tick);
      else resolve();
    }
    requestAnimationFrame(tick);
  });
}

async function playOpening() {
  desk.hidden = true;
  evening.hidden = false;
  sofa.classList.remove('uncertain');
  sofa.hidden = false;
  caption.textContent = 'My niece Tara was watching TV that night.';
  await hold(3700);
  sofa.classList.add('uncertain');
  caption.textContent = 'Sorry. The TV was on. I don’t know if she was watching.';
  await hold(5000);
  sofa.hidden = true;
  hall.hidden = false;
  caption.textContent = 'By the time I got there, they’d already covered her face.';
  await hold(4800);
  hall.hidden = true;
  caption.textContent = '';
  await hold(1300);
  evening.hidden = true;
  desk.hidden = false;
  items[0].focus({ focusVisible: false });
}

window.addEventListener('load', playOpening, { once: true });

function updateDesk() {
  const ready = inspected.size === items.length;
  progress.textContent = `Inspect the evidence · ${inspected.size} of ${items.length}`;
  progress.hidden = ready;
  choose.hidden = !ready;
  thought.textContent = ready ? 'One thing in that report keeps bothering me.' : opening;
}

function show(id, label) {
  for (const page of dialog.querySelectorAll('article')) {
    page.hidden = page.id !== id;
  }
  dialog.setAttribute('aria-label', label);
  back.hidden = id === 'ending';
  dialog.setAttribute('closedby', back.hidden ? 'none' : 'closerequest');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

for (const item of items) {
  item.addEventListener('click', () => {
    inspected.add(item.dataset.item);
    item.classList.add('seen');
    updateDesk();
    show(item.dataset.item, item.textContent.trim());
  });
}

for (const extra of document.querySelectorAll('[data-optional]')) {
  extra.addEventListener('click', () => show(extra.dataset.optional, extra.textContent.trim()));
}

back.addEventListener('click', () => dialog.close());
// Older browsers may ignore closedby or force a close after repeated Escape.
dialog.addEventListener('close', () => {
  if (back.hidden && !dialog.open) dialog.showModal();
});

choose.addEventListener('click', () => {
  correction.textContent = '';
  show('leads', 'Choose a lead');
});

document.querySelector('#assumption').addEventListener('click', () => {
  correction.textContent = 'I’m getting ahead of myself. A sock on the step doesn’t tell me who left it. What can I check?';
});

const replay = document.querySelector('#replay');
document.querySelector('#observation').addEventListener('click', () => {
  show('ending', 'First lead');
  replay.focus();
});

replay.addEventListener('click', () => {
  back.hidden = false;
  dialog.close();
  inspected.clear();
  for (const item of items) item.classList.remove('seen');
  updateDesk();
  playOpening();
});
