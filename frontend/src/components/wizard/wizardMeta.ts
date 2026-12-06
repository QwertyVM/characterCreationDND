import { WizardStepKey } from '../../types/api';

export interface WizardStepMeta {
  key: WizardStepKey;
  number: number;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  {
    key: 'class',
    number: 1,
    label: 'Clase',
    shortLabel: 'Clase',
    subtitle: 'Vocación, dado de golpe, habilidades y rasgos de Nivel 1',
  },
  {
    key: 'species',
    number: 2,
    label: 'Especie',
    shortLabel: 'Especie',
    subtitle: 'Herencia, tamaño, velocidad, linaje y dones innatos',
  },
  {
    key: 'background',
    number: 3,
    label: 'Trasfondo',
    shortLabel: 'Trasfondo',
    subtitle: 'Dote de origen, competencias, idiomas y reemplazos 2024',
  },
  {
    key: 'abilities',
    number: 4,
    label: 'Características',
    shortLabel: 'Stats',
    subtitle: 'Puntuaciones base y bonos +2/+1 o +1/+1/+1 del trasfondo',
  },
  {
    key: 'spells',
    number: 5,
    label: 'Magia',
    shortLabel: 'Magia',
    subtitle: 'Trucos, Libro de conjuros, conjuros preparados e innatos',
  },
  {
    key: 'equipment',
    number: 6,
    label: 'Equipo y Oro',
    shortLabel: 'Equipo',
    subtitle: 'Paquetes de clase y trasfondo, armas, oro y capacidad de carga',
  },
  {
    key: 'identity',
    number: 7,
    label: 'Identidad',
    shortLabel: 'Revisión',
    subtitle: 'Nombre, alineamiento, bagatela y verificación final',
  },
];

export const EMPTY_STEP_ERRORS: Record<WizardStepKey, string[]> = {
  class: [],
  species: [],
  background: [],
  abilities: [],
  spells: [],
  equipment: [],
  identity: [],
};
