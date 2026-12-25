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

choose.addEventListener('click', () => {
  correction.textContent = '';
  show('leads', 'Choose a lead');
});

document.querySelector('#assumption').addEventListener('click', () => {
  correction.textContent = 'I’m getting ahead of myself. A sock on the step doesn’t tell me who left it. What can I check?';
});

const neighbor = document.querySelector('#neighbor');
const vanceLine = document.querySelector('#vance-line');
const vanceExit = document.querySelector('#vance-exit');
const neighborPrompt = document.querySelector('#neighbor-prompt');
const neighborChoices = document.querySelector('#neighbor-choices');
const neighborClosing = document.querySelector('#neighbor-closing');
const replay = document.querySelector('#replay');

const neighborDialogue = {
  opening: 'Look, Detective, I already told the uniforms—I’m late for a double shift. Make it quick.',
  forkWarning: 'One chance on the main question — choosing one shuts the door on the other.',
  followUpWarning: 'One last follow-up before he shuts the door.',
  exit: 'That’s everything I know. Try across the street if you want more.',
  closing: 'One question always costs another. And Mr. Vance knows more about Tuesday night than he’s saying.',
  warmups: [
    {
      id: 'home',
      question: 'Were you home Tuesday night?',
      answer: 'Home? Yeah, I was home. Doors locked, same as everybody else since this thing started.',
    },
    {
      id: 'hurry',
      question: 'You seem in a hurry. Going somewhere?',
      answer: 'Work, Detective. Some of us still have to clock in. Ask what you came to ask.',
    },
  ],
  branches: [
    {
      id: 'light',
      question: 'When was Tara’s porch light last working?',
      answer: 'The—the light? It was on when I took the trash out at dusk. Then later, pitch black. I figured the bulb blew. Why?',
      followUps: [
        {
          id: 'sound',
          question: 'Did you hear anything when it went dark?',
          answer: 'Just a car door down the block—no, maybe the wind. Look, I’m not standing out here guessing.',
        },
        {
          id: 'bulb',
          question: 'Do you know if Tara ever left that bulb loose?',
          answer: 'How should I know? That girl barely looked at anyone on this street.',
        },
      ],
    },
    {
      id: 'tara',
      question: 'Did you see Tara that night?',
      answer: 'I saw her get home around six, carrying groceries. She looked right past me and didn’t even wave. That’s all I saw.',
      followUps: [
        {
          id: 'near',
          question: 'Was anyone near the house?',
          answer: 'Nobody on the walk. Just a shadow across the hedge—probably my own eyes. I’m done here.',
        },
        {
          id: 'rattled',
          question: 'Did she seem rattled?',
          answer: 'She kept her head down, walking fast. Not like her at all. Now let me go.',
        },
      ],
    },
  ],
};

const neighborState = {
  stage: 0,
  askedWarmups: new Set(),
  branch: null,
  done: false,
  line: neighborDialogue.opening,
};

function addChoice(label, kind, id, onSelect) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'option';
  button.dataset.choice = kind;
  button.dataset.id = id;
  button.textContent = label;
  button.addEventListener('click', onSelect);
  neighborChoices.append(button);
}

function renderNeighbor() {
  vanceLine.textContent = neighborState.line;
  vanceExit.hidden = !neighborState.done;
  vanceExit.textContent = neighborState.done ? neighborDialogue.exit : '';
  neighborClosing.hidden = !neighborState.done;
  neighborClosing.textContent = neighborState.done ? neighborDialogue.closing : '';
  replay.hidden = !neighborState.done;
  neighbor.classList.toggle('ended', neighborState.done);

  if (neighborState.stage === 1) {
    neighborPrompt.textContent = neighborDialogue.forkWarning;
    neighborPrompt.hidden = false;
  } else if (neighborState.stage === 2) {
    neighborPrompt.textContent = neighborDialogue.followUpWarning;
    neighborPrompt.hidden = false;
  } else {
    neighborPrompt.textContent = '';
    neighborPrompt.hidden = true;
  }

  neighborChoices.replaceChildren();
  if (neighborState.done) {
    replay.focus();
    return;
  }

  if (neighborState.stage < 2) {
    for (const warmup of neighborDialogue.warmups) {
      if (neighborState.askedWarmups.has(warmup.id)) continue;
      addChoice(warmup.question, 'warmup', warmup.id, () => {
        neighborState.askedWarmups.add(warmup.id);
        neighborState.stage = 1;
        neighborState.line = warmup.answer;
        renderNeighbor();
      });
    }
    if (neighborState.stage === 1) {
      for (const branch of neighborDialogue.branches) {
        addChoice(branch.question, 'fork', branch.id, () => {
          neighborState.stage = 2;
          neighborState.branch = branch;
          neighborState.line = branch.answer;
          renderNeighbor();
        });
      }
    }
  } else {
    for (const followUp of neighborState.branch.followUps) {
      addChoice(followUp.question, 'followup', followUp.id, () => {
        neighborState.stage = 3;
        neighborState.done = true;
        neighborState.line = followUp.answer;
        renderNeighbor();
      });
    }
  }

  neighborChoices.querySelector('button')?.focus();
}

function resetNeighbor() {
  neighborState.stage = 0;
  neighborState.askedWarmups.clear();
  neighborState.branch = null;
  neighborState.done = false;
  neighborState.line = neighborDialogue.opening;
  vanceLine.textContent = '';
  vanceExit.textContent = '';
  vanceExit.hidden = true;
  neighborPrompt.textContent = '';
  neighborPrompt.hidden = true;
  neighborClosing.textContent = '';
  neighborClosing.hidden = true;
  neighborChoices.replaceChildren();
  replay.hidden = true;
  neighbor.classList.remove('ended');
}

document.querySelector('#observation').addEventListener('click', () => {
  dialog.close();
  desk.hidden = true;
  neighbor.hidden = false;
  resetNeighbor();
  renderNeighbor();
});

replay.addEventListener('click', () => {
  neighbor.hidden = true;
  resetNeighbor();
  inspected.clear();
  for (const item of items) item.classList.remove('seen');
  updateDesk();
  playOpening();
});
