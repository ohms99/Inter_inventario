import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Tracker from './Tracker';
import Dashboard from './Dashboard';
import BeerTracker from './BeerTracker';
import { APP_BASENAME } from './appBase';
import './app.css';

export function App() {
  return (
    <Router basename={APP_BASENAME}>
      <div className="App">
        <Routes>
          <Route path="/" element={<Tracker />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/beer-tracker" element={<BeerTracker />} />
        </Routes>
      </div>
    </Router>
  );
}
