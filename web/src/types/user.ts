export type Role = 'admin' | 'driver' | 'citizen';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}
