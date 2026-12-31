import { useState } from 'react';
import { PixelButton, PixelPanel } from './PixelUI';

const KEY = 'calice_onboarded_v1';

export function hasOnboarded(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

export function Onboarding() {
  const [dismissed, setDismissed] = useState(hasOnboarded);
  if (dismissed) return null;
  const close = () => {
    try {
      window.localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <PixelPanel variant="gold" className="w-full max-w-lg p-5 space-y-3">
        <h2 className="font-pixel text-sm uppercase tracking-wider text-amber-400">
          Bem-vindo ao Terreiro
        </h2>
        <ul className="space-y-2 text-[12px] leading-snug text-[#e8dcc8]">
          <li>
            <strong className="text-amber-300">⚔ Batalha por turnos:</strong> escolha um Guardião e
            entre na mata. O piloto automático luta por você; desligue em Configurações para jogar
            manualmente.
          </li>
          <li>
            <strong className="text-amber-300">🏺 Cálice Marajoara:</strong> ao vencer uma onda,
            derrame esferas no tabuleiro de pinos. Mire, solte e colete nos baldes para multiplicar
            Ouro e Esferas.
          </li>
          <li>
            <strong className="text-amber-300">🔥 Febre & Supremo:</strong> acertos enchem a Febre do
            Cálice e a carga do Golpe Supremo (100% = automático).
          </li>
          <li>
            <strong className="text-amber-300">⚙ Configurações:</strong> volume, velocidade,
            auto-turno, daltonismo e tremor de tela ficam no botão de engrenagem no topo.
          </li>
        </ul>
        <PixelButton variant="gold" className="w-full" onClick={close}>
          Entendi — começar
        </PixelButton>
      </PixelPanel>
    </div>
  );
}
