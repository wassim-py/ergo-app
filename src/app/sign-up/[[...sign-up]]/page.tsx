import React from 'react';
import { AuthPortalShell } from '@/components/auth/AuthPortalShell';

export default function SignUpCatchAllPage() {
  return <AuthPortalShell mode="sign-up" authPath="/sign-up" />;
}
