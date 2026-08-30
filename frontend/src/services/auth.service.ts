/**
 * Auth service.
 *
 * The one genuinely surprising thing about this backend: `POST /auth/login`
 * is declared with FastAPI's `OAuth2PasswordRequestForm`, so it accepts
 * `application/x-www-form-urlencoded` — NOT JSON — and the field is called
 * `username` even though it holds the user's email. `POST /auth/register`
 * is ordinary JSON. Getting this wrong yields a confusing 422.
 */
import { get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  LoginCredentials,
  Token,
  UserOut,
  UserRegisterPayload,
} from '@/types/api';

export async function login(credentials: LoginCredentials): Promise<Token> {
  const form = new URLSearchParams();
  form.append('username', credentials.email); // email goes in `username`
  form.append('password', credentials.password);

  return post<Token>(endpoints.auth.login, form);
}

export async function register(
  payload: UserRegisterPayload,
): Promise<Token> {
  return post<Token>(endpoints.auth.register, {
    email: payload.email,
    password: payload.password,
    full_name: payload.full_name,
    role: payload.role,
    department: payload.department ?? null,
    semester: payload.semester ?? null,
  });
}

export async function fetchCurrentUser(): Promise<UserOut> {
  return get<UserOut>(endpoints.auth.me);
}

/**
 * There is no logout endpoint — the JWT is stateless and the backend keeps no
 * server-side session or denylist. Signing out is therefore purely a client
 * concern (discard the token); AuthContext handles it.
 */
