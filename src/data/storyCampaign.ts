import { ZoneId } from './worldLore';

export type GameMode = 'story' | 'free';

export type StoryStepId =
  | 'ch1_talk_deogracias'
  | 'ch1_purge_cypress'
  | 'ch2_defeat_charred_lady'
  | 'ch2_choice_wax'
  | 'ch3_talk_tirso'
  | 'ch3_defeat_ten_piedad'
  | 'ch4_defeat_seraph'
  | 'ch4_choice_censer'
  | 'ch5_defeat_escribar'
  | 'ch6_completed';

export interface StoryCutscene {
  id: string;
  chapterTag: string;
  title: string;
  accentColor: string;
  asciiArt: string[];
  paragraphs: string[];
  ctaLabel: string;
}

export interface StoryChoiceOption {
  id: 'grace' | 'torment';
  label: string;
  pathTag: string;
  description: string;
  rewardText: string;
}

export interface StoryChoiceModalData {
  id: 'wax_choice' | 'censer_choice';
  chapterTag: string;
  title: string;
  prompt: string;
  asciiArt: string[];
  options: [StoryChoiceOption, StoryChoiceOption];
}

export interface StoryObjectiveInfo {
  chapterNum: number;
  chapterName: string;
  objectiveText: string;
  hintText: string;
  targetX: number;
  targetZ: number;
  targetZone: ZoneId;
  targetGlyph: string;
}

