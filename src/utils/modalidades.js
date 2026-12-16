import { Dumbbell, Flame, Users, Swords, Zap, HeartPulse } from 'lucide-react'

export const ICONES_MODALIDADE = [
  { id: 'halter', rotulo: 'Halter', icone: Dumbbell },
  { id: 'fogo', rotulo: 'Fogo / Cardio', icone: Flame },
  { id: 'grupo', rotulo: 'Grupo / Coletivas', icone: Users },
  { id: 'luta', rotulo: 'Luta / Boxe', icone: Swords },
  { id: 'funcional', rotulo: 'Funcional', icone: Zap },
  { id: 'pilates', rotulo: 'Pilates / Yoga', icone: HeartPulse }
]

export function obterIconeModalidade(id) {
  return ICONES_MODALIDADE.find((item) => item.id === id)?.icone || Dumbbell
}
