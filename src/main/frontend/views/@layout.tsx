import React, { useEffect } from 'react';
import { Outlet } from 'react-router';
import { ClerkProvider, useAuth } from '@clerk/react';
import { registerClerkTokenGetter } from '../utils/clerkClientBridge';
import '../styles.css';

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

const ClerkAuthBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getToken, isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn) {
      registerClerkTokenGetter(() => getToken());
    } else {
      registerClerkTokenGetter(null);
    }
    return () => {
      registerClerkTokenGetter(null);
    };
  }, [getToken, isSignedIn]);

  return <>{children}</>;
};

export default function MainLayout() {
  if (!CLERK_PUBLISHABLE_KEY) {
    return <Outlet />;
  }

  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      appearance={{ options: { socialButtonsVariant: 'blockButton' } }}
    >
      <ClerkAuthBridge>
        <Outlet />
      </ClerkAuthBridge>
    </ClerkProvider>
  );
}