export const STORY_CUTSCENES: Record<string, StoryCutscene> = {
  prologue: {
    id: 'prologue',
    chapterTag: 'PRÓLOGO · CAPÍTULO I',
    title: 'EL DESPERTAR DEL LAMENTO MUDO',
    accentColor: '#e05252',
    asciiArt: [
      '                .  *  †  *  .                ',
      '              *   .  /^\\  .   *              ',
      '                 .  /###\\  .                 ',
      '                *  /~†@†~\\  *                ',
      '                  | o _ o |                  ',
      '              ____|_______|____              ',
      '             /  ##  | § |  ##  \\             ',
      '            ///     |   |   ===/=/==†        ',
      '           ///      |___|     //             ',
      '  ~~~~~~~ ///~~~~~~~~~~~~~~~~~~~~~~~~~ ~~~~~~',
      '  /  /  /  CAMINO DE LOS CIPRESES   /  /  /  ',
    ],
    paragraphs: [
      '«El Milagro descendió sobre Cvstodia no como bendición, sino como castigo esculpido en hierro, cera y caracteres vivientes.»',
      '«Bajo la lluvia gris del Camino de los Cipreses, el último superviviente de la Hermandad del Lamento Mudo se alza empuñando Mea Culpa. Tu voto de silencio solo terminará cuando las Tres Llagas dejen de sangrar.»',
      '«Busca a Deogracias junto al Reclinatorio Sur. Él conoce el orden de la penitencia.»',
    ],
    ctaLabel: '† ALZARSE EN PENITENCIA †',
  },

  chapter2: {
    id: 'chapter2',
    chapterTag: 'CAPÍTULO II · LLAGA OESTE',
    title: 'LÁGRIMAS DE CERA ARDIENTE',
    accentColor: '#f2c14e',
    asciiArt: [
      '            *    .   ^   .    *              ',
      '          .   \\  |  / \\  |  /   .           ',
      '       ___     @@@@@|#|*****     ___         ',
      '      |§§§|   @@@@@@|#|******   |§§§|        ',
      '      |§*§|   @@o@@@|#|***o**   |§*§|        ',
      '      |___|    @@@@:|#|:****    |___|        ',
      '               \\\\@@:|#|:**/                  ',
      '                \\\\\\=====///                  ',
      '          OSARIO DE LA FAZ DENEGRIDA         ',
    ],
    paragraphs: [
      '«La senda del sur ha sido purgada con sangre y acero. Deogracias señala hacia el Oeste, donde el humo de mil cirios ennegrece las catacumbas.»',
      '«Allí flota Nuestra Señora de la Faz Denegrida: mitad oro incorrupto, mitad brasa perpetua, custodiada por acólitos de cera y dos manos doradas que nunca dejan de rezar.»',
      '«Cruza la calzada oeste (o usa el Mapa [TAB]) y extingue su llanto ardiente.»',
    ],
    ctaLabel: '† MARCHAR HACIA EL OSARIO †',
  },

  chapter3: {
    id: 'chapter3',
    chapterTag: 'CAPÍTULO III · LLAGA ESTE',
    title: 'EL CLAMOR DE LAS RAÍCES',
    accentColor: '#d94848',
    asciiArt: [
      '        ____                     ____        ',
      '      /#####\\      .  ^  .      /#####\\      ',
      '     |##/  \\#\\   /##(o o)##\\   /#/  \\##|     ',
      '      \\#\\   \\#\\__|###(_)###|__/#/   /#/      ',
      '       \\#\\     /##~†#####†~##\\     /#/       ',
      '       /###\\  |###\\###*###/###|  /###\\       ',
      '      |#####| |####\\#####/####| |#####|      ',
      '       \\###/   |###||   ||###|   \\###/       ',
      '         JARDÍN DE LAS ESPINAS PÉTREAS       ',
    ],
    paragraphs: [
      '«La Primera Llaga ha sido sellada. Desde el Este llega un estruendo sordo que hace temblar los cimientos del Puente del Calvario.»',
      '«En el Jardín de las Espinas Pétreas, el sanador Tirso aguarda ante el coliseo devorado por zarzas vivas. Más allá ruge Ten Piedad, el coloso astado cuya súplica se convirtió en furia ciega.»',
      '«Habla con Tirso al Este para recibir el bálsamo de Albero y derriba al coloso.»',
    ],
    ctaLabel: '† AVANZAR AL JARDÍN DE ESPINAS †',
  },

  chapter4: {
    id: 'chapter4',
    chapterTag: 'CAPÍTULO IV · LLAGA NORTE',
    title: 'EL SERAFÍN DEL INCENSARIO',
    accentColor: '#ff6b4a',
    asciiArt: [
      '    ^  ^  ^      *  †  *      ^  ^  ^        ',
      '   /|\\/|\\/|\\   \\  /WWW\\  /   /|\\/|\\/|\\       ',
      '  /##V##V##V\\___\\( o o )/___/V##V##V##\\      ',
      '  \\###VVV####\\===|##*##|===/####VVV###/      ',
      '   \\##VV###/  \\==|##†##|==/  \\###VV##/       ',
      '               \\=|#####|=/                   ',
      '                   |§|                       ',
      '                  (*†*)                      ',
      '             ATRIO DEL MILAGRO               ',
    ],
    paragraphs: [
      '«Dos Llagas yacen cerradas; las espinas y la cera callan al fin. Solo el cielo sobre la catedral en ruinas sigue ardiendo.»',
      '«En el Atrio del Milagro, el Serafín del Milagro despliega sus alas de hueso y carmesí sobre la roseta de piedra. En su pecho late el incensario mayor que sostiene la maldición.»',
      '«Alza tu Mea Culpa junto a la Hermandad y quebranta al Dragón Penitente.»',
    ],
    ctaLabel: '† ENTRAR AL ATRIO DEL MILAGRO †',
  },

  chapter5: {
    id: 'chapter5',
    chapterTag: 'CAPÍTULO V · CLÍMAX FINAL',
    title: 'ESCRIBAR, EL HIJO DEL MILAGRO',
    accentColor: '#ffe082',
    asciiArt: [
      '         |          *†*          |           ',
      '        -+-       /@@@@@\\       -+-          ',
      '         |       | o _ o |       |           ',
      '         |    ___\\=======/___    |           ',
      '         v   /@@@|   †   |@@@\\   v           ',
      '             |VVV|  -†-  |VVV|               ',
      '             |VVV|   |   |VVV|               ',
      '             /VVV|   |   |VVV\\               ',
      '       EL ÚLTIMO HIJO DEL MILAGRO            ',
    ],
    paragraphs: [
      '«Con las Tres Llagas rotas, las nubes sobre el Atrio se desgarran en oro y sangre. De entre la ceniza desciende Su Santidad Escribar, rodeado por cuatro espadas ardientes.»',
      '«"Mi penitencia no ha terminado, hermano mudo. El Milagro me concedió el fuego eterno; ven y prueba si tu culpa pesa más que mi corona."»',
      '«Este es el juicio definitivo por el destino de Cvstodia.»',
    ],
    ctaLabel: '† ENFRENTAR A ESCRIBAR †',
  },

  ending_grace: {
    id: 'ending_grace',
    chapterTag: 'EPÍLOGO · FINAL VERDADERO (GRACIA)',
    title: 'EL SILENCIO DEL MILAGRO',
    accentColor: '#f7de94',
    asciiArt: [
      '        .    *      †      *    .            ',
      '          .   \\     |     /   .              ',
      '        *  ---  ----+----  ---  *            ',
      '          .   /     |     \\   .              ',
      '               .   /^\\   .                   ',
      '                  /###\\                      ',
      '            ~~~~~|  §  |~~~~~                ',
      '        LA LLUVIA DE CENIZA HA CESADO        ',
      '           PENITENCIA CUMPLIDA †             ',
    ],
    paragraphs: [
      '«Al caer Su Santidad Escribar, las cuatro espadas sagradas se disuelven en chispas silenciosas. La lluvia sobre los cipreses se detiene por primera vez en cien años.»',
      '«Porque elegiste la Gracia sobre el tormento, el Milagro retira su mano de hierro de Cvstodia. Clavas a Mea Culpa en el centro de la roseta catedralicia; tu armadura resplandece ahora en el metal supremo del Milagro.»',
      '«Solemne y libre, el Penitente cierra los ojos. La culpa ha sido perdonada.»',
    ],
    ctaLabel: '† CONTINUAR EN MODO LIBRE / NG+ †',
  },

  ending_torment: {
    id: 'ending_torment',
    chapterTag: 'EPÍLOGO · FINAL DE TORMENTO (ASCENSIÓN)',
    title: 'EL NUEVO TRONO DE CENIZA',
    accentColor: '#ff5252',
    asciiArt: [
      '              *   †   §   †   *              ',
      '            *    /@@@@@@@\\    *              ',
      '           †    /~†@@@@@†~\\    †             ',
      '               |  *  _  *  |                 ',
      '           ====\\___________/====             ',
      '          /  ###   | † |   ###  \\            ',
      '         /// BBB   | | |   BBB \\\\\\           ',
      '       CORONADO EN FUEGO Y CARACTERES        ',
      '           SEÑOR DE CVSTODIA †               ',
    ],
    paragraphs: [
      '«Al desplomarse Escribar, la llama que consumiste en el Osario y en el Atrio responde a tu llamado. El trono vacío de ceniza no permanece desierto.»',
      '«Asciendes los peldaños con Mea Culpa ardiendo en sangre dorada. La aureola del Milagro se posa sobre tu capirote y las campanas de toda Cvstodia tañen a la vez ante su nuevo soberano.»',
      '«El Milagro no ha muerto: ahora lleva tu silencio y tu filo.»',
    ],
    ctaLabel: '† REINAR EN MODO LIBRE / NG+ †',
  },
};

