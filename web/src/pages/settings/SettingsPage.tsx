import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { Building2, Settings2, Users, Bell, CreditCard, ShieldCheck, Calendar, MapPin } from 'lucide-react';

const SETTINGS_ITEMS = [
  {
    title: 'Business Profile',
    description: 'Manage your business information and contact details',
    icon: <Building2 className="w-5 h-5 text-indigo-600" />,
    path: '/settings/profile',
  },
  {
    title: 'Locations',
    description: 'Manage your branches, service areas and assign staff per location',
    icon: <MapPin className="w-5 h-5 text-indigo-600" />,
    path: '/settings/locations',
  },
  {
    title: 'Trade Configuration',
    description: 'Customize job types, services, and invoice items',
    icon: <Settings2 className="w-5 h-5 text-indigo-600" />,
    path: '/settings/trade-config',
  },
  {
    title: 'Team Members',
    description: 'Add and manage team members and their permissions',
    icon: <Users className="w-5 h-5 text-indigo-600" />,
    path: '/settings/team',
    comingSoon: true,
  },
  {
    title: 'Notifications',
    description: 'Configure email and push notification preferences',
    icon: <Bell className="w-5 h-5 text-indigo-600" />,
    path: '/settings/notifications',
  },
  {
    title: 'Booking Widget',
    description: 'Manage your public booking page and availability',
    icon: <Calendar className="w-5 h-5 text-indigo-600" />,
    path: '/settings/booking',
  },
  {
    title: 'Billing & Subscription',
    description: 'Manage your subscription plan and payment methods',
    icon: <CreditCard className="w-5 h-5 text-indigo-600" />,
    path: '/settings/billing',
  },
  {
    title: 'Security',
    description: 'Manage your password and two-factor authentication',
    icon: <ShieldCheck className="w-5 h-5 text-indigo-600" />,
    path: '/settings/security',
    comingSoon: true,
  },
];

export default function SettingsPage() {
  const { user, business, logout } = useAuthStore();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your business preferences and account settings</p>
        </div>
        <Button variant="secondary" size="sm" onClick={logout}>
          Sign Out
        </Button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">General</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {SETTINGS_ITEMS.map((item) => (
            <div key={item.path} className="px-6 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-lg">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">{item.title}</h3>
                    {item.comingSoon && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
                        Coming soon
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                </div>
                {!item.comingSoon && (
                  <Link to={item.path} className="ml-4 flex-shrink-0">
                    <Button variant="ghost" size="sm">
                      Edit
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">Business Information</h2>
        </div>
        <div className="px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
              {business?.name?.charAt(0).toUpperCase() || 'B'}
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-800">{business?.name || 'Business Name'}</h3>
              <p className="text-sm text-slate-500">
                {business?.tradeType ? business.tradeType.charAt(0).toUpperCase() + business.tradeType.slice(1) : 'Trade Type'} •{' '}
                {user?.email || 'No email set'}
              </p>
            </div>
            <Link to="/settings/profile">
              <Button variant="ghost" size="sm">
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}