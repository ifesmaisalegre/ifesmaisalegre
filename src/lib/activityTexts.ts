export const ACTIVITY_TEXTS_BY_KEY: Record<string, string> = {
  monitorias:
    'Aprender também é compartilhar! As monitorias são uma oportunidade de aprofundar seus conhecimentos, tirar dúvidas e aprender de forma colaborativa. Venha trocar experiências com outros estudantes e descobrir que aprender pode ser muito mais leve quando fazemos isso juntos!',
  futebol:
    'Mais do que marcar gols, o futebol é uma oportunidade de fazer amizades, desenvolver o espírito de equipe e viver momentos de diversão. Não importa se você já tem experiência ou está começando agora: reúna sua disposição e venha fazer parte do time!',
  teatro:
    'Que tal dar vida à sua criatividade? O teatro é um espaço para explorar talentos, expressar sentimentos e contar histórias de diferentes maneiras. Descubra novas possibilidades, experimente algo diferente e permita-se viver a experiência de estar no palco!',
  'clube-de-teatro':
    'Que tal dar vida à sua criatividade? O teatro é um espaço para explorar talentos, expressar sentimentos e contar histórias de diferentes maneiras. Descubra novas possibilidades, experimente algo diferente e permita-se viver a experiência de estar no palco!',
  xadrez:
    'Cada partida é um novo desafio! Desenvolva seu raciocínio, coloque suas estratégias à prova e descubra o prazer de pensar vários movimentos à frente. Não precisa ser um especialista para participar, basta ter curiosidade e vontade de aprender!',
  'clube-de-xadrez':
    'Cada partida é um novo desafio! Desenvolva seu raciocínio, coloque suas estratégias à prova e descubra o prazer de pensar vários movimentos à frente. Não precisa ser um especialista para participar, basta ter curiosidade e vontade de aprender!',
  'clube-de-corrida':
    'Às vezes, tudo começa com um simples passo. O Clube de Corrida é um convite para sair da rotina, movimentar-se e compartilhar bons momentos. Não importa o ritmo ou a experiência, o importante é participar, aproveitar o percurso e descobrir novas possibilidades!',
  corrida:
    'Às vezes, tudo começa com um simples passo. O Clube de Corrida é um convite para sair da rotina, movimentar-se e compartilhar bons momentos. Não importa o ritmo ou a experiência, o importante é participar, aproveitar o percurso e descobrir novas possibilidades!',
  'fanfarra-do-ifes':
    'O som que une, a música que inspira! A Fanfarra do IFES é um espaço para desenvolver talentos musicais, trabalhar em equipe e representar nossa instituição com ritmo, dedicação e entusiasmo. Não importa se você já toca algum instrumento ou quer aprender: venha fazer parte dessa experiência e descobrir a força da música em grupo!',
  'fanfarra-ifes':
    'O som que une, a música que inspira! A Fanfarra do IFES é um espaço para desenvolver talentos musicais, trabalhar em equipe e representar nossa instituição com ritmo, dedicação e entusiasmo. Não importa se você já toca algum instrumento ou quer aprender: venha fazer parte dessa experiência e descobrir a força da música em grupo!',
  fanfarra:
    'O som que une, a música que inspira! A Fanfarra do IFES é um espaço para desenvolver talentos musicais, trabalhar em equipe e representar nossa instituição com ritmo, dedicação e entusiasmo. Não importa se você já toca algum instrumento ou quer aprender: venha fazer parte dessa experiência e descobrir a força da música em grupo!',
  volei:
    'O vôlei pode ser o começo de uma nova experiência dentro do IFES! É uma oportunidade de sair da rotina, conhecer pessoas e aproveitar momentos diferentes. Seja para aprender, jogar por diversão ou desenvolver suas habilidades, sempre há espaço para mais alguém em quadra!',
};

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveActivityDescription(params: {
  slug?: string | null;
  name?: string | null;
  fallback?: string | null;
}): string {
  const slugKey = params.slug ? normalizeKey(params.slug) : '';
  const nameKey = params.name ? normalizeKey(params.name) : '';

  if (slugKey && ACTIVITY_TEXTS_BY_KEY[slugKey]) {
    return ACTIVITY_TEXTS_BY_KEY[slugKey];
  }
  if (nameKey && ACTIVITY_TEXTS_BY_KEY[nameKey]) {
    return ACTIVITY_TEXTS_BY_KEY[nameKey];
  }
  if (nameKey.includes('fanfarra')) {
    return ACTIVITY_TEXTS_BY_KEY['fanfarra-do-ifes'];
  }
  if (nameKey.includes('corrida')) {
    return ACTIVITY_TEXTS_BY_KEY['clube-de-corrida'];
  }
  if (nameKey.includes('xadrez')) {
    return ACTIVITY_TEXTS_BY_KEY.xadrez;
  }
  if (nameKey.includes('teatro')) {
    return ACTIVITY_TEXTS_BY_KEY.teatro;
  }
  if (nameKey.includes('futebol')) {
    return ACTIVITY_TEXTS_BY_KEY.futebol;
  }
  if (nameKey.includes('volei')) {
    return ACTIVITY_TEXTS_BY_KEY.volei;
  }
  if (nameKey.includes('monitoria')) {
    return ACTIVITY_TEXTS_BY_KEY.monitorias;
  }

  return (params.fallback ?? '').trim();
}