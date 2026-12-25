export type Role = 'admin' | 'driver' | 'citizen';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface ApiError {
  error: { code: string; message: string };
}