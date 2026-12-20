export type Role = 'admin' | 'driver' | 'citizen';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  driverId?: string;
}

export interface ApiError {
  error: { code: string; message: string };
}