/** MongoDB dedie aux tests : ni le port ni les donnees de `npm run dev`. */
export const TEST_PORT = 27019;
export const TEST_DIR = '/tmp/ecobin-test';
/** Une base par processus Vitest : les fichiers de test tournent en parallele. */
export const TEST_DB = `smartwaste_test_${process.env.VITEST_POOL_ID ?? 0}`;
export const TEST_URI = `mongodb://127.0.0.1:${TEST_PORT}/${TEST_DB}?replicaSet=rs0&directConnection=true`;
