import { env } from '../../config/env.js';
import { realtime } from '../../realtime/index.js';
import { HttpError, orNotFound } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { anomaliesService } from '../anomalies/service.js';
import { aiClient } from './aiClient.js';
import { predictionsRepo } from './repository.js';

let running: Promise<void> | null = null;

async function analyze() {
  const result = await aiClient.analyze();
  await predictionsRepo.replaceAll(result.predictions, {
    generated_at: result.generated_at,
    model_version: result.model?.version ?? null,
    data_source: result.model?.data_source ?? null,
  });
  await anomaliesService.sync(result.anomalies);
  realtime.emitPredictions({ generated_at: result.generated_at, count: result.predictions.length });
}

export const predictionsService = {
  list: () => predictionsRepo.list(),
  async getByBin(binId: string) {
    return orNotFound(await predictionsRepo.getByBin(binId), 'Aucune prédiction pour ce bac.');
  },
  async summary() {
    const items = await predictionsRepo.list();
    const count = (r: string) => items.filter((p) => p.recommendation === r).length;
    return {
      generated_at: items[0]?.generated_at ?? null,
      bins: items.length,
      predicted: items.filter((p) => p.method).length,
      now: count('NOW'),
      today: count('TODAY'),
      tomorrow: count('TOMORROW'),
    };
  },
  model: () => aiClient.model(),
  /** Relance l'analyse ; deux demandes simultanees partagent le meme calcul. */
  refresh() {
    running ??= analyze().finally(() => {
      running = null;
    });
    return running;
  },
  async train(source: string) {
    const info = await aiClient.train(source);
    await predictionsRepo.saveModel(info);
    await this.refresh();
    return info;
  },
  /** Analyse periodique. Un service IA arrete ne gene pas le reste de l'application. */
  startSchedule(): () => void {
    if (!env.AI_SERVICE_URL || env.AI_REFRESH_MINUTES === 0) return () => {};
    let reachable = true;
    let timer: NodeJS.Timeout;
    let stopped = false;
    const run = async () => {
      try {
        await this.refresh();
        if (!reachable) logger.info('Service IA de nouveau disponible');
        reachable = true;
      } catch (e) {
        // Un seul avertissement par coupure, pas un par tentative.
        if (reachable || !(e instanceof HttpError)) logger.warn(`Analyse IA impossible : ${(e as Error).message}`);
        reachable = false;
      }
      // Service pas encore demarre ou coupe : on reessaie vite.
      if (!stopped) timer = setTimeout(run, (reachable ? env.AI_REFRESH_MINUTES : 1) * 60_000);
    };
    void run();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  },
};
