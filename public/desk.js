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
function hold(milliseconds, signal) {
  return new Promise(resolve => {
    let previous;
    function tick(now) {
      if (signal.aborted) return resolve(false);
      if (previous !== undefined) milliseconds -= Math.min(now - previous, 100);
      previous = now;
      if (milliseconds > 0) requestAnimationFrame(tick);
      else resolve(true);
    }
    requestAnimationFrame(tick);
  });
}

async function playOpening() {
  const run = new AbortController();
  const { signal } = run;
  function finish() {
    run.abort();
    sofa.hidden = true;
    sofa.classList.remove('uncertain');
    hall.hidden = true;
    caption.textContent = '';
    evening.hidden = true;
    desk.hidden = false;
    items[0].focus({ focusVisible: false });
  }

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.key === 's' || event.key === 'S') finish();
  }, { signal });

  desk.hidden = true;
  evening.hidden = false;
  sofa.hidden = false;
  if (document.readyState !== 'complete') {
    await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    if (signal.aborted) return;
  }
  caption.textContent = 'My niece Tara was watching TV that night.';
  if (!await hold(3700, signal)) return;
  sofa.classList.add('uncertain');
  caption.textContent = 'Sorry. The TV was on. I don’t know if she was watching.';
  if (!await hold(5000, signal)) return;
  sofa.hidden = true;
  hall.hidden = false;
  caption.textContent = 'By the time I got there, they’d already covered her face.';
  if (!await hold(4800, signal)) return;
  hall.hidden = true;
  caption.textContent = '';
  if (await hold(1300, signal)) finish();
}

playOpening();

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
const portrait = neighbor.querySelector('.portrait');
const vanceLine = document.querySelector('#vance-line');
const vanceExit = document.querySelector('#vance-exit');
const neighborPrompt = document.querySelector('#neighbor-prompt');
const neighborChoices = document.querySelector('#neighbor-choices');
const neighborClosing = document.querySelector('#neighbor-closing');
const returnToDesk = document.querySelector('#return-to-desk');
const messages = document.querySelector('#messages');
const send = document.querySelector('#send');
const delivery = document.querySelector('#delivery');
const incoming = document.querySelector('#incoming');
const continueButton = document.querySelector('#continue');
const replay = document.querySelector('#replay');

// Fetch early, but create and resume Web Audio in the player's click.
const dunBytes = fetch('vance-dun.mp3')
  .then(response => response.ok ? response.arrayBuffer() : null)
  .catch(() => null);
let audio;
let dun;
let speech;

async function playDun(signal) {
  const onset = performance.now();
  try {
    audio ??= new AudioContext();
    const resume = audio.state === 'running' ? null : audio.resume();
    dun ??= dunBytes.then(bytes => bytes && audio.decodeAudioData(bytes));
    const [buffer] = await Promise.all([dun, resume]);
    // Permission and decoding can finish well after the line has started.
    if (!buffer || signal.aborted || audio.state !== 'running' ||
        document.hidden || performance.now() - onset > 250) return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start();
    signal.addEventListener('abort', () => source.stop(), { once: true });
  } catch {
    // Audio is optional. Text, choices and mouth timing are independent.
  }
}

function stopSpeech() {
  speech?.abort();
  portrait.classList.remove('speaking');
}

async function speak(line, exiting) {
  stopSpeech();
  speech = new AbortController();
  const { signal } = speech;
  const lines = exiting ? [line, neighborDialogue.exit] : [line];
  for (const [index, text] of lines.entries()) {
    if (index && !await hold(200, signal)) return;
    playDun(signal);
    portrait.classList.add('speaking');
    const duration = Math.max(1400, Math.min(3800, text.length * 32));
    if (!await hold(duration, signal)) return;
    portrait.classList.remove('speaking');
  }
}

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
  followUp: null,
  get done() { return this.followUp !== null; },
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
  speak(neighborState.line, neighborState.done);
  vanceLine.textContent = neighborState.line;
  vanceExit.hidden = !neighborState.done;
  vanceExit.textContent = neighborState.done ? neighborDialogue.exit : '';
  neighborClosing.hidden = !neighborState.done;
  neighborClosing.textContent = neighborState.done ? neighborDialogue.closing : '';
  returnToDesk.hidden = !neighborState.done;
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
    returnToDesk.focus();
    return;
  }

  if (neighborState.stage < 2) {
    for (const warmup of neighborDialogue.warmups) {
      if (neighborState.askedWarmups.has(warmup)) continue;
      addChoice(warmup.question, 'warmup', warmup.id, () => {
        neighborState.askedWarmups.add(warmup);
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
        neighborState.followUp = followUp;
        neighborState.line = followUp.answer;
        renderNeighbor();
      });
    }
  }

  neighborChoices.querySelector('button')?.focus();
}

