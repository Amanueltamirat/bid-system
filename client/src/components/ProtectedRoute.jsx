import React from 'react'
import {Navigate, useLocation} from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import LoadingSpinner from './LoadingSpinner';

function ProtectedRoute({childern, allowedRoles, allowedPermissions}) {
  
    const { user, loading, hasRole, hasPemission} = useAuth();
  
   const location = useLocation();
    console.log('ProtectedRoute:', { user: !!user, loading, allowedRoles });


   if(loading) return <LoadingSpinner/>

//  Not logged in - redirect to login

if(!user) {
    console.log('No user, redirecting to login');
    return <Navigate to={'/login'} state={{from:location}} replace/>
}
// if(allowedPermissions){
//     const perms = Array.isArray(allowedPermissions) ? allowedPermissions : [allowedPermissions];
//     const hasAccess = perms.some(perm => hasPemission(perm));
//     if(!hasAccess) {
//         return <Navigate to ='/unauthorized' replace/>
//     }
// }
 // Check role if specified
  if (allowedRoles && allowedRoles.length > 0) {
     const hasAccess = hasRole(allowedRoles);
     console.log('Access denied, redirecting to unauthorized');
    console.log('Role check:', { userRole: user.role, allowedRoles, hasAccess }); // Debug
    
    if (!hasRole(allowedRoles)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }
    // All checks passed - render children
  console.log('Rendering protected content');
    return childern
}

export default ProtectedRoute