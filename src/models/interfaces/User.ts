// src/models/interfaces/User.ts
import type { Role } from "./Role";
import type { components } from "../../api/schema";
export interface User {
    id: number;
    username: string;
    phoneNumber: string;
    email: string;
    createdAt: string;
    updatedAt: string;
    firstName: string;
    lastName: string;
    roles: Role[];
    image_url?: string;
    client_id?: string; 
    /** Acting (or listed) in a tenant that is not the account's home one. */
    is_guest?: boolean;
    // Add any other fields returned by your backend for the user
}

/** A user as listed by GET /users: the legacy `User` plus the account status from the generated schema. */
export type UserWithStatus = User & Pick<components['schemas']['UserWithRoles'], 'is_active'>;

export interface AuthResponse {
    jwt: string;
    user: User;
}

export interface ForgotPasswordResponse {
    message: string;
}

// Define the AuthState for Redux
export interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    loading: boolean;
    error: string | null;
  }