export const STORY_CHOICES: Record<'wax_choice' | 'censer_choice', StoryChoiceModalData> = {
  wax_choice: {
    id: 'wax_choice',
    chapterTag: 'ELECCIÓN PENITENTE I · OSARIO',
    title: 'ANTE LA MÁSCARA PARTIDA',
    prompt:
      'Nuestra Señora de la Faz Denegrida se deshace en oro fundido ante tus pies. Entre los restos aún arde una chispa viva de su penitencia. ¿Qué harás con su legado?',
    asciiArt: [
      '         .  *  @@@@@|#|*****  *  .         ',
      '               @@o@@|#|**o**               ',
      '                \\@@:|#|:**/                ',
    ],
    options: [
      {
        id: 'grace',
        label: 'Absolver su Culpa',
        pathTag: 'CAMINO DE LA GRACIA',
        description: 'Rezas en silencio para apagar su dolor y consagrar sus lágrimas en bálsamo.',
        rewardText: '+1 Matraz Biliar Máximo · +25% Regeneración de Fervor',
      },
      {
        id: 'torment',
        label: 'Consumir su Brasa',
        pathTag: 'CAMINO DEL TORMENTO',
        description: 'Templas la hoja de Mea Culpa directamente en el oro ardiente de su máscara.',
        rewardText: '+20% Daño Permanente · +2000 Lágrimas de Enmienda',
      },
    ],
  },

  censer_choice: {
    id: 'censer_choice',
    chapterTag: 'ELECCIÓN PENITENTE II · ATRIO',
    title: 'EL INCENSARIO MAYOR DEL SERAFÍN',
    prompt:
      'El pecho costal del Serafín se abre revelando el incensario dorado que alimenta las tormentas de Cvstodia. El cielo espera tu veredicto antes del descenso final de Escribar.',
    asciiArt: [
      '              \\   \\  |§|  /   /              ',
      '               === (*†††*) ===               ',
      '                  \\  ***  /                  ',
    ],
    options: [
      {
        id: 'grace',
        label: 'Extinguir el Incensario',
        pathTag: 'CAMINO DE LA GRACIA',
        description: 'Sofocas las brasas malditas, despejando la lluvia de sangre en ceniza dorada.',
        rewardText: '+420 Vitalidad Máxima · Clima Vigilia de Brasas',
      },
      {
        id: 'torment',
        label: 'Empuñar el Fuego del Milagro',
        pathTag: 'CAMINO DEL TORMENTO',
        description: 'Haces arder tus venas con la llama del Serafín para desafiar el trono de Escribar.',
        rewardText: '+22% Daño · +15% Probabilidad Crítica · Tormenta de Sangre',
      },
    ],
  },
};

