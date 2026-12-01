import { Routes, Route, BrowserRouter, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Visitors from './pages/Visitors';
import Settings from './pages/Settings';
import NewVisitor from './pages/NewVisitor';
import Profile from './pages/Profile';
import Login from './pages/Login';
import SignUp from './pages/SignUp';

function LoginRoute() {
  const location = useLocation();

  return (
    <>
      <Login />
      {location.state?.registrationSuccess && (
        <div
          role="status"
          className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[rgba(46,204,138,0.3)] bg-[#0D1F1A] px-5 py-3 text-center text-sm text-[#2ECC8A] shadow-lg"
        >
          Votre compte a été créé avec succès. Vous pouvez maintenant vous connecter.
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="membres" element={<Members />} />
            <Route path="visiteurs" element={<Visitors />} />
            <Route path="parametres" element={<Settings />} />
            <Route path="nouveau-visiteur" element={<NewVisitor />} />
            <Route path="profil-eglise" element={<Profile />} />
          </Route>
        </Route>
        {/* Auth routes outside Layout */}
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/sign-up" element={<SignUp />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
