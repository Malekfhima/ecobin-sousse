import { realtime } from '../../realtime/index.js';
import { orNotFound } from '../../utils/errors.js';
import { authRepo } from '../auth/repository.js';
import { binsRepo } from '../bins/repository.js';
import { notificationsService } from '../notifications/service.js';
import { reportsRepo, type NewReport } from './repository.js';

const STATUS_MESSAGES: Record<string, string> = {
  RECEIVED: 'Votre signalement a bien été reçu.',
  IN_PROGRESS: 'Votre signalement est en cours de traitement.',
  RESOLVED: 'Votre signalement a été résolu. Merci !',
};

export const reportsService = {
  async create(data: NewReport) {
    if (data.bin_id) orNotFound(await binsRepo.getById(data.bin_id), 'Bac introuvable.');
    const report = await reportsRepo.create(data);
    realtime.emitReportNew(report);
    return report;
  },
  mine: (userId: string) => reportsRepo.listMine(userId),
  async all() {
    const reports = await reportsRepo.listAll();
    const users = await authRepo.findByIds([...new Set(reports.flatMap((r) => (r.user_id ? [r.user_id] : [])))]);
    return reports.map((r) => ({ ...r, author_name: (r.user_id && users.get(r.user_id)?.name) || null }));
  },
  async updateStatus(id: string, status: string) {
    const report = orNotFound(await reportsRepo.updateStatus(id, status), 'Signalement introuvable.');
    if (report.user_id) {
      await notificationsService.create({
        user_id: report.user_id,
        type: 'REPORT_STATUS',
        title: `Signalement ${report.tracking_number}`,
        body: STATUS_MESSAGES[status],
      });
    }
    return report;
  },
};
