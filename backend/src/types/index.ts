export type Role = 'admin' | 'driver' | 'citizen';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  /** Version des sessions du compte ; absente des anciens jetons (= 0). */
  v?: number;
}

export interface ApiError {
  error: { code: string; message: string };
}