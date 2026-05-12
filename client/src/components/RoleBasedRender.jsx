import React from 'react'
import { useAuth } from '../contexts/AuthContext'

// Renders children only if user has the specified role
export const IfRole = ({ roles, children}) => {
    const { hasRole } = useAuth()
    if(!hasRole(roles)) return null;
    return children
};
// Renders children only if user has the specified permission
export const IfPermission = ({permission, children})=>{
    const {hasPermission} = useAuth();
    if(!hasPermission(permission)) return null;
    return children;
}
// Renders children only if user is admin
export const AdminOnly = ({children})=>{
    const {isAdmin} = useAuth();
    if(!isAdmin) return null;
    return children;
};

// Renders children only if user can submit bids

export const BidderOnly = ({children})=>{
    const {isBidder} = useAuth();
    if(!isBidder) return null;
    return children;
}