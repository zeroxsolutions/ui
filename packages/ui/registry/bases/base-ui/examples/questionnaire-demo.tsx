'use client';

import { useState, type FormEvent, type ReactNode } from 'react';

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from '@/registry/bases/base-ui/ui/questionnaire';

/** One choice of a question, with the line that explains it where it needs one. */
interface QuestionnaireDemoChoice {
  label: string;
  value: string;
  description?: string;
}

/** One question the demo asks, its choices, and the free-text answer it also takes, where it takes one. */
interface QuestionnaireDemoQuestion {
  name: string;
  title: string;
  description: string;
  required: boolean;
  multiple?: boolean;
  choices: QuestionnaireDemoChoice[];
  input?: { label: string; placeholder: string };
}

const QUESTIONS: QuestionnaireDemoQuestion[] = [
  {
    choices: [
      { description: 'Show what the agent ran and what came back.', label: 'Tool call timeline', value: 'tool-calls' },
      {
        description: 'Ask before sensitive or destructive actions.',
        label: 'Approval checkpoints',
        value: 'approvals',
      },
      {
        description: 'Make delegated work and results easier to follow.',
        label: 'Sub-agent handoffs',
        value: 'handoffs',
      },
    ],
    description: 'Choose a direction or describe another task.',
    input: { label: 'Another agent feature', placeholder: 'Describe another feature...' },
    name: 'direction',
    required: true,
    title: 'What should the agent build next?',
  },
  {
    choices: [
      { label: 'Progress', value: 'progress' },
      { label: 'Decisions', value: 'decisions' },
      { label: 'Risks', value: 'risks' },
      { label: 'Next step', value: 'next-step' },
    ],
    description: 'Select all that apply, or skip this question.',
    multiple: true,
    name: 'signals',
    required: false,
    title: 'What should every progress update include?',
  },
  {
    choices: [
      { label: 'Start now', value: 'now' },
      { label: 'Next development cycle', value: 'next-cycle' },
      { label: 'Add it to the backlog', value: 'backlog' },
    ],
    description: 'Choose when the agent should begin the work.',
    name: 'timing',
    required: true,
    title: 'When should work begin?',
  },
];

/** Three questions asked one at a time, with choices, a free-text answer and letter shortcuts, then the saved plan. */
function QuestionnaireDemo(): ReactNode {
  const [saved, setSaved] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const answers = new FormData(event.currentTarget);
    const answer = (name: string) => answers.getAll(name).join(', ') || 'None';
    setSaved(
      `Direction: ${answer('direction')} - Progress signals: ${answer('signals')} - Timing: ${answer('timing')}`,
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Questionnaire defaultItem="direction" items={QUESTIONS} shortcuts="letters" onSubmit={handleSubmit}>
        <QuestionnaireProgress />
        {QUESTIONS.map((question) => (
          <QuestionnaireItem
            key={question.name}
            multiple={question.multiple}
            name={question.name}
            required={question.required}
          >
            <QuestionnaireTitle>{question.title}</QuestionnaireTitle>
            <QuestionnaireDescription>{question.description}</QuestionnaireDescription>
            <QuestionnaireChoices>
              {question.choices.map((choice) => (
                <QuestionnaireChoice key={choice.value} value={choice.value}>
                  <span className="font-medium">{choice.label}</span>
                  {choice.description ? (
                    <QuestionnaireChoiceDescription>{choice.description}</QuestionnaireChoiceDescription>
                  ) : null}
                </QuestionnaireChoice>
              ))}
              {question.input ? (
                <QuestionnaireInput aria-label={question.input.label} placeholder={question.input.placeholder} />
              ) : null}
            </QuestionnaireChoices>
            <QuestionnaireError />
          </QuestionnaireItem>
        ))}
        <QuestionnaireActions>
          <QuestionnairePrevious />
          <QuestionnaireSkip />
          <QuestionnaireNext>Next</QuestionnaireNext>
          <QuestionnaireSubmit>Save plan</QuestionnaireSubmit>
        </QuestionnaireActions>
      </Questionnaire>
      {saved && (
        <p className="text-muted-foreground text-sm" role="status">
          {saved}
        </p>
      )}
    </div>
  );
}

export { QuestionnaireDemo };
