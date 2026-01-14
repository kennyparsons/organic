import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, Users, Shield, type LucideIcon } from 'lucide-react';
import { useTitle } from '../hooks/useTitle';

interface SettingsItem {
  label: string;
  description: string;
  icon: LucideIcon;
  href: string;
  color: string;
  bgColor: string;
  disabled?: boolean;
}

interface SettingsGroup {
  title: string;
  items: SettingsItem[];
}

const SettingsDashboard: React.FC = () => {
  const navigate = useNavigate();
  useTitle('Settings');

  const settingsGroups: SettingsGroup[] = [
    {
      title: 'General',
      items: [
        {
          label: 'Organizations',
          description: 'Manage your organizations and workspaces',
          icon: Building2,
          href: '/settings/organizations',
          color: 'text-blue-600',
          bgColor: 'bg-blue-100',
          disabled: false,
        },
        {
          label: 'User Management',
          description: 'Manage users and permissions',
          icon: Users,
          href: '/settings/users',
          color: 'text-purple-600',
          bgColor: 'bg-purple-100',
          disabled: false,
        },
        {
          label: 'Authentication',
          description: 'Manage SSO providers',
          icon: Shield,
          href: '/settings/auth',
          color: 'text-green-600',
          bgColor: 'bg-green-100',
          disabled: false,
        },
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Manage your account and preferences.</p>
      </div>

      <div className="space-y-8">
        {settingsGroups.map((group, groupIndex) => (
          <section key={groupIndex} className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 uppercase tracking-wider text-xs">
              {group.title}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.items.map((item, itemIndex) => (
                <div
                  key={itemIndex}
                  onClick={() => !item.disabled && navigate(item.href)}
                  className={`
                    flex items-center p-4 rounded-xl border border-gray-200 bg-white shadow-sm transition-all
                    ${item.disabled ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-md cursor-pointer hover:border-blue-300'}
                  `}
                >
                  <div className={`h-12 w-12 rounded-full flex items-center justify-center ${item.bgColor} ${item.color} mr-4`}>
                    <item.icon size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{item.label}</h3>
                    <p className="text-sm text-gray-500">{item.description}</p>
                  </div>
                  {!item.disabled && (
                    <ChevronRight size={20} className="text-gray-400" />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default SettingsDashboard;