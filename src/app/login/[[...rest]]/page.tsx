import React from 'react';
import { AuthPortalShell } from '@/components/auth/AuthPortalShell';

export default function LoginCatchAllPage() {
  return <AuthPortalShell mode="sign-in" authPath="/login" />;
}