function resetNeighbor() {
  stopSpeech();
  neighborState.stage = 0;
  neighborState.askedWarmups.clear();
  neighborState.branch = null;
  neighborState.followUp = null;
  neighborState.line = neighborDialogue.opening;
  vanceLine.textContent = '';
  vanceExit.textContent = '';
  vanceExit.hidden = true;
  neighborPrompt.textContent = '';
  neighborPrompt.hidden = true;
  neighborClosing.textContent = '';
  neighborClosing.hidden = true;
  neighborChoices.replaceChildren();
  returnToDesk.hidden = true;
  neighbor.classList.remove('ended');
}

document.querySelector('#observation').addEventListener('click', () => {
  dialog.close();
  desk.hidden = true;
  neighbor.hidden = false;
  resetNeighbor();
  renderNeighbor();
});

returnToDesk.addEventListener('click', () => {
  stopSpeech();
  neighbor.hidden = true;
  messages.hidden = false;
  send.focus();
});

send.addEventListener('click', () => {
  delivery.textContent = 'Sent';
  send.hidden = true;
  incoming.hidden = false;
  continueButton.hidden = false;
  continueButton.focus();
});

const neighborhood = document.querySelector('#neighborhood');
const houses = document.querySelector('#houses');
const roster = document.querySelector('#roster');
const interview = document.querySelector('#interview');
const questions = document.querySelector('#questions');
const backToHouses = document.querySelector('#back-to-houses');
const selection = document.querySelector('#selection');
const guidance = document.querySelector('#guidance');
const confirmPair = document.querySelector('#confirm-pair');
const ending = document.querySelector('#ending');
const summary = document.querySelector('#summary');
const households = [
  {
    id: 'bell', name: 'Ruth Bell', address: '15 Birch Lane',
    tara: 'Let me think. Around six, I’d say. Tara waved to me, a paper sack under one arm and a loaf of bread tucked right under her chin.',
    light: 'Let me get this right. I pulled the curtains at seven. The light was on then. I could see the moths circling it.',
  },
  {
    id: 'ortiz', name: 'Luis Ortiz', address: '16 Birch Lane',
    tara: 'Just a silhouette against the front curtains. About her height, I guess. Couldn’t see a face.',
    light: 'Dark by nine. Almost went over to tell them. Saw the TV flicker blue. Figured they were in for the night.',
  },
  {
    id: 'park', name: 'Ellen Park', address: '17 Birch Lane',
    tara: 'Here it is in my notes. Tara wanted to borrow my bike in the morning. We spoke through the kitchen window. I left it out for her.',
    light: 'I can’t see the bulb from here. Let me check my notes. Just after eight, when I wheeled my bike out, there was a strip of light along our fence.',
  },
  {
    id: 'shaw', name: 'Arthur Shaw', address: '19 Birch Lane',
    tara: 'I was at the bowling alley till half past nine. Nobody was out when I got back. Nobody on the street, I mean.',
    light: 'I could see the white numbers on her door. Well, my headlights caught them, I should say. Once I cut the engine, I couldn’t see them anymore.',
  },
  {
    id: 'vance', name: 'Mr. Vance', address: '20 Birch Lane',
    get initialNote() {
      const { askedWarmups, branch, followUp } = neighborState;
      if (!followUp) return;
      return [
        { answer: neighborDialogue.opening },
        ...askedWarmups, branch, followUp,
        { answer: neighborDialogue.exit },
      ];
    },
  },
];
const prompts = [
  ['tara', 'Did you see Tara on Tuesday night?'],
  ['light', 'What about her porch light?'],
];
const notes = new Map();
const chosen = new Set();

function interviewed(id) {
  const note = notes.get(id);
  return note?.length > 0 && note.every(turn => turn.answer);
}

function selectedNames() {
  return households.filter(({ id }) => chosen.has(id) && interviewed(id)).map(house => house.name);
}

