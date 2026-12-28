// Choose a topic both guests discussed before offering either guest an angle.
// Only the follow-up answer earns its replyId for a later cross-check.
const guestQuestions = (() => {
  const dialogue = {
    bell: {
      tara: [
        {
          id: 'bread',
          question: 'How was Tara carrying the bread?',
          answer: 'Tucked under her chin. Let me think… yes, the paper sack was under one arm.',
          followUp: 'With all that to carry, did she still manage a wave?',
          clarification: 'She did. Tara waved to me, paper sack under one arm, bread under her chin. Around six, I’d say.',
        },
        {
          id: 'time',
          question: 'Can I put down six o’clock for the wave?',
          answer: 'Oh, I’d put “around six.” I wouldn’t want you to think I knew the minute.',
          followUp: 'And who was Tara waving to?',
          clarification: 'To me. I can still see that paper sack under her arm as she waved. I’d leave it at around six.',
        },
      ],
      light: [
        {
          id: 'moths',
          question: 'What caught your eye about the porch light?',
          answer: 'Those moths. Round and round they went, right there in the light.',
          followUp: 'When could you see them circling it?',
          clarification: 'Let me see. I pulled the curtains at seven, and the porch light was on then.',
        },
        {
          id: 'curtains',
          question: 'What were you doing at seven?',
          answer: 'Pulling the curtains. That’s when I had a look at Tara’s porch.',
          followUp: 'How long can you vouch for the light staying on?',
          clarification: 'Well, I can say it was on at seven, when I pulled the curtains. I couldn’t say how much longer.',
        },
      ],
    },
    ortiz: {
      tara: [
        {
          id: 'height',
          question: 'What made you think it might be Tara?',
          answer: 'Height. About right for her, I guess.',
          followUp: 'Enough to pick her out?',
          clarification: 'No. Just a silhouette against the front curtains. Couldn’t see a face.',
        },
        {
          id: 'curtains',
          question: 'Where did you see the figure?',
          answer: 'Against the front curtains.',
          followUp: 'Could you make out any features?',
          clarification: 'No face. Just a silhouette against the front curtains. Might’ve been her height.',
        },
      ],
      light: [
        {
          id: 'visit',
          question: 'Why nearly go over to Tara’s?',
          answer: 'To tell them the porch was dark.',
          followUp: 'Can you put a time on when it went dark?',
          clarification: 'Dark by nine. Couldn’t tell you when it went out.',
        },
        {
          id: 'tv',
          question: 'Why did you figure they were in for the night?',
          answer: 'Saw the TV flicker blue. Just a guess.',
          followUp: 'And the porch light, apart from that blue flicker?',
          clarification: 'Porch was dark by nine. Blue was the TV.',
        },
      ],
    },
    park: {
      tara: [
        {
          id: 'window',
          question: 'Where did you speak with Tara?',
          answer: 'Through the kitchen window. Let me check what I wrote down.',
          followUp: 'What did she want from you?',
          clarification: 'Here it is. Tara asked to borrow my bike in the morning. We spoke through the kitchen window.',
        },
        {
          id: 'bike',
          question: 'What did you do about the bike?',
          answer: 'I left it out for her. Let me find the entry.',
          followUp: 'Does that tell us whether Tara ever used it?',
          clarification: 'I can only confirm the request. Tara asked through the kitchen window to borrow my bike in the morning.',
        },
      ],
      light: [
        {
          id: 'time',
          question: 'What puts you outside just after eight?',
          answer: 'I was wheeling my bike out. Let me check the time… yes, just after eight.',
          followUp: 'Could you see the porch bulb from there?',
          clarification: 'I can’t see the bulb. What I have for just after eight is a strip of light along our fence.',
        },
        {
          id: 'source',
          question: 'Can you trace that strip of light back to Tara’s porch?',
          answer: 'I can’t. The bulb is out of sight from here.',
          followUp: 'What can you put a time to, then?',
          clarification: 'Let me check. A strip of light along our fence, just after eight. I couldn’t see the bulb itself.',
        },
      ],
    },
    shaw: {
      tara: [
        {
          id: 'bowling',
          question: 'Were you home at half past nine?',
          answer: 'I was out till then. At the bowling alley till half past nine, I should say.',
          followUp: 'Who was on the street when you did get back?',
          clarification: 'Nobody. Well, nobody I could see on the street when I got back from bowling.',
        },
        {
          id: 'street',
          question: 'How far does “nobody” go?',
          answer: 'Nobody out there. On the street, I mean.',
          followUp: 'Does that cover the time you were bowling?',
          clarification: 'No, just when I got back. Nobody on the street then. I was at the alley till half past nine.',
        },
      ],
      light: [
        {
          id: 'numbers',
          question: 'What could you make out on Tara’s door?',
          answer: 'The numbers. The white numbers, I should say.',
          followUp: 'What was lighting them up?',
          clarification: 'My headlights caught the numbers. Once I cut the engine I lost them—lost sight of them, I mean.',
        },
        {
          id: 'engine',
          question: 'What changed when you cut the engine?',
          answer: 'The numbers disappeared. Well, I couldn’t see them anymore.',
          followUp: 'Does that tell you when the porch light went out?',
          clarification: 'No. I saw the numbers in my headlights, then couldn’t see them once I cut the engine. That’s all.',
        },
      ],
    },
    vance: {
      tara: [
        {
          id: 'groceries',
          question: 'What was Tara carrying when she got home?',
          answer: 'Groceries, Detective. I told you that.',
          followUp: 'When was that, and did she acknowledge you?',
          clarification: 'Around six. She came home with groceries and didn’t even wave to me.',
        },
        {
          id: 'wave',
          question: 'Did Tara see you when she got home?',
          answer: 'She looked right past me. How should I know what she saw?',
          followUp: 'What do you remember about her arrival?',
          clarification: 'She got home around six with groceries. No wave for me. That’s all I said.',
        },
      ],
      light: [
        {
          id: 'trash',
          question: 'When you took the trash out, how was the porch lit?',
          answer: 'The light was on. It was dusk. How many times do I have to say it?',
          followUp: 'How closely can you pin down when it went dark?',
          clarification: 'On at dusk, pitch black later. I figured the bulb blew. You want the exact minute? I can’t give you that.',
        },
        {
          id: 'cause',
          question: 'What made you think the bulb blew?',
          answer: 'It was pitch black. I figured it blew. I didn’t say I knew.',
          followUp: 'Leave the cause aside. What did you actually see?',
          clarification: 'The—the porch light was on at dusk. Later it was dark. That’s all I can tell you.',
        },
      ],
    },
  };

  function sharedTopics(notes, first, second) {
    if (first === second) return [];
    return ['tara', 'light'].filter(topic => [first, second].every(speaker =>
      Object.hasOwn(dialogue, speaker) && notes.get(speaker)?.some(turn => turn.id === topic && turn.answer)
    ));
  }

  function angles(notes, speaker, other, topic) {
    if (!sharedTopics(notes, speaker, other).includes(topic)) return [];
    const source = `${speaker}.${topic}`;
    return dialogue[speaker][topic].map(turn => {
      const id = `${source}.${turn.id}`;
      return {
        id, question: turn.question, answer: turn.answer,
        followUp: {
          id: `${id}.followup`, question: turn.followUp, answer: turn.clarification,
          replyId: `${source}.clarified`,
        },
      };
    });
  }

  return { sharedTopics, angles };
})();
