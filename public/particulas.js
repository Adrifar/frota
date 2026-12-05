// Modelo Padrão: as 17 partículas fundamentais (quadro clássico 5 × 4)
(function (raiz) {
  var P = [
    // quarks (sentem as forças forte, fraca e eletromagnética)
    { id: 'u', s: 'u', n: 'Up', tipo: 'quark', ger: 1, col: 1, lin: 1, carga: '+2/3', massa: '2,2 MeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'Próton = 2 up + 1 down (uud). Nêutron = 1 up + 2 down (udd).' },
    { id: 'c', s: 'c', n: 'Charm', tipo: 'quark', ger: 2, col: 2, lin: 1, carga: '+2/3', massa: '1,27 GeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'Versão mais pesada do up; só aparece em colisões de alta energia e dura frações de segundo.' },
    { id: 't', s: 't', n: 'Top', tipo: 'quark', ger: 3, col: 3, lin: 1, carga: '+2/3', massa: '173 GeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'A partícula fundamental mais pesada: quase a massa de um átomo de ouro inteiro.' },
    { id: 'd', s: 'd', n: 'Down', tipo: 'quark', ger: 1, col: 1, lin: 2, carga: '−1/3', massa: '4,7 MeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'No decaimento beta, um quark down vira up: o nêutron (udd) vira próton (uud).' },
    { id: 's', s: 's', n: 'Strange', tipo: 'quark', ger: 2, col: 2, lin: 2, carga: '−1/3', massa: '93 MeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'Forma as partículas "estranhas" descobertas nos raios cósmicos.' },
    { id: 'b', s: 'b', n: 'Bottom', tipo: 'quark', ger: 3, col: 3, lin: 2, carga: '−1/3', massa: '4,18 GeV', spin: '1/2',
      forcas: 'forte, fraca e eletromagnética', fato: 'Estudado em aceleradores para entender por que o Universo tem mais matéria que antimatéria.' },
    // léptons
    { id: 'e', s: 'e', n: 'Elétron', tipo: 'lepton', ger: 1, col: 1, lin: 3, carga: '−1', massa: '0,511 MeV', spin: '1/2',
      forcas: 'fraca e eletromagnética', fato: 'Ocupa a eletrosfera dos átomos: faz as ligações químicas e a corrente elétrica.' },
    { id: 'mu', s: 'μ', n: 'Múon', tipo: 'lepton', ger: 2, col: 2, lin: 3, carga: '−1', massa: '105,7 MeV', spin: '1/2',
      forcas: 'fraca e eletromagnética', fato: 'Cerca de 200 vezes mais pesado que o elétron; chega até nós vindo dos raios cósmicos.' },
    { id: 'tau', s: 'τ', n: 'Tau', tipo: 'lepton', ger: 3, col: 3, lin: 3, carga: '−1', massa: '1,78 GeV', spin: '1/2',
      forcas: 'fraca e eletromagnética', fato: 'O primo mais pesado do elétron; vive menos de um trilionésimo de segundo.' },
    { id: 've', s: 'ν<sub>e</sub>', n: 'Neutrino do elétron', tipo: 'lepton', ger: 1, col: 1, lin: 4, carga: '0', massa: '< 1 eV', spin: '1/2',
      forcas: 'só a fraca', fato: 'Sai do Sol aos trilhões: atravessa seu corpo a cada segundo. Aparece no decaimento beta.' },
    { id: 'vmu', s: 'ν<sub>μ</sub>', n: 'Neutrino do múon', tipo: 'lepton', ger: 2, col: 2, lin: 4, carga: '0', massa: '< 1 eV', spin: '1/2',
      forcas: 'só a fraca', fato: 'Quase sem massa e sem carga: atravessa a Terra inteira sem bater em nada.' },
    { id: 'vtau', s: 'ν<sub>τ</sub>', n: 'Neutrino do tau', tipo: 'lepton', ger: 3, col: 3, lin: 4, carga: '0', massa: '< 1 eV', spin: '1/2',
      forcas: 'só a fraca', fato: 'O último neutrino detectado diretamente, em 2000.' },
    // bósons de calibre (transmitem as forças)
    { id: 'g', s: 'g', n: 'Glúon', tipo: 'boson', ger: 0, col: 4, lin: 1, carga: '0', massa: '0', spin: '1',
      forcas: 'transmite a força forte', fato: 'A "cola" que prende os quarks dentro de prótons e nêutrons.' },
    { id: 'gama', s: 'γ', n: 'Fóton', tipo: 'boson', ger: 0, col: 4, lin: 2, carga: '0', massa: '0', spin: '1',
      forcas: 'transmite a força eletromagnética', fato: 'É a luz! Também é a radiação gama emitida por núcleos radioativos.' },
    { id: 'Z', s: 'Z', n: 'Bóson Z', tipo: 'boson', ger: 0, col: 4, lin: 3, carga: '0', massa: '91,2 GeV', spin: '1',
      forcas: 'transmite a força fraca', fato: 'O mediador neutro da força fraca.' },
    { id: 'W', s: 'W', n: 'Bóson W', tipo: 'boson', ger: 0, col: 4, lin: 4, carga: '±1', massa: '80,4 GeV', spin: '1',
      forcas: 'transmite a força fraca', fato: 'O mediador com carga da força fraca: provoca o decaimento beta (n → p + e⁻ + antineutrino).' },
    // bóson escalar
    { id: 'H', s: 'H', n: 'Bóson de Higgs', tipo: 'higgs', ger: 0, col: 5, lin: 1, carga: '0', massa: '125 GeV', spin: '0',
      forcas: 'dá massa às partículas', fato: 'Descoberto em 2012 no LHC (CERN): é a "assinatura" do campo que dá massa às partículas.' },
  ];
  var TIPOS = { quark: 'Quark', lepton: 'Lépton', boson: 'Bóson de calibre', higgs: 'Bóson escalar' };
  // pistas diretas para o mapa (modo com perguntas): cada uma aponta para uma única partícula
  var PISTAS = {
    u: ['Quark de carga +2/3 da 1ª geração.', 'Um próton tem dois deles.'],
    c: ['Quark de carga +2/3 da 2ª geração.'],
    t: ['Quark de carga +2/3 da 3ª geração: o mais pesado de todos.'],
    d: ['Quark de carga −1/3 da 1ª geração.', 'Um nêutron tem dois deles.'],
    s: ['Quark de carga −1/3 da 2ª geração.'],
    b: ['Quark de carga −1/3 da 3ª geração.'],
    e: ['Lépton de carga −1 da 1ª geração.', 'Forma a eletrosfera e faz as ligações químicas.'],
    mu: ['Lépton de carga −1 da 2ª geração.'],
    tau: ['Lépton de carga −1 da 3ª geração.'],
    ve: ['Lépton sem carga da 1ª geração.', 'Sai do Sol aos trilhões e aparece no decaimento beta.'],
    vmu: ['Lépton sem carga da 2ª geração.'],
    vtau: ['Lépton sem carga da 3ª geração.'],
    g: ['Bóson que transmite a força forte e prende os quarks.'],
    gama: ['Bóson que transmite a força eletromagnética: é a luz.'],
    Z: ['Bóson neutro que transmite a força fraca.'],
    W: ['Bóson com carga que transmite a força fraca e causa o decaimento beta.'],
    H: ['Bóson escalar (spin 0) que dá massa às partículas.'],
  };
  var api = { P: P, TIPOS: TIPOS, PISTAS: PISTAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.PARTICULAS = api;
})(this);