function updateSelection() {
  const names = selectedNames();
  for (const button of roster.querySelectorAll('[data-pick]')) {
    const selected = chosen.has(button.dataset.pick);
    button.disabled = !selected && chosen.size >= 2;
    button.classList.toggle('selected', selected);
    button.textContent = selected ? 'Remove' : 'Choose';
  }
  selection.textContent = [`${names.length} of 2 chosen`, ...names].join(' · ');
  confirmPair.disabled = chosen.size !== 2 || names.length !== 2;
  guidance.textContent = confirmPair.disabled
    ? 'Choose two neighbors to invite. At a new home, ask both questions first.'
    : 'Remove a name to change your pair. Confirm to lock in both invitations.';
}

confirmPair.addEventListener('click', () => {
  const names = selectedNames();
  if (houses.hidden || chosen.size !== 2 || names.length !== 2) return;
  houses.hidden = true;
  ending.hidden = false;
  summary.textContent = `I’ve invited ${names[0]} and ${names[1]} for questioning this round.`;
  replay.hidden = false;
  replay.focus();
});

function showHouses(lastId) {
  if (!ending.hidden) return;
  interview.hidden = true;
  houses.hidden = false;
  roster.replaceChildren();
  for (const house of households) {
    const button = document.createElement('button');
    button.className = 'option';
    button.dataset.house = house.id;
    button.id = `house-${house.id}`;
    const status = document.createElement('span');
    status.className = 'meta';
    status.textContent = interviewed(house.id) ? 'Interviewed · Review' : notes.has(house.id) ? 'Resume' : 'Visit';
    button.append(`${house.address} · ${house.name}`, status);
    button.addEventListener('click', () => visit(house));
    roster.append(button);
    if (interviewed(house.id)) {
      const pick = document.createElement('button');
      pick.className = 'meta';
      pick.dataset.pick = house.id;
      pick.setAttribute('aria-describedby', button.id);
      pick.addEventListener('click', () => {
        if (houses.hidden || !interviewed(house.id)) return;
        if (chosen.has(house.id)) chosen.delete(house.id);
        else if (chosen.size < 2) chosen.add(house.id);
        updateSelection();
      });
      roster.append(pick);
    }
    if (house.id === lastId) button.focus();
  }
  updateSelection();
  if (!lastId) roster.firstElementChild.focus();
}

function visit(house) {
  if (!ending.hidden) return;
  houses.hidden = true;
  interview.hidden = false;
  document.querySelector('#address').textContent = house.address;
  document.querySelector('#resident').textContent = house.name;
  questions.replaceChildren();
  const turns = notes.get(house.id) ?? prompts.map(([id, question]) => ({ id, question }));
  for (const turn of turns) {
    if (turn.answer) {
      if (turn.question) {
        const question = document.createElement('h3');
        question.textContent = turn.question;
        questions.append(question);
      }
      const response = document.createElement('p');
      response.className = 'speech';
      response.textContent = `“${turn.answer}”`;
      questions.append(response);
    } else {
      const button = document.createElement('button');
      button.className = 'option';
      button.dataset.question = turn.id;
      button.setAttribute('aria-describedby', 'resident');
      button.textContent = turn.question;
      button.addEventListener('click', () => {
        turn.answer = house[turn.id];
        notes.set(house.id, turns);
        visit(house);
      });
      questions.append(button);
    }
  }
  backToHouses.onclick = () => showHouses(house.id);
  (questions.querySelector('button') ?? backToHouses).focus();
}

continueButton.addEventListener('click', () => {
  messages.hidden = true;
  neighborhood.hidden = false;
  for (const { id, initialNote } of households) {
    if (initialNote) notes.set(id, initialNote);
  }
  showHouses();
});

replay.addEventListener('click', () => {
  neighborhood.hidden = true;
  notes.clear();
  chosen.clear();
  ending.hidden = true;
  summary.textContent = '';
  roster.replaceChildren();
  updateSelection();
  questions.replaceChildren();
  delivery.textContent = 'Draft';
  send.hidden = false;
  incoming.hidden = true;
  continueButton.hidden = true;
  replay.hidden = true;
  resetNeighbor();
  inspected.clear();
  for (const item of items) item.classList.remove('seen');
  updateDesk();
  playOpening();
});