export function getStoryObjective(
  step: StoryStepId,
  cypressPurgedCount: number
): StoryObjectiveInfo {
  switch (step) {
    case 'ch1_talk_deogracias':
      return {
        chapterNum: 1,
        chapterName: 'Cap. I · Despertar entre Cipreses',
        objectiveText: 'Habla con Deogracias junto al Reclinatorio Sur [E]',
        hintText: 'Acércate a Deogracias a la izquierda del camino y pulsa [E].',
        targetX: -14.5,
        targetZ: 106.0,
        targetZone: 'cypress_road',
        targetGlyph: '?',
      };
    case 'ch1_purge_cypress':
      return {
        chapterNum: 1,
        chapterName: 'Cap. I · Despertar entre Cipreses',
        objectiveText: `Purga a los Flagelantes del camino (${Math.min(3, cypressPurgedCount)}/3)`,
        hintText: 'Avanza al norte por el Camino de los Cipreses y derrota a los 3 Flagelantes.',
        targetX: 0,
        targetZ: 84.0,
        targetZone: 'cypress_road',
        targetGlyph: '†',
      };
    case 'ch2_defeat_charred_lady':
      return {
        chapterNum: 2,
        chapterName: 'Cap. II · Lágrimas de Cera',
        objectiveText: 'Vence a Nuestra Señora de la Faz Denegrida (Oeste)',
        hintText: 'Cruza la Encrucijada hacia el Osario del Oeste (o usa Mapa [TAB]).',
        targetX: -126,
        targetZ: -6,
        targetZone: 'ossuary',
        targetGlyph: '†',
      };
    case 'ch2_choice_wax':
      return {
        chapterNum: 2,
        chapterName: 'Cap. II · Lágrimas de Cera',
        objectiveText: 'Decide el destino de la Máscara Partida (clic aquí)',
        hintText: 'Elige tu camino penitente entre Gracia y Tormento.',
        targetX: -126,
        targetZ: -6,
        targetZone: 'ossuary',
        targetGlyph: '§',
      };
    case 'ch3_talk_tirso':
      return {
        chapterNum: 3,
        chapterName: 'Cap. III · El Clamor de las Raíces',
        objectiveText: 'Habla con Tirso en el Jardín de las Espinas (Este) [E]',
        hintText: 'Viaja al Jardín de las Espinas Pétreas al Este (o Mapa [TAB]).',
        targetX: 62.0,
        targetZ: 10.0,
        targetZone: 'thorn_garden',
        targetGlyph: '?',
      };
    case 'ch3_defeat_ten_piedad':
      return {
        chapterNum: 3,
        chapterName: 'Cap. III · El Clamor de las Raíces',
        objectiveText: 'Derrota a Ten Piedad de las Espinas (Coliseo Este)',
        hintText: 'Adéntrate hacia el Este profundo en el Coliseo de Espinas.',
        targetX: 126,
        targetZ: -6,
        targetZone: 'thorn_garden',
        targetGlyph: '†',
      };
    case 'ch4_defeat_seraph':
      return {
        chapterNum: 4,
        chapterName: 'Cap. IV · El Serafín del Incensario',
        objectiveText: 'Abate al Serafín del Milagro en el Atrio (Norte)',
        hintText: 'Recorre la Calzada Real hacia el Norte hasta el Atrio (o Mapa [TAB]).',
        targetX: 0,
        targetZ: -96,
        targetZone: 'atrio',
        targetGlyph: '†',
      };
    case 'ch4_choice_censer':
      return {
        chapterNum: 4,
        chapterName: 'Cap. IV · El Serafín del Incensario',
        objectiveText: 'Dicta tu veredicto sobre el Incensario Mayor (clic aquí)',
        hintText: 'Elige entre Gracia o Tormento para invocar a Escribar.',
        targetX: 0,
        targetZ: -96,
        targetZone: 'atrio',
        targetGlyph: '§',
      };
    case 'ch5_defeat_escribar':
      return {
        chapterNum: 5,
        chapterName: 'Cap. V · El Trono de Ceniza',
        objectiveText: 'Vence a ESCRIBAR, Hijo del Milagro (Atrio Norte)',
        hintText: 'Enfrenta al Pontífice Supremo en la roseta del Atrio del Milagro.',
        targetX: 0,
        targetZ: -96,
        targetZone: 'atrio',
        targetGlyph: '†',
      };
    case 'ch6_completed':
      return {
        chapterNum: 6,
        chapterName: 'Epílogo · Penitencia Cumplida',
        objectiveText: 'Cvstodia es tuya · Explora mazmorras, cofres y reliquias',
        hintText: 'Explora la Cripta SW, el Claustro SE, el Códice [L] o repite jefes.',
        targetX: -10,
        targetZ: 16,
        targetZone: 'crossroads',
        targetGlyph: '§',
      };
  }
}
