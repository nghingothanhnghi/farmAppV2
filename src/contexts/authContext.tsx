// src/contexts/authContext.tsx
// This file manages user authentication state and provides methods for login, logout, and fetching user data
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Role } from '../models/interfaces/Role';
import type { User } from '../models/interfaces/User';
import type { Tenant } from '../models/interfaces/Tenant';
import * as authService from '../services/authService';
import { getMyTenant } from '../services/tenantService';
import { getMyPermissions, switchTenant as requestTenantSwitch } from '../services/tenantContextService';
import { selectedTenantOf } from '../utils/jwt';
import { isJwtExpired } from '../utils/jwt';
import { extractOAuthTokenFromHash, clearOAuthHash } from '../utils/oauth';
import {
    setUnauthorizedHandler,
    setTenantSuspendedHandler,
    setModuleDisabledHandler,
} from '../api/client';

export const MODULE_NOT_ENABLED_PATH = '/module-not-enabled';

interface AuthContextType {
    user: User | null;
    token: string | null;
    roles: Role[];
    loading: boolean;
    isAuthenticated: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
    getUser: () => Promise<void>;
    showLoginModal: boolean;
    setShowLoginModal: (open: boolean) => void;
    /** The caller's tenant (`GET /tenants/me`); null while logged out or if it could not be loaded. */
    tenant: Tenant | null;
    refreshTenant: () => Promise<void>;
    isSuperAdmin: boolean;
    /** UI check for a permission in the selected tenant (`GET /roles/my/permissions`). The server is the gate. */
    can: (permission: string) => boolean;
    /** Act in another of the caller's tenants. Reloads the app so no data of the old one stays on screen. */
    switchTenant: (clientId: string) => Promise<void>;
    /** True when the tenant has the business module switched on. super_admin sees everything. */
    hasModule: (module: string) => boolean;
    /** Set by the apiClient interceptor on 403 "This tenant is suspended". */
    tenantSuspended: boolean;
    dismissTenantSuspended: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [roles, setRoles] = useState<Role[]>([]);
    const [tenant, setTenant] = useState<Tenant | null>(null);
    const [permissions, setPermissions] = useState<string[]>([]);
    const [tenantSuspended, setTenantSuspended] = useState(false);
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [showLoginModal, setShowLoginModal] = useState(false);

    // 🟢 NEW: pick up the token dropped in the URL hash by the OAuth callback
    useEffect(() => {
        const oauthToken = extractOAuthTokenFromHash();
        if (oauthToken) {
            localStorage.setItem('token', oauthToken);
            setToken(oauthToken);
            clearOAuthHash();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (token) {
            if (isJwtExpired(token)) {
                logout();
                setShowLoginModal(true); // 🟢 trigger login modal immediately
            } else {
                getUser();
            }
        } else {
            setLoading(false);
        }
    }, [token]);

    // 👇 NEW: whenever the backend responds 401 (expired/invalid token),
    // log the user out and pop the login modal — regardless of what
    // screen or action triggered the request.
    useEffect(() => {
        setUnauthorizedHandler(() => {
            logout();
        });
        return () => setUnauthorizedHandler(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    // 👇 Tenant suspended (403): drop the session and show the suspended screen. No login modal,
    // it would sit on top of the explanation.
    useEffect(() => {
        setTenantSuspendedHandler(() => {
            authService.logout();
            setToken(null);
            setUser(null);
            setRoles([]);
            setPermissions([]);
            setTenant(null);
            setShowLoginModal(false);
            setTenantSuspended(true);
        });
        return () => setTenantSuspendedHandler(null);
    }, []);

    // 👇 Module not enabled (403): friendly page instead of a broken screen.
    useEffect(() => {
        setModuleDisabledHandler(() => {
            if (window.location.pathname !== MODULE_NOT_ENABLED_PATH) {
                navigate(MODULE_NOT_ENABLED_PATH);
            }
        });
        return () => setModuleDisabledHandler(null);
    }, [navigate]);

    const login = async (username: string, password: string) => {
        const accessToken = await authService.login(username, password);
        localStorage.setItem('token', accessToken);
        setToken(accessToken);
        await getUser();
    };

    const logout = () => {
        authService.logout();
        setToken(null);
        setUser(null);
        setRoles([]);
        setPermissions([]);
        setTenant(null);
        setShowLoginModal(true); // 🟢 open login modal on manual or forced logout
    };

    const refreshTenant = useCallback(async () => {
        try {
            setTenant(await getMyTenant());
        } catch {
            // Not fatal: the server enforces modules anyway. Without a tenant the UI shows everything
            // rather than locking the user out on a transient error.
            setTenant(null);
        }
    }, []);

    const dismissTenantSuspended = () => {
        setTenantSuspended(false);
        setShowLoginModal(true);
        navigate('/');
    };

    const getUser = async () => {
        try {
            const userData = await authService.getCurrentUser();
            // /auth/me now includes `roles`; only fall back to the extra
            // request for backends that don't return them yet.
            // An empty list is a valid answer: a member can hold no role in the selected tenant.
            const userRoles = Array.isArray(userData.roles)
                ? userData.roles
                : await authService.getUserRoles(userData.id);
            // Load the tenant BEFORE publishing the user: `hasModule` answers true while the tenant
            // is unknown, so module-gated loading must not see an authenticated user without it.
            const [, granted] = await Promise.all([
                refreshTenant(),
                // Not fatal: without it restricted pages stay hidden; the server enforces them anyway.
                getMyPermissions().catch(() => [] as string[]),
            ]);
            setPermissions(granted);
            setRoles(userRoles);
            setUser(userData);
        } catch (error) {
            logout(); // token might be invalid or expired
        } finally {
            setLoading(false);
        }
    };

    const isSuperAdmin = roles.some((r) => r?.name?.toLowerCase() === 'super_admin');
    const hasModule = (module: string) =>
        isSuperAdmin || !tenant || (tenant.modules ?? []).includes(module);
    const can = useCallback(
        (permission: string) => isSuperAdmin || permissions.includes(permission),
        [isSuperAdmin, permissions],
    );

    const switchTenant = async (clientId: string) => {
        const accessToken = await requestTenantSwitch(clientId);
        localStorage.setItem('token', accessToken);
        window.location.assign('/tenant');
    };

    // Another browser tab switched tenant or account. This tab's next request would use that token,
    // so reload rather than show one tenant's data while writing to another.
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === 'token' && e.oldValue && e.newValue
                && selectedTenantOf(e.oldValue) !== selectedTenantOf(e.newValue)) {
                window.location.reload();
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                roles,
                loading,
                isAuthenticated: !!user,
                login,
                logout,
                getUser,
                showLoginModal,
                setShowLoginModal,
                tenant,
                refreshTenant,
                isSuperAdmin,
                can,
                switchTenant,
                hasModule,
                tenantSuspended,
                dismissTenantSuspended,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
