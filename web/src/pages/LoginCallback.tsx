import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const LoginCallback: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  useEffect(() => {
    if (error) {
      alert(`Login failed: ${error}`);
      navigate('/login');
      return;
    }

    if (!code) {
      navigate('/login');
      return;
    }

    // Exchange code for session token
    api.post('/auth/okta/callback', { code })
      .then((data: any) => {
        login(data.token, data.user);
        navigate('/');
      })
      .catch((err) => {
        console.error(err);
        alert('Failed to complete sign-in');
        navigate('/login');
      });
  }, [code, error, navigate, login]);

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="h-8 w-8 bg-blue-600 rounded-full animate-ping mx-auto mb-4"></div>
        <h2 className="text-lg font-medium text-gray-900">Completing sign in...</h2>
      </div>
    </div>
  );
};

export default LoginCallback;
