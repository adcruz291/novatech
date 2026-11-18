import { UserRole } from '../users/entities/user.entity';

export interface PublicUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface LoginResponse {
  access_token: string;
  user: PublicUser;
}
