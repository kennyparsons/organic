import React, { createContext, useContext, useState, useEffect } from 'react';

interface OrgContextType {
  orgId: string | null;
  setOrgId: (id: string) => void;
  userId: string | null;
  setUserId: (id: string) => void;
}

const OrgContext = createContext<OrgContextType | undefined>(undefined);

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orgId, setOrgId] = useState<string | null>(localStorage.getItem('orgId'));
  const [userId, setUserId] = useState<string | null>(localStorage.getItem('userId'));

  useEffect(() => {
    if (orgId) localStorage.setItem('orgId', orgId);
    if (userId) localStorage.setItem('userId', userId);
  }, [orgId, userId]);

  return (
    <OrgContext.Provider value={{ orgId, setOrgId, userId, setUserId }}>
      {children}
    </OrgContext.Provider>
  );
};

export const useOrg = () => {
  const context = useContext(OrgContext);
  if (!context) throw new Error('useOrg must be used within an OrgProvider');
  return context;
};
