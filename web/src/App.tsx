import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import PeopleList from './pages/PeopleList';
import SettingsDashboard from './pages/SettingsDashboard';
import SettingsOrganizations from './pages/SettingsOrganizations';
import SettingsAuth from './pages/SettingsAuth';
import SettingsUsers from './pages/SettingsUsers';
import UserForm from './pages/UserForm';
import OrgDetail from './pages/OrgDetail';
import OrgForm from './pages/OrgForm';
import PersonForm from './pages/PersonForm';
import PersonDetail from './pages/PersonDetail';
import OrgChart from './pages/OrgChart';
import PartnerProfile from './pages/PartnerProfile';
import Login from './pages/Login';
import LoginCallback from './pages/LoginCallback';
import { useAuth } from './context/AuthContext';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/login/callback" element={<LoginCallback />} />
        
        {/* Protected Routes */}
        <Route path="/*" element={
          <RequireAuth>
            <Layout>
              <Routes>
                <Route path="/" element={<Navigate to="/people" replace />} />
                <Route path="people" element={<PeopleList />} />
                <Route path="people/new" element={<PersonForm />} />
                <Route path="people/:id" element={<PersonDetail />} />
                <Route path="people/:id/edit" element={<PersonForm />} />
                <Route path="chart" element={<OrgChart />} />
                <Route path="partners" element={<PartnerProfile />} />
                <Route path="settings" element={<SettingsDashboard />} />
                <Route path="settings/organizations" element={<SettingsOrganizations />} />
                <Route path="settings/auth" element={<SettingsAuth />} />
                <Route path="settings/users" element={<SettingsUsers />} />
                <Route path="settings/users/new" element={<UserForm />} />
                <Route path="settings/users/:id" element={<UserForm />} />
                <Route path="settings/organizations/new" element={<OrgForm />} />
                <Route path="settings/organizations/:id" element={<OrgDetail />} />
                <Route path="settings/organizations/:id/edit" element={<OrgForm />} />
              </Routes>
            </Layout>
          </RequireAuth>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;