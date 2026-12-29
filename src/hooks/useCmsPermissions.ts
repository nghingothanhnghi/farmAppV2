// src/hooks/useCmsPermissions.ts
// UI-only mirror of the CMS permission matrix (FRONTEND_GUIDE §4).
// The backend remains the source of truth and answers 403; this only hides/disables actions.
//   cms.content.edit  = editor (admin, moderator)
//   cms.content.admin = admin
import { useCallback } from "react";
import { useAuth } from "../contexts/authContext";

export const useCmsPermissions = () => {
    const { user, can } = useAuth();
    const isEditor = can("cms.content.edit");
    const isAdmin = can("cms.content.admin");

    const isOwner = useCallback(
        (ownerId?: number | null) => !!user && ownerId != null && user.id === ownerId,
        [user]
    );

    /** Update / delete / publish / archive / schedule: own posts or any post for editors. */
    const canManagePost = useCallback(
        (post: { author?: { id: number } | null }) => isEditor || isOwner(post.author?.id),
        [isEditor, isOwner]
    );

    /** Edit alt text / delete: own uploads or anything for editors. */
    const canManageMedia = useCallback(
        (media: { uploaded_by_id?: number | null }) => isEditor || isOwner(media.uploaded_by_id),
        [isEditor, isOwner]
    );

    return {
        isEditor,
        isAdmin,
        canManagePost,
        canManageMedia,
        /** Category / tag create + update */
        canEditTaxonomy: isEditor,
        /** Category / tag delete */
        canDeleteTaxonomy: isAdmin,
        /** Menu + menu item create / update / item delete */
        canEditMenus: isEditor,
        /** Menu delete */
        canDeleteMenu: isAdmin,
    };
};
