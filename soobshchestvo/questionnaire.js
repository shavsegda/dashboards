const intakeForm = document.querySelector('#community-intake');
const review = document.querySelector('#intake-review');
const draft = document.querySelector('#intake-draft');
const copyButton = document.querySelector('#intake-copy');
const status = document.querySelector('#intake-status');

function formatAnswers(answers) {
  const text = (name) => String(answers.get(name) ?? '').trim();
  const selected = (name) => answers.getAll(name).join(', ');
  const line = (label, value) => value ? `${label} — ${value}` : '';

  const request = [
    'Ищу собеседника',
    line('Тема', selected('topics')),
    line('Что произошло', text('situation')),
    line('Что хочу получить от разговора', selected('goals')),
    line('Какого ответа мне сейчас не хватает', text('question')),
    line('Чей опыт мне пригодится', text('person')),
  ].filter(Boolean).join('\n');

  const contribution = [
    line('Задача из моего опыта', text('experience')),
    line('Моя роль', text('role')),
    line('Что я сделал или заметил и что получилось', text('result')),
    line('Чем готов поделиться', selected('offers')),
    line('Что можно рассказать при знакомстве', text('sharing')),
  ].filter(Boolean);

  return [
    'Алексей, здравствуйте! Заполняю анкету сообщества.',
    request,
    contribution.length ? ['Могу поделиться опытом', ...contribution].join('\n') : '',
  ].filter(Boolean).join('\n\n');
}

const requiredFields = [...intakeForm.querySelectorAll('textarea[required]')];

for (const field of requiredFields) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

intakeForm.addEventListener('submit', (event) => {
  event.preventDefault();

  for (const field of requiredFields) {
    field.setCustomValidity(field.value.trim() ? '' : 'Напишите хотя бы одну фразу.');
  }

  if (intakeForm.reportValidity()) {
    draft.value = formatAnswers(new FormData(intakeForm));
    status.textContent = '';
    review.hidden = false;
    draft.focus();
  }
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    status.textContent = 'Ответы скопированы. Откройте Telegram и вставьте сообщение в чат с Алексеем.';
  } catch {
    draft.focus();
    draft.select();
    status.textContent = 'Текст выделен. Скопируйте его и вставьте в чат с Алексеем.';
  }
});

intakeForm.hidden = false;
