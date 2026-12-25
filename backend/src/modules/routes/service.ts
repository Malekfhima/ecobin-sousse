import type { AuthRequest } from '../../middlewares/auth.js';
import { realtime } from '../../realtime/index.js';
import { conflict, forbidden, notFound, orNotFound } from '../../utils/errors.js';
import { alertsRepo } from '../alerts/repository.js';
import { binsRepo } from '../bins/repository.js';
import { driversRepo } from '../drivers/repository.js';
import { notificationsService } from '../notifications/service.js';
import { trucksRepo } from '../trucks/repository.js';
import { planRoute } from './planner.js';
import { routesRepo } from './repository.js';

type User = NonNullable<AuthRequest['user']>;
type Route = NonNullable<Awaited<ReturnType<typeof routesRepo.getById>>>;

const MISSING = 'Tournée introuvable.';

/** Charge la tournee en verifiant que l'utilisateur y a acces (admin ou chauffeur affecte). */
async function loadFor(id: string, user: User): Promise<Route> {
  const route = orNotFound(await routesRepo.getById(id), MISSING);
  if (user.role === 'admin') return route;
  const driver = await driversRepo.getByUserId(user.sub);
  if (!driver || driver.id !== route.driver_id) throw forbidden('Cette tournée ne vous est pas affectée.');
  return route;
}

async function setCrewStatus(route: Route, status: 'En tournée' | 'Disponible') {
  if (route.driver_id) await driversRepo.update(route.driver_id, { status });
  if (route.truck_id) await trucksRepo.update(route.truck_id, { status });
}

async function begin(route: Route): Promise<Route> {
  const started = orNotFound(await routesRepo.updateStatus(route.id, 'IN_PROGRESS'), MISSING);
  await setCrewStatus(started, 'En tournée');
  return started;
}

async function complete(route: Route): Promise<Route> {
  const finished = orNotFound(await routesRepo.updateStatus(route.id, 'FINISHED'), MISSING);
  await setCrewStatus(finished, 'Disponible');
  return finished;
}

function assertNotClosed(route: Route) {
  if (route.status === 'FINISHED' || route.status === 'CANCELLED') throw conflict('Cette tournée est déjà clôturée.');
}

export const routesService = {
  async optimize(body: { driver_id?: string; truck_id?: string; bin_ids?: string[]; preview: boolean }) {
    if (body.preview) return planRoute(body.bin_ids);

    const driver = orNotFound(await driversRepo.getById(body.driver_id!), 'Chauffeur introuvable.');
    const truck = orNotFound(await trucksRepo.getById(body.truck_id!), 'Camion introuvable.');
    if (driver.status === 'Hors service') throw conflict(`${driver.name} est hors service.`);
    if (truck.status !== 'Disponible') throw conflict(`Le camion ${truck.code} n’est pas disponible.`);
    if (await routesRepo.findActiveByDriver(driver.id, 'IN_PROGRESS')) {
      throw conflict(`${driver.name} a déjà une tournée en cours.`);
    }

    const plan = await planRoute(body.bin_ids);
    await routesRepo.cancelPlanned(driver.id); // la nouvelle tournee remplace la precedente
    const route = await routesRepo.create(plan, {
      driver_id: driver.id,
      driver_name: driver.name,
      truck_id: truck.code,
    });
    realtime.emitRouteUpdate(route);
    if (driver.user_id) {
      await notificationsService.create({
        user_id: driver.user_id,
        type: 'ROUTE_ASSIGNED',
        title: `Nouvelle tournée ${route.id}`,
        body: `${route.stops.length} bac(s), ${route.distance_km} km, camion ${truck.code}.`,
      });
    }
    return route;
  },
  get: loadFor,
  async list(user: User) {
    if (user.role === 'admin') return routesRepo.list();
    const driver = await driversRepo.getByUserId(user.sub);
    return driver ? routesRepo.list(driver.id) : [];
  },
  async today(user: User) {
    const driver = await driversRepo.getByUserId(user.sub);
    if (!driver) return null;
    return (await routesRepo.findActiveByDriver(driver.id)) ?? routesRepo.findFinishedToday(driver.id);
  },
  async start(id: string, user: User) {
    const route = await loadFor(id, user);
    assertNotClosed(route);
    if (route.status === 'IN_PROGRESS') return route;
    const started = await begin(route);
    realtime.emitRouteUpdate(started);
    return started;
  },
  async finish(id: string, user: User) {
    const route = await loadFor(id, user);
    assertNotClosed(route);
    const finished = await complete(route);
    realtime.emitRouteUpdate(finished);
    return finished;
  },
  async collect(routeId: string, binId: string, user: User) {
    let route = await loadFor(routeId, user);
    const stop = route.stops.find((s: { bin_id: string }) => s.bin_id === binId);
    if (!stop) throw notFound('Ce bac ne fait pas partie de la tournée.');
    if (stop.collected) return route; // double appui : sans effet
    assertNotClosed(route);
    if (route.status === 'PLANNED') route = await begin(route);

    route = (await routesRepo.collectStop(routeId, binId)) ?? route;
    await alertsRepo.resolveByBin(binId, ['FULL', 'FIRE']);
    const bin = await binsRepo.markEmptied(binId);
    if (bin) realtime.emitBinUpdate(bin);
    if (route.stops.every((s: { collected: boolean }) => s.collected)) route = await complete(route);
    realtime.emitRouteUpdate(route);
    realtime.emitAlertUpdate({ bin_id: binId });
    return route;
  },
};
