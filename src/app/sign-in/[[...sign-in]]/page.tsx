import React from 'react';
import { AuthPortalShell } from '@/components/auth/AuthPortalShell';

export default function SignInCatchAllPage() {
  return <AuthPortalShell mode="sign-in" authPath="/sign-in" />;
}
