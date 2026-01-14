import React, { useState, useEffect } from 'react';
import { Users, LayoutDashboard, GitBranch, ClipboardList, Settings, LogOut, ChevronsUpDown, Check, Plus, Handshake, Network } from 'lucide-react';
import { useOrg } from '../context/OrgContext';
import { useAuth } from '../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';

interface Organization {
  id: string;
  name: string;
}

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { orgId, setOrgId } = useOrg();
  const { logout } = useAuth();
  const location = useLocation();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [isOrgMenuOpen, setIsOrgMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/organizations')
      .then(data => setOrgs(data))
      .catch(console.error);
  }, []); // Note: Won't auto-update if created in Settings without reload

  const activeOrg = orgs.find(o => o.id === orgId);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
    { icon: GitBranch, label: 'Org Chart', href: '/chart' },
    { icon: Users, label: 'People', href: '/people' },
    { icon: ClipboardList, label: 'Review Queue', href: '/requests' },
    { icon: Handshake, label: 'Partner Profile', href: '/partners' },
    { icon: Network, label: 'Graph 3D', href: '/graph' },
  ];

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col z-20">
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-2 px-2">
            <GitBranch className="text-blue-600" size={24} />
            <span className="text-xl text-gray-900 flex items-baseline">
              <span className="font-bold">Org</span>
              <span className="ml-0.5">anic</span>
            </span>
          </div>

          {/* Org Switcher */}
          <div className="relative">
            <button 
              onClick={() => setIsOrgMenuOpen(!isOrgMenuOpen)}
              className="w-full flex items-center justify-between p-2 rounded-lg border border-gray-200 hover:border-blue-400 hover:ring-1 hover:ring-blue-400 transition-all bg-gray-50"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="h-6 w-6 bg-blue-100 text-blue-700 rounded flex items-center justify-center font-bold text-xs shrink-0">
                  {activeOrg ? activeOrg.name.substring(0, 2).toUpperCase() : '??'}
                </div>
                <span className="font-medium text-sm truncate">
                  {activeOrg ? activeOrg.name : 'Select Org'}
                </span>
              </div>
              <ChevronsUpDown size={16} className="text-gray-400 shrink-0" />
            </button>

            {isOrgMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setIsOrgMenuOpen(false)} 
                />
                <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 py-1 max-h-64 overflow-auto">
                  <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Organizations
                  </div>
                  {orgs.map(org => (
                    <button
                      key={org.id}
                      onClick={() => {
                        setOrgId(org.id);
                        setIsOrgMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center justify-between group"
                    >
                      <span className={`text-sm ${org.id === orgId ? 'font-medium text-blue-600' : 'text-gray-700'}`}>
                        {org.name}
                      </span>
                      {org.id === orgId && <Check size={14} className="text-blue-600" />}
                    </button>
                  ))}
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <Link 
                      to="/settings"
                      onClick={() => setIsOrgMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-blue-600 hover:bg-gray-50"
                    >
                      <Plus size={14} />
                      Create Organization
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.label}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <item.icon size={20} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 space-y-1">
          <Link to="/settings" className="flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors">
            <Settings size={20} />
            Settings
          </Link>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
          >
            <LogOut size={20} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            {activeOrg ? (
              <>
                <div className="h-8 w-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                  {activeOrg.name.substring(0, 2).toUpperCase()}
                </div>
                <span className="font-semibold text-gray-700">{activeOrg.name}</span>
              </>
            ) : (
              <span className="text-gray-400 italic">Select an Organization</span>
            )}
          </div>
          <div className="flex items-center gap-4">
             {!orgId && (
               <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded">No Org Selected</span>
             )}
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
