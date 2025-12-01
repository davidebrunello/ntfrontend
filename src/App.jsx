import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Nurses from './pages/Nurses';
import NurseDetail from './pages/NurseDetail';
import Courses from './pages/Courses';
import Participations from './pages/Participations';
import CourseDetail from './pages/CourseDetail';
import Alerts from './pages/Alerts';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b">
          <div className="container mx-auto px-6 py-4">
            <div className="flex gap-8">
              <Link to="/" className="text-gray-700 hover:text-gray-900 font-medium">
                Dashboard
              </Link>
              <Link to="/nurses" className="text-gray-700 hover:text-gray-900 font-medium">
                Infermieri
              </Link>
              <Link to="/courses" className="text-gray-700 hover:text-gray-900 font-medium">
                Corsi
              </Link>
              <Link to="/participations" className="text-gray-700 hover:text-gray-900 font-medium">
                Partecipazioni
              </Link>
            </div>
          </div>
        </nav>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/nurses" element={<Nurses />} />
          <Route path="/nurses/:id" element={<NurseDetail />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/participations" element={<Participations />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/alerts" element={<Alerts />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
