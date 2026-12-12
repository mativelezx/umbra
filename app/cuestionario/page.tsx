import type { Metadata } from 'next';
import { OnDeviceQuestionnaire } from '@/components/assessment/OnDeviceQuestionnaire';

export const metadata: Metadata = {
  title: 'Cuestionario sin cuenta',
  description: 'Respondé las 30 frases del BFI-2-S. Revisá cómo se calcula cada promedio sin enviar tus respuestas a Umbra.',
};

export default function QuestionnairePage() {
  return <OnDeviceQuestionnaire />;
}
